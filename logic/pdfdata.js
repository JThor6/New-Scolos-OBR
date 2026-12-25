// What goes on the printed character sheet (Jake, Dec 24 2026). Pure: the page hands in what it already has on screen (the
// sheet's values, the Gear tab, the type tab's powers, Combat Options, the Spell Book) and gets back plain data;
// logic/pdfsheet.js draws it. For taking to a table in the real world: everything known is filled in, the rest is for a pencil.
import { tc } from "./util.js";
import { twoHanded } from "./hands.js";
import { isAmmo, countOf } from "./ammo.js";
import { LOAD_MAX, itemPts, loadPts, TINY_MAX, isBag, grenadeInfo } from "./gear.js";

const s = (x) => String(x ?? "").replace(/\s+/g, " ").trim();
const lines = (x) => s(String(x ?? "").replace(/([^\s.!?:;,])[ \t]*\n\s*/g, "$1. ")); // a line break ends a sentence
const money = (x) => /^\d{4,}$/.test(x) ? x.replace(/\B(?=(\d{3})+$)/g, ",") : x;
// The PDF's plain fonts only know Western letters: swap the usual suspects, drop the rest (an emoji would stop the export)
export function plain(t) {
  return String(t ?? "").replace(/[\u2212\u2010\u2011]/g, "-").replace(/[\u2190-\u21ff\u25b6\u25c0]/g, ">").replace(/[\u00d7\u2715\u2716]/g, "x").replace(/\u00a0|\u2009|\u202f/g, " ")
    .replace(/[^\n\x20-\x7e\u00a1-\u00ff\u2013\u2014\u2018\u2019\u201c\u201d\u2022\u2026\u20ac]/gu, (c) => { const d = c.normalize("NFD").replace(/[^\x20-\x7e]/g, ""); return d; }).replace(/ {2,}/g, " ").trim();
}
// whole sentences up to about `max` letters; one long sentence is cut at a word, with "..."
export function clip(text, max = 170) {
  const t = plain(s(text)).replace(/^\*/, ""); if (t.length <= max) return t;
  const parts = t.split(/(?<=[.!?])(?=\s+["'(]?[A-Z0-9])/); let out = ""; // "10 ft. is" isn't the end of a sentence
  for (const p of parts) { if ((out + p).trim().length > max) break; out += p; }
  if (out.trim()) return out.trim();
  const cut = t.slice(0, max - 3); return cut.slice(0, Math.max(cut.lastIndexOf(" "), 20)).replace(/[,;:\s]+$/, "") + "...";
}
// A power in a line or two, from its rows on the type tab: what it does, then any choice it names that has its own row
// (Meltdown: Surge, Shockwave, Bullet Stop), then when it can be used.
export function shortRule(rules, max = 230) {
  const rs = (rules || []).map(([a, b]) => [s(a), s(b)]).filter(([, b]) => b), at = (re) => rs.find(([a]) => re.test(a));
  const what = at(/^what it does$/i) || rs.find(([a]) => !/^(timing|limits?|example|daily use|the roll)$/i.test(a)) || rs[0]; if (!what) return "";
  const picks = rs.filter(([a, b]) => a !== what[0] && a.length > 3 && a.length < 26 && /^[A-Z]/.test(a) && !/^(timing|limits?|the roll|fail|success)/i.test(a) && what[1].includes(a));
  let out = clip(what[1], picks.length ? Math.min(max, 150) : max);
  for (const [a, b] of picks) out += ` ${a}: ${clip(b, 135)}`;
  const tm = at(/^timing$/i); if (tm) { const t = clip(tm[1], 90); if (!t.endsWith("...") && out.length + t.length < max + picks.length * 140) out += " " + t; }
  return out;
}
// The same power with everything on it but the examples and long lists, for when the page has room
export function fullRule(rules, max = 620) {
  const rs = (rules || []).map(([a, b]) => [s(a), lines(b)]).filter(([a, b]) => b && !/^(example|daily use|contacts?|favors|what a contact|the price|burned|old contacts|your master|on a roll|out of a fight)/i.test(a)); let out = "";
  for (const [a, b] of rs) { const t = clip(b, 330), bit = /^(what it does|timing)$/i.test(a) ? t : `${plain(a)}: ${t}`; if (out && out.length + bit.length > max) break; out += (out ? " " : "") + bit; }
  return out;
}
// A few words beside an item. A grenade's damage and a medkit's healing matter more than how their notes happen to start.
export function itemNote(it, max = 60) {
  const t = s(it?.note), g = /radius/i.test(t) ? grenadeInfo(it) : null, h = /heals? (\d) steps?/i.exec(t);
  if (g?.db != null && g.radius) return `Damage +${g.db}, ${g.radius} ft. radius`;
  if (h && /outside of combat|not? be applied in combat/i.test(t)) return `Heals ${h[1]} step${h[1] === "1" ? "" : "s"}, out of combat`;
  return clip(t.replace(/\b(Basic type: [^.]*|Melee|Ranged|Armor|Two-handed|One-handed|Ammo|Shield|Starting (?:gear|armor|(?:melee |ranged )?weapon))(?:\.\s*|$)/gi, "").trim(), max).replace(/([^.])\.$/, "$1");
}
// A note that's too long ends where a phrase ends, never in "..." (Jake: dots look like something is missing)
export function noteFit(t, ok) { let q = plain(t).replace(/\.{3}$/, ""); if (ok(q) && q === plain(t)) return q;
  while (q) { const cut = Math.max(...[",", ";", ":", ". ", " ("].map(c => q.lastIndexOf(c))); if (cut < 1) return ""; q = q.slice(0, cut).trim(); if (ok(q)) return q; } return ""; }
// "Frag Grenade" six times over -> "Frag Grenade x6"
export function grouped(items) {
  const m = new Map(); for (const it of items) { const n = plain(it.n), k = n.toLowerCase(), c = isAmmo(it) || (it.qty || 1) > 1 ? countOf(it) : 1, was = m.get(k); if (was) { was.c += c; was.many = true; } else m.set(k, { n, c, many: isAmmo(it) || c > 1 }); }
  return [...m.values()].map(x => x.many ? `${x.n} x${x.c}` : x.n);
}
export const CASTER = /^\s*(mage|priest)\s*$/i;
const noRating = (n) => s(n).replace(/\s*\(\+\d+ (?:offense|defense) rating\)\s*$/i, "");
const CO_NAME = (n) => s(n).toLowerCase();

// "Melee Weapon Fighting (Swords, Axes, Knives, Poles)" -> "Melee Weapon Fighting": the list doesn't fit the line
export const skillName = (n) => { const t = plain(n); return t.length > 30 ? t.replace(/\s*\([^)]*\)\s*$/, "") : t; };
// The Gear tab's items -> the slots on the page
export function gearSlots(items) {
  const g = items || [], nm = (it) => plain(it.n) + (isAmmo(it) || (it.qty || 1) > 1 ? ` x${countOf(it)}` : ""), at = (w) => g.find(it => it.where === w);
  const row = (it) => ({ n: nm(it), size: { S: "S", M: "M", L: "L", Worn: "L", Free: "" }[it.size] ?? "S", pts: itemPts({ ...it, where: "Loadout" }), note: itemNote(it, 200) });
  const hand = (w, other) => at(w) ? nm(at(w)) : at(other) && twoHanded(at(other)) ? "(both hands)" : ""; // Orb Psalm two-handers
  const ld = g.filter(it => it.where === "Loadout");
  return { armor: at("Armor") ? nm(at("Armor")) : "", left: hand("Left hand", "Right hand"), right: hand("Right hand", "Left hand"),
    armorNote: itemNote(at("Armor")), leftNote: itemNote(at("Left hand")), rightNote: itemNote(at("Right hand")),
    loadout: ld.filter(it => it.size !== "Free").map(row), used: loadPts(g), max: LOAD_MAX,
    tiny: grouped(ld.filter(it => it.size === "Free")), tinyMax: TINY_MAX, stash: grouped(g.filter(it => it.where === "Stash House")) };
}
// Older sheets with no Gear tab: the Equipped and Inventory columns, as well as they fit
export const gearFromLists = (equipped, inventory) => ({ armor: plain(equipped?.[0] || ""), left: plain(equipped?.[1] || ""), right: plain(equipped?.[2] || ""),
  loadout: [], used: null, max: LOAD_MAX, tiny: [], tinyMax: TINY_MAX, stash: [...(equipped || []).slice(3), ...(inventory || [])].map(plain) });

const SIZE_ORDER = ["trick", "small", "medium", "large", "huge"];
// every spell a Mage can cast: major schools all sizes, minor schools Tricks to Medium
export function mageSpells(book, major, minor) {
  const out = [], seen = new Set(), z = (r) => SIZE_ORDER.indexOf(s(r[1]).toLowerCase());
  for (const [list, top] of [[major, 5], [minor, 3]]) for (const sc of [].concat(list || []).map(s).filter(Boolean)) {
    if (seen.has(sc.toLowerCase())) continue; seen.add(sc.toLowerCase());
    out.push(...(book || []).filter(r => s(r[0]).toLowerCase() === sc.toLowerCase() && s(r[2]) && z(r) >= 0 && z(r) < top).sort((a, b) => z(a) - z(b))
      .map(r => { const [sp, df] = s(r[4]).split("/").map(x => plain(x.trim())); return { school: plain(sc), size: plain(s(r[1])), n: plain(s(r[2])), does: plain(s(r[3])), sp: (sp || "").replace(/\s*SP$/i, ""), diff: df || "" }; })); }
  return out;
}
// The Priest tab's own rows about praying: [title, text], in the order they're on the tab
export function priestPrayers(rows) {
  const out = []; let on = false, stop = false;
  for (const [a0, b0] of rows || []) { const a = s(a0), b = s(b0); if (stop) break;
    if (/^(extraordinary power|the gods$)/i.test(a)) { if (on) stop = true; continue; }
    if (/^(prayer roll|invocations per day)$/i.test(a)) on = true; if (!on || !a || !b || /^(difficulty|invocations left)/i.test(a)) continue;
    out.push([plain(a.replace(/\s{2,}/g, " ")), plain(b)]); }
  return out;
}

// The Mage tab's four summons, short enough for one line of boxes
export const mageSummons = (rows) => (rows || []).map(([a0, b0]) => { const m = /^(Small|Medium|Large|Huge) \((\d+) SP, difficulty (\+\d+)\)/i.exec(s(a0)), b = s(b0), w = /Wounds:\s*([^.]*)/i.exec(b); if (!m || !w) return null;
  return { n: m[1], cost: `${m[2]} SP / ${m[3]}`, nums: plain(b.slice(0, w.index).replace(/ Bonus/g, "").replace(/\.\s*$/, "")), wounds: plain(w[1]) }; }).filter(Boolean);

// o: { orb, values(fn: "C3" -> text), skills: [{ n, attr, level, total, trained }], attrs: [[name, value]], wounds: [bool x7],
//      powers: { always: [{name,text}], daily: [{name,kind,rules}] }, options: [name], optionText: {name: text}, gear, equipped, inventory, notes,
//      book, schools: { major, minor }, typeRows, god, chart: [[from-to, cost]], healUsed, copMax, blank }
export function pdfData(o) {
  const v = (a) => plain(o.V?.(a) ?? ""), type = v("C4"), caster = CASTER.test(type), mage = /mage/i.test(type) && caster, priest = /priest/i.test(type) && caster;
  const opt = Object.fromEntries(Object.entries(o.optionText || {}).map(([k, t]) => [CO_NAME(k), t]));
  const zero = (x) => plain(x) === "+0" ? "0" : x, sk = (x) => ({ ...x, n: skillName(x.n), level: zero(x.level), total: zero(x.total) });
  return {
    orb: !!o.orb, name: v("C3"), type, level: v("F5"), money: money(v("F7")), xp: v("F3"), xpSpent: v("F4"), attrLeft: v("F12"), caster, mage, priest,
    attrs: o.attrs || [], pen: v("C12"), wounds: o.wounds || [], healUsed: o.healUsed || 0,
    used: { combat: /^true$/i.test(v("F6")), utility: /^true$/i.test(v("F8")) },
    combat: { melee: v("H23"), ranged: v("H24"), armor: v("H25") }, copMax: o.copMax ?? (parseInt(v("H28")) || 0),
    trained: (o.skills || []).filter(x => x.trained).map(sk), untrained: (o.skills || []).filter(x => !x.trained).map(sk),
    always: (o.powers?.always || []).filter(x => x.name || x.text).map(x => ({ n: /^always on$/i.test(plain(x.name)) ? "" : plain(x.name), t: clip(x.text, 150), full: clip(x.text, 420) })),
    powers: (o.powers?.daily || []).map(x => ({ n: plain(x.name), kind: caster ? "daily" : x.kind === "utility" ? "utility" : "combat", t: shortRule(x.rules, x.kind === "utility" ? 230 : 400), full: fullRule(x.rules) })),
    options: (o.options || []).map(n => ({ n: tc(plain(n)), t: clip(opt[CO_NAME(n)] || "", 260) })),
    gear: o.gear ? gearSlots(o.gear) : gearFromLists((o.equipped || []).map(noRating), o.inventory), notes: (o.notes || []).map(plain).filter(x => x && !/^(god|major|minor)( school)?:/i.test(x)),
    chart: (o.chart || []).map(([a, b]) => [plain(a), plain(b)]), points: v("F13"), pointsMax: o.pointsMax || "",
    god: plain(o.god || ""), godText: clip((o.typeRows || []).find(([a]) => o.god && s(a).toLowerCase() === s(o.god).toLowerCase())?.[1] || "", 320), schools: o.schools || { major: [], minor: [] }, spells: mage ? mageSpells(o.book, o.schools?.major, o.schools?.minor) : [],
    prayers: priest ? priestPrayers(o.typeRows) : [], summons: mage ? mageSummons(o.typeRows) : [],
  };
}
export const pdfName = (d) => `${(d.name || (d.orb ? "Orb Psalm" : "New Scolos") + " blank").replace(/[^\p{L}\p{N} ._-]/gu, "").trim() || "Character"} - ${d.orb ? "Orb Psalm" : "New Scolos"} Sheet.pdf`;
