import { test } from "node:test";
import assert from "node:assert/strict";
import { kindOfName } from "../logic/combat.js";
// Jake, Nov 29: the Wraith's combat power is now Hit and Fade (replaces Death Mark)
test("kindOfName: Hit and Fade is a combat power", () => {
  assert.equal(kindOfName("Hit and Fade"), "combat");
});

// Jake, Nov 30 check: Hit and Fade said it ends on a Critical Wound, but nothing ended it.
import { fadeEnds, fadedPenalty } from "../logic/combat.js";
test("fadeEnds: a Critical Wound (or KO or Dead) on the track ends Hit and Fade", () => {
  assert.equal(fadeEnds([true, true, true, true, false, false, false]), false); // Medium: still fading
  assert.equal(fadeEnds([false, false, false, false, true, false, false]), true); // Critical
  assert.equal(fadeEnds([false, false, false, false, false, true, false]), true); // KO
  assert.equal(fadeEnds([]), false);
});
test("fadedPenalty: -2 on an attack at a Faded target, not from a Blind attacker, only when every target is Faded", () => {
  const faded = (n) => n === "Morty";
  assert.equal(fadedPenalty(["Morty"], faded, false), -2);
  assert.equal(fadedPenalty(["Morty"], faded, true), 0);          // blind attacker doesn't care
  assert.equal(fadedPenalty(["Morty", "Jead"], faded, false), 0); // area with someone else in it: GM does it by hand
  assert.equal(fadedPenalty([], faded, false), 0);
});
