// Dungeon Clock (Jake, Dec 28 2026): hours, light, hunger and thirst in Orb Psalm
import { test } from "node:test"; import assert from "node:assert/strict";
import { dunNew, supplies, takeOne, putBack, lightUp, hourPass, restNight, ateNow, drankNow, hunger, thirst, need, statusText, timeText, carried } from "../logic/dungeon.js";
import { buy, itemPts, readShop } from "../logic/gear.js";
const L = (n, qty = 1, where = "Loadout", size = "S") => ({ n, qty, where, size, note: "" });
const gears = { a: [L("Torch"), L("Torch"), L("Torch", 1, "Stash House"), L("Rations (1 day)")], b: [L("Hooded Lantern", 1, "Left hand", "M"), L("Lantern Oil Flask", 2, "Loadout", "Free"), L("Ration Bag (7 rations)", 7, "Loadout", "M")] };
test("supplies: only what's carried, and a flask of lantern oil isn't a lantern", () => {
  assert.deepEqual(supplies(gears), { torch: 2, oil: 2, lantern: 1, ration: 8 }); assert.equal(carried([L("Torch", 3, "Stash House")], "torch"), 0);
});
test("a torch lasts one hour; the next one lights itself and comes off someone's gear; then it's dark", () => {
  let r = lightUp(dunNew(), "torch", { torch: 2 }); assert.equal(r.take, "torch"); assert.equal(r.s.left, 1);
  r = hourPass(r.s, { torch: 1 }); assert.equal(r.take, "torch"); assert.equal(r.s.lt, "torch"); assert.equal(r.s.h, 1);
  r = hourPass(r.s, { torch: 0 }); assert.equal(r.dark, true); assert.equal(r.s.lt, ""); assert.equal(r.s.h, 2);
});
test("a flask burns 4 hours, a light spell 2", () => {
  let { s, take } = lightUp(dunNew(), "lantern", { lantern: 1, oil: 1 }); assert.equal(take, "oil");
  for (let i = 0; i < 3; i++) { const r = hourPass(s, { oil: 0 }); assert.ok(!r.dark); s = r.s; } assert.equal(hourPass(s, { oil: 0 }).dark, true);
  s = lightUp(dunNew(), "spell", {}).s; s = hourPass(s, {}).s; assert.equal(s.lt, "spell"); assert.equal(hourPass(s, {}).dark, true);
});
test("no torch, no lantern or no oil: says so", () => { assert.match(lightUp(dunNew(), "torch", {}).err, /torch/); assert.match(lightUp(dunNew(), "lantern", { oil: 1 }).err, /a lantern/); assert.match(lightUp(dunNew(), "lantern", { lantern: 1 }).err, /oil/); });
test("hunger ladder: -1 after a day, -2 after two, never worse, carried out after a week; eating clears it", () => {
  const at = (h) => hunger({ ...dunNew(), h }, "a"); assert.deepEqual([23, 24, 47, 48, 167].map(h => at(h).v), [0, -1, -1, -2, -2]); assert.match(at(168).out, /carried/);
  assert.equal(hunger(ateNow({ ...dunNew(), h: 50 }, ["a"]), "a").v, 0); assert.equal(hunger(ateNow({ ...dunNew(), h: 50 }, ["a"]), "b").v, -2);
});
test("thirst ladder: -1, -2, dead on the third day; it never adds to hunger", () => {
  const at = (h) => thirst({ ...dunNew(), h }); assert.deepEqual([23, 24, 48].map(h => at(h).v), [0, -1, -2]); assert.match(at(72).out, /dies/); assert.equal(at(71).out, undefined);
  assert.equal(need({ ...dunNew(), h: 30 }, "a").v, -1); assert.equal(need(drankNow({ ...dunNew(), h: 72 }), "a").w, "Starving"); assert.match(need({ ...dunNew(), h: 200 }, "a").out, /thirst/);
});
test("eating takes one out of the ration bag; undo puts it back in the same bag", () => {
  const t = takeOne(gears.b, "ration"); assert.equal(t.items.find(x => /Ration/.test(x.n)).qty, 6); assert.equal(putBack(t.items, t.it).find(x => /Ration/.test(x.n)).qty, 7);
  const o = takeOne(gears.a, "torch"); assert.equal(o.items.length, 3); assert.equal(putBack(o.items, o.it).filter(x => x.n === "Torch").length, 3); assert.equal(takeOne([], "torch"), null);
  assert.equal(gears.b[2].qty, 7); // the list it came from isn't changed
});
test("a night's rest: 8 hours, light out", () => { const s = restNight({ ...dunNew(), h: 5, lt: "torch", left: 1 }); assert.equal(s.h, 13); assert.equal(s.lt, ""); });
test("the status message", () => {
  const P = [{ id: "a", name: "Sara" }, { id: "b", name: "Tom" }], s = { ...dunNew(), h: 26, drank: 20, lt: "torch", left: 1, ate: { b: 20 } };
  const t = statusText(s, P, { torch: 1, ration: 3 }); assert.match(t, /1 day, 2 hours in/); assert.match(t, /Torch: 1 hour left, 1 more torch\./); assert.match(t, /Sara is Hungry, -1 on every roll\./); assert.doesNotMatch(t, /Tom/);
  assert.match(statusText({ ...s, ate: {} }, P, {}), /Everyone is Hungry/); assert.match(statusText(dunNew(), P, {}), /just walked in/); assert.equal(timeText(48), "2 days");
});
test("a Ration Bag from the shop comes with 7 inside and is one Medium thing", () => {
  const s = readShop([["Item", "Price", "Size", "What it does"], ["Ration Bag (7 rations)", "21", "M", "Bag."]])[0], r = buy([], 100, s);
  assert.equal(r.items.length, 1); assert.equal(r.items[0].qty, 7); assert.equal(itemPts(r.items[0]), 2); assert.equal(r.credits, 79);
});
