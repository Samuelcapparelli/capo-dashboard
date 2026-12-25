// Startansicht «Heute»: Top 3 und Tagesablauf, darunter die drei Bereiche Studium, Diplomarbeit und CAPO Content
import * as bwl from "../bwl.js";
import * as todos from "../todos.js";
import * as plan from "../plan.js";
import { esc, todayISO, addISO, dMid, dLong, dShort, rel, num, hours, mondayISO, pd, zurichNow, toMin, timeOf, isoWeek, plural, WD } from "../util.js";
import { card, errorBox, I, ampel, bar, rings } from "../ui.js";
import { sparkline } from "../charts.js";
import * as cal from "../cal.js";
import { MODULES } from "../config.js";
import { itemRow, timerHtml, importantMails } from "./shared.js";
import * as da from "./diplomarbeit.js";

export function hero() {
  const h = zurichNow().h, today = todayISO();
  return { title: `${h < 11 ? "Guten Morgen" : h < 17 ? "Guten Tag" : "Guten Abend"}, Samuel`, sub: `${dLong(today)}, KW ${isoWeek(today)}` };
}

export function render(ctx) {
  const today = todayISO();
  return `<div class="grid">
    ${top3Card(today)}
    ${timelineCard(ctx, today)}
    ${studiumCard(ctx, today)}
    ${daCard(ctx, today)}
    ${contentCard(ctx, today)}
    ${todoCard(ctx, today)}
    ${MODULES.mails ? mailCard() : ""}
    ${MODULES.capo ? capoCard(ctx) : ""}
    ${fokusCard(ctx, today)}
    ${lernCard(ctx, today)}
  </div>`;
}

export function mount(root, ctx) {
  const el = root.querySelector("#spark-capo");
  if (el && ctx.capo.ok && ctx.capo.data.days.length) sparkline(el, ctx.capo.data.days.slice(-30).map(d => d.umsatz));
}

// Vorschläge für freie Plätze: heute Fälliges, dann die nächsten Aufgaben der kommenden zwei Wochen
function suggestions(today, n) {
  const items = todos.todayItems(today).filter(i => !i.done);
  if (bwl.data()) items.push(...bwl.tasks().filter(t => bwl.isOpen(t) && !bwl.expired(t, today) && t.faellig > today && t.faellig <= addISO(today, 14) && t.art !== "nachbearbeitung")
    .sort((a, b) => a.faellig.localeCompare(b.faellig)).map(t => todos.fromTask(t, dMid(t.faellig))));
  const seen = new Set();
  return items.filter(i => !todos.isTop(i.ref) && !seen.has(i.ref) && seen.add(i.ref)).slice(0, n);
}

function top3Card(today) {
  const items = todos.top3(today), sug = suggestions(today, 3 - items.length), done = items.filter(i => i.done).length;
  const rows = [0, 1, 2].map(i => {
    const it = items[i], s = sug[i - items.length];
    if (it) return `<li class="top-row${it.done ? " done" : ""}" data-key="top-${esc(it.ref)}">
      <button type="button" class="check big hit" role="checkbox" aria-checked="${it.done}" data-act="toggle" data-ref="${esc(it.ref)}" aria-label="${esc(it.titel)}"><span class="n">${i + 1}</span>${I.check}</button>
      <span class="grow"><span class="t1">${esc(it.titel)}</span><span class="t2">${esc(todos.label(it))}</span></span>
      <button type="button" class="star" data-act="star" data-ref="${esc(it.ref)}" aria-pressed="true" aria-label="Aus den Top 3 entfernen">${I.star}</button></li>`;
    if (s) return `<li class="top-row idea" data-key="idea-${esc(s.ref)}"><button type="button" class="idea-btn" data-act="star" data-ref="${esc(s.ref)}" aria-label="Zu den Top 3: ${esc(s.titel)}">
      <span class="check big empty"><span class="n">${i + 1}</span></span><span class="grow"><span class="t1">${esc(s.titel)}</span><span class="t2">Vorschlag aus ${esc(todos.label(s))}${s.info ? `, ${esc(s.info)}` : ""}</span></span><span class="add">${I.plus}</span></button></li>`;
    return `<li class="top-row idea" data-key="frei-${i}"><button type="button" class="idea-btn" data-act="top-pick"><span class="check big empty"><span class="n">${i + 1}</span></span><span class="grow"><span class="t1">Noch frei</span></span><span class="add">${I.plus}</span></button></li>`;
  }).join("");
  return card({
    cls: "s7 q7 stretch", key: "top3", icon: "ziel", tint: "heute", title: "Top 3", sub: items.length ? `${done} von ${items.length} erledigt` : "",
    head: '<button type="button" class="card-link" data-act="top-pick">Wählen</button>', body: `<ol class="top3">${rows}</ol>`,
  });
}

function timelineCard(ctx, today) {
  const now = zurichNow().minutes;
  // Ganztägiges zuerst, dann nach Uhrzeit; Schultermine «abends» ohne Uhrzeit um 17 Uhr einordnen
  const ev = cal.eventsFor(ctx, today, today).map(e => ({ ...e, sort: e.von ? toMin(e.von) : e.zeitText && /abend/i.test(e.zeitText) ? 17 * 60 : -1 }));
  ev.sort((a, b) => a.sort - b.sort);
  let placed = false;
  const line = '<li class="now-line" aria-hidden="true"><span>Jetzt</span></li>';
  const items = ev.map(e => {
    const end = e.bis ? toMin(e.bis) : e.sort + 60, past = e.sort >= 0 && end < now;
    const pre = !placed && e.sort >= 0 && e.sort > now ? (placed = true, line) : "";
    return `${pre}<li class="${e.cal}${past ? " past" : ""}"><p class="when">${esc(e.von ? `${e.von}${e.bis ? ` bis ${e.bis}` : ""}` : e.zeitText || "ganztägig")}</p><p class="what">${esc(e.titel)}</p></li>`;
  }).join("");
  const morgen = cal.eventsFor(ctx, addISO(today, 1), addISO(today, 1));
  return card({
    cls: "s5 q5 stretch", key: "ablauf", icon: "kalender", tint: "kalender", title: "Heute", demo: !ctx.sources.kalender.live, link: "kalender", tap: true,
    body: `${pd(today).getDay() === 2 ? '<p class="pill" style="margin-bottom:12px">Freier Tag für Schule, Lernen, CAPO</p>' : ""}
      ${ev.length ? `<ul class="timeline">${items}${placed ? "" : line}</ul>` : '<p class="empty">Keine Termine heute.</p>'}
      ${morgen.length ? `<p class="meta" style="margin-top:10px">Morgen: ${esc(morgen.slice(0, 2).map(e => `${e.von ? `${e.von} ` : ""}${e.titel}`).join(", "))}${morgen.length > 2 ? ` und ${morgen.length - 2} mehr` : ""}</p>` : ""}`,
  });
}

/* ---------- Die drei Bereiche ---------- */
const line = (label, text, late = false) => `<li><p class="meta${late ? " late" : ""}">${esc(label)}</p><p class="t1">${esc(text)}</p></li>`;

function studiumCard(ctx, today) {
  const base = { cls: "s4 q4 area stretch", key: "b-studium", icon: "studium", tint: "studium", title: "Studium", link: "studium", tap: true };
  if (!ctx.bwl.ok) return card({ ...base, tap: false, body: errorBox("Studiumsdaten", ctx.bwl.error) });
  const ex = bwl.nextExam(today), school = bwl.nextSchoolDay(today), lessons = school ? bwl.lessonsOn(school) : [];
  const mine = bwl.deadlines(today).filter(d => d.fach !== bwl.DA), frist = mine.find(d => d.art !== "Auftrag"), auftrag = mine.find(d => d.art === "Auftrag");
  const second = [auftrag, frist].filter(Boolean).sort((a, b) => a.datum.localeCompare(b.datum))[0];
  return card({ ...base, body: `
    <div class="area-top"><div><p class="num-xl">${ex ? ex.tage : "–"}</p><p class="meta">${ex ? `Tage bis zur Prüfung ${esc(ex.faecher.map(p => bwl.kurz(p.fach)).join(" und "))}` : "Keine Prüfung mehr"}</p></div></div>
    <ul class="lines">
      ${school ? line(`Schule, ${rel(school, today)}`, `${dShort(school)} ${lessons.map(l => bwl.kurz(l.fach)).join(", ")}`) : ""}
      ${second ? line(`${second.art}, ${second.datum < today ? "überfällig" : rel(second.datum, today)}`, `${bwl.kurz(second.fach)}: ${second.titel}`, second.datum < today) : line("Aufträge", "Nichts offen")}
    </ul>` });
}

function daCard(ctx, today) {
  const base = { cls: "s4 q4 area stretch", key: "b-da", icon: "da", tint: "da", title: "Diplomarbeit", link: "diplomarbeit", tap: true };
  if (!ctx.bwl.ok) return card({ ...base, tap: false, body: errorBox("Studiumsdaten", ctx.bwl.error) });
  const x = da.info(today), t = x.open[0], u = x.extra?.umfrage;
  if (!x.steps.length) return card({ ...base, body: '<p class="empty">Noch keine Termine im Semesterkompass.</p>' });
  return card({ ...base, body: `
    <div class="area-top"><div><p class="num-xl">${x.tage != null ? Math.max(0, x.tage) : "–"}</p><p class="meta">Tage bis zur Abgabe</p></div>
      ${rings([{ v: x.zeit, tint: "da", label: "Zeit" }, { v: x.all.length ? x.done / x.all.length : 0, tint: "gut", label: "Aufgaben erledigt" }], { size: 76, w: 9 })}</div>
    <ul class="lines">
      ${t ? line(`Nächster Schritt, ${t.faellig < today ? "überfällig" : rel(t.faellig, today)}`, t.titel, t.faellig < today) : ""}
      ${x.next ? line(`Meilenstein, ${rel(x.next.datum, today)}`, x.next.name) : u ? line("Umfrage", `${u.antworten} von ${u.ziel} Antworten`) : ""}
    </ul>` });
}

function contentCard(ctx, today) {
  const base = { cls: "s4 q4 area stretch", key: "b-content", icon: "content", tint: "content", title: "CAPO Content", link: "content", tap: true };
  if (!ctx.bwl.ok) return card({ ...base, tap: false, body: errorBox("Content-Plan", ctx.bwl.error) });
  if (!plan.data()) return card({ ...base, body: '<p class="empty">Noch kein Content-Plan im Sync.</p>' });
  const n = plan.upcoming(today).find(e => plan.groupOf(e) !== "intern"), st = plan.stale(today).length;
  // Am Sonntag zählt schon die neue Woche: Streifen beginnt heute
  const days = [...Array(7)].map((_, i) => addISO(today, i));
  return card({ ...base, body: `
    <div class="strip" aria-hidden="true">${days.map(d => { const l = plan.onDay(d).filter(e => plan.groupOf(e) !== "intern" && !plan.isOff(e)); return `<span class="${d === today ? "today" : ""}"><small>${WD[pd(d).getDay()]}</small><b>${pd(d).getDate()}</b><i>${l.slice(0, 1).map(e => `<span class="kn" data-kanal="${plan.groupOf(e)}">${I[plan.groupOf(e)]}</span>`).join("")}</i></span>`; }).join("")}</div>
    <ul class="lines">
      ${n ? line(`${n.format}, ${rel(n.datum, today)}`, n.titel) : line("Nächster Beitrag", "Nichts geplant")}
      ${st ? line("Status prüfen", `${plural(st, "Eintrag", "Einträge")} mit Datum vorbei`, true) : ""}
    </ul>` });
}

function todoCard(ctx, today) {
  const items = todos.todayItems(today), open = items.filter(i => !i.done).length;
  // Wenig los heute: zeigen, was danach kommt (ohne die Vorschläge, die schon bei den Top 3 stehen)
  const shown = new Set(suggestions(today, 3 - todos.top3(today).length).map(s => s.ref));
  const soon = items.length < 3 && ctx.bwl.ok ? bwl.tasks().filter(t => bwl.isOpen(t) && !bwl.expired(t, today) && t.faellig > addISO(today, 1) && t.faellig <= addISO(today, 21) && !shown.has(`bwl:${t.id}`) && !todos.isTop(`bwl:${t.id}`))
    .sort((a, b) => a.faellig.localeCompare(b.faellig)).slice(0, 3) : [];
  return card({
    cls: "s5 q12 stretch short", key: "todos", icon: "liste", tint: "heute", title: "To-dos", sub: open ? `${open} offen` : "",
    head: `<button type="button" class="round-btn" data-act="todo-new" aria-label="Neue Aufgabe">${I.plus}</button>`,
    body: `${items.length ? `<ul class="list">${items.map(it => itemRow(it)).join("")}</ul>` : '<p class="empty">Nichts fällig bis morgen.</p>'}
      ${soon.length ? `<h3 class="group" data-key="soon-h">Demnächst</h3><ul class="list" data-key="soon">${soon.map(t => itemRow(todos.fromTask(t, dMid(t.faellig)))).join("")}</ul>` : ""}`,
  });
}

function mailCard() {
  const mails = importantMails(), unread = mails.filter(m => !m.read);
  return card({
    cls: "s3 stretch", key: "mails", title: "Mails", demo: true, link: "mails",
    body: `<p class="num-l">${unread.length}<span class="unit">ungelesen</span></p>
      <ul class="list" style="margin-top:12px">${mails.slice(0, 3).map(m => `<li class="row"><div class="grow"><p class="t1 clip">${esc(m.from)}</p><p class="t2 clip">${esc(m.subj)}</p></div><span class="meta">${esc(timeOf(m.ts))}</span></li>`).join("")}</ul>`,
  });
}

function capoCard(ctx) {
  if (!ctx.capo.ok) return card({ cls: "s5 stretch", key: "shop", title: "CAPO Shop", body: errorBox("Shop-Daten", ctx.capo.error) });
  const { days, offen, besucher, fehler = {} } = ctx.capo.data;
  const sum = n => days.slice(-n).reduce((a, d) => a + d.umsatz, 0), oldest = offen[0];
  const info = [
    fehler.offen ? "Offene Bestellungen nicht verfügbar" : `${offen.length} offene Bestellungen${oldest ? `, älteste ${oldest.alter} Tage` : ""}`,
    besucher ? `${num(besucher.d7)} Besucher in 7 Tagen` : "",
  ].filter(Boolean).join(", ");
  return card({
    cls: "s5 stretch", key: "shop", title: "CAPO Umsatz", demo: !ctx.sources.capo.live, link: "capo",
    body: `${days.length ? `<div class="kpis"><div class="kpi"><p class="big">${num(sum(1))}</p><p class="stat-label">CHF heute</p></div><div class="kpi"><p class="big">${num(sum(7))}</p><p class="stat-label">CHF 7 Tage</p></div></div>
      <div class="spark" id="spark-capo" style="margin:16px 0 4px" aria-label="Umsatz der letzten 30 Tage"></div>` : `<p class="empty">Verkaufszahlen nicht verfügbar: ${esc(fehler.verkauf || "keine Daten")}</p>`}
      <p class="meta">${esc(info)}</p>`,
  });
}

function fokusCard(ctx, today) {
  if (!ctx.bwl.ok) return "";
  const pr = bwl.priorities(today), top = pr[0];
  return card({
    cls: "s4 q6 stretch", key: "fokus", icon: "studium", tint: "studium", title: "Fächer", link: "studium", tap: true,
    body: `<p class="lead">Zuerst ${esc(top.f.name)}</p><p class="meta">${esc(bwl.fokusText(top))}</p>
      <ul class="list plain" style="margin-top:10px">${pr.map(s => `<li class="row slim"><span class="grow">${esc(s.f.name)}</span>${ampel(s.ampel)}</li>`).join("")}</ul>`,
  });
}

function lernCard(ctx, today) {
  if (!ctx.bwl.ok) return "";
  const mon = mondayISO(today), ziel = bwl.budgetFor(mon);
  // Die Diplomarbeit zählt nicht zum Lernbudget
  const ist = Object.entries(bwl.weekLernzeit(mon)).reduce((a, [f, m]) => a + (f === bwl.DA ? 0 : m), 0);
  return card({
    cls: "s3 q6 stretch col", key: "lernzeit", icon: "uhr", tint: "studium", title: "Lernzeit",
    body: `<p class="num-l">${ist < 60 ? `${ist}<span class="unit">min` : `${esc(hours(ist))}<span class="unit">h`} von ${esc(hours(ziel))} h</span></p>
      <p class="meta">diese Woche</p><div data-tint="studium" style="margin:14px 0 16px">${bar(ziel ? ist / ziel : 0)}</div>
      <div class="push">${timerHtml({ compact: true })}</div>`,
  });
}
