// Snowball fight: things pop up around the hill, hit them for points. Listens to snowball.js for throws.
(() => {
const $ = id => document.getElementById(id), calm = matchMedia("(prefers-reduced-motion: reduce)");
let bar, keys = false; // keys: this round was started from the keyboard
const ROUND = 30000, KEY = "bayfield-snowball-best", NAME = "bayfield-snowball-name";
const KINDS = {
  snowman: { name: "Snowman", pts: 1, stay: 2300, art: '<path d="M14 40 4 32M50 40l10-8" stroke="#6b4128" stroke-width="3" stroke-linecap="round"/><circle cx="32" cy="58" r="19" fill="#fff" stroke="#8f99d3" stroke-width="2.500"/><circle cx="32" cy="32" r="14" fill="#fff" stroke="#8f99d3" stroke-width="2.500"/><path d="M20 42q12 7 24 0l1 6q-13 7-26 0Z" fill="#ffbd4a"/><path d="M42 46l6 12-7 2-4-12Z" fill="#ffbd4a"/><path d="M19 19h26v4H19zM23 5h18v15H23z" fill="#262a63"/><path d="M23 14h18v4H23z" fill="#ffbd4a"/><circle cx="27" cy="30" r="2" fill="#262a63"/><circle cx="37" cy="30" r="2" fill="#262a63"/><path d="m32 33 12 3-12 2Z" fill="#e8843c"/><circle cx="32" cy="57" r="2" fill="#262a63"/><circle cx="32" cy="65" r="2" fill="#262a63"/>' },
  penguin: { name: "Penguin", pts: 2, stay: 1700, art: '<path d="M12 46Q4 52 5 62L15 58ZM52 46q8 6 7 16l-10-4Z" fill="#262a63"/><path d="M32 8Q50 8 51 32L54 76H10l3-44Q14 8 32 8Z" fill="#33387e"/><path d="M32 40q15 2 16 20v16H16V60q1-18 16-20Z" fill="#fff"/><path d="M32 22q5-7 11-3 6 5 2 14-4 7-13 7t-13-7q-4-9 2-14 6-4 11 3Z" fill="#fff"/><circle cx="25" cy="27" r="2.600" fill="#1b1e50"/><circle cx="39" cy="27" r="2.600" fill="#1b1e50"/><path d="M26 32h12l-6 7Z" fill="#ffbd4a"/><path d="M14 41q18 8 36 0v6q-18 8-36 0Z" fill="#c7c8cd"/><path d="M42 47l5 12-7 1-3-12Z" fill="#c7c8cd"/>' },
  star: { name: "Star", pts: 5, stay: 1250, art: '<path d="m32 10 7.500 16 17.500 2-13 12 3.500 17.500L32 49l-15.500 8.500L20 40 7 28l17.500-2Z" fill="#ffbd4a" stroke="#262a63" stroke-width="3" stroke-linejoin="round"/><path d="M27 33v4M37 33v4M28 41q4 4 8 0" fill="none" stroke="#262a63" stroke-width="2.600" stroke-linecap="round"/>' }
};
const layer = document.createElement("div"); layer.className = "targets"; layer.setAttribute("aria-hidden", "true");
const hud = $("hud"), status = $("gameStatus");
let round = null, spots = [], live = [], playing = false, score = 0, ends = 0, nextAt = 0, best = 0, spawned = 0;
try { best = +localStorage.getItem(KEY) || 0; } catch {}

const meets = (a, b, pad = 0) => a.left < b.right + pad && a.right > b.left - pad && a.top < b.bottom + pad && a.bottom > b.top - pad;
// Open patches of snow: on the hill, clear of the trail, trees, stops and lodge.
function survey() {
  const box = $("scene"), svg = box.querySelector("svg"), trail = $("trail"), hill = $("hill"); if (!trail || !svg) return;
  box.append(layer); layer.replaceChildren(); live = [];
  const m = svg.getScreenCTM(), inv = m.inverse(), o = box.getBoundingClientRect(), half = innerWidth < 701 ? 25 : 30, tall = half * 2.25;
  const len = trail.getTotalLength(), track = Array.from({ length: 140 }, (_, i) => trail.getPointAtLength(len * i / 139).matrixTransform(m));
  const blocks = [...box.querySelectorAll(".tree,.lodge,.stop"), ...document.querySelectorAll("#digits,.gamebtns,#nextName,.top,h1,#introText")].map(e => e.getBoundingClientRect());
  spots = [];
  for (let y = o.top + tall; y < o.bottom - 6; y += 14) for (let x = Math.max(8, o.left) + half; x < Math.min(innerWidth, o.right) - half - 8; x += 18) {
    const r = { left: x - half, right: x + half, top: y - tall, bottom: y };
    if ([-1, 0, 1].some(k => !hill.isPointInFill(new DOMPoint(x + k * half * 1.16, y - half * .5).matrixTransform(inv)))) continue;
    if (blocks.some(b => meets(r, b, 2)) || track.some(p => p.x > r.left - 12 && p.x < r.right + 12 && p.y > r.top + tall * .25 && p.y < r.bottom + 14)) continue;
    spots.push({ x: x - o.left, y: y - o.top, half, tall });
  }
}
function pop() {
  const o = $("scene").getBoundingClientRect(), sled = $("sled").getBoundingClientRect();
  const open = spots.filter(s => {
    const r = { left: o.left + s.x - s.half, right: o.left + s.x + s.half, top: o.top + s.y - s.tall, bottom: o.top + s.y };
    return r.top > 4 && r.bottom < innerHeight - (hud.hidden ? 4 : 90) && !meets(r, sled, 8) && !live.some(t => Math.hypot(t.s.x - s.x, t.s.y - s.y) < s.half * 4);
  });
  if (!open.length) return;
  const s = open[Math.random() * open.length | 0], roll = Math.random(), kind = playing && ++spawned % 9 === 0 ? "star" : roll < .4 ? "penguin" : "snowman", k = KINDS[kind];
  const el = document.createElement("div"); el.className = "target"; el.style.cssText = `left:${s.x}px;top:${s.y}px;width:${s.half * 2}px;height:${s.tall}px`;
  el.innerHTML = `<div class="peek"><svg viewBox="0 0 64 72">${k.art}</svg></div><svg class="drift" viewBox="0 0 72 18"><path d="M0 18Q4 8 14 9 20 1 32 6 44 0 54 8 66 6 72 18Z" fill="#fff" stroke="#b9c3ec" stroke-width="2"/></svg>${playing ? `<button class="aim" type="button" aria-label="${k.name}, ${k.pts} ${k.pts === 1 ? "point" : "points"}"></button>` : ""}`;
  layer.append(el); el.getBoundingClientRect(); el.classList.add("up");
  const left = playing ? Math.max(0, ends - Date.now()) / ROUND : 1;
  const t = { el, s, k, gone: false }; live.push(t); t.timer = setTimeout(() => leave(t), playing ? k.stay * (.65 + .35 * left) * (keys ? 1.8 : 1) : 4200);
  if (keys && !layer.contains(document.activeElement)) aimNext();
}
function leave(t, how = "down") {
  if (t.gone) return; const had = t.el.contains(document.activeElement); t.gone = true; clearTimeout(t.timer); live = live.filter(x => x !== t);
  if (had) aimNext();
  t.el.classList.remove("up"); t.el.classList.add(how); setTimeout(() => t.el.remove(), 420);
}
addEventListener("snowball", ev => {
  const d = ev.detail, o = $("scene").getBoundingClientRect(), wait = calm.matches ? 0 : d.fly, x = d.x - o.left, y = d.y - o.top;
  if (playing) d.quick = true;
  const t = live.filter(t => !t.aimed && Math.abs(x - t.s.x) < t.s.half + 10 && y > t.s.y - t.s.tall - 10 && y < t.s.y + 10).sort((a, b) => Math.hypot(x - a.s.x, y - a.s.y) - Math.hypot(x - b.s.x, y - b.s.y))[0];
  if (t) { // frozen in place until the snowball lands, so a good throw always counts
    d.quick = t.aimed = true; clearTimeout(t.timer);
    if (!playing) begin();
    setTimeout(() => { if (!t.gone) hit(t); }, wait); return;
  }
  const head = $("head"), r = head?.getBoundingClientRect();
  if (r && d.x > r.left - 4 && d.x < r.right + 4 && d.y > r.top - 4 && d.y < r.bottom + 4) { d.quick = true; setTimeout(splatBear, wait); }
});
// Keyboard play: Tab moves between targets, Enter or Space throws at the focused one.
function aimNext() {
  const t = live.find(t => !t.aimed && !t.gone);
  (t ? t.el.querySelector(".aim") : playing ? $("quit") : $("play"))?.focus({ preventScroll: true });
}
layer.addEventListener("click", e => {
  const b = e.target.closest(".aim"); if (!b || !window.throwSnowball) return;
  const r = b.getBoundingClientRect(); window.throwSnowball(r.left + r.width / 2, r.top + r.height * .6);
  aimNext();
});
addEventListener("keydown", e => {
  if (!playing || e.key !== "Tab") return;
  const stops = [...live.filter(t => !t.aimed).map(t => t.el.querySelector(".aim")).filter(Boolean), $("quit")];
  const i = stops.indexOf(document.activeElement); e.preventDefault();
  stops[(i + (e.shiftKey ? -1 : 1) + stops.length) % stops.length].focus({ preventScroll: true });
});
function hit(t) {
  if (playing) { score += t.k.pts; draw(); }
  const n = document.createElement("b"); n.className = "plus"; n.textContent = "+" + t.k.pts; n.style.left = t.s.x + "px"; n.style.top = t.s.y - t.s.tall + "px";
  layer.append(n); setTimeout(() => n.remove(), 1200); leave(t, "hit");
}
function splatBear() {
  const head = $("head"); if (!head || head.querySelector(".snowface")) return;
  head.insertAdjacentHTML("beforeend", '<path class="snowface" d="M-19-86Q-14-99 2-97 20-98 24-84 27-74 18-72 16-62 9-68 5-74 0-67-9-60-12-70-24-70-19-86Z" fill="#fff" stroke="#b9c3ec" stroke-width="2"/>');
  setTimeout(() => head.querySelector(".snowface")?.remove(), 1600);
}
function begin() {
  playing = true; score = 0; spawned = 0; round = null; ends = Date.now() + ROUND; nextAt = Date.now() + 250;
  document.body.classList.add("playing"); closeBoard(); hud.hidden = false; draw();
  layer.removeAttribute("aria-hidden"); $("keyhint").hidden = !keys;
  status.textContent = keys ? "Snowball fight started. Press Tab to move between targets and Enter to throw. Escape ends it." : "";
  bar = $("timebar").animate([{ clipPath: "inset(0 0 0 0)" }, { clipPath: "inset(0 100% 0 0)" }], { duration: ROUND, easing: "linear", fill: "forwards" });
  api({ start: true }).then(j => { round = j.round; }).catch(() => {});
}
function draw() {
  $("score").textContent = `${score} ${score === 1 ? "point" : "points"}`;
  $("clock").textContent = Math.max(0, Math.ceil((ends - Date.now()) / 1000)) + "s";
}
function stop() { if (bar) bar.cancel(); playing = false; keys = false; layer.setAttribute("aria-hidden", "true"); document.body.classList.remove("playing"); hud.hidden = true; live.slice().forEach(t => leave(t)); }
function finish() {
  stop(); nextAt = Date.now() + 4000;
  const record = score > best; if (record) { best = score; try { localStorage.setItem(KEY, best); } catch {} }
  const pts = `${score} ${score === 1 ? "point" : "points"}`;
  $("boardTitle").textContent = "Time's up!"; $("again").textContent = "Play again";
  $("result").hidden = false; $("result").innerHTML = `<b>${pts}</b> <span>${record && score ? "New personal best!" : `Your best: ${best}`}</span>`;
  $("saveForm").hidden = !(score > 0 && round); $("saveErr").textContent = "";
  status.textContent = `Time's up. ${pts}.`;
  openBoard(); if (!$("saveForm").hidden) { const f = $("first"); try { const n = JSON.parse(localStorage.getItem(NAME) || "{}"); f.value = n.first || ""; $("last").value = n.last || ""; } catch {} (f.value ? $("save") : f).focus({ preventScroll: true }); }
}
function quit() { stop(); nextAt = Date.now() + 3000; $("play").focus({ preventScroll: true }); }
function start(e) { live.slice().forEach(t => leave(t)); keys = !!e && e.detail === 0; begin(); if (keys) $("quit").focus({ preventScroll: true }); $("scene").scrollIntoView({ block: "nearest" }); }

/* ---------- leaderboard ---------- */
async function api(body) {
  const r = await fetch("/api/scores", body ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : { cache: "no-store" });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || "The leaderboard isn't available right now.");
  return j;
}
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
function ranks(top, me) {
  $("ranks").innerHTML = top.map((r, i) => `<li style="--i:${i}"${me && r.name === me.you && r.score === me.best ? ' class="me"' : ""}><span class="n">${r.rank}</span><span class="who">${esc(r.name)}</span><b>${r.score}</b></li>`).join("");
  $("boardNote").textContent = !top.length ? "No scores yet. Be the first!" : me ? (me.rank <= 10 ? `You're #${me.rank}!` : `You're #${me.rank}. Keep throwing!`) : "";
}
function load() {
  $("ranks").innerHTML = ""; $("boardNote").textContent = "Loading scores…";
  api().then(j => ranks(j.top)).catch(e => { $("boardNote").textContent = e.message; });
}
function openBoard() { const b = $("board"); b.hidden = false; load(); }
function closeBoard(focus) { if ($("board").hidden) return; $("board").hidden = true; if (focus) $("play").focus({ preventScroll: true }); }
$("showBoard").onclick = () => {
  $("boardTitle").textContent = "Leaderboard"; $("result").hidden = true; $("saveForm").hidden = true; $("again").textContent = "Start a snowball fight";
  openBoard(); $("boardClose").focus({ preventScroll: true });
};
$("boardClose").onclick = () => closeBoard(true);
$("saveForm").onsubmit = async e => {
  e.preventDefault();
  const first = $("first").value.trim(), last = $("last").value.trim(), err = $("saveErr"), btn = $("save");
  if (!first || !last) { err.textContent = "Enter your first and last name."; (first ? $("last") : $("first")).focus(); return; }
  btn.disabled = true; btn.textContent = "Saving…"; err.textContent = "";
  try {
    const j = await api({ round, first, last, score });
    try { localStorage.setItem(NAME, JSON.stringify({ first, last })); } catch {}
    round = null; $("saveForm").hidden = true; ranks(j.top, j);
  } catch (x) { err.textContent = x.message; }
  btn.disabled = false; btn.textContent = "Save my score";
};
$("play").onclick = start; $("again").onclick = start; $("quit").onclick = quit;
addEventListener("keydown", e => { if (e.key !== "Escape") return; if (!hud.hidden) quit(); else closeBoard(true); });
document.addEventListener("scene", survey); survey();
document.fonts?.ready.then(survey); document.addEventListener("visibilitychange", () => { if (document.hidden && playing) finish(); });
setInterval(() => {
  const now = Date.now();
  if (document.hidden) return;
  if (playing) { if (now >= ends) return finish(); draw(); }
  const card = $("dayCard"); if (now < nextAt || (!playing && (!$("board").hidden || (card && !card.hidden)))) return;
  if (live.length < (playing ? (keys ? 3 : 4) : 1)) pop();
  nextAt = now + (playing ? 380 + 320 * (ends - now) / ROUND : 5200);
}, 100);
})();
