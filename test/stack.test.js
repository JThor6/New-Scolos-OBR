// Jake, Dec 8: "when I drag one frag grenade, it drags them both. They should be separate things."
// Two causes: a stack (x2) was one thing with two boxes, and two grenades shared one saved spot in the grid.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readGear, splitStacks, buy, pickUp, packLoadout, keepPins, moveItem, CREDITS_MAX, LOAD_MAX, loadPts } from "../logic/gear.js";

const nade = (where = "Loadout") => ({ n: "Frag Grenade", where, size: "S", qty: 1, note: "1 use." });
const at = (items, pins) => Object.fromEntries(packLoadout(items, pins).tiles.map(t => [t.i, `${t.x},${t.y}`]));

test("a stack on the sheet reads as separate things; a bag stays one", () => {
  const g = readGear([["Item", "Where", "Size", "Qty", "Notes"], ["Frag Grenade", "Loadout", "S", "2", "1 use."], ["Rocks (bag of 5)", "Loadout", "S", "5", ""]]);
  assert.deepEqual(g.map(x => [x.n, x.qty]), [["Frag Grenade", 1], ["Frag Grenade", 1], ["Rocks (bag of 5)", 5]]);
});
test("a huge stack is left alone (the Gear tab has a row limit)", () => assert.equal(splitStacks([{ ...nade(), qty: 99 }]).length, 1));
test("buying or looting more adds separate ones", () => {
  const S = { n: "Frag Grenade", price: 10, size: "S", note: "1 use." };
  const r = buy([nade()], 100, S, 2); assert.deepEqual(r.items.map(x => x.qty), [1, 1, 1]); assert.equal(r.credits, 80); assert.equal(loadPts(r.items), 3);
  assert.deepEqual(pickUp([], { n: "Frag Grenade", size: "S", qty: 2 }).items.map(x => x.qty), [1, 1]);
});
test("sliding one grenade leaves the other where it was", () => {
  const g = [nade(), nade()], p0 = {}, was = at(g, p0), p = keepPins(g, g, p0, { i: 0, x: 3, y: 1 }), now = at(g, p);
  assert.equal(now[0], "3,1"); assert.equal(now[1], was[1]);
  const q = keepPins(g, g, p, { i: 1, x: 2, y: 1 }), n2 = at(g, q); assert.equal(n2[0], "3,1"); assert.equal(n2[1], "2,1");
});
test("bringing one out of the Stash House drops it there and moves nothing else", () => {
  const g = [nade("Stash House"), nade(), nade()], p0 = keepPins(g, g, {}, { i: 2, x: 2, y: 0 }), was = at(g, p0);
  const after = moveItem(g, 0, "Loadout").items, now = at(after, keepPins(g, after, p0, { i: 0, x: 3, y: 1 }));
  assert.equal(now[0], "3,1"); assert.equal(now[1], was[1]); assert.equal(now[2], was[2]);
});
test("stashing one moves only that one", () => {
  const g = [nade(), nade(), nade()], p = keepPins(g, g, {}, { i: 2, x: 3, y: 1 }), was = at(g, p), after = moveItem(g, 0, "Stash House").items, now = at(after, keepPins(g, after, p));
  assert.equal(now[0], undefined); assert.equal(now[1], was[1]); assert.equal(now[2], was[2]);
});
test("eight grenades still fit, all in their own box", () => { const g = Array.from({ length: LOAD_MAX }, () => nade()), p = keepPins(g, g, {}, { i: 0, x: 3, y: 1 }); assert.equal(new Set(Object.values(at(g, p))).size, 8); assert.equal(at(g, p)[0], "3,1"); });
test("credits go up to 999 billion", () => assert.equal(CREDITS_MAX, 999999999999));
