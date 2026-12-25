// BASIC GEAR (Jake, Dec 24 2026): "you need to be just picking what you want... make basic types of all the weapons and armor,
// and players can rename it later." The Character Creator offers these lists in both games; a name of your own is an extra.
// A renamed thing keeps "Basic type: Rapier." in its notes, and every rule reads that instead of the made-up name.
// The draft's equip: p = the basic types picked ("none" = doesn't want one); armor / melee / ranged / wa / wb = the names that count.
import { baseName } from "./basetype.js"; import { ammoKind, isAmmo } from "./ammo.js"; import { heldAs, SETS } from "./hands.js";
import { consumable, isBag, isHealItem, isTaser, isWeapon } from "./gear.js";
export const NONE = "none";
export const KIT = { // New Scolos: every one works the same (melee +2, ranged +4, armor +2)
  armor: ["Standard Armor", "Mesh Armor", "Armored Vest", "Armored Coat", "Armored Robes"],
  melee: ["Combat Knife", "Laser Knife", "Laser Sword", "Cutlass", "Fencing Rapier", "Shock Baton"],
  ranged: ["Slug Pistol", "Laser Pistol", "Laser Revolver", "Laser Rifle", "Shotgun", "Throwing Knives"],
};
export const ORB_ARMOR = ["Leather Armor", "Studded Leather Armor", "Chainmail", "Scale Mail", "Plate Armor", "Armored Robes"];
export const ORB_HELD = { // by what it is in the hand (HOLDS in hands.js)
  "1H": ["Shortsword", "Longsword", "Rapier", "Dagger", "Hand Axe", "Mace", "Spear"],
  "2H": ["Greatsword", "Battle Axe", "Halberd", "Maul", "Quarterstaff"],
  SHIELD: ["Buckler", "Round Shield", "Kite Shield"],
  "HAND XBOW": ["Hand Crossbow"],
};
const ORB_BOW = { bow: ["Longbow", "Shortbow", "Hunting Bow"], xb: ["Light Crossbow", "Heavy Crossbow"] };
// The choices for one hand of a weapon set
export function handList(setKey, slot) { const s = SETS.find(x => x.k === setKey), h = slot === "wa" ? s?.a : s?.b; return !h ? [] : ORB_BOW[setKey] || ORB_HELD[h.h] || []; }
export const listFor = (e, slot, orb) => !orb ? KIT[slot] || [] : slot === "armor" ? ORB_ARMOR : handList(e?.set, slot);
export const slotsFor = (e, orb) => !orb ? ["armor", "melee", "ranged"] : ["wa", "wb"].filter(s => handList(e?.set, s).length).concat("armor");

const own = (e, slot) => { const n = String(e?.[slot] || "").trim(), p = e?.p?.[slot]; return n && n !== p ? n : ""; }; // the player's own name for it
export const ownName = own;
// Tap a basic type. A name they made up stays on it; "none" clears the slot.
export function kitPick(e, slot, v) { const mine = own(e, slot); return { ...e, p: { ...(e.p || {}), [slot]: v }, [slot]: v === NONE ? "" : mine || v }; }
// Type a name (blank = back to the basic type)
export function kitName(e, slot, v) { const p = e.p?.[slot], n = String(v || "").trim().slice(0, 60); return !p || p === NONE ? e : { ...e, [slot]: n || p }; }
// Orb Psalm: tap what's in your hands. Each hand starts on the first basic type (two weapons: a dagger in the off hand), so it's never blank.
export function kitSet(e, k) {
  const was = SETS.find(s => s.k === e.set), now = SETS.find(s => s.k === k); let out = { ...e, set: k, p: { ...(e.p || {}) } };
  for (const [slot, side] of [["wa", "a"], ["wb", "b"]]) { const l = handList(k, slot), same = l.includes(out.p[slot]) && was?.[side]?.h === now?.[side]?.h;
    if (same) continue; out.p[slot] = !l.length ? "" : k === "11" && slot === "wb" ? "Dagger" : l[0]; out[slot] = out.p[slot]; }
  return out;
}
// A draft from before the lists: what they typed stays as the name, on the first basic type
export function kitFix(e, orb) {
  if (!e || e.p) return e; let out = { ...e, p: {} };
  for (const s of slotsFor(e, orb)) { const n = String(e[s] || "").trim(), l = listFor(e, s, orb); if (n || (orb && s !== "armor")) { const p = l.find(x => x.toLowerCase() === n.toLowerCase()) || l[0]; out.p[s] = p; out[s] = n || p; } }
  return out;
}
const WORD = { armor: "armor", melee: "a melee weapon", ranged: "a ranged weapon" };
export function kitWhy(e, orb) {
  if (orb && !SETS.some(s => s.k === e?.set)) return "Pick what you fight with.";
  const miss = slotsFor(e, orb).filter(s => !e?.p?.[s]).map(s => WORD[s] || "a weapon");
  return miss.length ? `Pick ${miss.length > 1 ? miss.slice(0, -1).join(", ") + " and " + miss.at(-1) : miss[0]}, or None.` : "";
}

// ---- Renaming on the sheet ----
const MARK = /(^|\s)Basic type: [^.]+\.\s*/i;
// Weapons, shields and armor. Not tasers, grenades, medkits or ammo: their names are how the rules find them.
export const canRename = (it) => !!it && !isAmmo(it) && !consumable(it) && !isTaser(it) && !isHealItem(it) && !isBag(it) && (it.where === "Armor" || it.size === "Worn" || isWeapon(it) || !!heldAs(it) || /^armou?r\b/i.test(it.note || ""));
export function renameItem(items, i, name) {
  const list = (items || []).map(x => ({ ...x })), it = list[i]; if (!it) return { err: "That item is gone." };
  if (!canRename(it)) return { err: `${it.n} can't be renamed.` };
  const base = baseName(it), n = String(name || "").replace(/\s+/g, " ").trim().slice(0, 60) || base;
  if (/^[=+@-]/.test(n)) return { err: "A name can't start with = + - or @." };
  const bare = String(it.note || "").replace(MARK, " ").replace(/\s{2,}/g, " ").trim(), back = n.toLowerCase() === base.toLowerCase();
  const out = { ...it, n: back ? base : n, note: back ? bare : `${bare}${bare && !/[.!?]$/.test(bare) ? "." : ""} Basic type: ${base.replace(/\./g, "")}.`.trim() };
  // "Grandma's Bag" would turn a sword into a bag: names the rules use for other things are taken
  if (!back && (isBag(out) || consumable(out) || isTaser(out) || isHealItem(out) || ammoKind(n))) return { err: `"${n}" sounds like a different kind of item to the game. Try another name.` };
  list[i] = out; return { items: list };
}
