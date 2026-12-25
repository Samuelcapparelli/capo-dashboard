// Updates und Sperre. Eigenes Skript, unabhängig von main.js: Selbst wenn die App einmal nicht startet, holt es die nächste Version.
// Während einer Veröffentlichung (tools/publish.mjs) ist das Dashboard gesperrt und öffnet sich von selbst, sobald die neue
// Version vollständig geladen ist. Grundlage ist version.json auf der Website: { version, gesperrt, seit }.
// Gegen Aussperren: Ohne Netz oder Antwort wird nicht gesperrt, eine Sperre gilt höchstens 10 Minuten und auf das Laden
// einer neuen Version wartet das Dashboard höchstens 90 Sekunden (danach läuft die bisherige weiter).
import { VERSION } from "./config.js";

const MAX_SPERRE = 10 * 60e3, MAX_LADEN = 90e3, TAKT = 60e3, TAKT_ZU = 4e3;
const TEXT = {
  anpassung: ["Dashboard wird angepasst", "Es ist kurz gesperrt und öffnet sich von selbst, meist nach 2 bis 4 Minuten. Deine Eingaben sind gespeichert."],
  laden: ["Neue Version wird geladen", "Nur einige Sekunden, dann geht es von selbst weiter."],
};
const $ = id => document.getElementById(id);
let reg = null, grund = "", bis = 0, ladenSeit = 0, verzichtet = "", timer = 0;

// Offenes Eingabefenster zuerst fertig ausfüllen lassen, erst dann sperren oder neu laden
const wennFrei = fn => { if ($("sheet").hidden) fn(); else setTimeout(() => wennFrei(fn), 700); };
const neuLaden = () => wennFrei(() => location.reload());

function zeige(g) {
  if (g === grund) return;
  grund = g;
  const box = $("sperre");
  if (g) { $("sperre-titel").textContent = TEXT[g][0]; $("sperre-text").textContent = TEXT[g][1]; }
  wennFrei(() => {
    const zu = !!grund;
    if (box.hidden !== zu) return;
    document.querySelectorAll("[data-bg]").forEach(e => { e.inert = zu; });
    box.hidden = !zu;
    if (zu) box.focus({ preventScroll: true });
  });
}

async function pruefen() {
  clearTimeout(timer);
  if (document.hidden) return; // geht beim Zurückkehren weiter
  let live = null;
  try {
    const r = await fetch(`version.json?t=${Date.now()}`, { cache: "no-store", signal: AbortSignal.timeout(6000) });
    if (r.ok) live = await r.json();
  } catch { /* offline */ }
  const jetzt = Date.now();
  let g = "";
  if (!live) g = jetzt < bis ? grund : ""; // kurzer Netzausfall während einer Sperre: Sperre bleibt bis zu ihrem Ende
  else if (live.gesperrt && jetzt - Date.parse(live.seit) < MAX_SPERRE) { g = "anpassung"; bis = Date.parse(live.seit) + MAX_SPERRE; ladenSeit = 0; }
  else if (reg && live.version && live.version !== VERSION && live.version !== verzichtet) {
    ladenSeit ||= jetzt; bis = ladenSeit + MAX_LADEN;
    if (jetzt < bis) { g = "laden"; await holen(live.version); } else { verzichtet = live.version; ladenSeit = 0; }
  } else ladenSeit = 0;
  zeige(g);
  timer = setTimeout(pruefen, g ? TAKT_ZU : TAKT);
}
// Neue Version anstossen. Ist sie schon fertig installiert, nur diese Seite aber noch alt: einmal neu laden
async function holen(version) {
  const merk = "dash.neu";
  if (!reg.installing && !reg.waiting && await caches.has(version) && sessionStorage.getItem(merk) !== version) {
    sessionStorage.setItem(merk, version); return neuLaden();
  }
  reg.update().catch(() => {});
}

// Offline-Cache nur im echten Betrieb (https); lokal stört er beim Entwickeln. Mit ?sw=1 lokal testbar.
if ("serviceWorker" in navigator && (location.protocol === "https:" || new URLSearchParams(location.search).has("sw"))) {
  const sw = navigator.serviceWorker;
  // Neue Version ist aktiv: einmal neu laden (beim allerersten Besuch nicht nötig)
  if (sw.controller) sw.addEventListener("controllerchange", neuLaden, { once: true });
  sw.register("sw.js").then(r => { reg = r; }, () => {}).finally(() => { if (VERSION !== "lokal") pruefen(); });
  // Die Home-Bildschirm-App bleibt oft tagelang offen: beim Zurückkehren sofort nachsehen
  document.addEventListener("visibilitychange", () => { if (!document.hidden && VERSION !== "lokal") pruefen(); });
}
