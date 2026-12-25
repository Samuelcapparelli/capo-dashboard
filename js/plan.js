// CAPO Content-Plan: Logik zu data.content (Quelle: Artefakt «CAPO Marketing», über sync/content-sync.mjs).
// Hier wird nur gelesen; bearbeitet wird der Plan in «CAPO Marketing».
import * as bwl from "./bwl.js";
import { todayISO, addISO, diffDays } from "./util.js";

export const data = () => bwl.data()?.content || null;
export const entries = () => data()?.eintraege || [];
export const channel = id => data()?.kanaele.find(k => k.id === id) || { id, name: id, kurz: id };

// Kanäle zu Gruppen: Farbe und Symbol gehören zur Gruppe
export const GROUPS = { tiktok: "TikTok", instagram: "Instagram", email: "E-Mail", website: "Website", intern: "Intern" };
export const groupOf = e => /^tiktok/.test(e.kanal) ? "tiktok" : GROUPS[e.kanal] ? e.kanal : "intern";

export const STATUS = { erschienen: "Erschienen", erledigt: "Erledigt", geplant: "Geplant", entwurf: "Entwurf, GO offen", offen: "Offen", verschoben: "Verschoben", abgesagt: "Abgesagt" };
export const isDone = e => e.status === "erschienen" || e.status === "erledigt";
export const isOff = e => e.status === "abgesagt" || e.status === "verschoben";
export const isOpen = e => !isDone(e) && !isOff(e);

const live = () => entries().filter(e => e.datum && isOpen(e));
export const upcoming = (today = todayISO()) => live().filter(e => e.datum >= today);
// Datum vorbei, im Plan aber noch offen: entweder erschienen (Status nachführen) oder verpasst
export const stale = (today = todayISO()) => live().filter(e => e.datum < today);
export const drafts = () => entries().filter(e => e.status === "entwurf");
export const undated = () => entries().filter(e => !e.datum && isOpen(e));
export const onDay = (d, group = "alle") => entries().filter(e => e.datum === d && (group === "alle" || groupOf(e) === group))
  .sort((a, b) => (groupOf(a) === "intern") - (groupOf(b) === "intern"));
export const week = (today, mon) => [...Array(7)].map((_, i) => { const d = addISO(mon, i); return { d, list: onDay(d).filter(e => groupOf(e) !== "intern" && !isOff(e)) }; });
// Beiträge mit gemessenen Aufrufen, älteste zuerst
export const measured = n => entries().filter(e => e.datum && e.zahlen?.aufrufe != null).slice(-n);
export const ageDays = () => data() ? diffDays(data().stand.slice(0, 10), todayISO()) : null;
