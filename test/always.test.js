import { test } from "node:test";
import assert from "node:assert/strict";
import { skillRefund } from "../logic/sheet.js";
import { stillToRoll } from "../logic/turns.js";
const cost = (r) => ({ "-4": 1, "-3": 2, "-2": 3, "-1": 4, "0": 5 })[r];
test("skillRefund: all steps from -4 back", () => {
  assert.equal(skillRefund(-4, cost), 0);
  assert.equal(skillRefund(-3, cost), 1);
  assert.equal(skillRefund(0, cost), 10);
  assert.equal(skillRefund(1, cost), 15);
});
test("stillToRoll: names not yet in initiative", () => {
  const e = [{ name: "Tony", pc: true }, { name: "Hive Runner 1" }, { name: "Jeremy", pc: true }];
  assert.deepEqual(stillToRoll(["Tony Vex", "Jeremy Moonsglow", "Raxx"], e), ["Raxx"]);
  assert.deepEqual(stillToRoll(["Raxx"], []), ["Raxx"]);
});
