// Dec 24 2026 (Jake): pick basic weapons and armor from a list; a name of your own is optional and never changes the rules
import { test } from "node:test"; import assert from "node:assert/strict";
import { KIT, NONE, ORB_ARMOR, ORB_HELD, listFor, handList, slotsFor, ownName, kitPick, kitName, kitSet, kitFix, kitWhy, canRename, renameItem } from "../logic/kit.js";
import { SETS, startGear, handNumbers, heldAs, holdKey, handsMode, twoHanded } from "../logic/hands.js";
import { ammoMode, ammoPlan } from "../logic/ammo.js"; import { baseName } from "../logic/basetype.js";
import { canWear, consumable, gearProblems, gearRows, isBag, isTaser, isWeapon, readGear, starterGear } from "../logic/gear.js";
const orb = (f) => { handsMode(true); ammoMode(true); try { return f(); } finally { handsMode(false); ammoMode(false); } };
const E0 = { armor: "", melee: "", ranged: "", set: "", wa: "", wb: "", p: {} };
const nums = (g, rs = 0) => { const h = handNumbers(g, rs); return [h.melee, h.ranged, h.armor]; };

test("every basic type is what its row says, by its name alone", () => {
  for (const [k, l] of Object.entries(ORB_HELD)) for (const n of l) assert.equal(holdKey({ n, where: "Right hand" }), k, n);
  for (const k of ["bow", "xb"]) for (const n of handList(k, "wa")) assert.equal(holdKey({ n, where: "Right hand" }), "BOW", n);
  for (const n of [...ORB_ARMOR, ...KIT.armor]) assert.ok(canWear({ n }), n);
  for (const n of [...KIT.melee, ...KIT.ranged]) { const it = { n, note: "Starting melee weapon" }; assert.ok(isWeapon(it) && !consumable(it) && !isBag(it) && !isTaser(it), n); }
});
test("nothing to pick is ever skipped, and None is an answer (not for hands)", () => {
  assert.match(kitWhy(E0, false), /armor, a melee weapon and a ranged weapon/);
  let e = kitPick(kitPick(kitPick(E0, "armor", "Mesh Armor"), "melee", NONE), "ranged", "Laser Rifle"); assert.equal(kitWhy(e, false), ""); assert.equal(e.melee, "");
  const g = starterGear(e, [], []).items; assert.deepEqual(g.map(x => [x.n, x.where]), [["Mesh Armor", "Armor"], ["Laser Rifle", "Right hand"]]);
  assert.match(kitWhy(E0, true), /fight with/); e = kitSet(E0, "ss"); assert.match(kitWhy(e, true), /^Pick armor, or None/); assert.equal(kitWhy(kitPick(e, "armor", NONE), true), "");
});
test("every set starts ready to go, with the same numbers whatever is tapped", () => orb(() => {
  const want = { ss: [1, 0, 3], 11: [1, 0, 2], "2h": [2, 0, 2], bow: [0, 4, 2], xb: [0, 4, 2], hs: [0, 2, 3], "1x": [1, 2, 2] };
  for (const s of SETS) for (const slot of ["wa", "wb"]) for (const v of handList(s.k, slot)) for (const nameIt of ["", "The Widow"]) {
    let e = kitPick(kitPick(kitSet(E0, s.k), slot, v), "armor", "Chainmail"); if (nameIt) e = kitName(kitName(e, slot, nameIt), "armor", "Old Regret");
    const g = readGear(gearRows(startGear(e)).map(r => r.map(String))); const thr = g.some(x => heldAs(x)?.thr) && !want[s.k][1], w = thr ? [want[s.k][0], 1, want[s.k][2]] : want[s.k]; assert.deepEqual(nums(g), w, `${s.k} ${v} ${nameIt}`); // a thrown one has a ranged number too assert.deepEqual(gearProblems(g), []);
    if (nameIt) assert.ok(g.some(x => x.n === nameIt && baseName(x) === v), `${v} keeps its basic type`); }
}));
test("a name stays when another basic type is tapped, and goes away when it's cleared", () => {
  let e = kitName(kitPick(E0, "melee", "Cutlass"), "melee", " Moonlight "); assert.equal(e.melee, "Moonlight"); assert.equal(ownName(e, "melee"), "Moonlight");
  e = kitPick(e, "melee", "Laser Sword"); assert.deepEqual([e.melee, e.p.melee], ["Moonlight", "Laser Sword"]); e = kitName(e, "melee", ""); assert.equal(e.melee, "Laser Sword");
  assert.equal(kitPick(e, "melee", NONE).melee, ""); assert.equal(kitName(E0, "melee", "x").melee, "", "nothing picked yet: nothing to name");
});
test("switching sets keeps a hand that didn't change and never leaves a sword in a bow's place", () => {
  let e = kitName(kitPick(kitSet(E0, "ss"), "wa", "Mace"), "wa", "Judge"); e = kitSet(e, "11"); assert.deepEqual([e.p.wa, e.wa, e.p.wb], ["Mace", "Judge", "Dagger"]);
  e = kitSet(e, "bow"); assert.deepEqual([e.p.wa, e.wa, e.wb], ["Longbow", "Longbow", ""]); e = kitSet(e, "xb"); assert.equal(e.p.wa, "Light Crossbow"); assert.deepEqual(slotsFor(e, true), ["wa", "armor"]);
});
test("a draft from before the lists keeps the names typed in it", () => {
  const { p, ...old } = E0; let e = kitFix({ ...old, armor: "Grandpa's coat", melee: "cutlass" }, false); assert.deepEqual([e.armor, e.p.armor, e.p.melee, e.p.ranged], ["Grandpa's coat", "Standard Armor", "Cutlass", undefined]); assert.match(kitWhy(e, false), /ranged/);
  e = kitFix({ ...old, set: "ss", wa: "Sorrow" }, true); assert.deepEqual([e.wa, e.p.wa, e.wb], ["Sorrow", "Shortsword", "Buckler"]); assert.equal(kitFix(e, true), e);
});
test("renaming on the sheet: same item to the rules, and back again", () => orb(() => {
  const g = [{ n: "Greatsword", where: "Right hand", size: "M", qty: 1, note: "" }, { n: "Longbow", where: "Loadout", size: "M", qty: 1, note: "Ranged. Two-handed." }, { n: "Quiver of arrows", where: "Loadout", size: "M", qty: 9, note: "Ammo." }, { n: "Travel clothes", where: "Armor", size: "Worn", qty: 1, note: "" }];
  let r = renameItem(g, 0, "Butter Knife").items; assert.equal(r[0].n, "Butter Knife"); assert.ok(twoHanded(r[0])); assert.equal(heldAs(r[0]).db, 2);
  r = renameItem(r, 0, "Mercy").items; assert.equal(r[0].note, "Basic type: Greatsword."); r = renameItem(r, 0, "").items; assert.deepEqual([r[0].n, r[0].note], ["Greatsword", ""]);
  r = renameItem(g, 3, "Dragon Plate").items; assert.equal(handNumbers(r, 0).worn, "", "clothes with a grand name still aren't armor");
  const b = renameItem([{ ...g[1], where: "Right hand" }, g[2]], 0, "The Widow").items; assert.equal(ammoPlan(b, "Ranged Weapons").left, 8); assert.equal(g[0].n, "Greatsword", "the original list isn't touched");
  const d = renameItem([{ n: "Dagger", where: "Right hand", size: "M", qty: 1, note: "" }], 0, "Whisper").items; assert.ok(heldAs(d[0]).thr);
}));
test("only weapons, shields and armor, and no names that mean something else", () => {
  const I = (n, note = "", where = "Loadout") => ({ n, note, where, size: "M", qty: 1 });
  for (const it of [I("Medkit", "heals 1 step"), I("Taser", "Melee. 3 uses."), I("Frag Grenade", "1 use."), I("Rope"), I("Arrows", "Ammo.")]) assert.equal(canRename(it), false, it.n);
  for (const it of [I("Laser Rifle", "Ranged. A spare."), I("Moonlight", "Starting melee weapon"), I("Buckler"), I("Mesh Armor", "Armor. A spare set, carried.")]) assert.equal(canRename(it), true, it.n);
  for (const n of ["Grandma's Bag", "Taser", "Bomb", "=1+1", "+2 sword"]) assert.ok(renameItem([I("Cutlass", "Melee.")], 0, n).err, n);
  const f = renameItem([{ n: "Laser Knife", note: "", where: "Right hand", size: "M", qty: 1 }], 0, "Fang").items[0]; assert.ok(canRename(f));
});
test("the Creator's 'what's missing' line isn't hidden by the Loadout box's style", async () => { // Dec 24: both used .ginfo, and the Loadout's starts at height 0
  const s = (await import("node:fs")).readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const hides = [...s.matchAll(/^\s*(\.ginfo\S*) \{[^}]*max-height:0/gm)].map(m => m[1]); assert.ok(hides.length); assert.ok(hides.every(x => x === ".ginfo:not(.gerr)"), hides.join());
});
