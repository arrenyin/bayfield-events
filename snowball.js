// Click or tap any empty spot to throw a snowball at the screen.
(() => {
const c = document.createElement("canvas"), x = c.getContext("2d"), calm = matchMedia("(prefers-reduced-motion: reduce)");
c.setAttribute("aria-hidden", "true"); c.className = "throw"; document.body.append(c);
const FLY = 420, HOLD = 1300, MELT = 900, MAX = 10, TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a);
const layer = document.createElement("canvas");
let w, h, balls = [], raf = 0, down = null;
function size() { const d = Math.min(devicePixelRatio || 1, 2); w = innerWidth; h = innerHeight; c.width = w * d; c.height = h * d; x.setTransform(d, 0, 0, d, 0, 0); }
const backOut = q => 1 + 2.7 * (q - 1) ** 3 + 1.7 * (q - 1) ** 2;
function splatImage(R) { // drawn once, reused every frame
  const s = document.createElement("canvas"), k = R * 5, g = s.getContext("2d"); s.width = s.height = k * 2; g.scale(2, 2); g.translate(k / 2, k / 2);
  const blobs = [[0, 0, R]], n = 14;
  for (let i = 0; i < n; i++) { const a = i / n * TAU + rnd(-.2, .2), d = R * rnd(.72, 1.08); blobs.push([Math.cos(a) * d, Math.sin(a) * d, R * rnd(.22, .5)]); if (Math.random() < .65) { const f = R * rnd(1.45, 2.2); blobs.push([Math.cos(a) * f, Math.sin(a) * f, R * rnd(.06, .17)]); } }
  const paint = (col, grow, dx, dy) => { g.fillStyle = col; for (const b of blobs) { g.beginPath(); g.arc(b[0] + dx, b[1] + dy, Math.max(.5, b[2] + grow), 0, TAU); g.fill(); } };
  paint("rgba(27,30,80,.18)", 3, 2, 6); paint("#8e9adb", 2.5, 0, 3); paint("#e3e8fb", 0, 0, 0); paint("#fff", -R * .08, -R * .04, -R * .07);
  const shine = g.createRadialGradient(-R * .35, -R * .4, 0, -R * .35, -R * .4, R * .8); shine.addColorStop(0, "rgba(255,255,255,.95)"); shine.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = shine; g.beginPath(); g.arc(-R * .35, -R * .4, R * .8, 0, TAU); g.fill();
  g.fillStyle = "#d3dbf8"; for (let i = 0; i < 11; i++) { g.beginPath(); g.arc(rnd(-.65, .65) * R, rnd(-.55, .7) * R, R * rnd(.03, .1), 0, TAU); g.fill(); }
  return { s, k };
}
function ball(px, py, r, spin, alpha) { // a lit, packed snowball with rotating lumps
  x.globalAlpha = alpha;
  const g = x.createRadialGradient(px - r * .38, py - r * .42, r * .08, px, py, r); g.addColorStop(0, "#fff"); g.addColorStop(.6, "#edf0fd"); g.addColorStop(1, "#aeb8e9");
  x.fillStyle = g; x.beginPath(); x.arc(px, py, r, 0, TAU); x.fill();
  x.fillStyle = "rgba(142,154,219,.5)";
  for (let i = 0; i < 7; i++) { const a = spin + i * 2.4, d = r * (.25 + .5 * ((i * 37) % 10) / 10), z = Math.cos(a); if (z < -.2) continue; x.beginPath(); x.arc(px + Math.sin(a) * d, py + Math.cos(a * .7 + i) * d * .8, r * (.07 + .04 * z), 0, TAU); x.fill(); }
  x.strokeStyle = "rgba(98,108,180,.45)"; x.lineWidth = Math.max(1, r * .05); x.stroke();
  x.globalAlpha = 1;
}
function toss(tx, ty) {
  const shot = { x: tx, y: ty, fly: FLY, quick: false }; dispatchEvent(new CustomEvent("snowball", { detail: shot })); // game.js may ask for a small, quick hit
  const R = shot.quick ? 26 : Math.max(34, Math.min(62, w * .045)), sx = w / 2 + rnd(-w * .2, w * .2), sy = h + 110;
  balls.push({ tx, ty, sx, sy, cx: (sx + tx) / 2 + rnd(-60, 60), cy: Math.min(sy, ty) - h * rnd(.18, .3), t0: performance.now(), R, quick: shot.quick, img: shot.quick ? null : splatImage(R), spin: rnd(0, TAU), hit: false,
    drips: Array.from({ length: 4 }, () => ({ x: rnd(-.8, .8) * R, w: rnd(.1, .2) * R, l: rnd(.8, 2.4) * R })), bits: [] });
  if (balls.length > MAX) balls.shift();
  if (!raf) raf = requestAnimationFrame(frame);
}
function at(b, k) { // eased arc from the hand to the glass
  const e = 1 - (1 - k) ** 2.2, u = 1 - e;
  return [u * u * b.sx + 2 * u * e * b.cx + e * e * b.tx, u * u * b.sy + 2 * u * e * b.cy + e * e * b.ty, b.R * (2.3 - 1.45 * e)];
}
function burst(b) {
  const n = b.quick ? 16 : 26;
  b.bits = Array.from({ length: n }, (_, i) => { const a = rnd(0, TAU), v = rnd(110, b.quick ? 360 : 480), fine = i % 3 === 0; return { vx: Math.cos(a) * v, vy: Math.sin(a) * v - 140, r: fine ? rnd(1, 2.4) : rnd(2.5, b.quick ? 5 : 7), fine, life: rnd(.7, 1.2) }; });
}
function frame(now) {
  x.clearRect(0, 0, w, h);
  balls = balls.filter(b => now - b.t0 < FLY + (b.quick ? 700 : HOLD + MELT));
  for (const b of balls) {
    const t = Math.max(0, now - b.t0), still = calm.matches;
    if (t < FLY && !still) {
      const k = t / FLY;
      for (let j = 4; j > 0; j--) { const p = at(b, Math.max(0, k - j * .035)); ball(p[0], p[1], p[2] * .92, b.spin + (k - j * .035) * 9, .07 * (5 - j)); } // motion trail
      const [px, py, r] = at(b, k); ball(px, py, r, b.spin + k * 9, 1);
      continue;
    }
    const s = still ? t : t - FLY, u = s / 1000;
    if (!b.hit) { b.hit = true; if (!still) burst(b); }
    if (!still && s < 300) { // impact ring
      const q = s / 300; x.strokeStyle = `rgba(255,255,255,${.85 * (1 - q)})`; x.lineWidth = b.R * .22 * (1 - q) + 1;
      x.beginPath(); x.arc(b.tx, b.ty, b.R * (.5 + 1.5 * (1 - (1 - q) ** 3)), 0, TAU); x.stroke();
    }
    if (b.quick) { // a puff instead of a mess on the glass, so the game stays readable
      const q = Math.min(1, s / 520), f = 1 - (1 - q) ** 3;
      x.globalAlpha = (1 - q) * .9; x.fillStyle = "#fff";
      for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + b.spin; x.beginPath(); x.arc(b.tx + Math.cos(a) * b.R * .9 * f, b.ty + Math.sin(a) * b.R * .75 * f, b.R * (.55 - .3 * q), 0, TAU); x.fill(); }
      x.globalAlpha = 1;
    } else {
      const melt = Math.max(0, Math.min(1, (s - HOLD) / MELT)), q = Math.min(1, s / 260), pop = still ? 1 : .55 + .45 * backOut(q), slide = still ? 0 : u * u * 9;
      // Drawn solid on one layer, then faded as a whole, so drips never show through.
      const grow = still ? 0 : 1 - Math.exp(-s / 700), box = b.R * 10, g = layer.getContext("2d"), o = box / 2;
      if (layer.width < box * 2) layer.width = layer.height = Math.ceil(box * 2);
      g.setTransform(2, 0, 0, 2, 0, 0); g.clearRect(0, 0, layer.width, layer.height); g.lineCap = "round";
      for (const [col, extra] of [["#8e9adb", 4], ["#fff", 0]]) for (const d of b.drips) { g.strokeStyle = col; g.lineWidth = d.w + extra; g.beginPath(); g.moveTo(o + d.x, o); g.lineTo(o + d.x, o + b.R * .5 + d.l * grow); g.stroke(); }
      const k = b.img.k * pop * (1 - melt * .12); g.drawImage(b.img.s, o - k / 2, o - k / 2, k, k);
      x.globalAlpha = 1 - melt;
      x.drawImage(layer, 0, 0, box * 2, box * 2, b.tx - o, b.ty + slide - o, box, box);
      x.globalAlpha = 1;
    }
    for (const p of b.bits) { // chunks fall, powder drifts
      const life = u / p.life; if (life >= 1) continue;
      const px = b.tx + p.vx * u * (p.fine ? .7 : 1), py = b.ty + p.vy * u + (p.fine ? 260 : 720) * u * u, r = p.r * (1 - life * .4);
      x.globalAlpha = 1 - life * life;
      if (!p.fine) { x.fillStyle = "#8e9adb"; x.beginPath(); x.arc(px, py + 1.2, r + 1, 0, TAU); x.fill(); }
      x.fillStyle = "#fff"; x.beginPath(); x.arc(px, py, r, 0, TAU); x.fill();
    }
    x.globalAlpha = 1;
  }
  raf = balls.length ? requestAnimationFrame(frame) : 0;
}
addEventListener("pointerdown", e => { down = e.isPrimary && e.button === 0 && !e.target.closest("a,button,summary,input,label,.card,.board") ? { x: e.clientX, y: e.clientY, t: e.timeStamp } : null; });
addEventListener("pointercancel", () => { down = null; }); // a scroll, not a tap
addEventListener("pointerup", e => {
  if (!down) return;
  const tap = Math.hypot(e.clientX - down.x, e.clientY - down.y) < 10 && e.timeStamp - down.t < 600; down = null;
  if (tap) toss(e.clientX, e.clientY);
});
addEventListener("resize", size); size();
window.throwSnowball = toss; // game.js uses this for keyboard throws
})();
