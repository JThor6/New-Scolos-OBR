import { test } from "node:test";
import assert from "node:assert/strict";
import { kindOfName } from "../logic/combat.js";
// Jake, Nov 29: the Wraith's combat power is now Hit and Fade (replaces Death Mark)
test("kindOfName: Hit and Fade is a combat power", () => {
  assert.equal(kindOfName("Hit and Fade"), "combat");
});
