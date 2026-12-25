// UI-Bausteine: Icons, Sheet, Toast, Karten-Gerüst, Fehlerzustand
import { esc } from "./util.js";
import { spring, rubber, project, reduced, thumbs } from "./motion.js";

const svg = (d, extra = "") => `<svg viewBox="0 0 24 24" aria-hidden="true" ${extra}>${d}</svg>`;
export const I = {
  refresh: svg('<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/>'),
  sun: svg('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>'),
  moon: svg('<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>'),
  auto: svg('<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5v17" /><path d="M12 3.5a8.5 8.5 0 0 1 0 17z" fill="currentColor"/>'),
  close: svg('<path d="M6 6l12 12M18 6L6 18"/>'),
  arrow: svg('<path d="M9 6l6 6-6 6"/>'),
  left: svg('<path d="M15 6l-6 6 6 6"/>'),
  chev: svg('<path d="M6 9l6 6 6-6"/>', 'class="chev"'),
  plus: svg('<path d="M12 5v14M5 12h14"/>'),
  check: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.5l3 3 6-6.5"/></svg>',
  star: svg('<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z" stroke-linejoin="round"/>'),
  play: svg('<path d="M8 5.5v13l10-6.5z" fill="currentColor" stroke="none"/>'),
  stop: svg('<rect x="6.5" y="6.5" width="11" height="11" rx="2" fill="currentColor" stroke="none"/>'),
  user: svg('<circle cx="12" cy="8.5" r="3.8"/><path d="M4.5 20a7.5 7.5 0 0 1 15 0"/>'),
  userOn: svg('<circle cx="12" cy="8.5" r="3.8" fill="currentColor"/><path d="M4.5 20a7.5 7.5 0 0 1 15 0" fill="currentColor"/>'),
  trash: svg('<path d="M4.5 7h15M10 11v6M14 11v6M6.5 7l.8 12.5a1.5 1.5 0 0 0 1.5 1.5h6.4a1.5 1.5 0 0 0 1.5-1.5L17.5 7M9 7V4.5h6V7"/>'),
  // Bereiche
  heute: svg('<circle cx="12" cy="12" r="4.2"/><path d="M12 2.8v2M12 19.2v2M5.5 5.5l1.4 1.4M17.1 17.1l1.4 1.4M2.8 12h2M19.2 12h2M5.5 18.5l1.4-1.4M17.1 6.9l1.4-1.4"/>'),
  studium: svg('<path d="M2.5 9.2 12 4.8l9.5 4.4L12 13.6z"/><path d="M6.5 11.2v4.6c0 1.5 2.5 2.9 5.5 2.9s5.5-1.4 5.5-2.9v-4.6M21.5 9.2v5.3"/>'),
  da: svg('<path d="M6.8 3.5h7.4l4.3 4.3v11.2a1.5 1.5 0 0 1-1.5 1.5H6.8a1.5 1.5 0 0 1-1.5-1.5V5a1.5 1.5 0 0 1 1.5-1.5z"/><path d="M14 3.8V8h4.2M8.6 12h6.6M8.6 15.6h4.4"/>'),
  content: svg('<rect x="3" y="7.2" width="18" height="13" rx="3"/><path d="M6.2 4.4h11.6"/><path d="M10.4 11v5.4l4.6-2.7z" fill="currentColor"/>'),
  kalender: svg('<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.8 9.8h16.4M8 3v3.6M16 3v3.6"/>'),
  liste: svg('<path d="M9.5 6.5h10M9.5 12h10M9.5 17.5h10"/><circle cx="5" cy="6.5" r="1.1" fill="currentColor"/><circle cx="5" cy="12" r="1.1" fill="currentColor"/><circle cx="5" cy="17.5" r="1.1" fill="currentColor"/>'),
  uhr: svg('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.2V12l3.2 2"/>'),
  ziel: svg('<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1" fill="currentColor"/>'),
  flagge: svg('<path d="M5.5 21V4M5.5 4.8c4-2 8 2 13 0v9c-5 2-9-2-13 0"/>'),
  umfrage: svg('<path d="M5 20v-6M12 20V5M19 20v-9"/>'),
  notiz: svg('<path d="M4.5 6.5h15M4.5 12h15M4.5 17.5h9"/>'),
  personen: svg('<circle cx="9" cy="8.5" r="3.3"/><path d="M2.8 19.5a6.2 6.2 0 0 1 12.4 0"/><path d="M15.8 5.6a3.3 3.3 0 0 1 0 5.9M17.6 14.2a6.2 6.2 0 0 1 3.6 5.3"/>'),
  extern: svg('<path d="M9 6.5H6A1.5 1.5 0 0 0 4.5 8v10A1.5 1.5 0 0 0 6 19.5h10a1.5 1.5 0 0 0 1.5-1.5v-3M13 4.5h6.5V11M19.2 4.8 11 13"/>'),
  // Kanäle
  tiktok: svg('<path d="M13.2 3.5v11.3a3.6 3.6 0 1 1-3.6-3.6M13.2 3.5c.3 2.9 2.3 4.7 5.3 4.9"/>'),
  instagram: svg('<rect x="4" y="4" width="16" height="16" rx="4.6"/><circle cx="12" cy="12" r="3.7"/><circle cx="16.5" cy="7.5" r=".6" fill="currentColor"/>'),
  email: svg('<rect x="3" y="5.5" width="18" height="13.5" rx="2.6"/><path d="M3.6 7.6 12 13.6l8.4-6"/>'),
  website: svg('<circle cx="12" cy="12" r="8.5"/><path d="M3.8 12h16.4M12 3.5c5 4.7 5 12.3 0 17M12 3.5c-5 4.7-5 12.3 0 17"/>'),
  intern: svg('<path d="M5.5 21V4M5.5 4.8c4-2 8 2 13 0v9c-5 2-9-2-13 0"/>'),
  wx: {
    sun: svg('<circle cx="12" cy="12" r="4.5"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4L6 18M18 6l1.4-1.4"/>'),
    cloudsun: svg('<path d="M8 4.5v1.2M3.8 6.3l.9.9M2.5 10.5h1.2M12.2 6.3l-.9.9"/><path d="M5.6 11.6a3.5 3.5 0 0 1 6-3.2"/><path d="M8 19.5h9.5a3.5 3.5 0 0 0 .3-7 5 5 0 0 0-9.6 1.2A3 3 0 0 0 8 19.5z"/>'),
    cloud: svg('<path d="M7 18.5h10.5a4 4 0 0 0 .4-8 5.5 5.5 0 0 0-10.6 1.4A3.3 3.3 0 0 0 7 18.5z"/>'),
    fog: svg('<path d="M4 10h16M3 14h18M6 18h12M7 6h10"/>'),
    rain: svg('<path d="M7 14.5h10.5a4 4 0 0 0 .4-8 5.5 5.5 0 0 0-10.6 1.4A3.3 3.3 0 0 0 7 14.5z"/><path d="M8 17.5l-1 3M12 17.5l-1 3M16 17.5l-1 3"/>'),
    snow: svg('<path d="M7 14h10.5a4 4 0 0 0 .4-8 5.5 5.5 0 0 0-10.6 1.4A3.3 3.3 0 0 0 7 14z"/><path d="M8 18h.01M12 20h.01M16 18h.01M10 21.5h.01M14 21.5h.01"/>'),
    storm: svg('<path d="M7 14h10.5a4 4 0 0 0 .4-8 5.5 5.5 0 0 0-10.6 1.4A3.3 3.3 0 0 0 7 14z"/><path d="M12.5 15.5l-2 3.5h3l-2 3.5"/>'),
  },
};

// Karte. icon + tint: farbiges Symbol des Bereichs. «key» hält die Karte beim Aktualisieren wiedererkennbar.
// tap: Die ganze Karte führt zum Bereich (der Link im Kopf spannt sich über die Karte).
export function card({ cls = "", title = "", sub = "", icon = "", tint = "", demo = false, link = null, tap = false, body = "", head = "", id = "", key = "" }) {
  return `<section class="card${tap ? " tap" : ""} ${cls}"${id ? ` id="${id}"` : ""} data-key="${esc(key || id || title)}"${tint ? ` data-tint="${tint}"` : ""}>
    <div class="card-head">
      ${icon ? `<span class="tile">${I[icon]}</span>` : ""}
      <h2 class="card-title">${esc(title)}${sub ? ` <span class="card-sub">${esc(sub)}</span>` : ""}${demo ? ' <span class="demo">Demo</span>' : ""}</h2>
      ${head}${link ? `<button type="button" class="card-link${tap ? " stretch-link" : ""}" data-go="${link}" aria-label="${esc(title)} öffnen">${tap ? "" : "Alle"}${I.arrow}</button>` : ""}
    </div>
    ${body}
  </section>`;
}
// Ringe wie in der Fitness-App: [{ v: 0–1, tint, label }], aussen zuerst
export function rings(list, { size = 168, w = 17, center = "" } = {}) {
  const c = size / 2;
  return `<div class="rings" style="--size:${size}px" role="img" aria-label="${esc(list.map(r => `${r.label} ${Math.round(r.v * 100)} Prozent`).join(", "))}">
    <svg viewBox="0 0 ${size} ${size}">${list.map((r, i) => {
      const rad = c - w / 2 - i * (w + 3), v = Math.max(0, Math.min(1, r.v));
      return `<g data-tint="${r.tint}"><circle class="ring-bg" cx="${c}" cy="${c}" r="${rad}" stroke-width="${w}"/><circle class="ring" cx="${c}" cy="${c}" r="${rad}" stroke-width="${w}" pathLength="100" stroke-dasharray="100 100" stroke-dashoffset="${(100 - v * 100).toFixed(1)}" style="opacity:${v > 0.002 ? 1 : 0}" transform="rotate(-90 ${c} ${c})"/></g>`;
    }).join("")}</svg><div class="rings-c">${center}</div></div>`;
}

export const errorBox = (what, err) => `<div class="error-box" role="alert">
  <p class="t1">${esc(what)} nicht erreichbar</p>
  <p class="t2">${esc(err?.message || err || "Unbekannter Fehler")}. Die anderen Module laufen weiter.</p>
  <button type="button" class="btn" data-act="retry">${I.refresh}Erneut versuchen</button>
</div>`;

/* ---------- Sheet: fährt mit Feder ein, lässt sich jederzeit am Kopf greifen und wegziehen ---------- */
const $ = id => document.getElementById(id);
let lastFocus = null, onCloseFn = null, run = null, y = 0, open = false;
const behind = on => document.querySelectorAll("[data-bg]").forEach(e => { e.inert = on; });
const travel = () => Math.max(1, innerHeight - $("sheet").offsetTop + 40);
function place(v) {
  y = v;
  $("sheet").style.transform = `translate3d(var(--sx, 0), ${v}px, 0)`;
  $("sheet-backdrop").style.opacity = String(Math.max(0, Math.min(1, 1 - v / travel())));
}
function settle(to, velocity = 0) {
  run?.stop();
  const done = () => { run = null; if (!open) { $("sheet").hidden = true; $("sheet-backdrop").hidden = true; $("sheet-body").innerHTML = ""; } };
  if (reduced()) { // ruhige Variante: nur ein- und ausblenden
    place(0);
    for (const el of [$("sheet"), $("sheet-backdrop")]) el.animate(open ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: "both" }).onfinish = el.id === "sheet" ? done : null;
    return;
  }
  run = spring({ from: y, to, velocity, response: 0.38, damping: velocity ? 0.86 : 1, onUpdate: place, onRest: done });
}
export function openSheet(title, html, onClose) {
  const sheet = $("sheet"), bd = $("sheet-backdrop"), fresh = sheet.hidden;
  if (!open) lastFocus = document.activeElement;
  onCloseFn = onClose || null;
  $("sheet-title").textContent = title;
  $("sheet-body").innerHTML = html;
  $("sheet-body").scrollTop = 0;
  sheet.hidden = false; bd.hidden = false; open = true; behind(true);
  if (fresh) place(travel());
  settle(0);
  thumbs(sheet);
  // Formulare: erstes Feld aktivieren. Sonst Fokus aufs Sheet, damit die Tastatur nicht aufgeht
  const first = sheet.querySelector("form .input:not([type=date]):not([type=time])");
  (first || sheet).focus({ preventScroll: true });
  return $("sheet-body");
}
export function closeSheet(velocity = 0) {
  if (!open) return;
  open = false; behind(false);
  settle(travel(), typeof velocity === "number" ? velocity : 0);
  lastFocus?.focus?.({ preventScroll: true });
  const fn = onCloseFn; onCloseFn = null; fn?.();
}
export function initSheet() {
  const sheet = $("sheet"), head = sheet.querySelector(".sheet-head");
  sheet.querySelector("[data-close]").innerHTML = I.close;
  sheet.addEventListener("click", e => { if (e.target.closest("[data-close]")) closeSheet(); });
  $("sheet-backdrop").addEventListener("click", () => closeSheet());
  document.addEventListener("keydown", e => { if (e.key === "Escape") closeSheet(); });
  let d = null;
  head.addEventListener("pointerdown", e => {
    if (e.target.closest("button") || reduced()) return;
    run?.stop(); run = null; head.setPointerCapture(e.pointerId);
    d = { id: e.pointerId, y0: e.clientY - y, pts: [{ y: e.clientY, t: performance.now() }] };
  });
  head.addEventListener("pointermove", e => {
    if (!d || e.pointerId !== d.id) return;
    const v = e.clientY - d.y0;
    d.pts.push({ y: e.clientY, t: performance.now() }); if (d.pts.length > 5) d.pts.shift();
    place(v < 0 ? rubber(v, 260) : v);
  });
  const up = e => {
    if (!d || e.pointerId !== d.id) return;
    const a = d.pts[0], b = d.pts[d.pts.length - 1], v = b.t > a.t ? (b.y - a.y) / (b.t - a.t) * 1000 : 0; d = null;
    if (e.type === "pointerup" && y + project(v) > sheet.offsetHeight * 0.5 && v > -80) { if (open) closeSheet(v); else settle(travel(), v); }
    else { open = true; behind(true); settle(0, v); }
  };
  head.addEventListener("pointerup", up); head.addEventListener("pointercancel", up);
}

/* ---------- Toast mit «Rückgängig» ---------- */
let toastTimer = null;
export function toast(msg, undo) {
  const t = $("toast");
  t.innerHTML = `<span>${esc(msg)}</span>${undo ? '<button type="button">Rückgängig</button>' : ""}`;
  t.hidden = false; void t.offsetWidth; t.classList.add("on");
  if (undo) t.querySelector("button").onclick = () => { undo(); hide(); };
  clearTimeout(toastTimer);
  const hide = () => { clearTimeout(toastTimer); t.classList.remove("on"); toastTimer = setTimeout(() => { t.hidden = true; }, 420); };
  toastTimer = setTimeout(hide, undo ? 5000 : 2600);
}

export const ampel = (level, label) => {
  const txt = { rot: "Risiko", gelb: "Achtung", gruen: "Auf Kurs" }[level];
  return `<span class="amp ${level}"><i aria-hidden="true"></i>${esc(label || txt)}</span>`;
};
export const bar = (frac, hot = false, target = null) => `<div class="bar${hot ? " hot" : ""}" role="img" aria-label="${Math.round(frac * 100)} Prozent">
  <i style="--v:${Math.max(0, Math.min(1, frac || 0)).toFixed(3)}"></i>${target != null ? `<span class="target" style="left:${Math.max(0, Math.min(100, target * 100))}%"></span>` : ""}</div>`;
export const source = q => q ? `<p class="source">${esc(q.datei)}${q.eintrag ? ` · ${esc(q.eintrag)}` : ""}</p>` : "";
