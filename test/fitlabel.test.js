import { test } from "node:test"; import assert from "node:assert/strict";
import { fitLabel, W_MEL, W_RNG } from "../logic/combat.js";
test("a long skill list makes room for the bonus (Orb Psalm skill names)", () => {
  const l = fitLabel("CORPSE WALK · Melee Weapon Fighting (Swords, Axes, Knives, Poles) +2 risen"); assert.equal(l, "CORPSE WALK · Melee Weapon Fighting +2 risen"); assert.ok(W_MEL.test(l));
  assert.equal(fitLabel("Ranged Weapons (Bows, Crossbows, Hand Crossbows, Thrown)"), "Ranged Weapons (Bows, Crossbows, Hand Crossbows, Thrown)"); assert.ok(W_RNG.test(fitLabel("KILL SHOT · Ranged Weapons (Bows, Crossbows, Hand Crossbows, Thrown)")));
  assert.equal(fitLabel("x".repeat(80)).length, 60); assert.equal(fitLabel("Spellcasting · Ice Shard (Small +2)"), "Spellcasting · Ice Shard (Small +2)");
});
