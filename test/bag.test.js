// Bags (Jake, Dec 8): a bag of 5 Gravity Reverse Rocks is ONE Small in the Loadout, shows x5, and USE takes one out
// at a time (x5 -> x4). Grenades stay one Small each.
import { test } from "node:test";
import assert from "node:assert/strict";
import { isBag, itemPts, loadPts, tinyCount, packLoadout, useOne, moveItem } from "../logic/gear.js";

const rocks = { n: "Gravity Reverse Rocks (bag of 5)", where: "Loadout", size: "S", qty: 5, note: "" };
const nades = { n: "Grenade", where: "Loadout", size: "S", qty: 3, note: "" };

test("a bag is spotted by its name, or by Bag in the notes", () => {
  assert.ok(isBag(rocks));
  assert.ok(isBag({ n: "Shiny marbles", note: "Bag." }));
  assert.ok(!isBag(nades));
  assert.ok(!isBag({ n: "Backpack", note: "" }));
});
test("a bag takes its size once, however many are inside", () => {
  assert.equal(itemPts(rocks), 1);
  assert.equal(itemPts(nades), 3);
  assert.equal(loadPts([rocks, nades]), 4);
});
test("a bag is one box in the Loadout grid", () => {
  assert.equal(packLoadout([rocks]).tiles.length, 1);
  assert.equal(packLoadout([nades]).tiles.length, 3);
});
test("a tiny bag counts as one tiny thing", () => {
  assert.equal(tinyCount([{ ...rocks, size: "Free" }]), 1);
  assert.equal(moveItem([{ ...rocks, size: "Free", where: "Stash House" }, ...Array.from({ length: 7 }, (_, k) => ({ n: `t${k}`, where: "Loadout", size: "Free", qty: 1 }))], 0, "Loadout").err, undefined);
});
test("USE takes one out of the bag; the last one empties it", () => {
  assert.equal(useOne([rocks], 0)[0].qty, 4);
  assert.equal(useOne([{ ...rocks, qty: 1 }], 0).length, 0);
});
