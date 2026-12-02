// Jake, Dec 1: a new monster Kind "Light Minion": ANY hit kills it (a plain Minion keeps its 3 Light boxes)
import { test } from "node:test";
import assert from "node:assert/strict";
import { isMook, isLightMook, monWoundBox } from "../logic/wounds.js";
import { monstersFromTracker } from "../logic/sim.js";

const row = (kind) => ["Heat Eater Wisp 1", "Heat Eater Wisp", kind, "-3", "2", "-2", "-3", "2", "+1", "0", "0", "", "", "", "", "X", "X", "X", "", ""];
const on = (r) => [12, 13, 14, 15, 16, 17, 18].map(i => !!String(r[i] ?? "").trim());

test("Light Minion is a mook and a light one", () => {
  assert.ok(isMook(row("Light Minion"))); assert.ok(isLightMook(row("Light Minion"))); assert.ok(isLightMook(row("light minions")));
  assert.ok(!isLightMook(row("Minion"))); assert.ok(!isLightMook(row("Brute")));
});
test("any hit kills a Light Minion; a Minion takes a Light box", () => {
  for (const w of [1, 2, 3]) assert.equal(monWoundBox(row("Light Minion"), on(row("Light Minion")), w), 6);
  assert.equal(monWoundBox(row("Minion"), on(row("Minion")), 1), 0);
  assert.equal(monWoundBox(row("Minion"), on(row("Minion")), 2), 6); // Medium slides past the pre-marked boxes
  const dead = row("Light Minion"); dead[18] = "X"; assert.equal(monWoundBox(dead, on(dead), 1), -1);
});
test("simulator: a Light Minion dies to one hit", () => {
  const f = monstersFromTracker([["Name"], row("Light Minion")]);
  assert.ok(f.monsters[0].oneHit);
});
