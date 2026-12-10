import { test } from "node:test";
import assert from "node:assert/strict";
import { bestPlacement, ATTR_SETS, attrCostOf } from "../logic/chargen.js";

test("a set lands best-first along the type's needs", () => {
  const order = ["Intellect", "Charm", "Adroitness", "Raw Strength"];
  assert.deepEqual(bestPlacement(order, [2, 1, -1, -3]), { Intellect: 2, Charm: 1, Adroitness: -1, "Raw Strength": -3 });
});
test("every set keeps its 42 points wherever it lands", () => {
  const order = ["Raw Strength", "Adroitness", "Charm", "Intellect"];
  for (const st of ATTR_SETS) assert.equal(attrCostOf(bestPlacement(order, st)), 42);
});
