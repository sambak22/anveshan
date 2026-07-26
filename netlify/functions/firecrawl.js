// ANVESHAN Firecrawl Integration — supplementary live web crawler
// Uses Firecrawl (https://firecrawl.dev) /search and /scrape APIs to pull
// content from sources that do not expose RSS feeds, scoped strictly to
// SIGINT and Science & Technology domain keywords as configured in the
// ANVESHAN AI Analyst tabs (see App.jsx SIGINT_KW / SCITECH_KW).
//
// Requires env var FIRECRAWL_API_KEY (Netlify → Environment Variables).

const FIRECRAWL_BASE = "https://api.firecrawl.dev/v1";

// Keyword sets mirrored from App.jsx — keep in sync when domain scope changes
const SIGINT_QUERIES = [
  "Janes defence electronics communications",
  "Defense News electronic warfare radar communications",
  "Breaking Defense c4isr secure communications",
  "Shephard Media military networking satcom sdr",
  "Army Recognition radar ew rf technologies",
  "Naval News secure naval communications sensors",
  "DefenseScoop military networking c5isr",
  "Military Aerospace Electronics radar satcom eo sensors",
  "defence ministry secure communications official",
  "conference proceedings software defined radio military",
];

const SCITECH_QUERIES = [
  "Janes military science emerging technology",
  "Defense News AI robotics autonomous systems defence",
  "Breaking Defense quantum hypersonic directed energy",
  "Shephard Media future soldier digital engineering",
  "Army Recognition military AI ISR uncrewed systems",
  "Naval News advanced naval defence technologies",
  "DefenseScoop cyber security edge computing military",
  "Military Aerospace Electronics semiconductors hpc military",
  "scientific journal quantum military space systems",
  "international defence conference advanced materials defence",
];

async function firecrawlSearch(query, limit = 6) {
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 15000);
    const r = await fetch(`${FIRECRAWL_BASE}/search`, {
      method: "POST",
      signal: ctrl.signal,
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${process.env.FIRECRAWL_API_KEY}`,
      },
      body: JSON.stringify({
        query,
        limit,
        scrapeOptions: { formats: ["markdown"] },
      }),
    });
    clearTimeout(timer);
    if (!r.ok) return [];
    const data = await r.json().catch(() => ({}));
    const results = data?.data || [];
    return results.map(item => ({
      headline: item.title || item.metadata?.title || "Untitled",
      link:     item.url || item.metadata?.sourceURL || "",
      summary:  (item.description || item.markdown || item.extract || "").slice(0, 300),
      source:   (() => { try { return new URL(item.url).hostname.replace("www.", ""); } catch(e){ return "Firecrawl Source"; } })(),
      pubDate:  item.metadata?.publishedTime || new Date().toISOString(),
      firecrawl:true,
      sourceType:"firecrawl-markdown-json"
    }));
  } catch (e) { return []; }
}

const HIGH_KW = ["breach","attack","intercept","exploit","compromise","zero-day","classified leak"];

function score(title, desc) {
  const t = (title + " " + desc).toLowerCase();
  let s = 35;
  for (const k of HIGH_KW) if (t.includes(k)) s += 20;
  return Math.min(s, 100);
}

function toIntelItem(raw, domain) {
  const s = score(raw.headline, raw.summary);
  return {
    headline:  raw.headline,
    source:    raw.source,
    link:      raw.link,
    summary:   raw.summary,
    pubDate:   raw.pubDate,
    category:  domain === "sigint" ? "SIGINT" : "S&T",
    threat:    Math.max(31, s),
    level:     s >= 60 ? "RED" : s >= 35 ? "ORANGE" : "YELLOW",
    sentiment: s >= 60 ? "Alarming" : "Factual",
    live:      true,
    firecrawl: true,
    sourceType: raw.sourceType || "firecrawl-markdown-json",
    crawledAt: new Date().toISOString(),
  };
}

async function crawlDomain(queries, domain) {
  const settled = await Promise.allSettled(queries.map(q => firecrawlSearch(q)));
  const all = [];
  for (const r of settled) if (r.status === "fulfilled") all.push(...r.value);
  const seen = new Set();
  return all
    .filter(i => i.headline && i.headline.length > 8)
    .map(i => toIntelItem(i, domain))
    .filter(i => { const k = i.headline.slice(0,40).toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true; })
    .sort((a, b) => b.threat - a.threat)
    .slice(0, 30);
}

exports.handler = async (event) => {
  const h = { "Access-Control-Allow-Origin": "*", "Content-Type": "application/json", "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0", "Pragma": "no-cache" };
  try {
    if (!process.env.FIRECRAWL_API_KEY) {
      return { statusCode: 200, headers: h, body: JSON.stringify({ sigint: [], scitech: [], note: "FIRECRAWL_API_KEY not configured — Firecrawl supplementary crawl skipped.", crawledAt: new Date().toISOString() }) };
    }
    const [sigint, scitech] = await Promise.all([
      crawlDomain(SIGINT_QUERIES, "sigint"),
      crawlDomain(SCITECH_QUERIES, "scitech"),
    ]);
    console.log(`Firecrawl: ${sigint.length} SIGINT, ${scitech.length} S&T`);
    return { statusCode: 200, headers: h, body: JSON.stringify({ sigint, scitech, crawledAt: new Date().toISOString() }) };
  } catch (e) {
    return { statusCode: 500, headers: h, body: JSON.stringify({ error: e.message }) };
  }
};
