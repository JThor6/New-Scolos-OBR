import { test } from "node:test"; import assert from "node:assert/strict";
import { ammoMode, ammoKind, asAmmo, isAmmo, countOf, ammoPlan, ammoTake, toggleAmmo, markAmmo, addAmmo, isShot, AMMO_MAX } from "../logic/ammo.js";
import { readGear, gearRows, loadPts, splitStacks, useOne, parseLoot, buy, pickUp, packLoadout, isWeapon } from "../logic/gear.js";
import { giftOf, giveItem, bagEntry } from "../logic/items.js";
import { W_MEL, W_RNG, KS_ATTACK } from "../logic/combat.js";
const orb = (f) => { ammoMode(true); try { return f(); } finally { ammoMode(false); } };
const H = ["Item", "Where", "Size", "Qty", "Notes"], sheet = (...r) => readGear([H, ...r]);
const bow = ["Yew longbow", "Right hand", "M", "1", "Starting ranged weapon"];
const SK = "Ranged Weapons (Bows, Crossbows, Hand Crossbows, Thrown)";

test("what counts as ammo, by name", () => {
  for (const [n, k] of [["Arrows", "arrow"], ["Quiver", "arrow"], ["Quiver of arrows", "arrow"], ["Quiver of bolts", "bolt"], ["Crossbow bolts", "bolt"], ["Case of bolts", "bolt"], ["Bag of rocks", "stone"], ["Bag of 30 rocks", "stone"],
    ["Sling stones", "stone"], ["Sling bullets", "stone"], ["Rocks", "stone"], ["Pouch of musket balls", "shot"], ["Ammo pouch", "shot"], ["Silver arrows x10", "arrow"], ["Arrows (20)", "arrow"], ["Blowgun darts", "dart"], ["Bundle of arrows", "arrow"], ["Arrows of slaying", "arrow"]]) assert.equal(ammoKind(n), k, n);
  for (const n of ["Longbow", "Hand crossbow", "Hand Crossbow (20 bolts)", "Crossbow with 20 bolts", "Bolt of silk", "Bolt cutters", "Lightning Bolt scroll", "Whetstone", "Rope", "Crystal ball", "Precious stone", "Bag of gold", "Sling", "Pistol"]) assert.equal(ammoKind(n), "", n);
});
test("New Scolos: nothing changes", () => {
  const g = sheet(["Arrows", "Loadout", "S", "3", ""], bow); assert.equal(g.length, 4); assert.ok(!g.some(isAmmo)); assert.equal(ammoPlan(g, SK), null);
});
test("the count comes from Qty, then the name, then the default", () => orb(() => {
  const c = (n, q) => { const x = sheet([n, "Loadout", "S", q, ""])[0]; return [x.n, x.qty]; };
  assert.deepEqual(c("Quiver of arrows", "57"), ["Quiver of arrows", 57]);
  assert.deepEqual(c("Arrows x20", "1"), ["Arrows", 20]);
  assert.deepEqual(c("Arrows (30)", "1"), ["Arrows", 30]);
  assert.deepEqual(c("Bag of 30 rocks", ""), ["Bag of rocks", 30]);
  assert.deepEqual(c("20 arrows", "1"), ["Arrows", 20]);
  assert.deepEqual(c("Quiver (holds 200)", "1"), ["Quiver", 200]);
  assert.deepEqual(c("Quiver", "1"), ["Quiver", AMMO_MAX]);
  assert.deepEqual(c("Arrows", "1"), ["Arrows", 20]);
  assert.deepEqual(c("Arrow", "1"), ["Arrow", 1]);
  assert.deepEqual(c("+1 arrows", "1"), ["+1 arrows", 20]);
}));
test("down to the last one, empty, and back through the sheet: never refills by itself", () => orb(() => {
  let g = sheet(["Quiver", "Loadout", "S", "2", ""], bow);
  for (const left of [1, 0]) { const p = ammoPlan(g, SK); assert.equal(p.left, left); g = readGear(gearRows(ammoTake(g, p)).map(r => r.map(String))); assert.equal(countOf(g.find(isAmmo)), left); }
  const p = ammoPlan(g, SK); assert.equal(p.out, true); assert.equal(p.what, "arrows"); assert.equal(g.length, 2, "the empty quiver stays");
}));
test("one item of its size however many are inside; a quiver is Medium", () => orb(() => {
  const g = sheet(["Quiver", "Loadout", "S", "200", ""], ["Bolts", "Loadout", "S", "12", ""]);
  assert.equal(g.length, 2); assert.equal(loadPts(g), 3); assert.equal(packLoadout(g).tiles.length, 2); assert.equal(isWeapon(g[0]), false);
  assert.equal(splitStacks(g).length, 2);
}));
test("the weapon in hand decides which ammo goes", () => orb(() => {
  const ammo = [["Quiver of arrows", "Loadout", "M", "50", ""], ["Bolts", "Loadout", "S", "20", ""], ["Bag of rocks", "Loadout", "S", "9", ""]];
  const kind = (w, where = "Right hand") => ammoPlan(sheet([w, where, "M", "1", ""], ...ammo), SK)?.what;
  assert.equal(kind("Longbow"), "arrows"); assert.equal(kind("Hand crossbow"), "bolts"); assert.equal(kind("Leather sling"), "stones"); assert.equal(kind("Shortbow", "Loadout"), "arrows");
  assert.equal(kind("Throwing knives"), undefined, "thrown weapons don't use arrows");
  assert.equal(ammoPlan(sheet(["Grandfather's Regret", "Right hand", "M", "1", "Starting ranged weapon"], ammo[0]), SK).what, "arrows", "a named weapon uses what you carry");
  assert.equal(ammoPlan(sheet(["Rapier", "Left hand", "M", "1", "Starting melee weapon"], ["Hand crossbow", "Right hand", "M", "1", ""], ...ammo), SK).what, "bolts");
  assert.equal(ammoPlan(sheet(["Bag of rocks", "Right hand", "S", "9", "Starting ranged weapon"], ammo[0]), SK).what, "stones", "a bag of rocks in hand is the weapon");
}));
test("nothing to track, wrong ammo, or left at home", () => orb(() => {
  assert.equal(ammoPlan(sheet(bow), SK), null);
  assert.equal(ammoPlan(sheet(bow, ["Bolts", "Loadout", "S", "20", ""]), SK), null);
  const p = ammoPlan(sheet(bow, ["Quiver", "Stash House", "M", "80", ""]), SK); assert.ok(p.out && p.stash);
  const two = sheet(bow, ["Arrows", "Loadout", "S", "2", ""], ["Silver arrows", "Loadout", "S", "5", ""]); two[1].qty = 0;
  assert.equal(ammoPlan(two, SK).n, "Silver arrows", "an empty bundle is skipped");
}));
test("only shots take ammo", () => {
  const s = (l) => isShot(l, W_MEL, W_RNG);
  for (const l of [SK, "KILL SHOT · " + SK, "Longbow", "Crossbow", "Sling", SK + " · Attack Twice"]) assert.ok(s(l), l);
  for (const l of ["Melee Weapon Fighting (Swords, Axes, Knives, Poles)", "Adroitness", "Spellcasting · Fire Bolt", "Smite", "Unconventional Weapons · Firebomb", "Sneak", "Martial Arts"]) assert.ok(!s(l), l);
});
test("a skill just called Crossbow, Longbow or Sling is an attack", () => { for (const n of ["Crossbow", "Longbow", "Sling", "Flintlock"]) assert.ok(KS_ATTACK.test(n) && W_RNG.test(n), n); });
test("gifts, loot and shops: 200 arrows stay 200, in one item", () => orb(() => {
  const g = giveItem([], giftOf("Quiver of arrows", "M", "200", "")).items; assert.equal(g.length, 1); assert.equal(g[0].qty, 200);
  assert.equal(giveItem([], giftOf("Arrows", "S", 20, "")).items.length, 1);
  assert.equal(parseLoot("Arrows x150 (S)")[0].qty, 150);
  assert.equal(pickUp([], parseLoot("Bolts x12 (S)")[0]).items.length, 1);
  assert.equal(buy([], 50, { n: "Quiver of arrows", price: 5, size: "M", note: "" }).items[0].qty, 200);
  const e = bagEntry({ ...g[0], qty: 37 }, "A", "", "x", 1); assert.equal(e.qty, 37); assert.equal(giveItem([], { ...e, qty: 0 }).items[0].qty, 0);
}));
test("trash and drop take the whole quiver, not one arrow", () => orb(() => assert.equal(useOne(sheet(["Quiver", "Loadout", "M", "50", ""]), 0).length, 0)));
test("the GM can mark anything as ammo, and counts can be changed by hand", () => orb(() => {
  let g = sheet(["Moon needles", "Loadout", "S", "30", ""], bow); g = g.filter((x, i) => i === 0 || x.where !== "Loadout"); g[0] = toggleAmmo({ ...g[0], qty: 30 });
  assert.equal(ammoPlan(g, SK).left, 29); assert.equal(isAmmo(toggleAmmo(g[0])), false);
  assert.equal(addAmmo(g, 0, 10)[0].qty, 40); assert.equal(addAmmo(g, 0, -99)[0].qty, 0); assert.equal(addAmmo(g, 0, 500)[0].qty, 200);
}));
test("marking a pile the GM gave (split into singles) gathers it into one count", () => orb(() => {
  const g = sheet(["Moon needles", "Loadout", "S", "5", ""], ["Rope", "Loadout", "S", "1", ""], ["Moon needles", "Stash House", "S", "3", ""]); assert.equal(g.filter(x => x.n === "Moon needles").length, 8);
  const m = markAmmo(g, 2); assert.equal(m.filter(x => x.n === "Moon needles" && x.where === "Loadout").length, 1); const it = m.find(isAmmo); assert.equal(it.qty, 5); assert.equal(m.length, 5);
  assert.equal(markAmmo(m, m.indexOf(it)).some(isAmmo), false);
}));
