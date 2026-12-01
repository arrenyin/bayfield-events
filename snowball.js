// Click or tap any empty spot to throw a snowball at the screen.
(() => {
const c = document.createElement("canvas"), x = c.getContext("2d"), calm = matchMedia("(prefers-reduced-motion: reduce)");
c.setAttribute("aria-hidden", "true"); c.className = "throw"; document.body.append(c);
const FLY = 340, HOLD = 1300, MELT = 900, MAX = 10, rnd = (a, b) => a + Math.random() * (b - a);
const layer = document.createElement("canvas");
let w, h, balls = [], raf = 0, down = null;
function size() { const d = Math.min(devicePixelRatio || 1, 2); w = innerWidth; h = innerHeight; c.width = w * d; c.height = h * d; x.setTransform(d, 0, 0, d, 0, 0); }
function splatImage(R) { // drawn once, reused every frame
  const s = document.createElement("canvas"), k = R * 5, g = s.getContext("2d"); s.width = s.height = k * 2; g.scale(2, 2); g.translate(k / 2, k / 2);
  const blobs = [[0, 0, R]], n = 13;
  for (let i = 0; i < n; i++) { const a = i / n * 6.283 + rnd(-.2, .2), d = R * rnd(.75, 1.1); blobs.push([Math.cos(a) * d, Math.sin(a) * d, R * rnd(.22, .48)]); if (Math.random() < .6) { const f = R * rnd(1.5, 2.1); blobs.push([Math.cos(a) * f, Math.sin(a) * f, R * rnd(.06, .16)]); } }
  const paint = (col, grow, dy) => { g.fillStyle = col; for (const b of blobs) { g.beginPath(); g.arc(b[0], b[1] + dy, b[2] + grow, 0, 7); g.fill(); } };
  paint("#8e9adb", 2.5, 3); paint("#dfe5fb", 0, 0); paint("#ffffff", -R * .06, -R * .05);
  g.fillStyle = "#d3dbf8"; for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(rnd(-.6, .6) * R, rnd(-.6, .6) * R, R * rnd(.04, .11), 0, 7); g.fill(); }
  return { s, k };
}
function toss(tx, ty) {
  const shot = { x: tx, y: ty, fly: FLY, quick: false }; dispatchEvent(new CustomEvent("snowball", { detail: shot })); // game.js may ask for a small, quick splat
  const R = shot.quick ? 24 : Math.max(34, Math.min(62, w * .045));
  balls.push({ tx, ty, sx: w / 2 + rnd(-w * .15, w * .15), sy: h + 90, t0: performance.now(), R, hold: shot.quick ? 60 : HOLD, melt: shot.quick ? 320 : MELT, img: splatImage(R), turn: rnd(0, 6), hit: false,
    drips: Array.from({ length: 4 }, () => ({ x: rnd(-.8, .8) * R, w: rnd(.1, .2) * R, l: rnd(.8, 2.4) * R })), bits: [] });
  if (balls.length > MAX) balls.shift();
  if (!raf) raf = requestAnimationFrame(frame);
}
function frame(now) {
  x.clearRect(0, 0, w, h);
  balls = balls.filter(b => now - b.t0 < FLY + b.hold + b.melt);
  for (const b of balls) {
    const t = Math.max(0, now - b.t0), still = calm.matches;
    if (t < FLY && !still) { // near and large -> far, on the glass
      const k = t / FLY, px = b.sx + (b.tx - b.sx) * k, py = b.sy + (b.ty - b.sy) * k - Math.sin(k * Math.PI) * h * .12, r = b.R * (2 - 1.3 * k);
      x.fillStyle = "#8e9adb"; x.beginPath(); x.arc(px + r * .05, py + r * .09, r * 1.03, 0, 7); x.fill();
      x.fillStyle = "#fff"; x.beginPath(); x.arc(px, py, r, 0, 7); x.fill();
      x.fillStyle = "#d3dbf8"; for (let i = 0; i < 6; i++) { const a = b.turn + i * 1.05 + k * 5; x.beginPath(); x.arc(px + Math.cos(a) * r * .55, py + Math.sin(a) * r * .55, r * .11, 0, 7); x.fill(); }
      continue;
    }
    const s = still ? t : t - FLY;
    if (!b.hit) { b.hit = true; if (!still) b.bits = Array.from({ length: 22 }, () => { const a = rnd(0, 6.283), v = rnd(90, 420); return { vx: Math.cos(a) * v, vy: Math.sin(a) * v - 120, r: rnd(2, 6) }; }); }
    const melt = Math.max(0, Math.min(1, (s - b.hold) / b.melt)), q = Math.min(1, s / 120), pop = still ? 1 : .6 + .4 * (1 - (1 - q) ** 3), slide = still ? 0 : (s / 1000) ** 2 * 9;
    // Drawn solid on one layer, then faded as a whole, so drips never show through.
    const grow = still ? 0 : 1 - Math.exp(-s / 700), box = b.R * 10, g = layer.getContext("2d"), o = box / 2;
    if (layer.width < box * 2) layer.width = layer.height = Math.ceil(box * 2);
    g.setTransform(2, 0, 0, 2, 0, 0); g.clearRect(0, 0, layer.width, layer.height); g.lineCap = "round";
    for (const [col, extra] of [["#8e9adb", 4], ["#fff", 0]]) for (const d of b.drips) { g.strokeStyle = col; g.lineWidth = d.w + extra; g.beginPath(); g.moveTo(o + d.x, o); g.lineTo(o + d.x, o + b.R * .5 + d.l * grow); g.stroke(); }
    const k = b.img.k * pop; g.drawImage(b.img.s, o - k / 2, o - k / 2, k, k);
    x.globalAlpha = 1 - melt;
    x.drawImage(layer, 0, 0, box * 2, box * 2, b.tx - o, b.ty + slide - o, box, box);
    const u = s / 1000;
    if (u < 1.1) for (const p of b.bits) { const px = b.tx + p.vx * u, py = b.ty + p.vy * u + 620 * u * u; x.globalAlpha = Math.max(0, 1 - u / 1.1); x.fillStyle = "#8e9adb"; x.beginPath(); x.arc(px, py + 1, p.r + 1, 0, 7); x.fill(); x.fillStyle = "#fff"; x.beginPath(); x.arc(px, py, p.r, 0, 7); x.fill(); }
    x.globalAlpha = 1;
  }
  raf = balls.length ? requestAnimationFrame(frame) : 0;
}
addEventListener("pointerdown", e => { down = e.isPrimary && e.button === 0 && !e.target.closest("a,button,summary,.card") ? { x: e.clientX, y: e.clientY, t: e.timeStamp } : null; });
addEventListener("pointercancel", () => { down = null; }); // a scroll, not a tap
addEventListener("pointerup", e => {
  if (!down) return;
  const tap = Math.hypot(e.clientX - down.x, e.clientY - down.y) < 10 && e.timeStamp - down.t < 600; down = null;
  if (tap) toss(e.clientX, e.clientY);
});
addEventListener("resize", size); size();
})();
