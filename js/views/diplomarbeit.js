// Ansicht «Diplomarbeit»: Zeit bis zur Abgabe, Meilensteine, nächste Schritte, Umfrage, Kurzstand, Arbeitszeit
import * as bwl from "../bwl.js";
import { esc, todayISO, dMid, dShort, dFull, rel, mins, hours, addISO, mondayISO, diffDays, plural, num } from "../util.js";
import { card, errorBox, I, bar, rings, source } from "../ui.js";
import { taskRow, timerHtml, timerState } from "./shared.js";

const DA = bwl.DA;
const cleanTitle = t => t.titel.replace(/^Frist:\s*/, "");

// Alles, was die Ansicht und die Karte auf «Heute» brauchen
export function info(today = todayISO()) {
  const D = bwl.data();
  const steps = D.termine.filter(t => t.fach === DA).sort((a, b) => a.datum.localeCompare(b.datum))
    .map(t => ({ ...t, name: cleanTitle(t), done: t.typ === "frist" ? bwl.fristDone(t) : t.datum < today }));
  const abgabe = steps.find(t => t.typ === "frist" && /abgabe/i.test(t.name)) || steps.filter(t => t.typ === "frist").at(-1) || null;
  const start = steps[0]?.datum || D.semester.start;
  const total = abgabe ? Math.max(1, diffDays(start, abgabe.datum)) : 1;
  const all = bwl.tasks().filter(t => t.fach === DA && t.st !== "skip" && !bwl.expired(t, today));
  const open = all.filter(bwl.isOpen).sort((a, b) => a.faellig.localeCompare(b.faellig));
  return {
    steps, abgabe, start, next: steps.find(t => !t.done) || null,
    tage: abgabe ? diffDays(today, abgabe.datum) : null,
    zeit: abgabe ? Math.max(0, Math.min(1, diffDays(start, today) / total)) : 0,
    all, open, done: all.length - open.length, extra: D.diplomarbeit || null, fach: bwl.F(DA),
  };
}

export function hero(ctx) {
  const t = ctx.bwl.ok ? bwl.data().diplomarbeit?.titel : "";
  return { title: "Diplomarbeit", sub: t || "" };
}

export function render(ctx) {
  if (!ctx.bwl.ok) return `<div class="grid">${card({ cls: "s12", title: "Diplomarbeit", body: errorBox("Daten zur Diplomarbeit", ctx.bwl.error) })}</div>`;
  const today = todayISO(), x = info(today);
  if (!x.steps.length && !x.all.length) return `<div class="grid">${card({ cls: "s12", title: "Diplomarbeit", body: '<p class="empty">Im Semesterkompass sind noch keine Termine oder Aufgaben zur Diplomarbeit.</p>' })}</div>`;
  return `<div class="grid">
    ${overview(x, today)}
    ${x.extra?.umfrage ? surveyCard(x.extra.umfrage, today) : workCard(x, today, "s4 q12 stretch")}
    ${milestones(x, today)}
    ${tasksCard(x, today)}
    <div class="s5 stack">
      ${x.extra?.kurzstand?.punkte?.length ? standCard(x.extra) : ""}
      ${x.extra?.umfrage ? workCard(x, today, "") : ""}
      ${factsCard(x)}
    </div>
  </div>`;
}

function overview(x, today) {
  const f = x.all.length ? x.done / x.all.length : 0, n = x.next;
  return card({
    cls: "s8 stretch", key: "da-hero", icon: "da", tint: "da", title: "Bis zur Abgabe",
    body: `<div class="hero-split">
      ${rings([{ v: x.zeit, tint: "da", label: "Zeit seit dem Kick-off" }, { v: f, tint: "gut", label: "Aufgaben erledigt" }],
        { size: 188, w: 19, center: x.tage != null ? `<span class="num-l">${Math.max(0, x.tage)}</span><span class="meta">${x.tage === 1 ? "Tag" : "Tage"}</span>` : "" })}
      <div class="hero-facts">
        ${x.abgabe ? `<p class="lead">${esc(dMid(x.abgabe.datum))} ${esc(x.abgabe.datum.slice(0, 4))}${x.abgabe.zeitText ? `, ${esc(x.abgabe.zeitText)}` : ""}</p>` : ""}
        <dl class="legend">
          <div data-tint="da"><dt><i></i>Zeit seit dem Kick-off</dt><dd>${Math.round(x.zeit * 100)} %</dd></div>
          <div data-tint="gut"><dt><i></i>Aufgaben erledigt</dt><dd>${x.done} von ${x.all.length}</dd></div>
        </dl>
        ${n ? `<div class="nextup" data-tint="da"><p class="meta">Als Nächstes, ${esc(rel(n.datum, today))}</p><p class="t1">${esc(n.name)}</p><p class="meta">${esc(dMid(n.datum))}${n.zeitText ? `, ${esc(n.zeitText)}` : ""}</p></div>` : ""}
      </div>
    </div>`,
  });
}

function surveyCard(u, today) {
  const rest = Math.max(0, u.ziel - u.antworten), days = u.bis ? diffDays(today, u.bis) : null;
  const line = !rest ? "Ziel erreicht." : days == null ? `Noch ${rest} bis zum Ziel.` : days < 0 ? `Umfrage beendet, ${rest} unter dem Ziel.`
    : days === 0 ? `Letzter Tag, noch ${rest} bis zum Ziel.` : `Noch ${rest} in ${plural(days, "Tag", "Tagen")}, das sind rund ${num(rest / days, rest / days < 10 ? 1 : 0)} pro Tag.`;
  return card({
    cls: "s4 q12 stretch col", key: "da-umfrage", icon: "umfrage", tint: "da", title: "Umfrage",
    body: `<p class="num-xl">${u.antworten}<span class="unit">von ${u.ziel}</span></p>
      <p class="meta">gültige Antworten${u.stand ? `, Stand ${esc(dShort(u.stand))}` : ""}</p>
      <div class="push" data-tint="da">${bar(u.antworten / u.ziel)}</div>
      <p class="small" style="margin-top:12px">${esc(line)}</p>
      ${u.bis ? `<p class="meta">Offen bis ${esc(dMid(u.bis))}</p>` : ""}`,
  });
}

function milestones(x, today) {
  const now = x.steps.findIndex(s => !s.done);
  return card({
    cls: "s12", key: "da-meilensteine", icon: "flagge", tint: "da", title: "Meilensteine",
    body: `<ol class="steps" data-tint="da" style="--n:${x.steps.length}">${x.steps.map((s, i) => `<li class="${s.done ? "done" : i === now ? "now" : ""}">
      <span class="step-dot" aria-hidden="true">${s.done ? I.check : ""}</span>
      <p class="step-t">${esc(s.name)}</p>
      <p class="meta">${s.done ? (s.typ === "frist" ? "Erledigt" : esc(dFull(s.datum))) : `${esc(dMid(s.datum))}, ${esc(rel(s.datum, today))}`}</p>
    </li>`).join("")}</ol>`,
  });
}

function tasksCard(x, today) {
  const sunday = addISO(mondayISO(today), 6), month = addISO(today, 30);
  // Am Wochenende gehört die kommende Woche schon zur nächsten Gruppe
  const groups = [["Überfällig", t => t.faellig < today], ["Diese Woche", t => t.faellig >= today && t.faellig <= sunday], ["In den nächsten 30 Tagen", t => t.faellig > sunday && t.faellig <= month], ["Später", t => t.faellig > month]];
  const html = groups.map(([l, f]) => [l, x.open.filter(f)]).filter(([, a]) => a.length)
    .map(([l, a]) => `<h3 class="group" data-key="da-g-${esc(l)}">${esc(l)}</h3><ul class="list" data-key="da-l-${esc(l)}">${a.map(t => taskRow(t, { showFach: false, today })).join("")}</ul>`).join("");
  const done = x.all.filter(t => t.st === "done").sort((a, b) => b.faellig.localeCompare(a.faellig));
  return card({
    cls: "s7", key: "da-aufgaben", icon: "liste", tint: "da", title: "Nächste Schritte", sub: x.open.length ? `${x.open.length} offen` : "",
    body: `${html || '<p class="empty">Alles erledigt. Neue Aufgaben kommen aus dem Semesterkompass.</p>'}
      ${done.length ? `<button type="button" class="disclose" data-key="da-done-b" data-act="disclose" aria-expanded="false" aria-controls="da-done"><span class="group">Erledigt</span><span class="meta">${done.length}</span>${I.chev}</button>
      <div class="more" id="da-done"><div><ul class="list">${done.map(t => taskRow(t, { showFach: false, today })).join("")}</ul></div></div>` : ""}`,
  });
}

function standCard(e) {
  const punkte = e.kurzstand.punkte.filter(p => !/^Thema:/.test(p));
  return card({
    key: "da-stand", icon: "notiz", tint: "da", title: "Kurzstand", sub: e.kurzstand.datum ? dShort(e.kurzstand.datum) : "",
    body: `<ul class="bullets">${punkte.map(p => `<li>${esc(p)}</li>`).join("")}</ul>${source(e.quelle)}`,
  });
}

function workCard(x, today, cls) {
  const z = bwl.lernzeit().filter(l => l.fach === DA), total = z.reduce((a, l) => a + l.minuten, 0);
  const mon = mondayISO(today), week = z.filter(l => l.datum >= mon).reduce((a, l) => a + l.minuten, 0);
  const m = String(x.fach.info || "").match(/(\d{2,3})\s*[–-]\s*(\d{2,3})\s*h/); // «Aufwand ca. 300–400 h»
  const t = timerState();
  return card({
    cls, key: "da-zeit", icon: "uhr", tint: "da", title: "Arbeitszeit",
    head: '<button type="button" class="card-link" data-act="lz-manual" data-fach="da">Nachtragen</button>',
    body: `<p class="num-l">${total < 60 ? total : esc(hours(total))}<span class="unit">${total < 60 ? "min" : "h"}${m ? ` von ca. ${m[1]} bis ${m[2]} h` : ""}</span></p>
      <p class="meta">${total ? `davon ${esc(mins(week))} in dieser Woche` : "Noch nichts erfasst"}</p>
      ${m ? `<div data-tint="da" style="margin:14px 0 16px">${bar(total / 60 / Number(m[1]))}</div>` : '<div style="height:14px"></div>'}
      ${t ? timerHtml() : `<button type="button" class="btn tinted" data-tint="da" data-act="timer-start" data-fach="da">${I.play}An der Diplomarbeit arbeiten</button>`}`,
  });
}

function factsCard(x) {
  const f = x.fach, parts = String(f.dozent || "").split(" · ").filter(Boolean).map(p => { const i = p.indexOf(": "); return i > 0 ? [p.slice(0, i), p.slice(i + 2)] : ["Betreuung", p]; });
  if (f.bewertung) parts.push(["Bewertung", f.bewertung]);
  return card({
    key: "da-eckdaten", icon: "personen", tint: "da", title: "Eckdaten",
    body: `<dl class="facts">${parts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>
      ${f.info ? `<button type="button" class="disclose" data-act="disclose" aria-expanded="false" aria-controls="da-info"><span class="small">Umfang und Vorgaben</span>${I.chev}</button><div class="more" id="da-info"><div><p class="small muted">${esc(f.info)}</p></div></div>` : ""}
      ${f.offen?.length ? `<button type="button" class="disclose" data-act="disclose" aria-expanded="false" aria-controls="da-offen"><span class="small">Offene Punkte</span><span class="meta">${f.offen.length}</span>${I.chev}</button><div class="more" id="da-offen"><div><ul class="bullets">${f.offen.map(o => `<li>${esc(o)}</li>`).join("")}</ul></div></div>` : ""}`,
  });
}
