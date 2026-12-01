// Snowball fight leaderboard. Scores live in the Upstash Redis store connected to this project in Vercel (Storage tab).
// GET  /api/scores                          -> { top }
// POST /api/scores { start: true }          -> { round }   (call when a round starts)
// POST /api/scores { round, first, last, score } -> { top, rank, best, you }
const { randomUUID } = require("crypto");
// Vercel may add a prefix when it connects the store (e.g. LEADERBOARD_KV_REST_API_URL), so match on the ending.
const env = end => process.env[Object.keys(process.env).find(k => k.endsWith(end) && !k.includes("READ_ONLY")) || ""];
const BASE = env("KV_REST_API_URL") || env("UPSTASH_REDIS_REST_URL");
const TOKEN = env("KV_REST_API_TOKEN") || env("UPSTASH_REDIS_REST_TOKEN");
const ROUND_MS = 30000, MAX_SCORE = 150, TOP = 10, PER_HOUR = 600; // residence wifi shares one address, so the limit is generous
const BLOCK = new Set("fuck fucker fucking shit cunt bitch slut whore cock pussy penis vagina dick rape rapist nazi hitler nigger nigga fag faggot retard tranny chink spic kike".split(" "));

async function redis(cmds) {
  const r = await fetch(BASE.replace(/\/$/, "") + "/pipeline", { method: "POST", headers: { Authorization: `Bearer ${TOKEN}`, "Content-Type": "application/json" }, body: JSON.stringify(cmds) });
  if (!r.ok) throw new Error("store " + r.status);
  return (await r.json()).map(x => { if (x.error) throw new Error(x.error); return x.result; });
}
function clean(v) {
  const s = String(v || "").normalize("NFKC").replace(/\s+/g, " ").trim().slice(0, 20);
  return /^\p{L}[\p{L}' .-]*$/u.test(s) ? s.charAt(0).toUpperCase() + s.slice(1) : "";
}
const rude = s => s.toLowerCase().split(/[^\p{L}]+/u).some(w => BLOCK.has(w));
async function top() {
  const [list] = await redis([["ZREVRANGE", "lb", "0", String(TOP - 1), "WITHSCORES"]]);
  const keys = list.filter((_, i) => i % 2 === 0), scores = list.filter((_, i) => i % 2).map(Number);
  if (!keys.length) return [];
  const [names] = await redis([["HMGET", "names", ...keys]]);
  return keys.map((k, i) => ({ name: names[i] || "Someone", score: scores[i], rank: 1 + scores.filter(s => s > scores[i]).length }));
}
module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  const send = (code, body) => res.status(code).json(body);
  if (!BASE || !TOKEN) return send(503, { error: "The leaderboard isn't set up yet." });
  try {
    if (req.method === "GET") return send(200, { top: await top() });
    if (req.method !== "POST") return send(405, { error: "Not allowed." });
    const b = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
    const ip = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim() || "unknown";
    const [hits, ttl] = await redis([["INCR", `rl:${ip}`], ["TTL", `rl:${ip}`]]);
    if (ttl < 0) await redis([["EXPIRE", `rl:${ip}`, "3600"]]);
    if (hits > PER_HOUR) return send(429, { error: "Too many tries. Give it a bit and try again." });

    if (b.start) { const round = randomUUID(); await redis([["SET", `round:${round}`, String(Date.now()), "EX", "900"]]); return send(200, { round }); }

    const first = clean(b.first), last = clean(b.last), score = Number(b.score);
    if (!first || !last) return send(400, { error: "Enter your first and last name (letters only)." });
    if (rude(`${first} ${last}`)) return send(400, { error: "Please use your real name." });
    if (!Number.isInteger(score) || score < 1 || score > MAX_SCORE) return send(400, { error: "That score doesn't look right." });
    if (!/^[0-9a-f-]{36}$/.test(String(b.round))) return send(400, { error: "That round can't be saved. Play a full round and try again." });
    const [began] = await redis([["GETDEL", `round:${b.round}`]]);
    if (!began || Date.now() - Number(began) < ROUND_MS - 2000) return send(400, { error: "That round can't be saved. Play a full round and try again." });

    const key = `${first} ${last}`.toLowerCase(), you = `${first} ${last.charAt(0).toUpperCase()}.`;
    const [, , best] = await redis([["ZADD", "lb", "GT", String(score), key], ["HSET", "names", key, you], ["ZSCORE", "lb", key]]);
    const [above] = await redis([["ZCOUNT", "lb", `(${best}`, "+inf"]]);
    return send(200, { top: await top(), rank: above + 1, best: Number(best), you });
  } catch (e) {
    console.error(e);
    return send(500, { error: "The leaderboard isn't working right now." });
  }
};
