"use client";

import { useMemo, useState } from "react";

const competitors = ["Mixue", "Aicha", "ChaTraMue", "Bearhouse", "Kamu"];

function bangkokToday() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Bangkok",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function daysAgo(days: number) {
  const date = new Date(`${bangkokToday()}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() - days);
  return date.toISOString().slice(0, 10);
}

type Source = {
  id: string;
  kind: "news" | "research";
  title: string;
  url: string;
  publishedAt: string;
  publisher: string;
  brand: string;
  inWindow?: boolean;
};

type Signal = {
  id: string;
  brand: string;
  type: string;
  title: string;
  detail: string;
  impact: string;
  threat: number | null;
  source: string;
  sourceUrl: string;
  publishedAt: string;
  citations?: string[];
};

type Recommendation = {
  title: string;
  why: string;
  owner: string;
  timeline: string;
  metric?: string;
  steps?: string[];
  risk?: string;
  citations?: string[];
};

type Analysis = {
  mode: string;
  note?: string;
  aiError?: { kind: string; message: string } | null;
  generatedAt: string;
  summary: string;
  executiveHeadline: string;
  opportunity: string;
  sources: Source[];
  signals: Signal[];
  recommendations: Recommendation[];
  audit: {
    passed: number;
    duplicatesRemoved: number;
    dropped: number;
    droppedReasons?: string[];
    collectionErrors: string[];
    window: { from: string; to: string } | null;
  };
};

type Persona = {
  name: string;
  meta: string;
  need: string;
  behaviors: string[];
};

type ActionDetail = {
  label: string;
  title: string;
  intro: string;
  owner: string;
  timeline: string;
  metric: string;
  goal?: string;
  persona?: Persona;
  steps?: string[];
  schedule?: Array<{ period: string; task: string }>;
  risk?: string;
  evidence?: string;
  references?: Array<{ label: string; url: string }>;
};

const exampleSignals: Signal[] = [
  { id: "X-1", brand: "MIXUE", type: "Campaign", title: "Mixue leans into price-led social content for year-end traffic", detail: "Bundle messaging and mascot-led creative appear across multiple channels.", impact: "High", threat: 4.6, source: "Google News · 3 verified items", sourceUrl: "https://news.google.com/search?q=Mixue%20Thailand%20campaign", publishedAt: "" },
  { id: "X-2", brand: "AICHA", type: "Expansion", title: "Aicha spotlights new-store openings beyond central Bangkok", detail: "Opening offers pair low entry prices with local creator content.", impact: "Medium", threat: 3.4, source: "Google News · 4 verified items", sourceUrl: "https://news.google.com/search?q=Aicha%20Thailand%20beverage", publishedAt: "" },
  { id: "X-3", brand: "CHA TRA MUE", type: "Product", title: "Thai tea heritage reframed as a premium seasonal experience", detail: "Limited packaging creates urgency without relying on deep discounting.", impact: "High", threat: 4.1, source: "Google News · 2 verified items", sourceUrl: "https://news.google.com/search?q=ChaTraMue%20Thailand%20new%20product", publishedAt: "" },
];

const exampleActions: Array<ActionDetail & { n: string; schedule: Array<{ period: string; task: string }> }> = [
  {
    n: "01",
    label: "EXAMPLE PLAYBOOK",
    title: "Sell a 2-drink friend bundle from 2–5 PM",
    intro: "For 7 days, offer two selected drinks together at a clear bundle price in 3 university-area stores. Use a photo of the drinks on the counter sign and social post.",
    owner: "Retail Growth Lead",
    timeline: "7-day pilot",
    metric: "Bundle orders / hour",
    goal: "Increase quiet-afternoon orders without reducing store margin.",
    persona: { name: "May · The after-class explorer", meta: "21 · University student · Bangkok", need: "An affordable afternoon reward she can share with a friend without spending over ฿100.", behaviors: ["Visits after class, 14:00–17:00", "Discovers drinks on TikTok", "Responds to bundles, not memberships"] },
    steps: ["Choose 3 test stores near universities and 3 similar comparison stores.", "Select one popular drink and one less-tried drink. Set a bundle price that keeps the required margin.", "Create one counter sign and two short social posts using a photo of the drinks.", "Run only from 14:00–17:00 and record bundle orders, total orders, average bill, and margin.", "At the end, compare test stores with comparison stores and decide whether to stop, adjust, or expand."],
    schedule: [{ period: "Day 1", task: "Choose stores, drinks, price, owner, and success target." }, { period: "Day 2", task: "Prepare POS button, staff script, counter sign, and two social posts." }, { period: "Day 3", task: "Brief store teams and test one sample transaction in every store." }, { period: "Days 4–10", task: "Run 2–5 PM daily. Record sales, margin, stock issues, and customer comments." }, { period: "Day 11", task: "Compare results with 3 control stores; keep, improve, or stop the offer." }],
    risk: "Existing customers may trade down from full-price drinks.",
    evidence: "Example only · no live evidence attached",
    references: [{ label: "Google: How to design a retail promotion test", url: "https://support.google.com/analytics/answer/9327974" }],
  },
  {
    n: "02",
    label: "EXAMPLE PLAYBOOK",
    title: "Publish a 4-week drink-focused content series",
    intro: "Post twice each week: a barista recommends a drink, explains one product detail, or reacts to a customer question. Every post includes one trackable menu action.",
    owner: "Social Content Lead",
    timeline: "4-week series",
    metric: "Saves + menu clicks",
    goal: "Make your shop more recognizable and turn attention into measurable menu interest.",
    persona: { name: "Pim · The trend-led sharer", meta: "25 · Junior professional · Huai Khwang", need: "A cheerful, recognizable drink brand that gives her useful recommendations and shareable moments.", behaviors: ["Scrolls short-form video at lunch", "Saves limited-menu posts", "Shares cute brand characters"] },
    steps: ["Choose three repeatable formats: Barista Picks, Flavor in 15 Seconds, and Customer Question.", "Write in Thai first, then create a natural English version.", "Publish two posts per week at consistent times.", "Give every post one action: save, view menu, or try the featured drink.", "Review saves, shares, menu clicks, and comments every Friday."],
    schedule: [{ period: "Week 1", task: "Interview 5 customers, select formats, and produce 4 draft posts." }, { period: "Week 2", task: "Publish Barista Picks and Flavor in 15 Seconds; record baseline results." }, { period: "Week 3", task: "Repeat the stronger format and test one Customer Question post." }, { period: "Week 4", task: "Publish two improved posts, summarize results, and choose the format to continue." }],
    risk: "Drink posts can feel repetitive without useful product information.",
    evidence: "Example only · no live evidence attached",
    references: [{ label: "TikTok Creative Center: current content patterns", url: "https://ads.tiktok.com/business/creativecenter/inspiration/popular/hashtag/pc/en" }],
  },
  {
    n: "03",
    label: "EXAMPLE PLAYBOOK",
    title: "Create a weekly competitor-opening map",
    intro: "Every Monday, log new competitor stores, opening discounts, prices, and distance from your stores. Flag districts with two or more overlapping threats.",
    owner: "Business Intelligence Trainee",
    timeline: "Weekly review",
    metric: "High-risk districts found",
    goal: "Give operations and marketing an early warning before a nearby competitor opening affects traffic.",
    persona: { name: "Nok · The practical commuter", meta: "31 · Office worker · Ratchada", need: "A convenient, consistent drink near work or transit with a clear reason to choose it.", behaviors: ["Buys near MRT and office clusters", "Compares price and queue length", "Uses delivery during heavy rain"] },
    steps: ["Search Thai and English news plus official brand pages for opening announcements.", "Add every verified location to one shared map with source and publication date.", "Record opening offer, lowest visible price, MRT or university proximity, and distance to your shop.", "Flag a district when two competitors overlap or one opens within 1.5 km.", "Send a one-page Monday alert with the top three districts and one proposed response."],
    schedule: [{ period: "Week 1", task: "Build the map template, define fields, and map the latest 30 days." }, { period: "Every Monday", task: "Collect and verify new openings; remove duplicates and old announcements." }, { period: "Every Tuesday", task: "Score district risk and send the top-three alert to operations and marketing." }, { period: "Month end", task: "Compare alerts with store sales and improve the risk rules." }],
    risk: "Store announcements do not prove sustained customer demand.",
    evidence: "Example only · no live evidence attached",
    references: [{ label: "Google My Maps: create and share a competitor map", url: "https://support.google.com/mymaps/answer/3024454" }],
  },
];

function initials(brand: string) {
  return brand.split(/\s+/).map((part) => part[0]).join("").slice(0, 2).toUpperCase();
}

function impactClass(signal: Signal) {
  if (signal.threat == null) return "unscored";
  if (signal.threat >= 4) return "high";
  if (signal.threat >= 2.5) return "medium";
  return "low";
}

function formatDate(value: string) {
  if (!value) return "Date not supplied";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

function aiErrorTitle(kind: string) {
  switch (kind) {
    case "quota":
      return "AI usage limit reached";
    case "auth":
      return "AI key rejected";
    case "no-key":
      return "AI key not configured";
    case "unavailable":
      return "AI service unavailable";
    default:
      return "AI stage failed";
  }
}

function detailFromRecommendation(rec: Recommendation, sources: Source[]): ActionDetail {
  const cited = (rec.citations ?? [])
    .map((id) => sources.find((source) => source.id === id))
    .filter((source): source is Source => Boolean(source));
  return {
    label: "AI + CODE VERIFIED",
    title: rec.title,
    intro: rec.why,
    owner: rec.owner || "Unassigned",
    timeline: rec.timeline || "Next sprint",
    metric: rec.metric || "Define one measurable outcome",
    steps: rec.steps ?? [],
    risk: rec.risk,
    evidence: (rec.citations ?? []).join(", "),
    references: cited.slice(0, 3).map((source) => ({
      label: `${source.id} · ${source.publisher}`,
      url: source.url,
    })),
  };
}

function detailFromExample(item: (typeof exampleActions)[number]): ActionDetail {
  return { ...item, label: "EXAMPLE PLAYBOOK" };
}

export default function Home() {
  const [selected, setSelected] = useState(competitors);
  const [activeTab, setActiveTab] = useState("Digest");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [lastRun, setLastRun] = useState<string | null>(null);
  const [fromDate, setFromDate] = useState(() => daysAgo(30));
  const [toDate, setToDate] = useState(() => bangkokToday());
  const [dateError, setDateError] = useState("");
  const [activeAction, setActiveAction] = useState<ActionDetail | null>(null);
  const [analysis, setAnalysis] = useState<Analysis | null>(null);

  const today = bangkokToday();
  const selectedLabel = useMemo(
    () => (selected.length === competitors.length ? "All brands" : `${selected.length} brands`),
    [selected],
  );
  const research = analysis?.sources.filter((source) => source.kind === "research") ?? [];
  const newsSources = analysis?.sources.filter((source) => source.kind === "news") ?? [];
  const brandCount = analysis
    ? new Set(
        analysis.signals
          .map((signal) => signal.brand)
          .filter((brand) => brand !== "MARKET"),
      ).size
    : 0;
  const signalsToShow = analysis ? analysis.signals : exampleSignals;
  const hasActions = Boolean(analysis?.recommendations.length);

  function toggleBrand(brand: string) {
    setSelected((current) =>
      current.includes(brand) ? current.filter((item) => item !== brand) : [...current, brand],
    );
  }

  function toggleAll() {
    setSelected((current) => (current.length === competitors.length ? [] : competitors));
  }

  function checkDates() {
    if (toDate > today || fromDate > today) {
      return `Future dates are unavailable. Choose ${today} or earlier because news has not been published yet.`;
    }
    if (fromDate > toDate) return "The start date must be before or equal to the end date.";
    return "";
  }

  async function runAnalysis() {
    const problem = checkDates();
    if (problem) {
      setDateError(problem);
      return;
    }
    if (!selected.length) {
      setDateError("Select at least one competitor.");
      return;
    }
    setDateError("");
    setIsAnalyzing(true);
    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ from: fromDate, to: toDate, brands: selected }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Analysis failed.");
      setAnalysis(payload);
      setLastRun("Updated just now");
    } catch (error) {
      setDateError(error instanceof Error ? error.message : "Analysis failed. Please try again.");
    } finally {
      setIsAnalyzing(false);
    }
  }

  function exportBrief() {
    const lines: string[] = [];
    lines.push("TEA SIGNAL — COMPETITOR ACTION BRIEF");
    lines.push(`Research window: ${fromDate} to ${toDate}`);
    lines.push(`Generated: ${today}`);
    lines.push("");

    if (analysis) {
      lines.push("EXECUTIVE READ");
      lines.push(analysis.executiveHeadline);
      lines.push(analysis.summary);
      lines.push("");
      lines.push("RECOMMENDED FIRST MOVE");
      lines.push(analysis.opportunity);
      lines.push("");
      lines.push("VERIFIED SIGNALS");
      for (const signal of analysis.signals) {
        lines.push(`- [${signal.brand}] ${signal.title} (${signal.type})`);
        lines.push(`  Threat: ${signal.threat == null ? "unscored" : `${signal.threat}/5`} · ${signal.detail}`);
        lines.push(`  Source: ${signal.source} → ${signal.sourceUrl}`);
      }
      lines.push("");
      lines.push("RECOMMENDED ACTIONS");
      analysis.recommendations.forEach((rec, index) => {
        lines.push(`${index + 1}. ${rec.title}`);
        lines.push(`   Why: ${rec.why}`);
        lines.push(`   Owner: ${rec.owner} · Timeline: ${rec.timeline} · Metric: ${rec.metric || "—"}`);
        if (rec.steps?.length) {
          rec.steps.forEach((step, stepIndex) => lines.push(`   ${stepIndex + 1}) ${step}`));
        }
        lines.push(`   Evidence: ${(rec.citations ?? []).join(", ")}`);
      });
      lines.push("");
      lines.push("RESEARCH & REPORTS");
      for (const paper of research) {
        lines.push(`- ${paper.title} — ${paper.publisher}, ${formatDate(paper.publishedAt)}`);
        lines.push(`  ${paper.url}`);
      }
      lines.push("");
      lines.push("AUDIT");
      lines.push(`Passed: ${analysis.audit.passed} · Duplicates removed: ${analysis.audit.duplicatesRemoved} · Uncited or unknown claims dropped: ${analysis.audit.dropped}`);
      if (analysis.audit.collectionErrors.length) {
        lines.push(`Collector warnings: ${analysis.audit.collectionErrors.join("; ")}`);
      }
      if (analysis.aiError) {
        lines.push(`AI NOTE: ${aiErrorTitle(analysis.aiError.kind)} — ${analysis.aiError.message}`);
      }
      if (analysis.note) lines.push(`Note: ${analysis.note}`);
    } else {
      lines.push("EXAMPLE BRIEF — no scan has been run yet.");
      lines.push("Run a market scan to replace this example with date-matched, citation-checked output.");
      lines.push("");
      lines.push("EXAMPLE SIGNALS");
      exampleSignals.forEach((signal) => {
        lines.push(`- [${signal.brand}] ${signal.title} (${signal.type}, ${signal.threat}/5)`);
      });
      lines.push("");
      lines.push("EXAMPLE ACTIONS");
      exampleActions.forEach((item) => {
        lines.push(`${item.n}. ${item.title}`);
        lines.push(`   Owner: ${item.owner} · Timeline: ${item.timeline} · Metric: ${item.metric}`);
        lines.push(`   ${item.intro}`);
      });
    }

    lines.push("");
    lines.push("Every production claim must point to a collected source ID. Missing citations, fake brands, and borrowed articles are dropped into the audit trail.");

    const blob = new Blob([lines.join("\n")], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "tea-competitor-brief.txt";
    anchor.click();
    URL.revokeObjectURL(url);
  }

  return (
    <main>
      <header className="topbar">
        <a className="brand" href="#top" aria-label="Tea Signal home">
          <span className="brand-mark"><img src="/tea.webp" alt="" /></span>
          <span><strong>TEA</strong><small>SIGNAL</small></span>
        </a>
        <nav aria-label="Primary navigation">
          {[{ label: "Digest", href: "#digest" }, { label: "Sources", href: "#sources" }, { label: "Research", href: "#research" }, { label: "Audit", href: "#audit" }].map((tab) => (
            <a key={tab.label} href={tab.href} className={activeTab === tab.label ? "active" : ""} onClick={() => setActiveTab(tab.label)}>{tab.label}</a>
          ))}
        </nav>
        <div className="header-actions">
          <button className="export-button" onClick={exportBrief} aria-label="Download competitor intelligence brief">
            <span className="download-icon" aria-hidden="true">↓</span> Download brief
          </button>
          <div className="avatar">KK</div>
        </div>
      </header>

      {isAnalyzing && (
        <div className="analysis-overlay" role="status" aria-live="assertive" aria-label="Market analysis in progress">
          <div className="analysis-progress">
            <span className="analysis-spinner" aria-hidden="true" />
            <div>
              <strong>Analyzing the selected market window…</strong>
              <small>Collecting Google News + OpenAlex · comparing brands · verifying citations</small>
            </div>
          </div>
        </div>
      )}

      <section id="top" className="hero">
        <div className="hero-copy">
          <div className="eyebrow"><span /> MARKET INTELLIGENCE · THAILAND</div>
          <h1>Know the market.<br /><em>Move before it does.</em></h1>
          <p>Track tea shop promotions, prices, and new openings. Compare news and research to decide what to try next at your shop.</p>
        </div>
        <div className="tea-stage" aria-hidden="true">
          <div className="pulse pulse-one" /><div className="pulse pulse-two" />
          <div className="tea-card"><img src="/tea.webp" alt="Hand-drawn bubble tea character" /></div>
          <div className="live-pill" role="status" aria-live="polite">
            <span className="scan-main"><i />{analysis ? `${analysis.sources.length} SOURCES CHECKED` : "READY TO SCAN"}</span>
            <small>{analysis ? `${newsSources.length} news · ${research.length} papers` : "Google News · OpenAlex · Gemini"}</small>
          </div>
        </div>
      </section>

      <section className="research-panel" aria-label="Research controls">
        <div className="panel-title"><span className="spark">✦</span><div><strong>Start a market scan</strong><small>Choose your research window and competitors.</small></div></div>
        <label><span>FROM</span><input type="date" value={fromDate} max={today} onChange={(event) => { setFromDate(event.target.value); setDateError(event.target.value > today ? `Future dates are unavailable. Choose ${today} or earlier.` : ""); }} /></label>
        <label><span>TO</span><input type="date" value={toDate} max={today} onChange={(event) => { setToDate(event.target.value); setDateError(event.target.value > today ? `Future dates are unavailable. Choose ${today} or earlier.` : ""); }} /></label>
        <div className="brand-picker">
          <span>COMPETITORS · {selectedLabel.toUpperCase()}</span>
          <div>
            <button className={selected.length === competitors.length ? "selected" : ""} onClick={toggleAll}>All</button>
            {competitors.map((brand) => <button key={brand} className={selected.includes(brand) ? "selected" : ""} onClick={() => toggleBrand(brand)}>{brand}{selected.includes(brand) && <b>×</b>}</button>)}
          </div>
        </div>
        <button className="analyze-button" onClick={runAnalysis} disabled={isAnalyzing || selected.length === 0}>
          <span>{isAnalyzing ? "◌" : "✦"}</span>{isAnalyzing ? "Analyzing…" : "Analyze market"}
        </button>
        {dateError && <div className="date-error" role="alert"><b>!</b> {dateError}</div>}
      </section>

      <section className="method-strip" aria-label="How Tea Signal works">
        <div><b>01</b><span><strong>COLLECT · CODE</strong>Google News RSS + OpenAlex, filtered to your dates</span></div>
        <i>→</i><div><b>02</b><span><strong>3 AGENTS</strong>Triage noise · analyze threats · assign actions</span></div>
        <i>→</i><div><b>03</b><span><strong>VERIFY · CODE</strong>Missing citation or fake brand? Dropped into Audit</span></div>
      </section>

      <div className="content-shell">
        <section className="summary-section" id="digest">
          <div className="section-heading"><div><span className="kicker">TODAY’S BRIEF</span><h2>The market, decoded.</h2></div><div className="status"><i /> {lastRun ?? "Awaiting first scan"}</div></div>
          {analysis?.aiError ? (
            <div className={`ai-alert ${analysis.aiError.kind}`} role="alert">
              <span className="ai-alert-icon" aria-hidden="true">!</span>
              <div className="ai-alert-copy">
                <strong>{aiErrorTitle(analysis.aiError.kind)}</strong>
                <p>{analysis.aiError.message}</p>
                <small>
                  {analysis.aiError.kind === "no-key"
                    ? "The evidence-only brief is still usable."
                    : "Sources below are unaffected. No AI claims were generated for this run."}
                </small>
              </div>
            </div>
          ) : analysis?.note ? (
            <div className="note-banner" role="status"><b>Note</b> {analysis.note}</div>
          ) : null}
          <div className="metric-grid">
            <article><small>SIGNALS FOUND</small><strong>{analysis ? analysis.signals.length : "—"}</strong><span>{analysis ? `${analysis.sources.length} collected sources` : "Run a scan to populate"}</span><b>↗</b></article>
            <article><small>ACTIVE BRANDS</small><strong>{analysis ? String(brandCount).padStart(2, "0") : "—"}</strong><span>{analysis ? `${selected.length} competitors selected` : "Select competitors to track"}</span><b>◎</b></article>
            <article className="urgent"><small>ACTIONS FOUND</small><strong>{analysis ? analysis.recommendations.length : "—"}</strong><span>{analysis ? (analysis.mode === "gemini-3-agent" ? "Generated and citation-checked" : analysis.aiError ? aiErrorTitle(analysis.aiError.kind) : "Evidence-only mode") : "Each action cites evidence"}</span><b>!</b></article>
          </div>
          <article className="executive-card">
            <div className="exec-top"><span>EXECUTIVE READ</span><span className="confidence">{analysis ? (analysis.mode === "gemini-3-agent" ? "AI + code verified" : analysis.aiError ? aiErrorTitle(analysis.aiError.kind) : "Evidence-only mode") : "Awaiting scan"}</span></div>
            <h3>{analysis?.executiveHeadline ?? <>Three agents. <em>One evidence trail.</em></>}</h3>
            <p>{analysis?.summary ?? "Pick a past date window and run a scan. The collectors pull date-matched Thai and global cold-drink coverage plus research papers, then the agents summarize what changed and what your shop should test next. Nothing is shown as a finding until it cites a collected source."}</p>
            <div className="opportunity"><span>↗</span><div><small>{analysis ? "RECOMMENDED FIRST TEST" : "HOW IT WORKS"}</small><strong>{analysis?.opportunity ?? "Code collects and verifies. Agents triage, score threats, and propose owner-assigned experiments. Unknown brands and uncited claims are rejected before they reach this page."}</strong></div></div>
            <div className="exec-foot"><span>{analysis ? `Based on ${analysis.sources.length} collected sources · every claim citation-checked` : "No AI claims are shown before a scan"}</span><a href="#sources">View sources →</a></div>
          </article>
        </section>

        <section className="signal-section" id="sources">
          <div className="section-heading compact">
            <div><span className="kicker">{analysis ? "VERIFIED SIGNALS" : "EXAMPLE SIGNALS"}</span><h2>What competitors are doing</h2></div>
            {!analysis && <span className="sample-badge">SAMPLE · run a scan to replace</span>}
          </div>
          {analysis && !analysis.signals.length ? (
            <div className="signal-empty">
              <strong>No signal passed verification.</strong>
              <p>Sources were collected, but no item was both on-topic and safely attributable. Try a wider window or another competitor set.</p>
            </div>
          ) : (
          <div className="signal-list" id="sources-list">
            {signalsToShow.map((signal, index) => {
              return (
                <article key={signal.id ?? `${signal.brand}-${index}`}>
                  <div className={`brand-badge ${["red", "gold", "green"][index % 3]}`}>{initials(signal.brand)}</div>
                  <div className="signal-main">
                    <div className="signal-meta"><span>{signal.brand}</span><b>{signal.type}</b><time>{signal.publishedAt ? formatDate(signal.publishedAt) : "Example"}</time></div>
                    <h3>{signal.title}</h3>
                    <p>{signal.detail}</p>
                    <a href={signal.sourceUrl} target="_blank" rel="noreferrer">↗ {signal.source}</a>
                  </div>
                  <div className={`impact ${impactClass(signal)}`}><span>{signal.threat == null ? "—" : `${signal.threat}/5`}</span><small>{"THREAT"}</small></div>
                  <a className="source-arrow" href={signal.sourceUrl} target="_blank" rel="noreferrer" aria-label={`Open ${signal.brand} sources`}>↗</a>
                </article>
              );
            })}
          </div>
          )}
        </section>

        <section className="research-section" id="research">
          <div className="section-heading compact">
            <div><span className="kicker">RESEARCH & REPORTS</span><h2>What the evidence says</h2></div>
            {analysis && <span className="sample-badge">{research.length} papers · OpenAlex</span>}
          </div>
          {research.length ? (
            <div className="research-grid">
              {research.map((paper) => (
                <article className="research-card" key={paper.id}>
                  <div className="research-meta"><span>{paper.inWindow === false ? "BACKGROUND · " : "IN WINDOW · "}{paper.id}</span><time>{formatDate(paper.publishedAt)}</time></div>
                  <h3><a href={paper.url} target="_blank" rel="noreferrer">{paper.title}</a></h3>
                  <p>{paper.publisher}</p>
                  <a className="research-link" href={paper.url} target="_blank" rel="noreferrer">Open paper ↗</a>
                </article>
              ))}
            </div>
          ) : (
            <div className="research-empty">
              <strong>{analysis ? "No matching papers in this window." : "Papers appear after a scan."}</strong>
              <p>{analysis ? "OpenAlex returned no date-matched beverage or consumer research for these dates. Try a wider window." : "OpenAlex is free and needs no key. Papers are matched to the same date window as the news."}</p>
            </div>
          )}
        </section>

        <section className="audit-section" id="audit">
          <div><span className="kicker">CODE VERIFICATION</span><h2>Audit: what reached the brief</h2><p>Every claim is checked against the collected source IDs before it appears in the digest. Unknown brands are rejected too.</p></div>
          <div className="audit-stats">
            <span><b>{analysis ? analysis.audit.passed : "—"}</b><small>{analysis ? "items verified" : "awaiting scan"}</small></span>
            <span><b>{analysis ? analysis.audit.duplicatesRemoved : "—"}</b><small>duplicates removed</small></span>
            <span><b>{analysis ? analysis.audit.dropped : "—"}</b><small>uncited claims dropped</small></span>
            <span className={`audit-ok ${analysis && analysis.audit.collectionErrors.length ? "warn" : ""}`}>
              {analysis
                ? analysis.audit.collectionErrors.length
                  ? `! ${analysis.audit.collectionErrors.length} collector warning(s)`
                  : "✓ Citation integrity passed"
                : "Run a scan to verify claims"}
            </span>
          </div>
        </section>

        <section className="recommendations">
          <div className="recommend-head">
            <div>
              <span className="kicker light">{analysis ? (hasActions ? "OWNER-ASSIGNED ACTIONS" : "NO VERIFIED ACTIONS") : "EXAMPLE PLAYBOOKS"}</span>
              <h2>From signal to action.</h2>
              <p>{analysis ? (hasActions ? "Each action cites collected evidence and names an owner, a timeline, and a success metric." : "The scan produced evidence, but no recommendation passed citation and brand checks. Nothing was invented to fill the gap.") : "These are examples of the output format. Run a scan to generate actions from live evidence."}</p>
            </div>
            <span className="ai-badge">{analysis ? (hasActions ? "✓ Citation checked" : "Evidence only") : "Sample only"}</span>
          </div>
          <div className={`recommend-grid${analysis && !hasActions ? " single" : ""}`}>
            {analysis ? (
              hasActions ? (
                analysis.recommendations.map((item, index) => (
                  <article key={`${item.title}-${index}`}>
                    <div className="number">{String(index + 1).padStart(2, "0")}</div>
                    <span className="rec-label">AI + CODE VERIFIED</span>
                    <h3>{item.title}</h3>
                    <p>{item.why}</p>
                    <div className="rec-meta"><span><small>OWNER</small>{item.owner || "Unassigned"}</span><span><small>TIMELINE</small>{item.timeline || "Next sprint"}</span></div>
                    <button onClick={() => setActiveAction(detailFromRecommendation(item, analysis.sources))}>View action details <span>→</span></button>
                  </article>
                ))
              ) : (
                <div className="rec-empty">
                  <strong>No action cleared verification.</strong>
                  <p>Run the scan again, or widen the date window. The audit trail below still lists every source that was collected.</p>
                </div>
              )
            ) : (
              exampleActions.map((item) => (
                <article key={item.n}>
                  <div className="number">{item.n}</div>
                  <span className="rec-label">{item.label}</span>
                  <h3>{item.title}</h3>
                  <p>{item.intro}</p>
                  <div className="rec-meta"><span><small>OWNER</small>{item.owner}</span><span><small>TIMELINE</small>{item.timeline}</span></div>
                  <button onClick={() => setActiveAction(detailFromExample(item))}>View action details <span>→</span></button>
                </article>
              ))
            )}
          </div>
        </section>
      </div>

      <footer>
        <div className="footer-inner">
          <div className="footer-brand"><span className="mini-mark"><img src="/tea.webp" alt="" /></span><span><strong>TEA SIGNAL</strong><small>Evidence before action.</small></span></div>
          <div className="footer-context"><span>PROTOTYPE</span><p>Competitor intelligence · Transparent, source-backed decisions.</p><a href="#research">Methodology</a></div>
        </div>
      </footer>

      {activeAction && (
        <div className="action-overlay" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setActiveAction(null); }}>
          <section className="action-modal" role="dialog" aria-modal="true" aria-labelledby="action-title">
            <button className="modal-close" onClick={() => setActiveAction(null)} aria-label="Close action details">×</button>
            <div className="modal-top"><span>{activeAction.label}</span><span>{activeAction.timeline}</span></div>
            <h2 id="action-title">{activeAction.title}</h2>
            <p className="modal-intro">{activeAction.intro}</p>
            <div className="action-facts">
              <div><small>OWNER</small><strong>{activeAction.owner}</strong></div>
              <div><small>TIMELINE</small><strong>{activeAction.timeline}</strong></div>
              <div><small>SUCCESS METRIC</small><strong>{activeAction.metric}</strong></div>
            </div>
            <div className="modal-grid">
              {activeAction.persona ? (
                <article className="persona-card">
                  <span className="persona-label">TARGET USER PERSONA</span>
                  <div className="persona-avatar">{activeAction.persona.name.charAt(0)}</div>
                  <h3>{activeAction.persona.name}</h3>
                  <small>{activeAction.persona.meta}</small>
                  <p>{activeAction.persona.need}</p>
                  <ul>{activeAction.persona.behaviors.map((item) => <li key={item}>{item}</li>)}</ul>
                </article>
              ) : (
                <article className="experiment-card">
                  <span>SIGNALS BEHIND THIS ACTION</span>
                  {activeAction.references?.length ? (
                    <div className="reference-links">
                      {activeAction.references.map((reference) => (
                        <a key={reference.url} href={reference.url} target="_blank" rel="noreferrer">↗ {reference.label}</a>
                      ))}
                    </div>
                  ) : (
                    <p className="plan-goal">The cited sources are listed in the audit trail below.</p>
                  )}
                  {activeAction.risk && <div className="risk"><small>RISK TO WATCH</small><p>{activeAction.risk}</p></div>}
                </article>
              )}
              <article className="experiment-card">
                {activeAction.goal && <p className="plan-goal"><b>Goal:</b> {activeAction.goal}</p>}
                {activeAction.steps?.length ? (
                  <>
                    <span>HOW TO RUN IT</span>
                    <ol>{activeAction.steps.map((step) => <li key={step}>{step}</li>)}</ol>
                  </>
                ) : (
                  <p className="plan-goal">The model did not return step-by-step instructions for this action. Ask for a rerun with a wider window.</p>
                )}
                {activeAction.schedule?.length ? (
                  <>
                    <span>LAUNCH SCHEDULE</span>
                    <div className="schedule-list">{activeAction.schedule.map((row) => <div key={row.period}><b>{row.period}</b><p>{row.task}</p></div>)}</div>
                  </>
                ) : null}
                {activeAction.persona && activeAction.risk && <div className="risk"><small>RISK TO WATCH</small><p>{activeAction.risk}</p></div>}
                <div className="reference-links">
                  {activeAction.persona && activeAction.references?.map((reference) => (
                    <a key={reference.url} href={reference.url} target="_blank" rel="noreferrer">↗ {reference.label}</a>
                  ))}
                  {activeAction.evidence && <a href="#sources" onClick={() => setActiveAction(null)}>↗ Evidence: {activeAction.evidence}</a>}
                </div>
              </article>
            </div>
            <div className="modal-foot"><span>Human approval required before launch</span><button onClick={() => setActiveAction(null)}>Done</button></div>
          </section>
        </div>
      )}
    </main>
  );
}
