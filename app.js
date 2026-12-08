(() => {
const S = window.SITE, TZ = "America/Toronto", $ = id => document.getElementById(id);
const DAYS = ["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"];
const calm = matchMedia("(prefers-reduced-motion: reduce)"), small = matchMedia("(max-width: 700px)"), wide = matchMedia("(min-width: 1200px)");
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const pad = n => String(n).padStart(2, "0");

/* ---------- data ---------- */
function parseCSV(t) {
  const rows = []; let row = [], cell = "", q = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (q) { if (c === '"') { if (t[i+1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
    else if (c === '"') q = true;
    else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\n") { row.push(cell); rows.push(row); row = []; cell = ""; }
    else if (c !== "\r") cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  const head = (rows.shift() || []).map(h => h.trim().toLowerCase().replace(/^﻿/, ""));
  return rows.map(r => Object.fromEntries(head.map((h, i) => [h, (r[i] || "").trim()]))).filter(r => r.title);
}
function parseDate(s) {
  let m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(s || "");
  if (m) return `${m[1]}-${pad(m[2])}-${pad(m[3])}`;
  m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(s || "");
  if (m) return `${m[3]}-${pad(m[1])}-${pad(m[2])}`;
  const d = s && /\d{4}/.test(s) ? new Date(s) : null;
  return d && !isNaN(d) ? `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}` : "";
}
function parseTime(s) {
  const m = /^(\d{1,2})(?::(\d{2}))?(?::\d{2})?\s*(am|pm)?$/i.exec((s || "").trim());
  if (!m) return null;
  let h = +m[1]; const p = (m[3] || "").toLowerCase();
  if (p === "pm" && h < 12) h += 12; if (p === "am" && h === 12) h = 0;
  return h < 24 ? h * 60 + +(m[2] || 0) : null;
}
function addDays(iso, n) { const d = new Date(iso + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
// Toronto wall clock -> real instant
function instant(iso, mins) {
  const [y, mo, d] = iso.split("-").map(Number), guess = Date.UTC(y, mo - 1, d, 0, mins);
  const off = t => { const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", {timeZone: TZ, hourCycle: "h23", year:"numeric",month:"numeric",day:"numeric",hour:"numeric",minute:"numeric"}).formatToParts(t).map(x => [x.type, +x.value])); return Date.UTC(p.year, p.month-1, p.day, p.hour, p.minute) - t; };
  return guess - off(guess - off(guess));
}
const todayISO = () => new Intl.DateTimeFormat("en-CA", {timeZone: TZ, year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
const fmtDate = (iso, o = {weekday:"long",month:"long",day:"numeric"}) => new Date(iso + "T12:00:00Z").toLocaleDateString("en-CA", {...o, timeZone:"UTC"});
const fmtTime = m => `${((m / 60 | 0) + 11) % 12 + 1}${m % 60 ? ":" + pad(m % 60) : ""} ${m % 1440 < 720 ? "AM" : "PM"}`;

let events = [], stopIdx = 0, stops = [];
function load(csv) {
  events = parseCSV(csv).map((r, id) => {
    const day = DAYS.find(d => d.toLowerCase() === (r.day || "").toLowerCase()) || "";
    let date = parseDate(r.date);
    const start0 = parseDate(S.weekStart);
    if (!date && day && start0 && r.series === S.featured) date = addDays(start0, DAYS.indexOf(day));
    const start = parseTime(r.start); let end = parseTime(r.end);
    if (start != null && end != null && end <= start) end += 1440;
    const e = { ...r, id, date, start, end, allDay: /all/i.test(r.start), day: date ? fmtDate(date, {weekday:"long"}) : day };
    if (date) { e.at = instant(date, start ?? 0); e.until = start == null ? instant(addDays(date, 1), 0) : instant(date, end ?? start + 120); }
    return e;
  });
  const key = e => [e.date || "9999", e.date ? 0 : DAYS.indexOf(e.day), e.start ?? (e.allDay ? -1 : 1500)];
  events.sort((a, b) => { const x = key(a), y = key(b); for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] < y[i] ? -1 : 1; return 0; });
  const m = new Map();
  events.filter(e => e.series === S.featured).forEach(e => { const k = e.date || e.day; if (k) m.set(k, [...(m.get(k) || []), e]); });
  stops = [...m].map(([k, list]) => ({ date: list[0].date, day: list[0].day, list }));
  const t = stops.findIndex(s => s.date && s.date >= todayISO()); stopIdx = t >= 0 ? t : stops.length && stops[stops.length - 1].date ? stops.length - 1 : 0;
  scene(); results(); tick();
}

/* ---------- event row ---------- */
const when = e => e.allDay ? "All day" : e.start == null ? "Time TBA" : fmtTime(e.start) + (e.end ? " – " + fmtTime(e.end % 1440) : "");
function row(e) {
  const past = e.until && e.until < Date.now(), link = /^https?:\/\//i.test(e.signup || "") ? e.signup : "";
  return `<details class="ev${past ? " past" : ""}" data-id="${e.id}"><summary><span class="ico">${eventIcon(e.title)}</span><time${e.date ? ` datetime="${e.date}${e.start != null ? `T${pad(e.start / 60 | 0)}:${pad(e.start % 60)}` : ""}"` : ""}>${when(e)}</time><div class="info"><h4>${esc(e.title)}</h4><span class="place">${esc(e.location || "Location TBA")}</span>${e.status ? `<span class="status">${esc(e.status)}</span>` : ""}<span class="status live" hidden></span></div><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="m5 9 7 7 7-7"/></svg></summary><div class="more"><p>${esc(e.description)}</p>${/outdoor/i.test(e.type + " " + e.location) ? `<p class="cold">Outdoors: dress warmly. This may move, change or be cancelled because of weather.</p>` : ""}<div class="acts">${link ? `<a class="act main" target="_blank" rel="noopener" href="${esc(link)}">Sign up</a>` : ""}${past ? "" : e.date ? `<a class="act" target="_blank" rel="noopener" href="${esc(gcal(e))}">Google Calendar</a><button class="act" data-ics="${e.id}">Apple / Outlook</button>` : `<span>Add to calendar opens once the date is announced.</span>`}</div></div></details>`;
}
const stamp = t => new Date(t).toISOString().replace(/[-:]|\.\d{3}/g, "");
const span = e => e.start == null ? [e.date.replace(/-/g, ""), addDays(e.date, 1).replace(/-/g, "")] : [stamp(e.at), stamp(e.end ? e.until : e.at + 36e5)];
const gcal = e => "https://calendar.google.com/calendar/render?" + new URLSearchParams({ action:"TEMPLATE", text:e.title, dates:span(e).join("/"), location:e.location || "", details:e.description || "" });
function ics(e) {
  const x = s => String(s || "").replace(/[\\;,]/g, "\\$&").replace(/\n/g, "\\n"), [a, b] = span(e), v = e.start == null ? ";VALUE=DATE" : "";
  const body = ["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Bayfield Hall//Events//EN","BEGIN:VEVENT",`UID:${e.date}-${e.id}@bayfield-hall`,`DTSTAMP:${stamp(Date.now())}`,`DTSTART${v}:${a}`,`DTEND${v}:${b}`,`SUMMARY:${x(e.title)}`,`LOCATION:${x(e.location)}`,`DESCRIPTION:${x(e.description)}`,"END:VEVENT","END:VCALENDAR"].join("\r\n");
  const u = URL.createObjectURL(new Blob([body], {type:"text/calendar"})), a2 = document.createElement("a");
  a2.href = u; a2.download = e.title.replace(/[^\w]+/g, "-").slice(0, 60) + ".ics"; a2.click(); setTimeout(() => URL.revokeObjectURL(u), 5000);
}
document.addEventListener("click", ev => { const b = ev.target.closest("[data-ics]"); if (b) ics(events.find(e => e.id === +b.dataset.ics)); });

/* ---------- the hill ---------- */
let path, sled, total = 0, size = 1, pos = 0, raf = 0, unit = 1, sceneW = 0;
let ride = null, bits = [], face = 1, faceTo = 1, tilt = 0, speed = 0, clock = 0;
const frac = i => stops.length < 2 ? .5 : .03 + .92 * i / (stops.length - 1);
const TIERS = [[0, 38, 44], [-20, 32, 42], [-41, 25, 38], [-60, 17, 34]]; // base y, half width, height
function tree(x, y, s, warm) {
  const [lit, dark] = warm ? ["#3a7383", "#2a5867"] : ["#466a9c", "#33507f"];
  const tiers = TIERS.map(([b, w, h]) => {
    const t = b - h, right = `M0 ${t}Q${w*.35} ${b-h*.3} ${w} ${b}Q${w*.75} ${b+6} ${w*.55} ${b+1}Q${w*.3} ${b+8} 0 ${b+3}`;
    return `<path d="${right}Q${-w*.3} ${b+8} ${-w*.55} ${b+1}Q${-w*.75} ${b+6} ${-w} ${b}Q${-w*.35} ${b-h*.3} 0 ${t}Z" fill="${lit}"/><path d="${right}Q${w*.22} ${b-h*.4} 0 ${t}Z" fill="${dark}"/><path d="M0 ${t-1}Q${w*.3} ${b-h*.45} ${w*.66} ${b-h*.2}Q${w*.42} ${b-h*.1} ${w*.3} ${b-h*.32}Q${w*.14} ${b-h*.02} 0 ${b-h*.28}Q${-w*.16} ${b} ${-w*.34} ${b-h*.3}Q${-w*.46} ${b-h*.08} ${-w*.66} ${b-h*.2}Q${-w*.3} ${b-h*.45} 0 ${t-1}Z" fill="#fff"/>`;
  }).join("");
  return `<g class="tree" transform="translate(${x} ${y}) scale(${s})"><ellipse cx="7" cy="15" rx="34" ry="5" fill="#cdd5f2"/><path d="M-5-4H5L7 15Q0 18-7 15Z" fill="#4d3a4f"/>${tiers}</g>`;
}
function lodge([x, y, s]) {
  return `<g class="lodge" transform="translate(${x} ${y}) scale(${s})"><ellipse cx="4" cy="2" rx="74" ry="9" fill="#cdd5f2"/><ellipse cy="5" rx="34" ry="6" fill="#ffe6b5"/><path d="M24-96h15v40H24z" fill="#5c4653"/><path d="M22-100h19v6H22z" fill="#fff"/><path d="M32-106q-9-9 1-16t-2-18" fill="none" stroke="#b9c3ec" stroke-width="6" stroke-linecap="round"/><path d="M-46-50h92V0h-92z" fill="#8a5647"/><path d="M-46-38h92M-46-26h92M-46-13h92" stroke="#6f4339" stroke-width="2.500"/><path d="M-42-46 0-82 42-46Z" fill="#8a5647"/><path d="M0-98 66-42l-7 7L0-84l-59 49-7-7Z" fill="#33304f"/><path d="M0-106 70-46q-6 8-13 2-7 6-13-4L0-88l-44 40q-6 10-13 4-7 6-13-2Z" fill="#fff" stroke="#b9c3ec" stroke-width="2"/><path d="M-11 0v-29q11-10 22 0V0Z" fill="#33304f"/><path d="M-36-34h17v17h-17zM19-34h17v17H19z" fill="#ffbd4a" stroke="#33304f" stroke-width="3"/><path d="M-27.500-34v17M27.500-34v17" stroke="#33304f" stroke-width="2"/><circle cx="6" cy="-14" r="1.800" fill="#ffbd4a"/></g>`;
}
function scene() {
  const m = small.matches, box = $("scene");
  const g = m ? { w:390, h:560, end:[322,535,.72], back:"M-200 190C-60 60 60 20 150 100S330 30 420 10 600 120 700 160V570H-200Z", hill:"M-200 190C0 150 170 45 260 45S380 110 600 150V570H-200Z", trail:"M262 70C365 100 370 150 230 170S30 220 100 275 350 295 325 370 85 400 72 450 150 515 250 515", trees:[[40,165,.6],[350,260,.6],[200,245,.5],[200,345,.45],[30,375,.7],[30,540,.7],[190,465,.5]] }
    : wide.matches ? { w:1600, h:700, end:[78,655,.95], back:"M-900 440C-400 420-100 460 200 440C500 420 640 300 860 310C1050 320 1200 250 1400 200C1600 160 1800 230 2600 300V720H-900Z", hill:"M-900 600C-500 590-200 560 100 530C500 490 800 400 1050 290C1180 230 1260 190 1350 190S1500 215 1700 270C2000 350 2400 420 2600 440V720H-900Z", trail:"M1350 215C1520 260 1540 345 1360 385S830 400 790 470 1190 500 1170 570 820 565 640 580 340 640 110 635", trees:[[1545,310,.9],[1190,305,.7],[1290,480,.8],[1500,480,1.1],[1555,620,1.3],[985,495,.5],[1010,675,.9],[650,500,.8],[430,545,.75],[275,580,.8],[40,555,.7],[740,690,1],[400,690,.9],[1350,650,1.1]] }
    : { w:1200, h:620, end:[88,592,.85], back:"M-900 420C-500 260-200 340 120 350S560 120 720 230 1060 60 1300 150 1800 220 2100 260V640H-900Z", hill:"M-900 520C-400 470 100 450 500 320 700 250 850 130 960 130S1200 230 2100 330V640H-900Z", trail:"M960 150C1090 210 1090 275 930 290S630 300 620 365 900 400 880 475 520 440 390 490 280 570 150 570", trees:[[1090,220,.8],[1150,300,1],[790,255,.7],[760,365,.6],[1010,390,1],[1080,480,1.3],[480,395,.8],[250,470,.9],[60,500,1.1],[640,575,.9],[-200,540,1.2],[1350,400,1.3],[1180,580,1.4]] };
  cancelAnimationFrame(raf); sceneW = box.clientWidth; unit = g.w / (sceneW || g.w);
  box.innerHTML = `<svg viewBox="0 0 ${g.w} ${g.h}" aria-hidden="true"><path d="${g.back}" fill="#6a71b5"/><path id="hill" d="${g.hill}" fill="#f5f7ff"/><path d="${g.trail}" fill="none" stroke="#cdd5f2" stroke-width="${m ? 22 : 30}" stroke-linecap="round"/><path id="trail" d="${g.trail}" fill="none" stroke="#8f99d3" stroke-width="3" stroke-dasharray="2 12" stroke-linecap="round"/>${g.trees.map((t, i) => tree(...t, i % 2)).join("")}${lodge(g.end)}<g id="spray" fill="#fff" stroke="#b9c3ec" stroke-width="${unit}"></g><g id="sled"><g id="flip">${BEAR}</g></g></svg>`;
  path = $("trail"); sled = $("sled"); total = path.getTotalLength(); size = (m ? .92 : 1.2) * unit; ride = null; bits = []; raf = 0; const L = total;
  stops.forEach((s, i) => { const p = path.getPointAtLength(L * frac(i)), b = document.createElement("button"); b.className = "stop"; b.textContent = s.day.slice(0, 3); b.setAttribute("aria-label", s.date ? fmtDate(s.date) : s.day); b.style.left = p.x / g.w * 100 + "%"; b.style.top = (p.y + (m ? 4 : 6)) / g.h * 100 + "%"; b.setAttribute("aria-expanded", "false"); b.setAttribute("aria-controls", "dayCard"); b.onclick = () => go(i); box.append(b); });
  box.insertAdjacentHTML("beforeend", `<div class="card" id="dayCard" role="region" aria-live="polite" hidden></div>`);
  place(frac(stopIdx)); mark(); live(); document.dispatchEvent(new Event("scene"));
}
const BEAR = `
<g fill="none" stroke-linecap="round" stroke-linejoin="round">
<path d="M-40-1H33Q51-1 51-17 51-29 40-28" stroke="#6b4128" stroke-width="8"/><path d="M-40-4H32Q47-4 47-17 47-25 40-25" stroke="#d79a58" stroke-width="4"/>
<path d="M-2-13 23-13" stroke="#7a4a35" stroke-width="15"/></g>
<ellipse cx="29" cy="-19" rx="7" ry="10" fill="#7a4a35"/>
<circle cx="-33" cy="-15" r="6" fill="#7a4a35"/>
<path d="M-29-7Q-38-34-21-52-4-64 9-48 20-28 14-7Z" fill="#a5694a"/>
<path d="M-29-7Q-38-34-21-52-27-28-15-7Z" fill="#8b563d"/>
<path d="M4-44Q14-28 10-9H-1Q-4-28 4-44Z" fill="#c99468"/>
<path d="M-10-13H18" fill="none" stroke="#a5694a" stroke-width="16" stroke-linecap="round"/>
<ellipse cx="24" cy="-17" rx="8" ry="11" fill="#a5694a"/><ellipse cx="27" cy="-16" rx="4.500" ry="6" fill="#e2b78c"/>
<path d="M40-25Q33-24 25-32" fill="none" stroke="#33304f" stroke-width="2.500" stroke-linecap="round"/>
<path id="tail1" fill="none" stroke="#262a63" stroke-width="11" stroke-linecap="round"/><path id="tail2" fill="none" stroke="#dfe2ee" stroke-width="10" stroke-dasharray="6 6"/>
<path d="M-7-44Q3-31 22-32" fill="none" stroke="#8b563d" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/><circle cx="23" cy="-32" r="7" fill="#a5694a"/>
<g id="head"><circle cx="-14" cy="-89" r="8" fill="#8b563d"/><circle cx="-13" cy="-88" r="4" fill="#e2b78c"/><circle cx="15" cy="-91" r="8" fill="#a5694a"/><circle cx="15" cy="-90" r="4" fill="#e2b78c"/>
<path d="M-22-72Q-22-95 2-95 24-95 24-72 23-52 2-51-21-52-22-72Z" fill="#a5694a"/>
<path d="M-22-72Q-22-90-8-94-18-72-5-52-21-54-22-72Z" fill="#8b563d"/>
<ellipse cx="13" cy="-65" rx="14" ry="10.500" fill="#e2b78c"/>
<path d="M8-72Q8-76 14-76 20-76 20-72 18-67 14-67 10-67 8-72Z" fill="#33304f"/>
<path d="M14-67v4M6-63Q10-58 14-63 18-58 22-63" fill="none" stroke="#33304f" stroke-width="2.200" stroke-linecap="round"/>
<circle cx="0" cy="-78" r="3.200" fill="#33304f"/><circle cx="20" cy="-80" r="3" fill="#33304f"/><circle cx="1" cy="-79.200" r="1.100" fill="#fff"/><circle cx="21" cy="-81.200" r="1" fill="#fff"/></g>
<path d="M-17-54Q2-40 20-53L18-44Q1-32-18-45Z" fill="#262a63"/><path d="M-9-50l-1 10 6 2 1-10ZM4-47.500l0 9 6-2 0-9Z" fill="#dfe2ee"/>`;
// Puts the bear on the trail. Lean, facing, scarf and the little hop over each stop all come from here.
function pose() {
  const p = path.getPointAtLength(total * pos);
  const near = Math.min(...stops.map((_, i) => Math.abs(frac(i) - pos) * total / unit)), k = Math.max(0, 1 - near / 70), hop = k * k * (3 - 2 * k);
  sled.setAttribute("transform", `translate(${p.x} ${p.y + (2 - 25 * hop) * unit})`);
  $("flip").setAttribute("transform", `scale(${(face < 0 ? -1 : 1) * Math.max(.5, Math.abs(face)) * size} ${size}) rotate(${tilt})`);
  const w = Math.sin(clock / 70) * 5 * speed, mix = (a, b) => (a + (b - a) * speed).toFixed(1);
  const d = `M-14-49C${mix(-24,-28)} ${mix(-48,-54)} ${mix(-27,-38)} ${mix(-38,-44) * 1 + w} ${mix(-27,-56)} ${mix(-24,-54) * 1 - w}`;
  $("tail1").setAttribute("d", d); $("tail2").setAttribute("d", d);
  $("head").setAttribute("transform", `rotate(${(speed * -5).toFixed(1)} 0 -52)`);
}
function heading(dir) {
  const e = 4 * unit, q = path.getPointAtLength(total * pos - e), r = path.getPointAtLength(total * pos + e), dx = (r.x - q.x) * dir, dy = (r.y - q.y) * dir;
  if (Math.abs(dx) > .25 * Math.hypot(dx, dy)) faceTo = Math.sign(dx);
  return Math.atan2(dy, Math.abs(dx)) * 180 / Math.PI;
}
const clamp = (v, n) => Math.max(-n, Math.min(n, v));
function place(t) { pos = t; speed = 0; tilt = clamp(heading(1), 5); face = faceTo; bits = []; $("spray").replaceChildren(); pose(); }
function puff(n, burst) {
  const p = path.getPointAtLength(total * pos);
  for (let i = 0; i < n && bits.length < 40; i++) {
    const el = document.createElementNS("http://www.w3.org/2000/svg", "circle"), side = burst ? (i % 2 ? 1 : -1) : -faceTo;
    $("spray").append(el);
    bits.push({ el, x: p.x + side * (burst ? 25 : 40) * unit, y: p.y - (burst ? 22 : 2) * unit, vx: side * (.03 + Math.random() * .09) * unit, vy: -(.04 + Math.random() * .09) * unit, r: (2 + Math.random() * 3.5) * unit, age: 0, life: 380 + Math.random() * 260 });
  }
}
function frame(n) {
  const dt = Math.min(40, Math.max(1, n - clock)); clock = n; let fin = null, lean = clamp(tilt, 5);
  if (ride) {
    const k = Math.max(0, Math.min(1, (n - ride.t0) / ride.dur)), e = k < .5 ? 2*k*k : 1 - (-2*k+2)**2 / 2, was = pos;
    pos = ride.a + (ride.b - ride.a) * e;
    const v = Math.abs(pos - was) * total / unit / dt;
    speed += (Math.min(1, v / .35) - speed) * Math.min(1, dt / 90);
    lean = clamp(heading(Math.sign(ride.b - ride.a)), 24) * Math.min(1, (1 - k) * 5);
    if (speed > .3 && Math.random() < dt / 34) puff(1);
    if (k === 1) { fin = ride.done; ride = null; puff(12, true); }
  } else speed *= Math.exp(-dt / 130);
  tilt += (lean - tilt) * Math.min(1, dt / 70);
  face += (faceTo - face) * Math.min(1, dt / 60); if (Math.abs(faceTo - face) < .02) face = faceTo;
  bits = bits.filter(b => {
    b.age += dt; if (b.age > b.life) { b.el.remove(); return false; }
    b.x += b.vx * dt; b.y += b.vy * dt; b.vy += .00032 * unit * dt;
    b.el.setAttribute("cx", b.x); b.el.setAttribute("cy", b.y); b.el.setAttribute("r", b.r); b.el.setAttribute("opacity", 1 - (b.age / b.life) ** 2); return true;
  });
  if (!ride && speed < .01) speed = 0;
  pose();
  raf = ride || speed || bits.length || face !== faceTo ? requestAnimationFrame(frame) : 0;
  if (fin) fin();
}
function mark() { document.querySelectorAll(".stop").forEach((b, i) => b.setAttribute("aria-current", i === stopIdx)); }
// Slides from wherever the sled is now, so a new pick mid-slide just redirects it.
function slide(b, done) {
  ride = null;
  if (calm.matches || Math.abs(pos - b) < 1e-6) { cancelAnimationFrame(raf); raf = 0; place(b); return done(); }
  ride = { a: pos, b, done, t0: performance.now(), dur: 700 + 1700 * Math.abs(b - pos) };
  if (!raf) { clock = ride.t0; raf = requestAnimationFrame(frame); }
}
function go(i) {
  const again = !$("dayCard").hidden && i === stopIdx;
  stopIdx = i; mark(); closeCard();
  if (!again) slide(frac(i), () => openCard(i));
}
function openCard(i) {
  const s = stops[i], card = $("dayCard"), box = $("scene"), b = document.querySelectorAll(".stop")[i];
  card.innerHTML = `<button class="x" data-close aria-label="Close"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button><h2>${esc(s.date ? fmtDate(s.date) : s.day)}</h2><ul>${s.list.map(e => `<li><span class="ico">${eventIcon(e.title)}</span><time>${when(e)}</time><b>${esc(e.title)}</b><span>${esc(e.location || "Location TBA")}</span>${e.status ? `<span class="status">${esc(e.status)}</span>` : ""}<button class="link" data-show="${e.id}" aria-label="Details and add to calendar: ${esc(e.title)}">Details and add to calendar</button></li>`).join("")}</ul>`;
  card.hidden = false;
  card.setAttribute("aria-label", s.date ? fmtDate(s.date) : s.day);
  document.querySelectorAll(".stop").forEach((x, n) => x.setAttribute("aria-expanded", n === i));
  const W = box.clientWidth, half = card.offsetWidth / 2, room = Math.max(half + 16, Math.min(W - half - 16, b.offsetLeft));
  card.style.left = room + "px";
  card.style.transformOrigin = `${b.offsetLeft - room + half}px top`;
  card.style.top = b.offsetTop + 34 + "px";
}
function closeCard(focus) {
  if ($("dayCard").hidden) return;
  $("dayCard").hidden = true;
  document.querySelectorAll(".stop").forEach(x => x.setAttribute("aria-expanded", "false"));
  if (focus) document.querySelectorAll(".stop")[stopIdx].focus({ preventScroll: true });
}
document.addEventListener("click", ev => { const go = ev.target.closest("[data-show]"); if (go) showEvent(go.dataset.show); else if (ev.target.closest("[data-close]")) closeCard(true); else if (!ev.target.closest(".stop,.card")) closeCard(); });
document.addEventListener("keydown", ev => { if (ev.key === "Escape") closeCard(true); });

/* ---------- schedule ---------- */
// Featured week always shows, first; other events follow and drop off once they end.
const dayKey = e => e.series === S.featured ? e.date || e.day : "";
function results() {
  const blocks = list => {
    const groups = [];
    for (const e of list) {
      const label = e.date ? fmtDate(e.date) : e.day || "Date TBA", last = groups[groups.length - 1];
      if (last && last.label === label) last.rows.push(e); else groups.push({ label, rows: [e] });
    }
    return groups.map(g => { const d = g.rows[0].date; return `<section class="dayblock"><h3 class="group" data-date="${d}">${d ? `${esc(fmtDate(d, {weekday:"long"}))}<span>${esc(fmtDate(d, {month:"long",day:"numeric"}))}</span>` : esc(g.label)}</h3><div>${g.rows.map(row).join("")}</div></section>`; }).join("");
  };
  const week = events.filter(dayKey), other = events.filter(e => !dayKey(e) && (!e.until || e.until > Date.now()));
  $("schedTitle").textContent = week.length || !other.length ? `${S.featured} schedule` : "Coming up";
  $("results").innerHTML = blocks(week.length ? week : other) || `<p class="empty">Nothing coming up yet.</p>`;
  $("others").hidden = !(week.length && other.length);
  $("otherResults").innerHTML = week.length ? blocks(other) : "";
  live();
}
// Tags what is on now, up next today, and finished. Updates in place, so open events stay open.
function live() {
  const now = Date.now(), today = todayISO(), next = events.find(e => e.date === today && e.start != null && e.at > now);
  const put = (el, text) => { if (el.textContent !== text) el.textContent = text; el.hidden = !text; };
  document.querySelectorAll(".ev").forEach(d => {
    const e = events.find(x => x.id === +d.dataset.id), over = !!e.until && e.until <= now;
    const text = over ? "Finished" : e.start != null && e.at <= now ? "On now" : e === next ? "Up next" : "";
    d.classList.toggle("past", over); put(d.querySelector(".live"), text); d.querySelector(".live").classList.toggle("over", over);
  });
  document.querySelectorAll(".group").forEach(g => g.classList.toggle("today", g.dataset.date === today));
  document.querySelectorAll(".stop").forEach((b, i) => { const t = stops[i]?.date === today; b.classList.toggle("today", t); b.setAttribute("aria-label", (stops[i].date ? fmtDate(stops[i].date) : stops[i].day) + (t ? ", today" : "")); });
}
function showEvent(id) {
  const d = document.querySelector(`.ev[data-id="${id}"]`); if (!d) return;
  closeCard(); d.open = true; d.scrollIntoView({ block: "center" }); d.querySelector("summary").focus({ preventScroll: true });
}

/* ---------- countdown ---------- */
// Counts to the featured week, then to each event inside it, then to whatever is next.
function tick() {
  const now = Date.now(), dated = stops.filter(p => p.date), first = dated[0], upcoming = events.filter(e => e.date && e.start != null && e.until > now);
  let name, at, n;
  if (first && instant(first.date, 0) > now) { name = `${S.featured} starts ${fmtDate(first.date)}`; at = instant(first.date, 0); }
  else if ((n = upcoming.find(e => e.series === S.featured) || upcoming[0])) { name = `${n.at <= now ? "On now" : "Next up"}: ${n.title}`; at = n.at; }
  $("countdown").hidden = !name; if (!name) return;
  if ($("nextName").textContent !== name) $("nextName").textContent = name;
  const s = Math.floor((at - now) / 1000);
  $("digits").innerHTML = s <= 0 ? "" : [[s/86400|0,"days"],[(s/3600|0)%24,"hours"],[(s/60|0)%60,"mins"],[s%60,"secs"]].map(([v, l]) => `<div><b>${v}</b><span>${l}</span></div>`).join("");
}

/* ---------- snowfall ---------- */
function snowfall() {
  const c = $("snow"), x = c.getContext("2d"); let w, h, f = [], on = true, id = 0;
  const size = () => { w = c.clientWidth; h = c.clientHeight; const d = Math.min(devicePixelRatio || 1, 2); c.width = w * d; c.height = h * d; x.setTransform(d, 0, 0, d, 0, 0); f = Array.from({length: Math.min(110, w / 8 | 0)}, () => ({x:Math.random()*w, y:Math.random()*h, r:1+Math.random()*2.6, v:.25+Math.random()*.7, p:Math.random()*6})); };
  const draw = () => { id = 0; if (!on || calm.matches) return; x.clearRect(0,0,w,h); x.fillStyle = "rgba(255,255,255,.85)"; x.beginPath(); for (const k of f) { k.y += k.v; k.p += .01; k.x += Math.sin(k.p) * .3; if (k.y > h) { k.y = -4; k.x = Math.random()*w; } x.moveTo(k.x + k.r, k.y); x.arc(k.x, k.y, k.r, 0, 7); } x.fill(); id = requestAnimationFrame(draw); };
  size(); new ResizeObserver(size).observe(c);
  new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on && !id) draw(); }).observe(c);
}

/* ---------- start ---------- */
$("hall").textContent = S.hall; $("brandImg").alt = `${S.hall} home`; $("headline").textContent = S.headline; $("introText").textContent = S.intro;
document.title = `${S.hall} Events`; $("ig").href = S.instagram; $("links").href = S.links;
if (S.notice) { $("notice").hidden = false; $("notice").textContent = S.notice; }
if (S.weather) { $("weather").hidden = false; $("weather").textContent = S.weather; }
new ResizeObserver(() => { if ($("scene").clientWidth !== sceneW) scene(); }).observe($("scene")); setInterval(tick, 1000); setInterval(live, 20000); load(window.BACKUP_CSV); snowfall();
// Live list: the Google Sheet if one is set, otherwise events.csv. The backup copy shows first and stays if this fails.
fetch(S.sheetUrl || "events.csv", { cache: "no-cache" }).then(r => r.ok ? r.text() : Promise.reject()).then(t => { if (!parseCSV(t).length) throw 0; if (t !== window.BACKUP_CSV) load(t); }).catch(() => { if (!S.sheetUrl) return; $("notice").hidden = false; $("notice").textContent = "Couldn't load the latest schedule, so this is a saved copy. Refresh to try again."; });
})();
