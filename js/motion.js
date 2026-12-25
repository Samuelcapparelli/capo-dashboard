// Bewegung: Federn statt fester Abläufe, gezieltes Aktualisieren statt Neuzeichnen, Wischen mit Schwung.
// Grundsatz: Jede Bewegung startet beim aktuellen Bild, lässt sich jederzeit unterbrechen und blockiert keine Eingabe.
export const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

// Kritisch gedämpfte Feder (Response 0.4 s) als CSS-Kurve, mit Ersatz für ältere Browser
const LINEAR = "linear(0, 0.0512, 0.1628, 0.2936, 0.4219, 0.5371, 0.6355, 0.7167, 0.7822, 0.8339, 0.8743, 0.9054, 0.9292, 0.9473, 0.9609, 0.9711, 0.9787, 0.9843, 0.9885, 0.9916, 0.9939, 0.9955, 0.9968, 0.9976, 1)";
export const EASE = globalThis.CSS?.supports?.("transition-timing-function", "linear(0, 1)") ? LINEAR : "cubic-bezier(0.22, 1, 0.36, 1)";

/* ---------- Feder für Gesten: läuft pro Bild, übernimmt die Geschwindigkeit des Fingers ---------- */
export function spring({ from, to, velocity = 0, response = 0.36, damping = 1, onUpdate, onRest }) {
  let x = from, v = velocity, last = performance.now(), raf = 0, on = true;
  const w = 2 * Math.PI / response;
  const tick = now => {
    if (!on) return;
    let dt = Math.min(0.064, Math.max(0, (now - last) / 1000)); last = now;
    while (dt > 0) { const h = Math.min(dt, 0.004); v += (-w * w * (x - to) - 2 * damping * w * v) * h; x += v * h; dt -= h; }
    if (Math.abs(x - to) < 0.4 && Math.abs(v) < 8) { on = false; onUpdate(to); onRest?.(); return; }
    onUpdate(x); raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
  return { stop() { on = false; cancelAnimationFrame(raf); return { x, v }; } };
}
export const rubber = (over, size, c = 0.55) => (over * size * c) / (size + c * Math.abs(over));
export const project = v => (v / 1000) * 0.998 / (1 - 0.998); // wo ein Schwung ausläuft (px/s → px)

/* ---------- Auftritt einer Ansicht: Karten kommen gestaffelt, Balken und Ringe füllen sich (CSS .enter) ---------- */
let enterTimer = 0;
export function enter(root, dir = 0) {
  clearTimeout(enterTimer);
  root.classList.remove("enter"); void root.offsetWidth; root.classList.add("enter");
  enterTimer = setTimeout(() => root.classList.remove("enter"), 1300);
  const cards = [...root.querySelectorAll(".card")].filter(c => !c.parentElement.closest(".card"));
  cards.forEach((c, i) => {
    if (c.getBoundingClientRect().top > innerHeight) return; // Unsichtbares nicht bewegen
    if (reduced()) { c.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160 }); return; }
    c.animate([{ opacity: 0, transform: `translate3d(${dir * 26}px, ${dir ? 0 : 14}px, 0) scale(0.985)` }, { opacity: 1, transform: "none" }],
      { duration: 520, delay: Math.min(i, 7) * 26, easing: EASE, fill: "backwards" });
  });
}

/* ---------- Gezielt aktualisieren: nur ändern, was anders ist; Verschobenes gleitet, Entferntes blendet aus ---------- */
const flips = new WeakMap();
const keyOf = n => n.nodeType === 1 ? n.dataset.key || n.id || null : null;

export function patch(root, html) {
  const tpl = document.createElement("template"); tpl.innerHTML = html;
  const move = !reduced() && !document.hidden;
  const near = r => r.bottom > -160 && r.top < innerHeight + 160 && r.width > 0;
  const before = new Map();
  if (move) for (const el of root.querySelectorAll("[data-key]")) {
    const r = el.getBoundingClientRect();
    if (near(r)) before.set(el, { r, parent: el.parentElement.closest("[data-key]") });
    flips.get(el)?.cancel();
  }
  const base = root.getBoundingClientRect(), swapped = [];
  children(root, tpl.content, swapped);

  for (const s of swapped) slideIn(s.el, s.dir);
  if (!move || !before.size) return;
  // Entfernt: kurzes Ausblenden an der alten Stelle (nur das äusserste Element)
  for (const [el, b] of before) if (!root.contains(el) && !(b.parent && !root.contains(b.parent))) ghost(root, base, el, b.r);
  // Verschoben: vom alten Platz an den neuen gleiten; Kinder nur um den eigenen Anteil
  const delta = new Map();
  for (const [el, b] of before) if (root.contains(el)) { const r = el.getBoundingClientRect(); delta.set(el, { x: b.r.left - r.left, y: b.r.top - r.top }); }
  for (const [el, d] of delta) {
    const p = delta.get(el.parentElement.closest("[data-key]")) || { x: 0, y: 0 };
    const x = d.x - p.x, y = d.y - p.y;
    if (Math.abs(x) < 1 && Math.abs(y) < 1) continue;
    flips.set(el, el.animate([{ transform: `translate3d(${x}px, ${y}px, 0)` }, { transform: "none" }], { duration: 460, easing: EASE }));
  }
  // Neu: einblenden
  for (const el of root.querySelectorAll("[data-key]")) {
    if (before.has(el) || !el.dataset.new) continue;
    delete el.dataset.new;
    if (near(el.getBoundingClientRect())) el.animate([{ opacity: 0, transform: "scale(0.97)" }, { opacity: 1, transform: "none" }], { duration: 380, easing: EASE });
  }
}
function ghost(root, base, el, r) {
  const g = el.cloneNode(true); g.removeAttribute("data-key"); g.removeAttribute("id"); g.setAttribute("aria-hidden", "true"); g.inert = true;
  g.querySelectorAll("[id]").forEach(x => x.removeAttribute("id"));
  Object.assign(g.style, { position: "absolute", left: `${r.left - base.left}px`, top: `${r.top - base.top}px`, width: `${r.width}px`, height: `${r.height}px`, margin: 0, pointerEvents: "none", listStyle: "none", zIndex: 3 });
  root.append(g);
  const a = g.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "scale(0.97)" }], { duration: 200, easing: "ease-out", fill: "forwards" });
  a.onfinish = a.oncancel = () => g.remove();
}
function slideIn(el, dir) {
  if (reduced() || document.hidden) return;
  el.animate([{ opacity: 0, transform: dir ? `translate3d(${dir * 44}px, 0, 0)` : "scale(0.985)" }, { opacity: 1, transform: "none" }], { duration: 460, easing: EASE });
}

function children(from, to, swapped) {
  const next = [...to.childNodes], keys = new Set(next.map(keyOf).filter(Boolean)), have = new Map();
  for (const n of [...from.childNodes]) { const k = keyOf(n); if (!k) continue; if (keys.has(k)) have.set(k, n); else n.remove(); }
  let cur = from.firstChild;
  for (const n of next) {
    const k = keyOf(n);
    let hit = null;
    if (k) { hit = have.get(k); if (hit && hit.nodeName !== n.nodeName) { if (cur === hit) cur = hit.nextSibling; hit.remove(); hit = null; } }
    else { let c = cur; while (c && keyOf(c)) c = c.nextSibling; if (c && c.nodeType === n.nodeType && c.nodeName === n.nodeName) hit = c; }
    if (!hit) { if (n.nodeType === 1 && k) n.dataset.new = "1"; from.insertBefore(n, cur); continue; }
    if (hit === cur) cur = cur.nextSibling; else from.insertBefore(hit, cur);
    node(hit, n, swapped);
  }
  while (cur) { const c = cur; cur = cur.nextSibling; c.remove(); }
}
function node(a, b, swapped) {
  if (a.nodeType !== 1) { if (a.nodeValue !== b.nodeValue) a.nodeValue = b.nodeValue; return; }
  if (a.isEqualNode(b)) return;
  const swap = b.dataset.swap, was = a.dataset.swap;
  attrs(a, b);
  // data-swap: Zeitraum gewechselt (z. B. anderer Monat) → Inhalt ganz tauschen und in Blätterrichtung einschieben
  if (swap !== undefined && was !== swap) {
    a.replaceChildren(...b.childNodes);
    const [m1, d1] = was?.split("|") || [], [m2, d2] = swap.split("|");
    swapped.push({ el: a, dir: m1 === m2 && d1 !== d2 ? (d2 > d1 ? 1 : -1) : 0 });
    return;
  }
  children(a, b, swapped);
}
function attrs(a, b) {
  // Vom Nutzer Aufgeklapptes bleibt offen; Position des Schiebers in Segmenten bleibt für den Übergang stehen
  const openMore = a.classList.contains("more") && a.classList.contains("open");
  for (const { name } of [...a.attributes]) {
    if (b.hasAttribute(name) || name === "style" && a.matches(".seg")) continue;
    a.removeAttribute(name);
  }
  for (const { name, value } of [...b.attributes]) {
    if (name === "aria-expanded" && a.classList.contains("disclose")) continue;
    if (a.getAttribute(name) !== value) a.setAttribute(name, value);
  }
  if (openMore) a.classList.add("open");
}

/* ---------- Schieber hinter der aktiven Auswahl (Tab-Leiste, Segmente) ---------- */
export function thumbs(scope = document) {
  for (const box of scope.querySelectorAll(".seg, .tabs-inner")) {
    const on = box.querySelector('[aria-pressed="true"], [aria-selected="true"]');
    if (!on || !on.offsetWidth) { box.style.setProperty("--o", 0); continue; }
    const first = !box.style.getPropertyValue("--w");
    if (first) box.classList.add("still");
    box.style.setProperty("--x", `${on.offsetLeft}px`); box.style.setProperty("--y", `${on.offsetTop}px`);
    box.style.setProperty("--w", `${on.offsetWidth}px`); box.style.setProperty("--h", `${on.offsetHeight}px`); box.style.setProperty("--o", 1);
    if (first) { void box.offsetWidth; box.classList.remove("still"); }
  }
}

/* ---------- Waagrecht wischen auf [data-swipe]: folgt dem Finger, Schwung entscheidet ---------- */
export function initSwipe(onSwipe) {
  let s = null;
  const end = e => {
    if (!s || e.pointerId !== s.id) return;
    const { el, dx, lock, pts } = s, was = s; s = null;
    if (!lock) return;
    const a = pts[0], b = pts[pts.length - 1], v = b.t > a.t ? (b.x - a.x) / (b.t - a.t) * 1000 : 0;
    const goal = dx + project(v) * 0.35, commit = e.type === "pointerup" && Math.abs(goal) > 110 && Math.sign(goal) === Math.sign(dx);
    addEventListener("click", stopClick, { capture: true, once: true }); setTimeout(() => removeEventListener("click", stopClick, { capture: true }), 60);
    if (commit) { el.style.transform = ""; el.style.opacity = ""; onSwipe(el, dx < 0 ? 1 : -1); return; }
    was.back = spring({ from: rubberX(dx), to: 0, velocity: v * 0.4, response: 0.32, onUpdate: x => { el.style.transform = `translate3d(${x}px,0,0)`; }, onRest: () => { el.style.transform = ""; el.style.opacity = ""; } });
  };
  const stopClick = e => { e.stopPropagation(); e.preventDefault(); };
  const rubberX = dx => rubber(dx, 520, 0.7);
  document.addEventListener("pointerdown", e => {
    const el = e.target.closest?.("[data-swipe]");
    if (!el || e.pointerType === "mouse" || s) return;
    // Lässt sich der Inhalt selbst seitlich scrollen, gehört die Geste dem Scrollen
    for (let p = e.target; p && p !== el.parentElement; p = p.parentElement) if (p.scrollWidth > p.clientWidth + 4 && /auto|scroll/.test(getComputedStyle(p).overflowX)) return;
    s = { id: e.pointerId, el, x: e.clientX, y: e.clientY, dx: 0, lock: false, pts: [] };
  });
  document.addEventListener("pointermove", e => {
    if (!s || e.pointerId !== s.id) return;
    const dx = e.clientX - s.x, dy = e.clientY - s.y;
    if (!s.lock) {
      if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { s = null; return; }
      if (Math.abs(dx) < 10) return;
      s.lock = true; s.el.setPointerCapture?.(e.pointerId);
    }
    s.dx = dx; s.pts.push({ x: e.clientX, t: performance.now() }); if (s.pts.length > 5) s.pts.shift();
    s.el.style.transform = `translate3d(${rubberX(dx)}px,0,0)`;
    s.el.style.opacity = String(1 - Math.min(0.35, Math.abs(dx) / 900));
  }, { passive: true });
  document.addEventListener("pointerup", end);
  document.addEventListener("pointercancel", end);
}
