import { test } from "node:test";
import assert from "node:assert/strict";
import { skillTotal } from "../logic/sheet.js";
// Jake, Nov 29: Manage Character shows the skill's final total (attribute + level) as you level it
test("skillTotal: attribute rank + skill level, attribute found by name", () => {
  const attrs = { Adroitness: 2, "Raw Strength": -1, Intellect: 0, Charm: 1 };
  assert.equal(skillTotal("Adroitness", 3, attrs), 5);
  assert.equal(skillTotal("Attribute ", 0, attrs), null);
  assert.equal(skillTotal(" charm", -3, attrs), -2);
  assert.equal(skillTotal("Raw Strength", -4, attrs), -5);
});
