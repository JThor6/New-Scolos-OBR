// AMMO (Jake, Dec 24 2026), Orb Psalm only: "if someone puts it in their inventory, every time they use the attack that
// goes with that weapon, it takes the ammo down." Arrows, quivers, bolts, bags of rocks, shot. New Scolos doesn't track it.
// An ammo item is ONE thing of its size however much is inside; its Qty cell is what's left. It stays when it's empty.
// The first time one is seen it gets its count (from its name, its Qty, or the default) and "Ammo." in its notes, so a
// quiver down to its last arrow is never mistaken for a new one.
import { baseName } from "./basetype.js";
export const AMMO_MAX = 200;      // a quiver, case or pouch holds this many (Jake, Dec 13)
export const AMMO_BUNDLE = 20;    // loose "Arrows" with no number
export const AMMO_LOW = 5;
// The page turns it on in an Orb Psalm room. On globalThis so every copy of this file sees it (see hands.js, Dec 24).
const isOn = () => !!globalThis.__nsOrbAmmo;
export const ammoMode = (v) => { globalThis.__nsOrbAmmo = !!v; };

const MARK = /(^|\.\s*)ammo\.?(\s|$)/i;
export const isAmmo = (it) => MARK.test(String(it?.note || ""));
// how many of anything: ammo can be 0 (an empty quiver), everything else is at least 1
export const countOf = (it) => isAmmo(it) ? Math.max(0, Number(it.qty) || 0) : (it?.qty || 1);

const HOLDER = /\b(quivers?|pouch(?:es)?|bags?|sacks?|cases?|bandoliers?|satchels?)\b/i;
const NOT = /\b(scrolls?|wands?|potions?|cutters?|cloth|silk|linen|lightning|whetstones?)\b/i;
// What a piece of ammo is, by its name: "arrow", "bolt", "stone", "shot", "dart", "any", or "" (not ammo)
export function ammoKind(name) {
  const s = String(name || "").replace(/\s+with\s.*$/i, "").trim(), base = s.replace(/\([^)]*\)/g, " ").replace(/\s*[x×]\s*\d+\s*$/i, "").replace(/\s+/g, " ").trim();
  if (!s || NOT.test(s)) return "";
  const held = HOLDER.test(base), last = base.split(" ").pop() || "", ends = (re) => held ? re.test(s) : re.test(last) || new RegExp(re.source + "\\s+of\\b", "i").test(base);
  // a weapon that only mentions its ammo ("Hand Crossbow (20 bolts)") is still a weapon
  if (/\b(blowgun|blowpipe)\s+(darts?|needles?)\b/i.test(base)) return "dart";
  if (ends(/\b(bolts?|quarrels?)\b/i)) return "bolt";
  if (ends(/\barrows?\b/i)) return "arrow";
  if (/\bsling\s+(bullets?|stones?|shot)\b/i.test(base) || (held && /\b(rocks?|stones?|pebbles?)\b/i.test(s)) || /^(\d+\s+)?((throwing|sling|smooth|river)\s+)*(rocks|stones|pebbles)(\s*[x×]\s*\d+)?$/i.test(base)) return "stone";
  if (ends(/\b(bullets?|cartridges?|balls?)\b/i) && /bullet|cartridge|musket|lead|iron|pistol/i.test(s)) return "shot";
  if (/\b(powder and shot|(lead|musket|pistol)\s+shot)\b/i.test(base) || /\bshot\s+(pouch|bag)\b/i.test(base)) return "shot";
  if (/\bquivers?\b/i.test(base)) return "arrow";
  if (/\bammo\s+pouch\b/i.test(base)) return "shot";
  if (/\b(ammo|ammunition)\b/i.test(base)) return "any";
  return "";
}
const kindOf = (it) => ammoKind(it?.n) || (isAmmo(it) ? "any" : "");
export const AMMO_WORD = { arrow: "arrows", bolt: "bolts", stone: "stones", shot: "shot", dart: "darts", any: "ammo" };

// An item as it comes in (the sheet, a gift, loot, a shop) -> with its count worked out once. Anything else: unchanged.
export function asAmmo(it, force = false) {
  if (!it || (!isOn() && !force) || isAmmo(it) || !ammoKind(it.n)) return it;
  let n = String(it.n).trim(), qty = Math.max(0, Math.round(Number(String(it.qty ?? "").replace(/[^\d.]/g, ""))) || 0);
  if (qty <= 1) { // no count in Qty: a number in the name ("Arrows x20", "Quiver (holds 200)", "Bag of 30 rocks"), else the default
    const m = n.match(/(?:^|[^+\d])(\d{1,3})(?!\d)/);
    if (m) { qty = Number(m[1]);
      n = n.replace(/\s*\((?:\s*(?:holds?|bag|bundle|pack|about|up to|of|full|x|×))*\s*\d{1,3}\s*(?:left|each)?\s*\)/i, "").replace(/\s*[x×]\s*\d{1,3}\b/i, "").replace(/\b\d{1,3}\s*[x×]\s+/i, "").replace(/(^|[^+\d])\d{1,3}(?!\d)\s*/, "$1").replace(/\s{2,}/g, " ").trim();
      n = n ? n[0].toUpperCase() + n.slice(1) : it.n; }
    else qty = HOLDER.test(n) ? AMMO_MAX : /s\)?$/i.test(n) || /shot$/i.test(n) ? AMMO_BUNDLE : 1; }
  return { ...it, n, qty: Math.min(qty, 999), size: /\bquiver/i.test(n) && it.size !== "L" ? "M" : it.size, note: `Ammo. ${it.note || ""}`.trim() };
}
// The GM's AMMO button, for something with an odd name: on / off
export function toggleAmmo(it) {
  if (isAmmo(it)) return { ...it, qty: Math.max(1, it.qty || 1), note: String(it.note).replace(MARK, "$1").trim() };
  return { ...it, note: `Ammo. ${it.note || ""}`.trim() };
}
export function addAmmo(items, i, n) {
  return (items || []).map((x, k) => k === i && isAmmo(x) ? { ...x, qty: Math.max(0, Math.min(Math.max(AMMO_MAX, countOf(x)), countOf(x) + n)) } : { ...x });
}

// What a weapon shoots, by its name (a skill's name can list several)
function weaponKinds(text) {
  const t = String(text || ""), out = [];
  if (/\b(crossbows?|arbalests?)\b/i.test(t)) out.push("bolt");
  if (/\b(?:long|short|war|great|horse)?bows?\b/i.test(t)) out.push("arrow");
  if (/\b(slings?|slingshots?)\b/i.test(t)) out.push("stone");
  if (/\b(flintlocks?|pistols?|muskets?|rifles?|arquebus(?:es)?|blunderbuss(?:es)?|guns?)\b/i.test(t)) out.push("shot");
  if (/\b(blowguns?|blowpipes?)\b/i.test(t)) out.push("dart");
  return out;
}
const THROWN = /\b(throw\w*|javelins?|daggers?|kni(?:fe|ves)|spears?|axes?|hatchets?|shurikens?|darts?|bombs?)\b/i;
const HAND = /^(right|left) hand$/i;

// An attack that shoots: a ranged weapon attack. Not melee, spells, powers' own attacks, or Unconventional Weapons (bombs).
export const isShot = (label, isMelee, isRanged) => { const l = String(label || "");
  return !/spellcast|smite|unconventional|taser|shockwave|^\s*⚡|defen[cs]e/i.test(l) && !isMelee.test(l) && isRanged.test(l); };

// Which ammo this shot takes. null: nothing to track (no ammo owned, or a thrown weapon in hand).
// { i, n, left }: take one from item i, left = what remains after. { out, what, stash }: none left on you.
export function ammoPlan(items, label = "") {
  const g = items || []; if (!g.some(isAmmo)) return null;
  const hands = g.filter(x => HAND.test(x.where)), carried = g.map((x, i) => [x, i]).filter(([x]) => isAmmo(x) && x.where !== "Stash House");
  const said = weaponKinds(label), pick = (ks) => ks.length > 1 && said.length === 1 && ks.includes(said[0]) ? said : ks;
  let kinds = hands.filter(isAmmo).map(kindOf); // a bag of rocks in hand is the weapon
  if (!kinds.length) kinds = pick([...new Set(hands.flatMap(x => weaponKinds(baseName(x))))]);
  if (!kinds.length && hands.some(x => THROWN.test(baseName(x)) && !/starting melee|^melee/i.test(x.note || ""))) return null;
  if (!kinds.length && said.length === 1) kinds = said;
  if (!kinds.length) kinds = [...new Set(g.filter(x => x.where === "Loadout" && !isAmmo(x)).flatMap(x => weaponKinds(baseName(x))))];
  const fits = (x) => !kinds.length || kinds.includes(kindOf(x)) || kindOf(x) === "any";
  const order = (l) => l.sort(([a], [b]) => HAND.test(b.where) - HAND.test(a.where));
  const mine = order(carried.filter(([x]) => fits(x))), hit = mine.find(([x]) => countOf(x) > 0);
  if (hit) return { i: hit[1], n: hit[0].n, left: countOf(hit[0]) - 1, what: AMMO_WORD[kindOf(hit[0])] };
  const stashed = g.find(x => isAmmo(x) && x.where === "Stash House" && fits(x) && countOf(x) > 0);
  if (!mine.length && !stashed) return null;
  return { out: true, what: AMMO_WORD[kindOf(mine[0]?.[0] || stashed)], stash: !!stashed };
}
// Take the shot: the list with one less
export const ammoTake = (items, plan) => plan && !plan.out ? addAmmo(items, plan.i, -1) : items;
// The GM's button on a list. A pile is kept as separate items ("x5" = five rows), so marking one gathers its twins in the
// same place into one count.
export function markAmmo(items, i) {
  const g = items || [], it = g[i]; if (!it) return g; if (isAmmo(it)) return g.map((x, k) => k === i ? toggleAmmo(x) : { ...x });
  const twin = (x) => x.n === it.n && x.where === it.where && !isAmmo(x);
  return g.filter((x, k) => k === i || !twin(x)).map(x => x === it ? toggleAmmo({ ...it, qty: g.filter(twin).reduce((a, t) => a + (t.qty || 1), 0) }) : { ...x });
}
