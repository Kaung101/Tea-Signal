import { NextResponse } from "next/server";

export const runtime = "edge";

type Evidence = {
  id: string;
  kind: "news" | "research";
  title: string;
  url: string;
  publishedAt: string;
  publisher: string;
  brand: string;
  inWindow?: boolean;
};

type OpenAlexWork = {
  id?: string;
  display_name?: string;
  publication_date?: string;
  doi?: string;
  primary_location?: {
    landing_page_url?: string;
    source?: { display_name?: string };
  };
};

type GeminiPayload = {
  candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
};

type RawSignal = {
  brand?: unknown;
  type?: unknown;
  title?: unknown;
  detail?: unknown;
  impact?: unknown;
  threat?: unknown;
  citations?: string[];
};

type RawRecommendation = {
  title?: unknown;
  why?: unknown;
  owner?: unknown;
  timeline?: unknown;
  metric?: unknown;
  steps?: unknown;
  risk?: unknown;
  citations?: string[];
};

const GEMINI_MODEL = "gemini-2.5-flash";
const MARKET = "MARKET";

/** Brand aliases used to attribute discovery results to a real brand. */
const KNOWN_BRANDS: Array<[string, RegExp]> = [
  ["Mixue", /mixue|蜜雪|มิกซ์ยู/i],
  ["CHAGEE", /chagee|ชาจี|霸王茶姬/i],
  ["KOI Thé", /koi\s*(th[ée]|tea)|koi\s*thé/i],
  ["ChaTraMue", /cha\s*tra\s*mue|chatramue|ชาตรามือ/i],
  ["Bearhouse", /bearhouse|bear\s*house/i],
  ["Aicha", /aicha|ไอชา/i],
  ["Kamu", /kamu|กามู/i],
  ["Gong Cha", /gong\s*cha|贡茶/i],
  ["Tiger Sugar", /tiger\s*sugar|ไทเกอร์ชูการ์/i],
  ["The Coffee Club", /the\s*coffee\s*club/i],
  ["Amazon Coffee", /amazon\s*(coffee|cafe)|อเมซอน/i],
  ["PunThai", /punthai|พันไทย/i],
  ["Cafe Amazon", /cafe\s*amazon/i],
  ["Inthanin", /inthanin|อินทนิล/i],
  ["Black Canyon", /black\s*canyon|แบล็คแคนยอน/i],
  ["TrueCoffee", /truecoffee|ทรูคอฟฟี่/i],
  ["Starbucks", /starbucks|สตาร์บัคส์/i],
];

const BEVERAGE_TERMS = [
  "tea", "ชา", "boba", "bubble", "beverage", "drink", "coffee", "cafe", "café",
  "milk", "smoothie", "juice", "frappe", "latte", "matcha", "dessert", "menu",
];

const RESEARCH_TERMS = [
  "tea", "beverage", "drink", "coffee", "cafe", "café", "consumer", "customer",
  "brand", "market", "marketing", "retail", "sugar", "thailand", "thai", "bubble",
  "purchase", "consumption", "food", "qsr",
];

const RESEARCH_BLOCKLIST = [
  /microplastic/i,
  /nanoplastic/i,
  /sapodilla/i,
  /figurative/i,
  /biological activity/i,
  /antioxidant/i,
];

function decodeXml(value: string) {
  return value
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .trim();
}

function tag(xml: string, name: string) {
  return decodeXml(
    xml.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${name}>`, "i"))?.[1] ?? "",
  );
}

function slug(value: string) {
  return value.replace(/[^a-z0-9]/gi, "").slice(0, 6).toUpperCase() || "GEN";
}

function detectBrand(title: string): string {
  for (const [name, pattern] of KNOWN_BRANDS) {
    if (pattern.test(title)) return name;
  }
  return MARKET;
}

function normalizeTitle(value: string) {
  return value
    .toLowerCase()
    .replace(/&[a-z]+;/g, " ")
    .replace(/[^a-z0-9\u0e00-\u0e7f]+/g, " ")
    .trim();
}

function parseNews(xml: string, brand: string): Evidence[] {
  return [...xml.matchAll(/<item>([\s\S]*?)<\/item>/gi)].slice(0, 10).map((match, index) => {
    const item = match[1];
    const sourceMatch = item.match(/<source[^>]*url="([^"]+)"[^>]*>([\s\S]*?)<\/source>/i);
    const published = new Date(tag(item, "pubDate"));
    const title = tag(item, "title");
    return {
      id: `N-${slug(brand)}-${index + 1}`,
      kind: "news" as const,
      title,
      url: tag(item, "link"),
      publishedAt: Number.isNaN(published.getTime()) ? "" : published.toISOString(),
      publisher: sourceMatch ? decodeXml(sourceMatch[2]) : "Google News",
      brand: brand === MARKET ? detectBrand(title) : brand,
    };
  }).filter((item) => item.title && item.url);
}

async function collectNews(brand: string, from: string, to: string) {
  const nextDay = new Date(`${to}T00:00:00Z`);
  nextDay.setUTCDate(nextDay.getUTCDate() + 1);
  const before = nextDay.toISOString().slice(0, 10);
  const broad = brand === MARKET;
  const query = broad
    ? `(ชานม OR ชาไทย OR bubble tea OR milk tea OR cold drink) Thailand after:${from} before:${before}`
    : `("${brand}" OR ${brand}) (Thailand OR ไทย) (drink OR tea OR beverage OR campaign OR store OR menu) after:${from} before:${before}`;
  const url = `https://news.google.com/rss/search?q=${encodeURIComponent(query)}&hl=en-TH&gl=TH&ceid=TH:en`;
  let response: Response | null = null;
  // Serverless IPs share Google's budget, so a single query can return 429.
  for (let attempt = 0; attempt < 3; attempt += 1) {
    response = await fetch(url, { headers: { "User-Agent": "TeaSignal/1.0" } });
    if (response.ok) break;
    const retryable = response.status === 429 || response.status >= 500;
    if (!retryable || attempt === 2) break;
    await sleep(700 * (attempt + 1));
  }
  if (!response?.ok) throw new Error(`Google News returned ${response?.status ?? "no response"}`);
  const items = parseNews(await response.text(), broad ? MARKET : brand);
  const fromTime = Date.parse(`${from}T00:00:00Z`);
  const beforeTime = nextDay.getTime();

  return items.filter((item) => {
    // Google's after:/before: operators are approximate, so re-check locally.
    const published = Date.parse(item.publishedAt);
    if (Number.isNaN(published) || published < fromTime || published >= beforeTime) return false;
    const title = item.title.toLowerCase();
    if (broad) return BEVERAGE_TERMS.some((term) => title.includes(term));
    const alias = KNOWN_BRANDS.find(([name]) => name === brand)?.[1];
    const namesBrand = alias ? alias.test(item.title) : title.includes(brand.toLowerCase());
    const beverageHits = BEVERAGE_TERMS.filter((term) => title.includes(term)).length;
    return namesBrand || beverageHits >= 2;
  });
}

async function openAlex(from: string, to: string, perPage: number): Promise<Evidence[]> {
  const params = new URLSearchParams({
    search: "bubble tea milk tea cold drink beverage consumer Thailand",
    filter: `from_publication_date:${from},to_publication_date:${to}`,
    per_page: String(perPage),
    select: "id,display_name,publication_date,primary_location,doi",
    mailto: "tea-signal@example.com",
  });
  let response: Response | null = null;
  // OpenAlex shares a small free daily budget per IP, so transient 429/5xx is common.
  for (let attempt = 0; attempt < 3; attempt += 1) {
    response = await fetch(`https://api.openalex.org/works?${params}`, {
      headers: { accept: "application/json" },
    });
    if (response.ok) break;
    const retryable = response.status === 429 || response.status >= 500;
    if (!retryable || attempt === 2) break;
    await sleep(1200 * (attempt + 1));
  }
  if (!response?.ok) throw new Error(`OpenAlex returned ${response?.status ?? "no response"}`);
  const payload = await response.json() as { results?: OpenAlexWork[] };
  return (payload.results ?? [])
    .filter((work) => {
      const title = String(work.display_name ?? "");
      const lower = title.toLowerCase();
      if (RESEARCH_BLOCKLIST.some((pattern) => pattern.test(lower))) return false;
      return RESEARCH_TERMS.some((term) => lower.includes(term));
    })
    .map((work) => ({
      id: "R-0",
      kind: "research" as const,
      title: String(work.display_name ?? "Untitled research"),
      url: String(work.doi ?? work.primary_location?.landing_page_url ?? work.id),
      publishedAt: String(work.publication_date ?? ""),
      publisher: String(work.primary_location?.source?.display_name ?? "OpenAlex"),
      brand: MARKET,
    }));
}

async function collectResearch(from: string, to: string): Promise<Evidence[]> {
  const inWindow = (await openAlex(from, to, 15)).map((item) => ({ ...item, inWindow: true }));

  // Academic publishing lags the news cycle, so a recent window is often empty.
  // Fall back to the most relevant papers from the last three years and label them.
  let background: Evidence[] = [];
  if (inWindow.length < 3) {
    const start = new Date(`${to}T00:00:00Z`);
    start.setUTCFullYear(start.getUTCFullYear() - 3);
    background = (await openAlex(start.toISOString().slice(0, 10), to, 20))
      .map((item) => ({ ...item, inWindow: false }));
  }

  const seen = new Set<string>();
  const merged: Evidence[] = [];
  for (const item of [...inWindow, ...background]) {
    const key = item.url || item.title;
    if (seen.has(key)) continue;
    seen.add(key);
    merged.push(item);
    if (merged.length >= 8) break;
  }
  return merged.map((item, index) => ({ ...item, id: `R-${index + 1}` }));
}

function dedupe(items: Evidence[]) {
  const seen = new Set<string>();
  const unique: Evidence[] = [];
  for (const item of items) {
    const urlKey = item.url
      .replace(/^https?:\/\/(www\.)?/i, "")
      .replace(/[?#].*$/, "")
      .replace(/\/$/, "")
      .toLowerCase();
    const titleKey = normalizeTitle(item.title);
    if (!urlKey || !titleKey) continue;
    if (seen.has(`u:${urlKey}`) || seen.has(`t:${titleKey}`)) continue;
    seen.add(`u:${urlKey}`);
    seen.add(`t:${titleKey}`);
    unique.push(item);
  }
  return unique;
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

class GeminiError extends Error {
  status: number;
  detail: string;

  constructor(status: number, detail: string) {
    super(`Gemini request failed with ${status}`);
    this.status = status;
    this.detail = detail;
  }
}

async function geminiJson(apiKey: string, role: string, task: string, evidence: Evidence[]) {
  let lastError: Error = new Error("Gemini request failed");
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: role }] },
          contents: [{
            role: "user",
            parts: [{ text: `${task}\n\nEVIDENCE:\n${JSON.stringify(evidence)}` }],
          }],
          generationConfig: { temperature: 0.2, responseMimeType: "application/json" },
        }),
      },
    );
    if (!response.ok) {
      lastError = new GeminiError(response.status, (await response.text()).slice(0, 240));
      const retryable = response.status === 429 || response.status >= 500;
      if (retryable && attempt < 2) {
        await sleep(900 * (attempt + 1));
        continue;
      }
      throw lastError;
    }
    const data = await response.json() as GeminiPayload;
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) {
      lastError = new Error("Gemini returned no JSON content");
      if (attempt < 2) {
        await sleep(900 * (attempt + 1));
        continue;
      }
      throw lastError;
    }
    try {
      return JSON.parse(text);
    } catch {
      lastError = new Error("Gemini returned invalid JSON");
      if (attempt < 2) {
        await sleep(900 * (attempt + 1));
        continue;
      }
      throw lastError;
    }
  }
  throw lastError;
}

function citedIds(value: unknown) {
  return JSON.stringify(value).match(/\b(?:N-[A-Z0-9]+-\d+|R-\d+)\b/g) ?? [];
}

function verifyClaims<T>(items: T[], evidence: Evidence[]) {
  const valid = new Set(evidence.map((item) => item.id));
  const accepted: T[] = [];
  const dropped: Array<{ reason: string; item: T }> = [];
  for (const item of items) {
    const citations = citedIds(item);
    if (!citations.length) dropped.push({ reason: "No evidence ID", item });
    else if (citations.some((id) => !valid.has(id))) dropped.push({ reason: "Unknown evidence ID", item });
    else accepted.push(item);
  }
  return { accepted, dropped };
}

function canonicalBrand(raw: unknown, allowed: string[]): string | null {
  const value = String(raw ?? "").trim();
  if (!value) return null;
  const match = allowed.find((brand) => brand.toLowerCase() === value.toLowerCase());
  if (match) return match;
  if (/^(market|other|discovery|unknown)$/i.test(value)) return MARKET;
  return null;
}

function clampThreat(raw: unknown) {
  const value = Number(raw);
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(5, Math.round(value * 10) / 10));
}

function impactFor(threat: number) {
  if (threat >= 4) return "High";
  if (threat >= 2.5) return "Medium";
  return "Low";
}

function evidenceSignals(evidence: Evidence[]) {
  return evidence
    .filter((item) => item.kind === "news")
    .slice(0, 12)
    .map((item, index) => ({
      id: `S-${index + 1}`,
      brand: item.brand.toUpperCase(),
      type: "Evidence",
      title: item.title,
      detail: `${item.publisher} · collected inside the selected date window. No AI threat score was produced for this item.`,
      impact: "Unscored",
      threat: null,
      source: `${item.id} · ${item.publisher}`,
      sourceUrl: item.url,
      publishedAt: item.publishedAt,
      citations: [item.id],
    }));
}

type AiError = {
  kind: "quota" | "auth" | "no-key" | "unavailable" | "unknown";
  message: string;
};

function describeAiError(error: unknown): { aiError: AiError; debug: string } {
  const status = error instanceof GeminiError ? error.status : 0;
  const detail = error instanceof GeminiError ? error.detail : "";
  const lower = detail.toLowerCase();
  const debug = `${status || "no-status"} ${detail}`.trim();

  if (status === 429 || /quota|resource_exhausted|rate limit/.test(lower)) {
    return {
      aiError: {
        kind: "quota",
        message: "The AI key has reached its usage limit, or the AI service is rate-limiting requests. Your sources are safe below, but no AI summary or recommendations were generated. Try again when the limit resets, or use another key.",
      },
      debug,
    };
  }
  if (status === 401 || status === 403 || /api key|unauthenticated|permission denied/.test(lower)) {
    return {
      aiError: {
        kind: "auth",
        message: "The AI key was rejected. Check that GEMINI_API_KEY is valid and has access to the Gemini API. Your sources are safe below; no AI summary was generated.",
      },
      debug,
    };
  }
  if (status >= 500 || /unavailable|overloaded/.test(lower)) {
    return {
      aiError: {
        kind: "unavailable",
        message: "The AI service is temporarily unavailable. Your sources are safe below. Wait a few minutes and run the scan again.",
      },
      debug,
    };
  }
  return {
    aiError: {
      kind: "unknown",
      message: "The AI stage could not finish. Your sources are safe below. Run the scan again, or widen the date window.",
    },
    debug,
  };
}

function evidenceOnly(
  unique: Evidence[],
  collectionErrors: string[],
  duplicatesRemoved: number,
  note: string,
  mode: string,
  aiError: AiError | null = null,
) {
  return NextResponse.json({
    mode,
    note,
    aiError,
    generatedAt: new Date().toISOString(),
    summary: unique.length
      ? `Collected ${unique.length} date-matched sources. ${aiError ? "No AI summary was generated for this run." : note}`
      : "No sources were collected for this window. Try a wider date range or another competitor.",
    executiveHeadline: unique.length
      ? aiError
        ? "Evidence collected. AI summary unavailable."
        : "Evidence collected. AI scoring is not enabled."
      : "No date-matched evidence found.",
    opportunity: unique.length
      ? aiError
        ? "Review the verified links below. No AI claims were generated for this run."
        : "Review the verified links below, or configure Gemini to generate cited recommendations."
      : "Widen the research window and run the scan again.",
    sources: unique,
    signals: evidenceSignals(unique),
    recommendations: [],
    audit: {
      passed: unique.length,
      duplicatesRemoved,
      dropped: 0,
      collectionErrors,
      window: null,
    },
  });
}

export async function POST(request: Request) {
  try {
    const body = await request.json() as { from?: string; to?: string; brands?: string[] };
    const from = body.from ?? "";
    const to = body.to ?? "";
    const brands = [...new Set((body.brands ?? []).map((brand) => brand.trim()).filter(Boolean))].slice(0, 8);
    const today = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Bangkok",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date());

    if (!/^\d{4}-\d{2}-\d{2}$/.test(from) || !/^\d{4}-\d{2}-\d{2}$/.test(to)) {
      return NextResponse.json({ error: "Use ISO dates (YYYY-MM-DD)." }, { status: 400 });
    }
    if (from > to) {
      return NextResponse.json({ error: "The start date must be before or equal to the end date." }, { status: 400 });
    }
    if (to > today) {
      return NextResponse.json({ error: `Future dates are unavailable. Choose ${today} or earlier.` }, { status: 400 });
    }
    if (!brands.length) {
      return NextResponse.json({ error: "Select at least one competitor." }, { status: 400 });
    }

    const settled = await Promise.allSettled([
      ...brands.map((brand) => collectNews(brand, from, to)),
      collectNews(MARKET, from, to),
      collectResearch(from, to),
    ]);
    const collected = settled.flatMap((result) => result.status === "fulfilled" ? result.value : []);
    const unique = dedupe(collected);
    const collectionErrors = settled
      .filter((result) => result.status === "rejected")
      .map((result) => String((result as PromiseRejectedResult).reason?.message ?? "Collection failed"));
    const duplicatesRemoved = collected.length - unique.length;
    const apiKey = process.env.GEMINI_API_KEY ?? process.env.GOOGLE_API_KEY;

    if (!apiKey || !unique.length) {
      return evidenceOnly(
        unique,
        collectionErrors,
        duplicatesRemoved,
        apiKey
          ? "No sources were collected, so no AI claims were generated."
          : "Add GEMINI_API_KEY to enable triage, threat scoring, and recommendations.",
        apiKey ? "evidence-only" : "evidence-only-no-key",
        apiKey
          ? null
          : {
              kind: "no-key",
              message: "No AI key is configured, so this brief is evidence-only. Add GEMINI_API_KEY on the server to enable triage, threat scoring, and recommendations.",
            },
      );
    }

    const allowedBrands = [
      ...new Set([
        ...brands,
        ...unique.map((item) => item.brand).filter((brand) => brand !== MARKET),
      ]),
    ];

    try {
      const triage = await geminiJson(
        apiKey,
        `You are the tea shop triage agent. Remove noise and never invent evidence IDs. The only valid brands are: ${allowedBrands.join(", ")}, or MARKET.`,
        "Return JSON: {signals:[{brand,type,title,detail,citations:[ID]}]}. Keep only commercially relevant Thailand cold-drink signals and cite every signal. Return 3-6 signals when the evidence supports them; never pad with irrelevant items.",
        unique,
      );
      const triageCheck = verifyClaims<RawSignal>(Array.isArray(triage.signals) ? triage.signals as RawSignal[] : [], unique);

      const analysis = await geminiJson(
        apiKey,
        "You are the tea shop analyst agent. Score competitor threats conservatively from supplied evidence only. Score 0 only for a purely non-competitive mention; a new store, price move, partnership, or major campaign should score at least 2.5.",
        `Using these verified triage signals: ${JSON.stringify(triageCheck.accepted)}. Return JSON: {signals:[{brand,type,title,detail,impact,threat,citations:[ID]}], executiveHeadline, summary}. Threat must be 0-5 and every signal must cite IDs.`,
        unique,
      );
      const analysisCheck = verifyClaims<RawSignal>(Array.isArray(analysis.signals) ? analysis.signals as RawSignal[] : [], unique);

      const strategy = await geminiJson(
        apiKey,
        "You are the tea shop strategy agent. Recommend small measurable business experiments, not generic advice.",
        `Using verified analysis: ${JSON.stringify(analysisCheck.accepted)}. Return JSON: {opportunity,recommendations:[{title,why,owner,timeline,metric,steps:[string],risk,citations:[ID]}]}. Every recommendation must cite evidence IDs.`,
        unique,
      );
      const strategyCheck = verifyClaims<RawRecommendation>(Array.isArray(strategy.recommendations) ? strategy.recommendations as RawRecommendation[] : [], unique);

      const byId = new Map(unique.map((item) => [item.id, item]));
      const signalsOut = analysisCheck.accepted
        .map((signal, index) => {
          const brand = canonicalBrand(signal.brand, allowedBrands);
          if (!brand) return null;
          const threat = clampThreat(signal.threat);
          const first = byId.get(signal.citations?.[0] ?? "");
          return {
            id: `S-${index + 1}`,
            brand: brand.toUpperCase(),
            type: typeof signal.type === "string" ? signal.type : "Signal",
            title: String(signal.title ?? ""),
            detail: String(signal.detail ?? ""),
            impact: typeof signal.impact === "string" ? signal.impact : impactFor(threat),
            threat,
            citations: signal.citations,
            source: `${signal.citations?.join(", ") ?? ""} · verified`,
            sourceUrl: first?.url ?? "#",
            publishedAt: first?.publishedAt ?? "",
          };
        })
        .filter((signal): signal is NonNullable<typeof signal> => Boolean(signal?.title))
        .sort((a, b) => (b.threat ?? 0) - (a.threat ?? 0))
        .slice(0, 8);

      const recommendations = strategyCheck.accepted.slice(0, 3).map((item) => ({
        title: String(item.title ?? ""),
        why: String(item.why ?? ""),
        owner: String(item.owner ?? ""),
        timeline: String(item.timeline ?? ""),
        metric: String(item.metric ?? ""),
        steps: Array.isArray(item.steps) ? item.steps.map(String).slice(0, 6) : [],
        risk: String(item.risk ?? ""),
        citations: item.citations,
      })).filter((item) => item.title);

      const dropped = [...triageCheck.dropped, ...analysisCheck.dropped, ...strategyCheck.dropped];

      return NextResponse.json({
        mode: "gemini-3-agent",
        note: "",
        generatedAt: new Date().toISOString(),
        summary: String(analysis.summary ?? ""),
        executiveHeadline: String(analysis.executiveHeadline ?? ""),
        opportunity: String(strategy.opportunity ?? ""),
        sources: unique,
        signals: signalsOut,
        recommendations,
        audit: {
          passed: signalsOut.length + recommendations.length,
          duplicatesRemoved,
          dropped: dropped.length,
          droppedReasons: [...new Set(dropped.map((item) => item.reason))],
          collectionErrors,
          window: { from, to },
        },
      });
    } catch (error) {
      const { aiError, debug } = describeAiError(error);
      console.error("Tea Signal AI stage failed:", debug);
      return evidenceOnly(
        unique,
        collectionErrors,
        duplicatesRemoved,
        aiError.message,
        `evidence-only-${aiError.kind}`,
        aiError,
      );
    }
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Analysis failed" },
      { status: 500 },
    );
  }
}
