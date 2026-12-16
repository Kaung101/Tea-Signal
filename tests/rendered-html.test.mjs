import assert from "node:assert/strict";
import test from "node:test";

async function loadWorker() {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);
  return worker;
}

const assets = {
  ASSETS: {
    fetch: async () => new Response("Not found", { status: 404 }),
  },
};

const context = {
  waitUntil() {},
  passThroughOnException() {},
};

async function get(path) {
  const worker = await loadWorker();
  return worker.fetch(
    new Request(`http://localhost${path}`, { headers: { accept: "text/html" } }),
    assets,
    context,
  );
}

async function post(path, body) {
  const worker = await loadWorker();
  return worker.fetch(
    new Request(`http://localhost${path}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    }),
    assets,
    context,
  );
}

test("home renders the radar shell", async () => {
  const response = await get("/");
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);

  const html = await response.text();
  assert.doesNotMatch(html, /snowtee/i);
  assert.match(html, /tea\.webp/);
  assert.match(html, /<title>Tea Signal/i);
  assert.match(html, /Know the market/);
  assert.match(html, /Analyze market/);
  assert.match(html, /Research &amp; reports|Research & reports/i);
  assert.match(html, /Awaiting first scan/);
  assert.doesNotMatch(html, /Your site is taking shape|react-loading-skeleton/i);
});

test("analyze rejects future dates", async () => {
  const response = await post("/api/analyze", {
    from: "2099-01-01",
    to: "2099-01-02",
    brands: ["Mixue"],
  });
  assert.equal(response.status, 400);
  const payload = await response.json();
  assert.match(payload.error, /Future dates are unavailable/);
});

test("analyze rejects reversed windows", async () => {
  const response = await post("/api/analyze", {
    from: "2026-02-02",
    to: "2026-02-01",
    brands: ["Mixue"],
  });
  assert.equal(response.status, 400);
  const payload = await response.json();
  assert.match(payload.error, /start date must be before or equal/);
});

test("analyze rejects an empty competitor list", async () => {
  const response = await post("/api/analyze", {
    from: "2026-02-01",
    to: "2026-02-02",
    brands: [],
  });
  assert.equal(response.status, 400);
  const payload = await response.json();
  assert.match(payload.error, /Select at least one competitor/);
});

test("quota exhaustion returns a careful evidence-only brief", async () => {
  const originalFetch = globalThis.fetch;
  const originalKey = process.env.GEMINI_API_KEY;
  process.env.GEMINI_API_KEY = "test-key-do-not-leak";

  const now = new Date();
  const to = now.toISOString().slice(0, 10);
  const from = new Date(now.getTime() - 2 * 86_400_000).toISOString().slice(0, 10);
  const rss = `<?xml version="1.0"?><rss><channel><item>
    <title>Mixue opens a new Thailand store</title>
    <link>https://example.com/mixue-store</link>
    <pubDate>${now.toUTCString()}</pubDate>
    <source url="https://example.com">Example News</source>
  </item></channel></rss>`;

  globalThis.fetch = async (input) => {
    const url = String(input);
    if (url.includes("generativelanguage.googleapis.com")) {
      return new Response(
        JSON.stringify({
          error: {
            code: 429,
            message: "You exceeded your current quota.",
            status: "RESOURCE_EXHAUSTED",
          },
        }),
        { status: 429, headers: { "content-type": "application/json" } },
      );
    }
    if (url.includes("news.google.com")) return new Response(rss, { status: 200 });
    if (url.includes("api.openalex.org")) {
      return new Response(JSON.stringify({ results: [] }), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    }
    return new Response("not found", { status: 404 });
  };

  try {
    const response = await post("/api/analyze", { from, to, brands: ["Mixue"] });
    assert.equal(response.status, 200);
    const payload = await response.json();
    assert.equal(payload.aiError.kind, "quota");
    assert.match(payload.mode, /^evidence-only-quota$/);
    assert.match(payload.aiError.message, /usage limit/i);
    assert.ok(payload.sources.length >= 1);
    assert.ok(payload.signals.length >= 1);
    assert.equal(payload.recommendations.length, 0);
    assert.equal(payload.audit.collectionErrors.length, 0);

    const serialized = JSON.stringify(payload);
    assert.doesNotMatch(serialized, /RESOURCE_EXHAUSTED|test-key-do-not-leak|generativelanguage/i);
  } finally {
    globalThis.fetch = originalFetch;
    if (originalKey === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = originalKey;
  }
});
