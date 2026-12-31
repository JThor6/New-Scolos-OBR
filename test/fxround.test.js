// Dec 31 (Jake, after the Arc 2 finale: "double check that Defend a Friend only lasts one round"). It came BACK once the user's turn had
// passed: it was only "over" while it was their turn, so if the GM's panel hadn't cleaned it up in that moment it ran the whole next round.
import { test } from "node:test"; import assert from "node:assert/strict";
import { INIT } from "../shared.js"; import { fxAlive } from "../logic/effects.js";
const NOW = 1e12, who = { a: ["Mort", 4], b: ["Raxx", 3], c: ["Goon", 1] };
const at = (cur, round, only = Object.keys(who)) => ({ [INIT]: { open: true, sid: "s", cur, round }, ...Object.fromEntries(only.map(k => [`${INIT}/p/${k}`, { id: k, sid: "s", name: who[k][0], total: who[k][1], adr: 0, pc: true, r: 0 }])) });
const e = { ts: NOW, sid: "s", end: "turn", by: "Raxx", r0: 1, c0: "b" };
const on = (x, cur, round, only) => fxAlive(x, at(cur, round, only), NOW);
test("until their next turn: on for the rest of the round, off at their turn, and it stays off", () => {
  assert.deepEqual([on(e, "b", 1), on(e, "c", 1), on(e, "a", 2)], [true, true, true]);
  assert.equal(on(e, "b", 2), false);
  assert.equal(on(e, "c", 2), false, "it came back after their turn");
  assert.equal(on(e, "a", 3), false);
});
test("used on someone else's turn: ends at the user's own turn, even if that's the same round", () => {
  const x = { ...e, c0: "a" }; assert.equal(on(x, "a", 1), true); assert.equal(on(x, "b", 1), false); assert.equal(on(x, "c", 1), false);
});
test("the user was taken out of the order: it ends after one full round", () => {
  const x = { ...e, c0: "a" }; assert.equal(on(x, "c", 1, ["a", "c"]), true); assert.equal(on(x, "a", 2, ["a", "c"]), false); assert.equal(on(x, "c", 2, ["a", "c"]), false);
});
test("a number of rounds stays off too", () => {
  const x = { ...e, end: "rounds", n: 1 }; assert.equal(on(x, "a", 2), true); assert.equal(on(x, "b", 2), false); assert.equal(on(x, "c", 2), false); assert.equal(on(x, "a", 3), false);
});
