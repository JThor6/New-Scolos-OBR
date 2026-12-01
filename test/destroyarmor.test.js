import { test } from "node:test";
import assert from "node:assert/strict";
import { fxPlan, fxStack } from "../logic/effects.js";
import { coDef } from "../logic/combat.js";

// Jake, Dec 1: Destroy Armor works on ONE opponent and stacks at most twice; bonuses and penalties cap at +2 / -2
test("Destroy Armor: one target, stacks to -2 and no further", () => {
  const d = coDef("Destroy Armor"); assert.equal(d.fx.one, 1); assert.equal(d.fx.stack, 2);
  const e1 = { id: "a", o: "Destroy Armor", to: ["Arm 2"], arm: -1, by: "Raxx" };
  let l = fxStack([], e1, 2); assert.equal(l[0].arm, -1);
  l = fxStack(l, { ...e1, id: "b", by: "Mort" }, 2); assert.equal(l.length, 1); assert.equal(l[0].arm, -2);
  l = fxStack(l, { ...e1, id: "c" }, 2); assert.equal(l[0].arm, -2);
  l = fxStack(l, { ...e1, id: "d", to: ["Arm 1"] }, 2); assert.equal(l.length, 2);
});
test("armor from effects never drops more than 2; roll bonuses from effects cap at +2 / -2", () => {
  const r = { label: "Adroitness", mod: 0, total: 5, ab: 3 };
  fxPlan([{ id: "x", o: "Destroy Armor", to: ["Arm"], arm: -2 }, { id: "y", o: "Break Armor", to: ["Arm"], arm: -1 }], r, { whoName: "Arm" });
  assert.equal(r.ab, 1);
  const r2 = { label: "Melee", mod: 0, total: 4 };
  fxPlan([{ id: "1", o: "Encourage", to: ["Raxx"], on: "all", v: 1 }, { id: "2", o: "Bless", to: ["Raxx"], on: "all", v: 2 }], r2, { me: "Raxx" });
  assert.equal(r2.mod, 2); assert.equal(r2.total, 6);
});
