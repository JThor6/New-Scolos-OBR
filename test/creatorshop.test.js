// Dec 24 2026 (Jake): "When I made an Orb Psalm character it didn't prompt me to shop before the finish." The Creator's
// Finish step now has Ferrow's too: what's in the bag is added to the hands-and-armor gear, and the gold comes off 100.
import test from "node:test"; import assert from "node:assert/strict";
import { startBuys, readShop, loadPts, LOAD_MAX } from "../logic/gear.js"; import { startGear } from "../logic/hands.js"; import { ammoMode } from "../logic/ammo.js";
ammoMode(true);
const SHOP = readShop([["Item", "Section", "Price", "Size", "What it does"], ["Torch", "Survival & Travel", "1", "S", "Burns."], ["Tent", "Survival & Travel", "35", "L", "Sleeps two."],
  ["Arrows (20)", "Weapons", "5", "S", "Counted for you."], ["Chalk", "Tools", "1", "Free", "Mark."], ["Longsword", "Weapons", "10", "M", "Melee. One-handed. Damage +1."]]);
const BOW = startGear({ set: "bow", wa: "Longbow", armor: "Chainmail" });
test("the bag joins the starting gear and the gold comes off", () => {
  const r = startBuys(BOW, [{ n: "Torch", qty: 3 }, { n: "Longsword", qty: 1 }], SHOP, 100);
  assert.equal(r.credits, 87); assert.equal(r.spent, 13); assert.ok(BOW.every(b => r.items.some(x => x.n === b.n && x.where === b.where)));
  assert.equal(r.items.filter(x => x.n === "Torch").reduce((a, x) => a + x.qty, 0), 3);
});
test("two bundles of arrows are 40 more arrows", () => {
  const n = (l) => l.filter(x => /arrow/i.test(x.n)).reduce((a, x) => a + x.qty, 0);
  assert.equal(n(startBuys(BOW, [{ n: "Arrows (20)", qty: 2 }], SHOP, 100).items), n(BOW) + 40);
});
test("what doesn't fit goes to the Stash, never over 8 points", () => {
  const r = startBuys(BOW, [{ n: "Tent", qty: 2 }], SHOP, 100); assert.ok(loadPts(r.items) <= LOAD_MAX); assert.ok(r.items.some(x => x.where === "Stash House")); assert.equal(r.credits, 30);
});
test("an empty bag changes nothing; too much is refused; the starting list isn't edited", () => {
  const was = JSON.stringify(BOW); assert.deepEqual(startBuys(BOW, [], SHOP, 100).credits, 100); assert.deepEqual(startBuys(BOW, undefined, null, 100).items, BOW);
  assert.match(startBuys(BOW, [{ n: "Tent", qty: 3 }], SHOP, 100).err, /Not enough/); assert.match(startBuys(BOW, [{ n: "Gone", qty: 1 }], SHOP, 100).err, /Gone/); assert.equal(JSON.stringify(BOW), was);
});
