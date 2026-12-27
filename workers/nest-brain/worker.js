// Internship Nest's "brain": AI calls, the pitch cache and reply learning.
// Called only by the site's own server (src/lib/brain.ts), never by a browser.
// Bindings: AI (Workers AI), DB (D1), TOKEN_SHA256 (hash of the shared token).
const MODEL = "@cf/google/gemma-4-26b-a4b-it";
// Workers AI gives 10,000 free neurons a day. Stopping at 8,000 means this can never be billed,
// even if the Cloudflare account is ever moved to a paid plan.
const DAILY_NEURONS = 8000;
const LIMITS = { pitch: 60, followup: 30, interview: 80 };
const CACHE_MS = 30 * 864e5;
const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });
const today = () => new Date().toISOString().slice(0, 10);
const isStr = (v, max) => typeof v === "string" && v.length > 0 && v.length <= max;

async function sha256(text) {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function ai(env, b) {
  if (!LIMITS[b.task] || !isStr(b.who, 64) || !Array.isArray(b.messages)) return json({ error: "bad_request" }, 400);
  const day = today();
  const used = await env.DB.prepare("SELECT neurons FROM usage WHERE day = ?1").bind(day).first("neurons");
  if ((used ?? 0) >= DAILY_NEURONS) return json({ error: "daily_limit" }, 429);
  const n = await env.DB.prepare("INSERT INTO quota (day, who, task, n) VALUES (?1, ?2, ?3, 1) ON CONFLICT (day, who, task) DO UPDATE SET n = n + 1 RETURNING n").bind(day, b.who, b.task).first("n");
  if (n > LIMITS[b.task]) return json({ error: "your_limit" }, 429);
  const out = await env.AI.run(MODEL, {
    messages: b.messages,
    max_completion_tokens: Math.min(Number(b.maxTokens) || 700, 1200),
    temperature: 0.4,
    chat_template_kwargs: { enable_thinking: false },
    ...(b.schema ? { response_format: { type: "json_schema", json_schema: { name: "answer", schema: b.schema } } } : {}),
  });
  const u = out.usage || {};
  const neurons = u.neurons ?? ((u.prompt_tokens || 3000) * 0.1 + (u.completion_tokens || 700) * 0.3) / 11;
  await env.DB.batch([
    env.DB.prepare("INSERT INTO usage (day, neurons, calls) VALUES (?1, ?2, 1) ON CONFLICT (day) DO UPDATE SET neurons = neurons + ?2, calls = calls + 1").bind(day, neurons),
    env.DB.prepare("DELETE FROM quota WHERE day < ?1").bind(day),
  ]);
  return json({ text: out.choices?.[0]?.message?.content ?? out.response ?? "", neurons });
}

const routes = {
  "/ai": ai,
  // Counts one use of something capped per person per day (sending email).
  async "/count"(env, b) {
    if (!isStr(b.who, 64) || !isStr(b.task, 20) || !(b.max > 0)) return json({ error: "bad_request" }, 400);
    const n = await env.DB.prepare("INSERT INTO quota (day, who, task, n) VALUES (?1, ?2, ?3, 1) ON CONFLICT (day, who, task) DO UPDATE SET n = n + 1 RETURNING n").bind(today(), b.who, b.task).first("n");
    return n > b.max ? json({ error: "your_limit" }, 429) : json({ ok: true });
  },
  async "/cache/get"(env, b) {
    const v = await env.DB.prepare("SELECT v FROM cache WHERE k = ?1 AND at > ?2").bind(String(b.key), Date.now() - CACHE_MS).first("v");
    return json({ value: v ? JSON.parse(v) : null });
  },
  async "/cache/put"(env, b) {
    if (!isStr(b.key, 100) || !b.value) return json({ error: "bad_request" }, 400);
    await env.DB.batch([
      env.DB.prepare("INSERT OR REPLACE INTO cache (k, v, at) VALUES (?1, ?2, ?3)").bind(b.key, JSON.stringify(b.value), Date.now()),
      env.DB.prepare("DELETE FROM cache WHERE at < ?1").bind(Date.now() - CACHE_MS),
    ]);
    return json({ ok: true });
  },
  // One report per student per business. A null result withdraws it.
  async "/outcome"(env, b) {
    if (!isStr(b.biz, 60) || !isStr(b.who, 64) || !isStr(b.tag, 60)) return json({ error: "bad_request" }, 400);
    if (b.result === null) await env.DB.prepare("DELETE FROM outcomes WHERE biz = ?1 AND who = ?2").bind(b.biz, b.who).run();
    else if (["yes", "no", "none"].includes(b.result)) await env.DB.prepare("INSERT OR REPLACE INTO outcomes (biz, who, tag, result, at) VALUES (?1, ?2, ?3, ?4, ?5)").bind(b.biz, b.who, b.tag, b.result, Date.now()).run();
    else return json({ error: "bad_request" }, 400);
    return json({ ok: true });
  },
  async "/forget"(env, b) {
    if (!isStr(b.who, 64)) return json({ error: "bad_request" }, 400);
    await env.DB.prepare("DELETE FROM outcomes WHERE who = ?1").bind(b.who).run();
    return json({ ok: true });
  },
  async "/learned"(env, b) {
    const ids = JSON.stringify((Array.isArray(b.biz) ? b.biz : []).slice(0, 700));
    const cols = "SUM(result = 'yes') AS yes, COUNT(*) AS total";
    const [tags, biz] = await env.DB.batch([
      env.DB.prepare("SELECT tag AS id, " + cols + " FROM outcomes GROUP BY tag"),
      env.DB.prepare("SELECT biz AS id, " + cols + " FROM outcomes WHERE biz IN (SELECT value FROM json_each(?1)) GROUP BY biz").bind(ids),
    ]);
    const map = (r) => Object.fromEntries(r.results.map((x) => [x.id, { yes: x.yes, total: x.total }]));
    return json({ tags: map(tags), biz: map(biz) });
  },
};

export default {
  async fetch(req, env) {
    const token = (req.headers.get("authorization") || "").replace(/^Bearer /, "");
    if ((await sha256(token)) !== env.TOKEN_SHA256) return json({ error: "unauthorized" }, 401);
    const route = routes[new URL(req.url).pathname];
    if (!route || req.method !== "POST") return json({ error: "not_found" }, 404);
    try {
      return await route(env, await req.json());
    } catch (e) {
      console.error(e);
      return json({ error: "failed", detail: String(e?.message).slice(0, 200) }, 502);
    }
  },
};
