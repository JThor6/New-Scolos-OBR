// Smuggler's Hollow Boot Heel (Jake, Dec 8): Small. The player picks ONE of their Tiny things to hide in it. It still
// counts as one of the 8 Tiny (no extra room).
import { test } from "node:test";
import assert from "node:assert/strict";
import { isHeel, heelOn, inHeel, hideInHeel, tinyCount, moveItem } from "../logic/gear.js";

const heel = { n: "Smuggler's Hollow Boot Heel", where: "Loadout", size: "S", qty: 1, note: "" };
const gem = { n: "Gems", where: "Loadout", size: "Free", qty: 1, note: "" };
const card = { n: "Cofur ID Card", where: "Loadout", size: "Free", qty: 1, note: "" };

test("the heel is spotted and only works while you carry it", () => {
  assert.ok(isHeel(heel));
  assert.ok(heelOn([heel, gem]));
  assert.ok(!heelOn([{ ...heel, where: "Stash House" }, gem]));
});
test("hide one Tiny thing; hiding another moves it (one at a time)", () => {
  let r = hideInHeel([heel, gem, card], 1); assert.ok(inHeel(r.items[1]));
  r = hideInHeel(r.items, 2); assert.ok(!inHeel(r.items[1])); assert.ok(inHeel(r.items[2]));
});
test("tap again to take it out", () => {
  const r = hideInHeel(hideInHeel([heel, gem], 1).items, 1); assert.ok(!inHeel(r.items[1]));
});
test("a hidden thing still counts as one of the 8 Tiny", () => {
  assert.equal(tinyCount(hideInHeel([heel, gem], 1).items), 1);
});
test("only Tiny things in your Loadout, and only with the heel on you", () => {
  assert.ok(hideInHeel([heel, { ...gem, size: "S" }], 1).err);
  assert.ok(hideInHeel([{ ...heel, where: "Stash House" }, gem], 1).err);
});
test("a hidden thing that leaves the Loadout comes out of the heel", () => {
  const g = hideInHeel([heel, gem], 1).items;
  assert.ok(!inHeel(moveItem(g, 1, "Stash House").items[1]));
});
