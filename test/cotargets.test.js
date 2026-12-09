// Jake, Dec 8: a target picked in the TARGET row (outside the Combat Options box) has to count for Combat Options too.
import { test } from "node:test";
import assert from "node:assert/strict";
import { coPick } from "../logic/combat.js";

const list = [{ n: "Hive Runner 1", pal: false }, { n: "Hive Runner 10", pal: false }, { n: "Null", pal: true }, { n: "Vida Suvi", pal: true }];
test("Exchange Places: the target picked in the row, friend or enemy", () => {
  assert.deepEqual(coPick("swap", ["Hive Runner 10"], list, "Null"), ["Hive Runner 10"]);
  assert.deepEqual(coPick("swap", ["Null", "Vida Suvi"], list, "Null"), ["Vida Suvi"]); // never yourself
  assert.deepEqual(coPick("swap", [], list, "Null"), []);
});
test("Encourage: a targeted friend gets it, a targeted enemy doesn't, nobody = you", () => {
  assert.deepEqual(coPick("one", ["Hive Runner 1", "Vida Suvi"], list, "Null"), ["Vida Suvi"]);
  assert.deepEqual(coPick("one", ["Hive Runner 1"], list, "Null"), ["Null"]);
});
test("Defend a Friend: every targeted friend", () => {
  assert.deepEqual(coPick("many", ["Vida Suvi", "Hive Runner 1", "Null"], list, "Null"), ["Vida Suvi"]);
});
