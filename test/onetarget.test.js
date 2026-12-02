// Jake, Dec 1: Destroy Armor's "who is it on?" picker let you pick several. One-target options allow one pick only.
import { test } from "node:test";
import assert from "node:assert/strict";
import { pickToggle } from "../logic/combat.js";

test("one-target picker: a new pick replaces the old one", () => {
  let p = pickToggle([], "Arm 1", true); assert.deepEqual(p, ["Arm 1"]);
  p = pickToggle(p, "Arm 2", true); assert.deepEqual(p, ["Arm 2"]);
  p = pickToggle(p, "Arm 2", true); assert.deepEqual(p, []);
});
test("area picker still takes several", () => {
  let p = pickToggle([], "A", false); p = pickToggle(p, "B", false); assert.deepEqual(p, ["A", "B"]);
  assert.deepEqual(pickToggle(p, "A", false), ["B"]);
});
