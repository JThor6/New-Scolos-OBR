import { test } from "node:test";
import assert from "node:assert/strict";
import { tierRoll } from "../logic/combat.js";

// Dec 9 (Jake): the player picks the tier the GM called (+2 / +4 / +6 / +8) and the roll says if it made it
test("tier rolls: made it, missed, all-plus / all-minus", () => {
  assert.equal(tierRoll("⚡ Meltdown · Surge +4 (Telekinesis)", [1, 0, 0, 0], 4).made, true);   // 4 vs +4: made it
  assert.equal(tierRoll("⚡ Meltdown · Surge +4 (Telekinesis)", [1, 0, 0, 0], 3).made, false);
  assert.equal(tierRoll("⚡ Meltdown · Surge +8 (Telekinesis)", [1, 1, 1, 1], 6).made, true);   // all + always passes
  const d = tierRoll("⚡ Meltdown · Surge +2 (Telekinesis)", [-1, -1, -1, -1], 5);
  assert.equal(d.made, false); assert.equal(d.disaster, true);                                  // all − on Meltdown: Disaster
  assert.equal(tierRoll("⚡ Mind Over Matter · Big feat +6 (Telekinesis)", [-1, -1, -1, -1], 9).disaster, false);
  assert.equal(tierRoll("⚡ Meltdown · Shockwave (Telekinesis)", [0, 0, 0, 0], 3), null);       // no tier: not a tier roll
});
