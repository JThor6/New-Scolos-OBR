import { test } from "node:test";
import assert from "node:assert/strict";
import { requiredSkill } from "../logic/chargen.js";
// Jake, Nov 29: Hacking, Telekinesis and Spirit Tether are required too (their powers roll on them)
test("requiredSkill: every type whose powers roll on a type-only skill must take it", () => {
  assert.equal(requiredSkill("Priest"), "Prayer");
  assert.equal(requiredSkill("Mage"), "Spellcasting");
  assert.equal(requiredSkill("Hacker"), "Hacking");
  assert.equal(requiredSkill("Subject Zero"), "Telekinesis");
  assert.equal(requiredSkill("Revenant"), "Spirit Tether");
  assert.equal(requiredSkill("Wraith"), null);
  assert.equal(requiredSkill("Mercenary"), null);
});
