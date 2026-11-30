import { test } from "node:test";
import assert from "node:assert/strict";
import { skillRefund, canLower, slotChoices, openSlot } from "../logic/sheet.js";
const cost = (r) => ({ "-4": 1, "-3": 2, "-2": 3, "-1": 4, "0": 5 })[r];
// Bug (Jake, Nov 29): removing a starting skill gave back XP for its free Creator slot
test("skillRefund: only XP bought above the free starting slot", () => {
  assert.equal(skillRefund(0, cost, 0), 0);      // free 0 slot, never raised
  assert.equal(skillRefund(1, cost, 0), 5);      // 0 slot raised to +1
  assert.equal(skillRefund(1, cost, -3), 14);    // -3 slot raised to +1
  assert.equal(skillRefund(-2, cost, -4), 3);    // bought from -4
  assert.equal(skillRefund(1, cost, -4, 3), 3);  // never more than XP Spent
});
test("canLower: not below the free slot, and not when the slot is unknown", () => {
  assert.equal(canLower(0, 0), false);
  assert.equal(canLower(1, 0), true);
  assert.equal(canLower(-3, -4), true);
  assert.equal(canLower(0, null), false);
});
test("slotChoices: starting slots with room left, plus bought with XP", () => {
  assert.deepEqual(slotChoices([1, 0, 0, -2]), [0, -2, -3, -4]);
  assert.deepEqual(slotChoices([1, 0, 0, 0, -2, -2, -3, -3]), [-4]);
  assert.deepEqual(slotChoices([]), [1, 0, -2, -3, -4]);
});
test("openSlot: best free slot left open by a removed skill", () => {
  const rows = [{ row: 20, name: "Stealth", free: 1 }, { row: 21, name: "", free: -2 }, { row: 22, name: "", free: 0 }, { row: 23, name: "", free: -4 }, { row: 24, name: "", free: null }];
  assert.deepEqual(openSlot(rows), { row: 22, free: 0 });
  assert.equal(openSlot(rows.slice(0, 1)), null);
});
