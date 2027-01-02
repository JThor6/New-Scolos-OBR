// DUNGEON CLOCK (Jake, Dec 28 2026), Orb Psalm. The dungeon runs in hours; the GM taps once an hour, when a torch burns out.
// Light: 1 torch = 1 hour, a flask of oil = 4 hours in a lantern, a light spell = 2 hours.
// Food: one ration = one day. A day without: Hungry, -1 on every roll until you eat. Two days: -2 (never worse). A week: carried out.
// Water: a day without -1, two days -2, three days dead. Hunger and thirst don't add up: only the worst counts.
// State (room key com.newscolos/dungeon): { h: hours in, lt: "" | "torch" | "lantern" | "spell", left: hours of light left,
//   ate: { characterId: hour of the last meal }, drank: hour everyone last drank }. Nobody listed in `ate` ate just before going in.
import { useOne } from "./gear.js";
export const BURN = { torch: 1, lantern: 4, spell: 2 }, REST_H = 8;
export const dunNew = () => ({ h: 0, lt: "", left: 0, ate: {}, drank: 0 });
export const dunOk = (s) => !!s && Number.isFinite(s.h);

// What's carried (never what's back in the Stash)
export const isOil = (it) => /\boil\b/i.test(it?.n || "") && !/\blantern$/i.test(String(it?.n || "").trim());
export const KIND = {
  torch: (it) => /\btorch(es)?\b/i.test(it?.n || ""), oil: isOil,
  lantern: (it) => /\blanterns?\b/i.test(it?.n || "") && !isOil(it), ration: (it) => /\brations?\b/i.test(it?.n || ""),
};
const onYou = (it) => it?.where !== "Stash House";
export const carried = (items, k) => (items || []).filter(it => onYou(it) && KIND[k](it)).reduce((a, it) => a + (it.qty || 1), 0);
// ids: the people who are here. Someone marked away took their torches with them (they used to count, and light for free)
const of = (gears, ids) => ids ? ids.map(i => gears?.[i]).filter(Boolean) : Object.values(gears || {});
export const supplies = (gears, ids) => { const out = {}; for (const k of Object.keys(KIND)) out[k] = of(gears, ids).reduce((a, g) => a + carried(g, k), 0); return out; };
export const hasFlint = (gears, ids) => of(gears, ids).some(g => (g || []).some(it => onYou(it) && /\bflint\b|\btinderbox\b/i.test(it?.n || "")));
// One off a gear list: { items, it (the one taken) }, or null when there's none. A bag loses one from inside.
export function takeOne(items, k) {
  const i = (items || []).findIndex(it => onYou(it) && KIND[k](it)); if (i < 0) return null;
  return { items: useOne(items, i), it: { ...items[i], qty: 1 } };
}
// Undo: put it back where it came from (the same bag or pile, else on its own)
export function putBack(items, it) {
  const l = (items || []).map(x => ({ ...x })), i = l.findIndex(x => x.n === it.n && x.where === it.where && /\bbag\b/i.test(x.n));
  if (i >= 0) l[i].qty = (l[i].qty || 1) + 1; else l.push({ ...it }); return l;
}

// Light something. have = supplies(). Returns { s, take } or { err }. take: what comes off someone's gear ("torch", "oil" or "").
export function lightUp(s, k, have) {
  if (s.lt === k && s.left > 0) return { err: `${{ torch: "A torch", lantern: "The lantern", spell: "A light spell" }[k]} is already burning: ${hrs(s.left)} left.` }; // a second tap used to burn a second torch
  const kept = s.kept?.[k] || 0;
  if (k === "torch" && !have.torch && !kept) return { err: "Nobody is carrying a torch." };
  if (k === "lantern" && !have.lantern) return { err: "Nobody is carrying a lantern." };
  if (k === "lantern" && !have.oil && !kept) return { err: "Nobody is carrying lantern oil." };
  const n = putOut(s), { [k]: _, ...rest } = n.kept || {};
  return { s: { ...n, lt: k, left: kept || BURN[k] || 0, kept: rest }, take: kept ? "" : { torch: "torch", lantern: "oil" }[k] || "", kept: kept > 0 };
}
// The light goes out on purpose: a lantern keeps its oil and a torch keeps what's left of it. A spell is gone.
export const putOut = (s) => ({ ...s, kept: s.lt && s.lt !== "spell" && s.left > 0 ? { ...(s.kept || {}), [s.lt]: s.left } : s.kept || {}, lt: "", left: 0 });
// An hour goes by. The next torch (or flask) is lit by itself; with none left it goes dark.
export function hourPass(s, have) {
  const n = { ...s, h: s.h + 1 }; if (!s.lt) return { s: n, take: "" };
  n.left = s.left - 1; if (n.left > 0) return { s: n, take: "" };
  const next = { torch: "torch", lantern: "oil" }[s.lt];
  if (next && have[next] > 0) return { s: { ...n, left: BURN[s.lt] }, take: next };
  return { s: { ...n, lt: "", left: 0 }, take: "", dark: true };
}
// A night in the dungeon: the hours go by with the light out
export const restNight = (s) => ({ ...putOut(s), h: s.h + REST_H });
export const ateNow = (s, ids) => ({ ...s, ate: { ...(s.ate || {}), ...Object.fromEntries(ids.map(i => [i, s.h])) } });
export const drankNow = (s) => ({ ...s, drank: s.h });
// Who eats when everyone eats: not someone who already ate this hour (a second tap ate a second ration)
export const whoEats = (s, ids) => ids.filter(i => (s.ate?.[i] || 0) !== s.h);
// Nobody is left out of `ate`: someone who joins on day two walks in fed, not starving
export const joinIn = (s, ids) => { const miss = ids.filter(i => s.ate?.[i] == null); return miss.length ? ateNow(s, miss) : s; };
// Hungry people with no food of their own: whose ration each one gets, always from whoever has the most left. Shorter than hungry = not enough
export function sharePlan(gears, hungry, ids) { const n = Object.fromEntries(ids.map(i => [i, carried(gears?.[i], "ration")])), out = [];
  for (let k = 0; k < hungry.length; k++) { const from = ids.reduce((a, i) => n[i] > (n[a] || 0) ? i : a, ""); if (!from) break; n[from]--; out.push(from); } return out; }
// v counts every change: news from the room that's older than what's on screen is dropped (a slow echo could take an hour back)
export const newer = (cur, inc) => !cur || cur.v == null || inc?.v == null || inc.v >= cur.v;

const DAY = 24;
export function hunger(s, id) { const d = Math.floor((s.h - (s.ate?.[id] || 0)) / DAY);
  return d >= 7 ? { v: -2, w: "Starving", out: "collapsed and has to be carried out" } : d >= 2 ? { v: -2, w: "Starving" } : d >= 1 ? { v: -1, w: "Hungry" } : { v: 0, w: "" }; }
export function thirst(s) { const d = Math.floor((s.h - (s.drank || 0)) / DAY);
  return d >= 3 ? { v: -2, w: "Dying of thirst", out: "dies of thirst" } : d >= 2 ? { v: -2, w: "Parched" } : d >= 1 ? { v: -1, w: "Thirsty" } : { v: 0, w: "" }; }
// The one that counts: the worst of the two, never both
export function need(s, id) { const a = hunger(s, id), b = thirst(s); if (b.out) return b; if (a.out) return a; return b.v < a.v ? b : a; }
export const needText = (n) => !n.v ? "fine" : n.out ? `${n.w}: ${n.out}` : `${n.w}, ${n.v} on every roll`;

const hrs = (n) => `${n} hour${n === 1 ? "" : "s"}`, many = (n, w, p = w + "s") => `${n} ${n === 1 ? w : p}`;
export const timeText = (h) => h < DAY ? hrs(h) : many(Math.floor(h / DAY), "day") + (h % DAY ? `, ${hrs(h % DAY)}` : "");
export function lightText(s, have) {
  if (!s.lt) return "Dark. Nobody can see.";
  const spare = s.lt === "torch" ? `, ${have.torch ? many(have.torch, "more torch", "more torches") : "and it's the last one"}` : s.lt === "lantern" ? `, ${have.oil ? many(have.oil, "more flask") + " of oil" : "and that's the last of the oil"}` : "";
  return `${{ torch: "Torch", lantern: "Lantern", spell: "Magic light" }[s.lt]}: ${hrs(s.left)} left${spare}.`;
}
// The message players get. people: [{ id, name }]
export function statusText(s, people, have) {
  const bad = (people || []).map(p => [p.name, need(s, p.id)]).filter(([, n]) => n.v), same = bad.length > 1 && bad.length === people.length && new Set(bad.map(([, n]) => needText(n))).size === 1;
  return [`TIME: ${s.h ? timeText(s.h) + " in the dungeon." : "You just walked in."}`, `LIGHT: ${lightText(s, have)}`,
    !bad.length ? "FOOD AND WATER: Everyone is fine." : same ? `FOOD AND WATER: Everyone is ${needText(bad[0][1])}.` : `FOOD AND WATER: ${bad.map(([n, x]) => `${n} is ${needText(x)}`).join(". ")}.`,
    `RATIONS LEFT: ${have.ration || 0}`].join("\n");
}
// The GM's reminder at the bottom of the tab. The words are the Combat Rules tab's; the numbers are the ones this file uses.
export const DUN_RULES = [
  ["The clock does this", [
    `Torch: ${hrs(BURN.torch)}. Lantern: ${BURN.lantern} hours a flask of oil. Light spell: ${BURN.spell} hours.`,
    "When one burns out the next torch or flask lights by itself and comes off whoever has one. None left: it's dark.",
    "One light at a time for the whole party. Put it out early and it keeps what's left.",
    "Food: one ration a day each. Everyone walks in fed. A day without: Hungry, -1 on every roll until they eat. Two days: -2, never worse. A week: they collapse and have to be carried out.",
    "Water: a day without, -1. The second day, -2. The third day without water, they die.",
    "Hunger and thirst don't add up. Only the worst one counts."]],
  ["You do this", [
    "Tap AN HOUR PASSES about once an hour of game time. Nothing moves by itself.",
    "Hunger and thirst are not added to rolls. Tell them, or tap -1 / -2 under NEXT ROLL.",
    "No player sees in the dark. Only enemies do. Somebody has to hold the light.",
    "Lighting a torch or lantern takes flint and steel. One of them having it is enough.",
    "A light spell costs its caster 2 spell points. They take those off their own sheet.",
    "Rest is 8 hours with the light out. Wounds only heal on a night of real rest (an inn, a safe place): every wound moves one step left.",
    "Ate something else (a monster, a friend's food)? Tap their name."]],
];
