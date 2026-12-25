// Ansicht «CAPO Content»: Content-Kalender aus «CAPO Marketing» (Monat oder Liste), Nächstes, Offenes, Aufrufe.
// Nur lesen: bearbeitet wird der Plan im Artefakt, der Knopf oben führt dorthin.
import * as plan from "../plan.js";
import * as store from "../store.js";
import { esc, todayISO, addISO, mondayISO, pd, iso, dMid, dLong, dShort, rel, num, plural, diffDays, MON_LONG, WD } from "../util.js";
import { card, errorBox, I, openSheet, bar } from "../ui.js";

let cursor = null; // erster Tag des gezeigten Monats
const monthOf = d => `${d.slice(0, 7)}-01`;
const filter = () => store.get("ui.content.filter", "alle");
const mode = () => store.get("ui.content.mode", innerWidth < 700 ? "liste" : "monat");

export const hero = () => {
  const n = plan.data() ? plan.upcoming().filter(e => plan.groupOf(e) !== "intern").length : 0;
  return { title: "Content-Kalender", sub: n ? `CAPO, ${plural(n, "Beitrag", "Beiträge")} geplant` : "CAPO" };
};

const icon = e => `<span class="kn" data-kanal="${plan.groupOf(e)}" aria-hidden="true">${I[plan.groupOf(e)]}</span>`;
export const statusPill = (e, today) => {
  if (plan.isOpen(e) && e.datum && e.datum < today) return '<span class="pill warn">Status prüfen</span>';
  const cls = plan.isDone(e) ? "ok" : e.status === "entwurf" ? "warn" : e.status === "geplant" ? "" : "line";
  return `<span class="pill ${cls}">${plan.isDone(e) ? I.check : ""}${esc(plan.STATUS[e.status] || e.status)}</span>`;
};

export function render(ctx) {
  if (!ctx.bwl.ok) return `<div class="grid">${card({ cls: "s12", title: "Content-Kalender", body: errorBox("Content-Plan", ctx.bwl.error) })}</div>`;
  if (!plan.data()) return `<div class="grid">${card({ cls: "s12", icon: "content", tint: "content", title: "Noch kein Content-Plan", body: '<p class="empty">Der Plan aus «CAPO Marketing» ist noch nicht im Sync. In Claude Code «Dashboard synchronisieren» sagen, dann erscheint er hier.</p>' })}</div>`;
  const today = todayISO();
  cursor ||= monthOf(today);
  return `<div class="grid">
    ${nextCard(today)}
    ${listCard(today)}
    ${calendarCard(today)}
    <div class="s12 trio">
      ${checkCard(today)}
      ${backlogCard()}
      ${viewsCard()}
      ${channelsCard()}
    </div>
  </div>`;
}

function nextCard(today) {
  const up = plan.upcoming(today), n = up.find(e => plan.groupOf(e) !== "intern") || up[0];
  const link = plan.data().url ? `<a class="card-link" href="${esc(plan.data().url)}" target="_blank" rel="noopener">Bearbeiten${I.extern}</a>` : "";
  if (!n) return card({ cls: "s8 stretch", key: "ct-next", icon: "content", tint: "content", title: "Als Nächstes", head: link, body: '<p class="empty">Nichts geplant. Neue Beiträge in «CAPO Marketing» eintragen.</p>' });
  const rest = up.filter(e => e !== n).slice(0, 3), d = pd(n.datum);
  return card({
    cls: "s8 stretch", key: "ct-next", icon: "content", tint: "content", title: "Als Nächstes", head: link,
    body: `<div class="hero-split">
      <button type="button" class="nextpost" data-act="ct-open" data-id="${esc(n.id)}">
        <span class="datebox"><span>${WD[d.getDay()]}</span><b>${d.getDate()}</b><span>${esc(MON_LONG[d.getMonth()].slice(0, 3))}</span></span>
        <span class="grow"><span class="meta">${esc(cap(rel(n.datum, today)))}</span><span class="lead">${esc(n.titel)}</span>
        <span class="tags">${icon(n)}<span class="small">${esc(plan.channel(n.kanal).kurz || n.kanal)}, ${esc(n.format)}</span>${statusPill(n, today)}</span></span>
      </button>
      ${rest.length ? `<ul class="list plain">${rest.map(e => row(e, today)).join("")}</ul>` : ""}
    </div>`,
  });
}

function listCard(today) {
  const l = plan.data().liste;
  const soon = plan.upcoming(today).filter(e => e.datum <= addISO(today, 13) && plan.groupOf(e) !== "intern").length;
  if (!l) return card({ cls: "s4 q12 stretch", key: "ct-liste", icon: "kalender", tint: "content", title: "Nächste 14 Tage", body: `<p class="num-xl">${soon}</p><p class="meta">Beiträge geplant</p>` });
  const late = l.zielDatum && l.zielDatum < today && l.bestaetigt < l.ziel;
  return card({
    cls: "s4 q12 stretch col", key: "ct-liste", icon: "email", tint: "content", title: "E-Mail-Liste",
    body: `<p class="num-xl">${num(l.bestaetigt)}<span class="unit">von ${num(l.ziel)}</span></p>
      <p class="meta">bestätigte Adressen${l.datum ? `, Stand ${esc(dShort(l.datum))}` : ""}</p>
      <div class="push" data-tint="content">${bar(l.bestaetigt / l.ziel)}</div>
      <p class="small" style="margin-top:12px">${late ? `Zieldatum ${esc(dShort(l.zielDatum))} vorbei, ${num(l.ziel - l.bestaetigt)} fehlen.` : l.bestaetigt >= l.ziel ? "Ziel erreicht." : `Ziel bis ${esc(dMid(l.zielDatum))}.`}${l.unbestaetigt ? ` ${num(l.unbestaetigt)} noch unbestätigt.` : ""}</p>
      <p class="meta">${esc(plural(soon, "Beitrag", "Beiträge"))} in den nächsten 14 Tagen</p>`,
  });
}

function calendarCard(today) {
  const m = mode(), f = filter(), d = pd(cursor);
  const groups = ["alle", ...Object.keys(plan.GROUPS).filter(g => plan.entries().some(e => plan.groupOf(e) === g))];
  return `<section class="card s12" data-key="ct-kal">
    <div class="toolbar">
      <h2 class="title">${esc(MON_LONG[d.getMonth()])} ${d.getFullYear()}</h2>
      <div class="nav-group"><button type="button" class="icon-btn" data-act="ct-nav" data-d="-1" aria-label="Voriger Monat">${I.left}</button><button type="button" class="btn small-btn" data-act="ct-nav" data-d="0">Heute</button><button type="button" class="icon-btn" data-act="ct-nav" data-d="1" aria-label="Nächster Monat">${I.arrow}</button></div>
      <div class="seg" role="group" aria-label="Darstellung">${[["monat", "Monat"], ["liste", "Liste"]].map(([k, l]) => `<button type="button" data-act="ct-mode" data-m="${k}" aria-pressed="${k === m}">${l}</button>`).join("")}</div>
    </div>
    <div class="chips scroll" role="group" aria-label="Kanal filtern">${groups.map(g => `<button type="button" class="chip plain" data-act="ct-filter" data-g="${g}" aria-pressed="${g === f}">${g === "alle" ? "Alle" : `<span class="kn" data-kanal="${g}">${I[g]}</span>${plan.GROUPS[g]}`}</button>`).join("")}</div>
    <div data-swipe="content" data-swap="${m}|${cursor}">${m === "monat" ? month(today, f) : agenda(today, f)}</div>
  </section>`;
}

function month(today, f) {
  const start = mondayISO(cursor), m = pd(cursor).getMonth(), last = iso(new Date(pd(cursor).getFullYear(), m + 1, 0));
  const n = Math.ceil((diffDays(start, last) + 1) / 7) * 7;
  return `<div class="month">${["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"].map(d => `<div class="mh">${d}</div>`).join("")}
    ${[...Array(n)].map((_, i) => {
      const d = addISO(start, i), list = plan.onDay(d, f);
      const show = list.length > 3 ? 2 : 3;
      return `<button type="button" class="mc${pd(d).getMonth() !== m ? " out" : ""}${d === today ? " today" : ""}" data-act="ct-day" data-d="${d}" aria-label="${esc(dLong(d))}, ${esc(plural(list.length, "Eintrag", "Einträge"))}">
        <span class="dn">${pd(d).getDate()}</span>
        ${list.slice(0, show).map(e => chipEv(e, today)).join("")}
        ${list.length > show ? `<span class="more-n">+${list.length - show} weitere</span>` : ""}
      </button>`;
    }).join("")}</div>`;
}
const chipEv = (e, today) => `<span class="cev${plan.isDone(e) ? " done" : plan.isOff(e) ? " off" : e.status !== "geplant" ? " draft" : ""}${plan.isOpen(e) && e.datum < today ? " check" : ""}" data-kanal="${plan.groupOf(e)}">${I[plan.groupOf(e)]}<span>${esc(e.titel)}</span></span>`;

function agenda(today, f) {
  const end = iso(new Date(pd(cursor).getFullYear(), pd(cursor).getMonth() + 1, 0));
  const days = [];
  for (let d = cursor; d <= end; d = addISO(d, 1)) { const l = plan.onDay(d, f); if (l.length) days.push([d, l]); }
  if (!days.length) return '<p class="empty">Keine Einträge in diesem Monat.</p>';
  return `<div class="agenda">${days.map(([d, l]) => `<div class="ag-day${d === today ? " today" : d < today ? " past" : ""}"><p class="ag-d"><b>${pd(d).getDate()}</b><span>${WD[pd(d).getDay()]}</span></p><ul class="list plain">${l.map(e => row(e, today, false)).join("")}</ul></div>`).join("")}</div>`;
}

const row = (e, today, withDate = true) => `<li><button type="button" class="row tapable" data-act="ct-open" data-id="${esc(e.id)}">
    ${icon(e)}<span class="grow"><span class="t1">${esc(e.titel)}</span><span class="t2">${withDate && e.datum ? `${esc(dMid(e.datum))}, ` : ""}${esc(e.format)}${e.zahlen?.aufrufe != null ? `, ${num(e.zahlen.aufrufe)} Aufrufe` : ""}</span></span>
    ${withDate && e.status === "geplant" && e.datum >= today ? "" : statusPill(e, today)}</button></li>`;

function checkCard(today) {
  const st = plan.stale(today), dr = plan.drafts().filter(e => !st.includes(e));
  const list = [...st, ...dr];
  if (!list.length) return "";
  return card({
    key: "ct-check", icon: "ziel", tint: "warn", title: "Braucht dich", sub: String(list.length),
    body: `${st.length ? '<p class="meta" style="margin-bottom:4px">Datum vorbei, im Plan noch offen. Ist es online, den Status in «CAPO Marketing» nachführen.</p>' : ""}
      <ul class="list plain">${list.map(e => row(e, today)).join("")}</ul>`,
  });
}
function backlogCard() {
  const l = plan.undated();
  if (!l.length) return "";
  const li = e => row(e, "0000");
  return card({
    key: "ct-ohne", icon: "liste", tint: "content", title: "Ohne Datum", sub: String(l.length),
    body: `<ul class="list plain">${l.slice(0, 4).map(li).join("")}</ul>
      ${l.length > 4 ? `<button type="button" class="disclose" data-act="disclose" aria-expanded="false" aria-controls="ct-ohne-rest"><span class="small">Weitere anzeigen</span><span class="meta">${l.length - 4}</span>${I.chev}</button><div class="more" id="ct-ohne-rest"><div><ul class="list plain">${l.slice(4).map(li).join("")}</ul></div></div>` : ""}`,
  });
}

// Säulen: letzte 12 Beiträge mit Zahlen. Tippen öffnet den Beitrag, die Linie ist der Durchschnitt.
function viewsCard() {
  const l = plan.measured(12);
  if (l.length < 3) return "";
  const v = l.map(e => e.zahlen.aufrufe), max = Math.max(...v), avg = v.reduce((a, b) => a + b, 0) / v.length, best = v.indexOf(max);
  return card({
    key: "ct-aufrufe", icon: "umfrage", tint: "content", title: "Aufrufe",
    body: `<p class="num-l">${num(avg)}<span class="unit">im Schnitt</span></p><p class="meta">letzte ${l.length} Beiträge mit Zahlen</p>
      <div class="cols" data-tint="content" style="--avg:${(avg / max).toFixed(3)}">${l.map((e, i) => `<button type="button" data-act="ct-open" data-id="${esc(e.id)}" aria-label="${esc(e.titel)}, ${esc(dMid(e.datum))}, ${num(e.zahlen.aufrufe)} Aufrufe" title="${esc(e.titel)}: ${num(e.zahlen.aufrufe)}"><i style="--v:${(v[i] / max).toFixed(3)};--i:${i}"></i>${i === best ? `<b>${num(max)}</b>` : ""}</button>`).join("")}</div>
      <div class="cols-x meta"><span>${esc(dShort(l[0].datum))}</span><span>${esc(dShort(l.at(-1).datum))}</span></div>`,
  });
}
function channelsCard() {
  const ks = plan.data().kanaele.filter(k => k.id !== "strategie" && k.rhythmus && !/^nicht/.test(k.rhythmus));
  if (!ks.length) return "";
  return card({
    key: "ct-kanaele", icon: "content", tint: "content", title: "Rhythmus",
    body: `<ul class="list plain">${ks.map(k => `<li class="row"><span class="kn" data-kanal="${plan.groupOf({ kanal: k.id })}">${I[plan.groupOf({ kanal: k.id })]}</span><span class="grow"><span class="t1">${esc(k.kurz || k.name)}</span><span class="t2">${esc(k.rhythmus)}</span></span></li>`).join("")}</ul>
      <p class="source plain">CAPO Marketing, Stand ${esc(dShort(plan.data().stand.slice(0, 10)))}</p>`,
  });
}

const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
function sheetEntry(id) {
  const e = plan.entries().find(x => x.id === id); if (!e) return;
  const today = todayISO(), z = e.zahlen || {};
  const kpi = (v, l) => v == null ? "" : `<div><p class="num-l">${num(v, v % 1 ? 1 : 0)}</p><p class="meta">${l}</p></div>`;
  openSheet(e.titel, `<div class="tags" style="margin-bottom:16px">${icon(e)}<span class="small">${esc(plan.channel(e.kanal).name)}, ${esc(e.format)}</span>${statusPill(e, today)}</div>
    <p class="lead">${e.datum ? esc(`${dLong(e.datum)}`) : "Ohne Datum"}</p>${e.datum ? `<p class="meta">${esc(cap(rel(e.datum, today)))}</p>` : ""}
    ${z.aufrufe != null ? `<div class="kpis inset">${kpi(z.aufrufe, "Aufrufe")}${kpi(z.likes, "Likes")}${kpi(z.wiedergabe, "Sek. Wiedergabe")}</div>` : ""}
    ${e.notiz ? `<p class="prose">${esc(e.notiz)}</p>` : ""}
    ${e.personas?.length ? `<p class="meta">Für: ${esc(e.personas.join(", "))}</p>` : ""}
    ${plan.data().url ? `<div class="form-actions"><a class="btn" href="${esc(plan.data().url)}" target="_blank" rel="noopener">${I.extern}In CAPO Marketing bearbeiten</a></div>` : ""}`);
}
function sheetDay(d) {
  const l = plan.onDay(d, filter());
  if (l.length === 1) return sheetEntry(l[0].id);
  openSheet(dLong(d), l.length ? `<ul class="list plain">${l.map(e => row(e, todayISO(), false)).join("")}</ul>` : '<p class="empty">Nichts geplant.</p>');
}

export const swipe = (dir, ctx) => { move(dir); ctx.rerender(); };
const move = d => { cursor = d === 0 ? monthOf(todayISO()) : iso(new Date(pd(cursor).getFullYear(), pd(cursor).getMonth() + d, 1)); };
export const actions = {
  "ct-nav": (el, ctx) => { move(Number(el.dataset.d)); ctx.rerender(); },
  "ct-mode": (el, ctx) => { store.set("ui.content.mode", el.dataset.m); ctx.rerender(); },
  "ct-filter": (el, ctx) => { store.set("ui.content.filter", el.dataset.g); ctx.rerender(); },
  "ct-open": el => sheetEntry(el.dataset.id),
  "ct-day": el => sheetDay(el.dataset.d),
};
