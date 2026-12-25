// HANDS (Jake, Dec 13 and 24 2026), Orb Psalm only. New Scolos: any weapon is +2 melee / +4 ranged, no two-handed rule.
// Orb Psalm: what's in your hands sets your numbers (Combat Rules tab, "Weapons and Hands"):
//   one-handed melee +1 · two-handed melee +2 · shield +1 armor · hand crossbow (one hand) +2 · bow or crossbow (two hands) +4
//   Armor Bonus = Raw Str + armor (2) + shield (1). Nothing worn: Raw Str as it is. Armor or a shield: at least 0. Both: at least +1.
// A two-hander takes both hands. A one-handed weapon in each hand: Attack Twice's second attack has no -1 (Dec 18).
import { isAmmo } from "./ammo.js"; import { KS_ATTACK, W_MEL } from "./combat.js"; import { baseName } from "./basetype.js";
// The page turns it on in an Orb Psalm room. Kept on globalThis, not in this file: go.html loads the page's copy as
// "hands.js?t=…" while gear.js imports plain "hands.js", so there are two copies and a plain variable only reached one (Dec 24).
const isOn = () => !!globalThis.__nsOrbHands;
export const handsMode = (v) => { globalThis.__nsOrbHands = !!v; };
const inHand = (it) => /^(right|left) hand$/i.test(it?.where || "");

const SHIELD = /\b(shields?|bucklers?)\b/i;
const R1 = /\b(?:hand|pistol|wrist)[- ]?crossbows?\b|\b(?:flintlocks?|pistols?|slings?|slingshots?|blowguns?|blowpipes?)\b/i;
const R2 = /\b(?:long|short|war|great|horse)?bows?\b|\b(?:crossbows?|arbalests?|muskets?|rifles?|arquebus|blunderbuss)\b/i;
const M2 = /\btwo[- ]?hand|\bgreat[- ]?(?:sword|axe|club|hammer)|\b(?:broadsword|claymore|zweihander|halberd|pole[- ]?arm|pole[- ]?axe|pike|glaive|battle[- ]?axe|maul|war[- ]?hammer|sledge ?hammer|scythe|quarterstaff|staff)\b/i;
const M1 = /\b(?:\w*swords?|\w*blades?|kni(?:fe|ves)|daggers?|\w*axes?|clubs?|maces?|spears?|hammers?|rapiers?|cutlass|sabres?|sabers?|scimitars?|flails?|whips?|cleavers?|hatchets?|sickles?|stilettos?|dirks?|cudgels?|javelins?|machetes?)\b/i;
const THROW = /\b(?:throw\w*|javelins?|daggers?|kni(?:fe|ves)|spears?|hatchets?|hand[- ]?axes?)\b/i;
// What an item is in the hand: { k: "melee" | "ranged" | "shield", two, db, thr } or null. Its notes win (the Creator and the
// GM's HELD buttons write them: "One-handed", "Two-handed", "Shield"), then its name; a weapon with a made-up name is one-handed.
export function heldAs(it) {
  if (!it || isAmmo(it)) return null; const n = baseName(it), t = String(it.note || "").replace(/(^|\s)Basic type: [^.]+\./i, " ").trim();
  const says = /\btwo-handed\b/i.test(t) ? true : /\bone-handed\b/i.test(t) ? false : null;
  if (/(^|\.\s*)shield\b/i.test(t) || (SHIELD.test(n) && !M1.test(n.replace(SHIELD, "")))) return { k: "shield", two: false, db: 0 };
  const rn = /\branged\b/i.test(t), mn = /\bmelee\b/i.test(t), rng = rn || (!mn && (R1.test(n) || R2.test(n)));
  if (rng) { if (!R1.test(n) && !R2.test(n) && THROW.test(n) && says !== true) return { k: "melee", two: false, db: 1, thr: true }; // "Throwing knives" picked as a ranged weapon
    const two = says ?? !R1.test(n); return { k: "ranged", two, db: two ? 4 : 2 }; }
  if (mn || M2.test(n) || M1.test(n) || says !== null || /offense rating/i.test(t)) { const two = says ?? M2.test(n); return { k: "melee", two, db: two ? 2 : 1, thr: !two && THROW.test(n) }; }
  return null;
}
export const twoHanded = (it) => isOn() && !!heldAs(it)?.two;
// who has to let go before `it` goes into hand `where` (New Scolos: just what's in that hand)
export const inTheWay = (items, i, where) => { const it = items[i], hand = /hand$/i.test(where);
  return (items || []).filter((x, k) => k !== i && (x.where === where || (hand && inHand(x) && (twoHanded(x) || twoHanded(it))))); };

const CLOTHES = /\b(clothes|clothing|outfit|uniform|formalwear|gown|dress)\b/i;
// The three numbers, and what they come from. No weapon of a kind in hand: the best one carried in the Loadout (out: its name,
// so the roll can say it isn't in hand).
export function handNumbers(items, rawStr) {
  const g = items || [], rs = Number(rawStr) || 0, held = g.filter(inHand).map(x => [x, heldAs(x)]).filter(([, h]) => h), bag = g.filter(x => x.where === "Loadout").map(x => [x, heldAs(x)]).filter(([, h]) => h);
  const best = (l, f) => l.reduce((a, [x, h]) => { const d = f(h); return d != null && (!a || d > a.db) ? { db: d, n: x.n, two: h.two } : a; }, null);
  const find = (f) => { const h = best(held, f); if (h) return h; const b = best(bag, f); return b ? { ...b, out: true } : null; };
  const m = find(h => h.k === "melee" ? h.db : null), r = find(h => h.k === "ranged" ? h.db : null) || find(h => h.thr ? h.db : null);
  const armor = g.find(x => x.where === "Armor" && !CLOTHES.test(baseName(x))), shield = held.find(([, h]) => h.k === "shield")?.[0];
  const sum = rs + (armor ? 2 : 0) + (shield ? 1 : 0), a = armor && shield ? Math.max(1, sum) : armor || shield ? Math.max(0, sum) : sum;
  return { melee: Math.max(0, (m?.db || 0) + rs), ranged: r?.db || 0, armor: a, m, r, shield: shield?.n || "", worn: armor?.n || "", dual: held.filter(([, h]) => h.k !== "shield" && !h.two).length === 2 };
}
// Shared in the room as "melee/ranged/armor" and put on a sheet's values (H23, H24, H25), so every screen agrees
export const handsKey = (h) => `${h.melee}/${h.ranged}/${h.armor}`;
const sg = (n) => n > 0 ? "+" + n : String(n);
export function handsApply(v, key) {
  const p = String(key || "").split("/").map(Number); if (!Array.isArray(v) || p.length !== 3 || p.some(n => !Number.isFinite(n))) return v;
  const out = v.map(r => r); [22, 23, 24].forEach((r, i) => { while (out.length <= r) out.push([]); const row = [...(out[r] || [])]; while (row.length < 8) row.push(""); row[7] = sg(p[i]); out[r] = row; });
  return out;
}
// The GM's HELD buttons: say what an oddly named thing is
export const HOLDS = { "1H": "Melee. One-handed.", "2H": "Melee. Two-handed.", SHIELD: "Shield.", "HAND XBOW": "Ranged. One-handed.", BOW: "Ranged. Two-handed." };
export function setHold(it, k) {
  const rest = String(it.note || "").replace(/(^|\s)(?:(?:starting )?(?:melee|ranged)(?: weapon)?\.\s*)?(?:one|two)-handed\.|(^|\s)shield\./ig, " ").replace(/\s{2,}/g, " ").trim();
  return { ...it, size: "M", note: `${HOLDS[k] || ""} ${rest}`.trim() };
}
export const holdKey = (it) => { const h = heldAs(it); return !h ? "" : h.k === "shield" ? "SHIELD" : h.k === "ranged" ? (h.two ? "BOW" : "HAND XBOW") : h.two ? "2H" : "1H"; };

// CHARACTER CREATOR (Jake, Dec 24): pick what you fight with. a / b: the right and left hand. Bow or crossbow: 40 to start.
export const START_AMMO = 40;
const one = { h: "1H", l: "One-handed weapon", ex: "Shortsword" }, sh = { h: "SHIELD", l: "Shield", ex: "Round shield" }, hx = { h: "HAND XBOW", l: "Hand crossbow", ex: "Hand crossbow" };
export const SETS = [
  { k: "ss", t: "Weapon and shield", a: one, b: sh },
  { k: "11", t: "Two weapons", a: one, b: { ...one, ex: "Dagger" }, x: "better at attacking twice in a turn, later on" },
  { k: "2h", t: "Two-handed weapon", a: { h: "2H", l: "Two-handed weapon", ex: "Greatsword" } },
  { k: "bow", t: "Bow", a: { h: "BOW", l: "Bow", ex: "Longbow" }, ammo: "arrows" },
  { k: "xb", t: "Crossbow", a: { h: "BOW", l: "Crossbow", ex: "Heavy crossbow" }, ammo: "bolts" },
  { k: "hs", t: "Hand crossbow and shield", a: hx, b: sh, ammo: "bolts" },
  { k: "1x", t: "Weapon and hand crossbow", a: one, b: hx, ammo: "bolts" },
];
// Which fighting skills a set uses, and what to say when the character hasn't taken one. Mages and Priests fight with magic: no nagging.
const RNG_SKILL = /ranged weapon|\b(bows?|crossbows?|archery)\b/i, MEL_SKILL = /melee weapon|\b(swords?|kni(?:fe|ves)|blades?|axes?|clubs?|spears?|hammers?)\b/i;
export const setNeeds = (k) => { const s = SETS.find(x => x.k === k); return !s ? [] : [...new Set([s.a, s.b].filter(Boolean).filter(w => w.h !== "SHIELD").map(w => /XBOW|BOW/.test(w.h) ? "ranged" : "melee"))]; };
export function skillGap(k, skills, type) {
  if (/^\s*(mage|priest)\s*$/i.test(type || "")) return "";
  const has = (re) => (skills || []).some(s => re.test(String(s?.name || ""))), miss = setNeeds(k).filter(n => !has(n === "ranged" ? RNG_SKILL : MEL_SKILL)).map(n => n === "ranged" ? "Ranged Weapons" : "Melee Weapon Fighting");
  return miss.length ? `You didn't take ${miss.join(" or ")}, so you'd attack with this untrained (-4). Pick a set that matches your skills, or go back a step and take the skill.` : "";
}
export function startGear(e) {
  const s = SETS.find(x => x.k === e?.set), out = [], name = (v, d) => String(v || "").trim() || d.ex;
  // renamed in the Creator: the basic type picked goes in the notes (logic/kit.js)
  const kind = (it, p) => p && p !== "none" && p.toLowerCase() !== it.n.toLowerCase() ? { ...it, note: `${it.note.replace(/\.$/, "")}. Basic type: ${p}.` } : it;
  if (String(e?.armor || "").trim()) out.push(kind({ n: String(e.armor).trim(), where: "Armor", size: "Worn", qty: 1, note: "Starting armor" }, e.p?.armor));
  if (!s) return out;
  out.push(kind(setHold({ n: name(e.wa, s.a), where: "Right hand", qty: 1, note: "Starting gear." }, s.a.h), e.p?.wa));
  if (s.b) out.push(kind(setHold({ n: name(e.wb, s.b), where: "Left hand", qty: 1, note: "Starting gear." }, s.b.h), e.p?.wb));
  if (s.ammo) out.push({ n: s.ammo === "arrows" ? "Quiver of arrows" : "Quiver of bolts", where: "Loadout", size: "M", qty: START_AMMO, note: "Ammo." });
  return out;
}
// An attack with a kind of weapon that isn't in hand (Dec 24): { n: the one in the Loadout ("" = none on them), kind } or null.
// Bare hands, bombs, spells, powers' own rolls and tasers never count.
export function notHeld(label, hn) {
  const l = String(label || ""); if (!isOn() || !hn || !KS_ATTACK.test(l) || /unconventional|spellcast|^⚡|^kill shot|martial|unarmed|brawl|boxing|taser|wolf's bite/i.test(l)) return null;
  const kind = W_MEL.test(l) ? "melee" : "ranged", w = kind === "melee" ? hn.m : hn.r;
  return w?.out ? { n: w.n, kind } : !w && kind === "ranged" ? { n: "", kind } : null;
}
