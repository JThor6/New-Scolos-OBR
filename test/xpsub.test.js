// Jake, Dec 8: subtracting XP stopped at the unspent XP, so a GM taking back an over-award couldn't, and nothing
// said when a character had more bought than earned. Now − SUBTRACT XP can go past the unspent XP (XP to spend goes
// negative) and the sheet warns until skills come down.
import { test } from "node:test";
import assert from "node:assert/strict";
import { xpTakeBack, xpOver } from "../logic/sheet.js";

test("taking back unspent XP", () => {
  assert.deepEqual(xpTakeBack(20, 100, 5), { now: 15, over: 0 });
});
test("taking back more than is unspent: over budget", () => {
  assert.deepEqual(xpTakeBack(0, 100, 30), { now: -30, over: 30 });
  assert.deepEqual(xpTakeBack(10, 100, 30), { now: -20, over: 20 });
});
test("never below zero earned", () => {
  assert.ok(xpTakeBack(0, 100, 101).err);
  assert.ok(xpTakeBack(5, 0, 0).err);
});
test("xpOver: how far over budget", () => {
  assert.equal(xpOver(-12), 12); assert.equal(xpOver(0), 0); assert.equal(xpOver(7), 0); assert.equal(xpOver(""), 0);
});
