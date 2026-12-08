// Jake, Dec 8: Exchange Places has to actually swap the two tokens on the map (target a friend, switch places).
import { test } from "node:test";
import assert from "node:assert/strict";
import { swapPlan } from "../logic/tokens.js";
import { coDef } from "../logic/combat.js";

const tok = (id, name, x, y, o = {}) => ({ id, name, layer: "CHARACTER", type: "IMAGE", position: { x, y }, visible: true, ...o });
test("Exchange Places is a swap", () => { assert.ok(coDef("Exchange Places")?.swap); });
test("swapPlan: each token goes where the other was", () => {
  const items = [tok("a", "Null Clone", 100, 200), tok("b", "Vida Suvi Clone", 300, 50), tok("c", "Easy Hive Runner 1", 0, 0)];
  assert.deepEqual(swapPlan(items, "Null Clone", "Vida Suvi Clone"), { moves: [{ id: "a", position: { x: 300, y: 50 } }, { id: "b", position: { x: 100, y: 200 } }] });
});
test("swapPlan: says what's missing", () => {
  const items = [tok("a", "Null Clone", 100, 200)];
  assert.match(swapPlan(items, "Null Clone", "Vida Suvi Clone").err, /Vida Suvi Clone/);
  assert.match(swapPlan(items, "Null Clone", "Null Clone").err, /yourself/);
});
