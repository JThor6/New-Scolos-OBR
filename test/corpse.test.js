import { test } from "node:test";
import assert from "node:assert/strict";
import { deadBodies } from "../logic/tokens.js";
import { deathBurstWound } from "../logic/combat.js";
// Jake, Nov 29: Corpse Walk picks a dead token on the map; when the corpse is destroyed, a death burst hits everyone next to it
test("deadBodies: tokens wearing the Dead label, by name, once each", () => {
  const items = [{ id: "t1", type: "IMAGE", layer: "CHARACTER", name: "Chop Dog 1" }, { id: "t2", type: "IMAGE", layer: "CHARACTER", name: "Mother Static" },
    { id: "l1", metadata: { mk: { on: "t1", text: "Dead ☠️" } } }, { id: "l2", metadata: { mk: { on: "t2", text: "Wounded 🩸" } } },
    { id: "t3", type: "IMAGE", layer: "CHARACTER", name: "Chop Dog 1" }, { id: "l3", metadata: { mk: { on: "t3", text: "Dead ☠️" } } }];
  assert.deepEqual(deadBodies(items, "mk", "Dead ☠️"), ["Chop Dog 1"]);
});
test("deathBurstWound: Damage Bonus +3 minus Armor Bonus, no roll", () => {
  assert.equal(deathBurstWound(0), 2);  // 3 damage: Medium... woundFor(3) = 2
  assert.equal(deathBurstWound(2), 1);  // 1 damage: Light
  assert.equal(deathBurstWound(3), 0);  // armor holds
  assert.equal(deathBurstWound(-1), 2); // 4 damage
});
