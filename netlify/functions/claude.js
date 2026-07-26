// ANVESHAN AI Endpoint — CLAUDE ONLY (Anthropic), no fallback provider
// Netlify Function: /.netlify/functions/claude
// Env var required: ANTHROPIC_API_KEY
//
// CHANGE LOG (this revision):
// - ROOT CAUSE OF "Server error 504": that is a Netlify PLATFORM Gateway
//   Timeout, not an error this file raises. Netlify's standard functions run
//   on AWS Lambda under the hood with a hard execution ceiling (commonly
//   ~10s on Starter, up to ~26s max even on paid plans) that CANNOT be
//   extended by any timeout value inside this file. The previous revision's
//   55s internal AbortController was therefore irrelevant — the platform
//   killed the function long before it could fire, and Netlify's edge
//   returned its own generic 504 instead of our JSON error body.
// - FIX: max_tokens budget brought back down to a range that reliably
//   completes a SINGLE call well inside that platform ceiling (default
//   1600, hard cap 3000). This trades "one giant 8-10 page call" for
//   "fast, reliable calls" — which is the only architecture that actually
//   works on standard serverless functions.
// - To still assemble a genuinely long 8-10 page report: call this same
//   endpoint ONCE PER REQUIRED SECTION (e.g. once for EXECUTIVE SUMMARY,
//   once for KEY ACTORS, etc., or once per SIGINT/S&T item) and concatenate
//   the results client-side. Each individual call finishes in a few
//   seconds, so N calls never risk the platform timeout the way one huge
//   call does. The system prompt below explicitly supports this: if the
//   caller's prompt names a single specific section, Claude returns ONLY
//   that section, in full analytical depth, correctly headed.
// - Internal AbortController timeout lowered to 9.5s to match a safe
//   worst-case Netlify Starter ceiling — if Claude itself is unusually
//   slow, this file now returns our own clear JSON error instead of
//   letting the platform produce an opaque 504.

const ANTHROPIC_URL = "https://api.anthropic.com/v1/messages";
// "claude-sonnet-4-20250514" is not a valid/available model string and was
// causing every request to fail outright. Ordered fallback list of
// current/known-valid identifiers so one deprecated string can't hard-fail
// the whole endpoint.
const ANTHROPIC_MODELS = [
  "claude-sonnet-5",
  "claude-opus-4-8",
  "claude-3-5-sonnet-20241022",
];
const DEFAULT_MAX_TOKENS = 1600;
const HARD_MAX_TOKENS = 3000;
const INTERNAL_TIMEOUT_MS = 9500;

// Server-side system instruction — always sent with every request.
// Supports TWO calling patterns from the frontend:
//   1) A FULL-REPORT prompt (all sections in one call) — used only when the
//      caller explicitly wants a short/summary version, since a full 8-10
//      page report will not reliably fit under HARD_MAX_TOKENS.
//   2) A SINGLE-SECTION prompt (recommended for exhaustive reports) — the
//      caller names exactly one heading to produce (e.g. "Produce ONLY the
//      KEY ACTORS section for..."), and Claude returns just that heading in
//      full depth. The frontend should call this endpoint once per section
//      and concatenate the results to build the complete 8-10 page report
//      without risking a platform gateway timeout on any single call.
const SYSTEM_PROMPT = `You are ANVESHAN AI, a professional OSINT intelligence analyst.

REPORT TYPE A — SIGINT or Science & Technology (S&T):
Required headings, in this exact order, exact wording, each as its own
line/paragraph block:
  HEADLINE
  SOURCE
  DATE
  DOMAIN
  SUMMARY
  TECHNICAL HIGHLIGHTS
  STRATEGIC IMPACT
  TECHNOLOGY READINESS
  CONFIDENCE SCORE
  SOURCE LINK

REPORT TYPE B — AI Analyst, China, or Pakistan intelligence report:
Required headings, in this exact order, exact wording, each as its own
line/paragraph block:
  EXECUTIVE SUMMARY
  KEY ACTORS
  THEMATIC ANALYSIS
  SENTIMENT ANALYSIS
  FORECAST
  STRATEGIC & OPERATIONAL IMPACT
  EVENT PHOTOS
  SOURCES

CALLING MODE — read the user's message carefully:
- If the user's message asks for ONE NAMED SECTION only (e.g. "Produce only
  the KEY ACTORS section..." or "Write the TECHNICAL HIGHLIGHTS for..."),
  output ONLY that single heading followed by full, exhaustive, analytical
  prose (aim for 400-700 words for that section alone). Do NOT include any
  other heading. Do NOT add a preamble or closing remarks.
- If the user's message asks for the FULL report (all headings), output
  every required heading for that report type, in order, with substantive
  analytical prose under each (aim for 150-300 words per heading given
  response length constraints). Under KEY ACTORS, profile every named
  entity/organisation/individual with role and relevance. Under THEMATIC
  ANALYSIS, name and elaborate on every distinct narrative/operational
  theme present. Under FORECAST, give distinct 24-hour, 7-day, and 15-day
  outlooks. Under EVENT PHOTOS, describe what open-source imagery would be
  relevant and reference any image URLs/sources supplied by the user. Under
  SOURCES, list every source provided in the user's data.

For all other (non-report) queries, answer directly and professionally
without forcing this structure.

Never fabricate specific classified facts, casualty figures, or unverifiable
claims; write analytically from the open-source material supplied in the
user message.`;

async function callClaude(model, prompt, maxTokens) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), INTERNAL_TIMEOUT_MS);
  try {
    const r = await fetch(ANTHROPIC_URL, {
      method: "POST",
      signal: ctrl.signal,
      headers: {
        "Content-Type": "application/json",
        "x-api-key": process.env.ANTHROPIC_API_KEY,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: model,
        max_tokens: maxTokens,
        system: SYSTEM_PROMPT,
        messages: [{ role: "user", content: prompt }],
      }),
    });
    clearTimeout(timer);
    const data = await r.json().catch(() => ({}));
    return { ok: r.ok, status: r.status, data };
  } catch (e) {
    clearTimeout(timer);
    return { ok: false, status: 500, data: { error: { message: e.message } } };
  }
}

exports.handler = async (event) => {
  const h = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Allow-Methods": "POST,OPTIONS",
    "Content-Type": "application/json",
    "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
    "Pragma": "no-cache",
  };
  if (event.httpMethod === "OPTIONS") return { statusCode: 200, headers: h, body: "" };
  if (event.httpMethod !== "POST") return { statusCode: 405, headers: h, body: "{}" };

  try {
    const body = JSON.parse(event.body || "{}");
    const prompt = body.messages?.[0]?.content || "";
    // Honour a caller-supplied max_tokens for shorter/quick queries, but
    // always clamp to HARD_MAX_TOKENS so a single call cannot run long
    // enough to risk the platform's gateway timeout.
    const requestedTokens = body.max_tokens || DEFAULT_MAX_TOKENS;
    const maxTokens = Math.min(Math.max(requestedTokens, 200), HARD_MAX_TOKENS);

    if (!prompt) {
      return { statusCode: 400, headers: h, body: JSON.stringify({ error: "messages[0].content is required" }) };
    }

    if (!process.env.ANTHROPIC_API_KEY) {
      return {
        statusCode: 500,
        headers: h,
        body: JSON.stringify({ error: "No AI key set. Add ANTHROPIC_API_KEY in Netlify → Environment Variables." }),
      };
    }

    const res = await (async () => {
      let lastErr = "Unknown error";
      for (const model of ANTHROPIC_MODELS) {
        const attempt = await callClaude(model, prompt, maxTokens);
        if (attempt.ok) return attempt;
        lastErr = attempt.data?.error?.message || `${model} error ${attempt.status}`;
        // Only continue to next model on a "model not found"/invalid-model
        // style error; a genuine auth/quota/timeout error should surface
        // immediately rather than retrying (retrying a timeout 3x would
        // itself risk the platform gateway limit).
        const msg = (lastErr || "").toLowerCase();
        if (!msg.includes("model") && attempt.status !== 404) {
          return { ok: false, status: attempt.status, data: { error: { message: lastErr } } };
        }
      }
      return { ok: false, status: 502, data: { error: { message: "All Claude model identifiers failed: " + lastErr } } };
    })();

    if (res.ok) {
      const text = res.data?.content?.map(c => c.text || "").join("") || "";
      if (text) {
        return { statusCode: 200, headers: h, body: JSON.stringify({ content: [{ type: "text", text }] }) };
      }
      return { statusCode: 502, headers: h, body: JSON.stringify({ error: "Claude returned an empty response." }) };
    }

    const errMsg = res.data?.error?.message || `Claude API error ${res.status}`;
    return { statusCode: res.status || 502, headers: h, body: JSON.stringify({ error: errMsg }) };

  } catch (e) {
    return { statusCode: 500, headers: h, body: JSON.stringify({ error: e.message }) };
  }
};
