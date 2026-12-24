import { test } from "node:test"; import assert from "node:assert/strict";
import { handsMode, heldAs, handNumbers, handsApply, handsKey, setHold, holdKey, SETS, startGear, inTheWay, twoHanded, HOLDS } from "../logic/hands.js";
import { ammoMode, ammoPlan, isAmmo, countOf } from "../logic/ammo.js";
import { clearHands, moveItem, readGear, gearRows, loadPts, gearProblems, isWeapon } from "../logic/gear.js";
const orb = (f) => { handsMode(true); ammoMode(true); try { return f(); } finally { handsMode(false); ammoMode(false); } };
const I = (n, where, note = "", size = "M") => ({ n, where, size, qty: 1, note });
const nums = (rs, ...it) => { const h = handNumbers(it, rs); return [h.melee, h.ranged, h.armor]; };

test("what each weapon is, by name", () => {
  const k = (n, note) => holdKey(I(n, "Right hand", note));
  for (const n of ["Rapier", "Shortsword", "Boar spear", "Silvered shortsword", "Mace", "Throwing knives", "Hatchet", "Grandfather's cleaver"]) assert.equal(k(n), "1H", n);
  for (const n of ["Greatsword", "Broadsword", "Halberd", "Iron-shod staff", "Battleaxe", "Two-handed sword", "Warhammer"]) assert.equal(k(n), "2H", n);
  for (const n of ["Yew longbow", "Hunting bow", "Heavy crossbow", "Crossbow", "Musket"]) assert.equal(k(n), "BOW", n);
  for (const n of ["Hand crossbow", "Flintlock pistol", "Sling"]) assert.equal(k(n), "HAND XBOW", n);
  for (const n of ["Round shield", "Buckler"]) assert.equal(k(n), "SHIELD", n);
  for (const n of ["Rope", "Torch", "Healer's kit", "Spyglass"]) assert.equal(k(n), "", n);
  assert.equal(k("Old Regret", "Starting melee weapon"), "1H"); assert.equal(k("Old Regret", "Melee. Two-handed. Starting gear."), "2H"); assert.equal(k("Widow", "Ranged. One-handed."), "HAND XBOW");
});
test("the numbers from the Combat Rules tab", () => {
  assert.deepEqual(nums(0, I("Rapier", "Right hand"), I("Round shield", "Left hand"), I("Chain", "Armor")), [1, 0, 3], "sword, shield, armor");
  assert.deepEqual(nums(1, I("Greatsword", "Right hand"), I("Chain", "Armor")), [3, 0, 3]);
  assert.deepEqual(nums(0, I("Yew longbow", "Right hand"), I("Chain", "Armor")), [0, 4, 2]);
  assert.deepEqual(nums(0, I("Hand crossbow", "Right hand"), I("Rapier", "Left hand")), [1, 2, 0]);
  assert.deepEqual(nums(2, I("Yew longbow", "Right hand")), [2, 4, 2], "ranged never adds Raw Strength");
});
test("armor floors: nothing worn can go negative, armor or shield 0, both +1", () => {
  assert.equal(nums(-3)[2], -3); assert.equal(nums(-3, I("Chain", "Armor"))[2], 0); assert.equal(nums(-3, I("Buckler", "Left hand"))[2], 0);
  assert.equal(nums(-3, I("Chain", "Armor"), I("Buckler", "Left hand"))[2], 1); assert.equal(nums(-1, I("Travel clothes", "Armor"))[2], -1, "clothes aren't armor");
  assert.equal(nums(0, I("Buckler", "Loadout"), I("Chain", "Armor"))[2], 2, "a shield on your back does nothing"); assert.equal(nums(-3, I("Rapier", "Right hand"))[0], 0, "melee is never below 0");
});
test("a weapon that isn't in hand still has a number, and says so", () => {
  const h = handNumbers([I("Rapier", "Right hand"), I("Yew longbow", "Loadout")], 0); assert.equal(h.ranged, 4); assert.equal(h.r.out, true); assert.equal(h.r.n, "Yew longbow"); assert.ok(!h.m.out);
  assert.equal(handNumbers([I("Yew longbow", "Stash House")], 0).ranged, 0);
  assert.equal(handNumbers([I("Throwing knives", "Right hand")], 2).ranged, 1, "thrown: the weapon's +1, no Raw Strength");
});
test("a one-handed weapon in each hand counts for Attack Twice; a shield doesn't", () => {
  const d = (a, b) => handNumbers([I(a, "Right hand"), I(b, "Left hand")], 0).dual;
  assert.ok(d("Rapier", "Dagger")); assert.ok(d("Rapier", "Hand crossbow")); assert.ok(!d("Rapier", "Buckler")); assert.ok(!d("Greatsword", "Rope"));
});
test("a two-hander needs both hands (Orb Psalm)", () => orb(() => {
  const g = [I("Rapier", "Right hand"), I("Buckler", "Left hand"), I("Greatsword", "Loadout")];
  assert.match(moveItem(g, 2, "Right hand").err, /both hands/i); assert.equal(inTheWay(g, 2, "Right hand").length, 2);
  const h = [I("Greatsword", "Right hand"), I("Buckler", "Loadout")]; assert.match(moveItem(h, 1, "Left hand").err, /both hands/i);
  assert.ok(moveItem([I("Greatsword", "Loadout")], 0, "Right hand").items); assert.match(gearProblems([I("Greatsword", "Right hand"), I("Buckler", "Left hand")])[0], /both hands/i);
}));
test("New Scolos has no two-handed rule", () => {
  const g = [I("Rifle", "Right hand"), I("Two-handed sword", "Loadout")]; assert.equal(twoHanded(g[1]), false); assert.ok(moveItem(g, 1, "Left hand").items); assert.equal(gearProblems([I("Rifle", "Right hand"), I("Greatsword", "Left hand")]).length, 0);
});
test("the room's copy goes on the sheet's values without touching the original", () => {
  const v = Array.from({ length: 30 }, () => Array(12).fill("")), h = handNumbers([I("Yew longbow", "Right hand")], -1), o = handsApply(v, handsKey(h));
  assert.deepEqual([o[22][7], o[23][7], o[24][7]], ["0", "+4", "-1"]); assert.equal(v[23][7], ""); assert.equal(handsApply(v, ""), v); assert.equal(handsApply(v, "a/b/c"), v);
});
test("the GM can say what an odd item is, and change it back", () => {
  let it = I("The Widow", "Right hand", "Whispers at night."); for (const k of Object.keys(HOLDS)) { it = setHold(it, k); assert.equal(holdKey(it), k); assert.match(it.note, /Whispers at night\.$/); }
  assert.equal(it.note, "Ranged. Two-handed. Whispers at night.");
});
test("every starting set: right hands, right numbers, 40 arrows or bolts, survives the sheet", () => orb(() => {
  const want = { ss: [1, 0, 3], 11: [1, 0, 2], "2h": [2, 0, 2], bow: [0, 4, 2], xb: [0, 4, 2], hs: [0, 2, 3], "1x": [1, 2, 2] };
  for (const s of SETS) { const g = readGear(gearRows(startGear({ set: s.k, armor: "Patched coat", wa: "Moonlight", wb: "Sorrow" })).map(r => r.map(String)));
    assert.deepEqual(nums(0, ...g), want[s.k], s.k); assert.deepEqual(gearProblems(g), [], s.k); assert.ok(loadPts(g) <= 8);
    const q = g.find(isAmmo); assert.equal(q ? countOf(q) : 0, s.ammo ? 40 : 0, s.k); if (s.ammo) assert.equal(ammoPlan(g, "Ranged Weapons (Bows, Crossbows, Hand Crossbows, Thrown)").left, 39, s.k); }
  assert.equal(startGear({ set: "bow" })[0].n, "Longbow", "a blank name gets a plain one"); assert.equal(startGear({ armor: "" }).length, 0);
}));
test("swapping to a two-hander puts both the sword and the shield away, or nothing at all", () => orb(() => {
  const g = [I("Rapier", "Right hand"), I("Round shield", "Left hand"), I("Greatsword", "Loadout")];
  const r = clearHands(g, 2, "Right hand"); assert.ok(!r.err, r.err); assert.deepEqual(r.items.map(x => x.where), ["Loadout", "Loadout", "Loadout"]); assert.equal(moveItem(r.items, 2, "Right hand").items[2].where, "Right hand");
  const full = [...g, I("Rope", "Loadout", "", "M"), I("Tent", "Loadout", "", "M"), I("Quiver", "Loadout", "", "M")]; assert.match(clearHands(full, 2, "Right hand").err, /No room/); assert.equal(full[0].where, "Right hand");
}));

// Dec 24 (Jake: "Are you sure you're not holding it?" so people don't just automatically do it)
import { notHeld } from "../logic/hands.js";
test("notHeld: attacking with a kind of weapon that isn't in hand", () => orb(() => {
  const mel = "Melee Weapon Fighting (Swords, Axes, Knives, Poles)", rng = "Ranged Weapons (Bows, Crossbows)";
  const sword = handNumbers([I("Rapier", "Right hand"), I("Yew longbow", "Loadout")], 0), bow = handNumbers([I("Yew longbow", "Right hand"), I("Rapier", "Loadout")], 0), only = handNumbers([I("Rapier", "Right hand")], 0), none = handNumbers([I("Rope", "Loadout")], 0);
  assert.equal(notHeld(rng, sword)?.n, "Yew longbow"); assert.equal(notHeld(mel, sword), null);
  assert.equal(notHeld(mel, bow)?.n, "Rapier"); assert.equal(notHeld(rng, bow), null);
  assert.deepEqual(notHeld(rng, only), { n: "", kind: "ranged" }); // no ranged weapon anywhere
  assert.equal(notHeld(mel, none), null); // bare hands are always in hand
  assert.equal(notHeld("⚔ Attack Twice · " + rng, sword)?.n, "Yew longbow");
  assert.equal(notHeld(rng, handNumbers([I("Throwing knives", "Right hand")], 0)), null);
}));
test("notHeld: never asks for things that aren't a held weapon", () => orb(() => {
  const bow = handNumbers([I("Yew longbow", "Right hand"), I("Rapier", "Loadout")], 0);
  for (const l of ["Martial Arts", "Unarmed fighting", "⚡ Beast Shape · Wolf's bite (Melee Weapon Fighting)", "Unconventional Weapons · Alchemist's bomb", "Spellcasting · Fire Bolt", "Perception", "KILL SHOT · Ranged Weapons", "Melee Weapon · Taser", "", null]) assert.equal(notHeld(l, bow), null, String(l));
  assert.equal(notHeld("Melee Weapon Fighting", null), null); // no gear on the sheet
}));
test("notHeld: New Scolos never asks", () => { const g = handNumbers([I("Yew longbow", "Right hand"), I("Rapier", "Loadout")], 0); assert.equal(notHeld("Melee Weapon Fighting", g), null); });
