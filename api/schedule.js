// Plain schedule at /schedule. Works with JavaScript turned off, and reads the same events.csv and config.js as the main page.
const fs = require("fs"), path = require("path"), vm = require("vm");
const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const pad = n => String(n).padStart(2, "0");
const read = f => fs.readFileSync(path.join(process.cwd(), f), "utf8");

function parseCSV(t) {
  const rows = []; let row = [], cell = "", q = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (q) { if (c === '"') { if (t[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
    else if (c === '"') q = true;
    else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\n") { row.push(cell); rows.push(row); row = []; cell = ""; }
    else if (c !== "\r") cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  const head = (rows.shift() || []).map(h => h.trim().toLowerCase().replace(/^﻿/, ""));
  return rows.map(r => Object.fromEntries(head.map((h, i) => [h, (r[i] || "").trim()]))).filter(r => r.title);
}
const addDays = (iso, n) => { const d = new Date(iso + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const fmtDate = iso => new Date(iso + "T12:00:00Z").toLocaleDateString("en-CA", { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" });
const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Toronto", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
function when(e) {
  if (/all/i.test(e.start)) return "All day";
  if (!e.start) return "Time TBA";
  return e.end ? `${e.start} to ${e.end}` : e.start;
}

module.exports = (req, res) => {
  const box = { window: {} }; vm.runInNewContext(read("config.js"), box);
  const S = box.window.SITE || {};
  const events = parseCSV(read("events.csv")).map(r => {
    let date = /^\d{4}-\d{2}-\d{2}$/.test(r.date) ? r.date : "";
    const day = DAYS.find(d => d.toLowerCase() === (r.day || "").toLowerCase());
    if (!date && day && S.weekStart && r.series === S.featured) date = addDays(S.weekStart, DAYS.indexOf(day));
    return { ...r, date, label: date ? fmtDate(date) : day || "Date to be announced" };
  });
  const now = today();
  const week = events.filter(e => e.series === S.featured);
  const other = events.filter(e => e.series !== S.featured && (!e.date || e.date >= now));
  const list = rows => {
    const groups = [];
    for (const e of rows) { const g = groups[groups.length - 1]; if (g && g.label === e.label) g.rows.push(e); else groups.push({ label: e.label, rows: [e] }); }
    return groups.map(g => `<h3>${esc(g.label)}</h3><ul>${g.rows.map(e => `<li><strong>${esc(e.title)}</strong><br>${esc(when(e))}, ${esc(e.location || "Location TBA")}${e.status ? `<br><em>${esc(e.status)}</em>` : ""}${e.description ? `<br>${esc(e.description)}` : ""}${/^https?:\/\//i.test(e.signup || "") ? `<br><a href="${esc(e.signup)}">Sign up</a>` : ""}</li>`).join("")}</ul>`).join("");
  };
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(S.featured)} schedule (plain text) | ${esc(S.hall)}</title>
<style>body{font:18px/1.55 system-ui,sans-serif;color:#1b1e50;max-width:42rem;margin:0 auto;padding:24px 20px 48px}h1{line-height:1.2}h3{margin:28px 0 8px}ul{padding-left:20px}li{margin-bottom:14px}a{color:#262a63}</style></head>
<body><p><a href="/">Back to the full site</a></p>
<h1>${esc(S.hall)}: ${esc(S.featured)} schedule</h1>
${S.notice ? `<p>${esc(S.notice)}</p>` : ""}${S.weather ? `<p><strong>Weather:</strong> ${esc(S.weather)}</p>` : ""}
<h2>${esc(S.featured)}</h2>${list(week) || "<p>Nothing scheduled yet.</p>"}
${other.length ? `<h2>Also around the hall</h2>${list(other)}` : ""}
<p>More on Instagram: <a href="${esc(S.instagram)}">@westernubayfieldhall</a></p></body></html>`;
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("Cache-Control", "public, s-maxage=300, stale-while-revalidate=600");
  res.end(html);
};
