import { test } from "node:test"; import assert from "node:assert/strict"; import { foAdd, foPals, FIGHTONLY } from "../logic/fightonly.js";
test("friendly names only ever get added, so two GM windows settle", () => {
  assert.deepEqual(foAdd([], ["Mort", "Thruun", "Mort", ""]), ["Mort", "Thruun"]); assert.equal(foAdd(["Mort", "Thruun"], ["Mort"]), null); assert.deepEqual(foAdd(["Mort"], ["Doug"]), ["Mort", "Doug"]); });
test("the switch turned on by the first version (1) still reads as on, with no names yet", () => { assert.deepEqual(foPals({ [FIGHTONLY]: 1 }), []); });
