// Jake, Dec 6: Crystal Spike ("Spell attack on one target up to 60 ft") let him pick several creatures. The distance
// ("60 ft") made it look like an area spell. One-target spells and attacks hit one; only real area words make an area.
import { test } from "node:test";
import assert from "node:assert/strict";
import { heroTargets, capTargets } from "../logic/combat.js";

const SPIKE = "Spell attack on one target up to 60 ft. Spellcasting vs Adroitness, Damage Bonus +2.";
test("a one-target spell with a range is one target", () => {
  assert.equal(heroTargets("Spellcasting · Crystal Spike (Small +2)", SPIKE), 1);
  assert.deepEqual(capTargets(["A", "B", "C"], heroTargets("Spellcasting · Crystal Spike (Small +2)", SPIKE)).keep, ["A"]);
});
test("real areas still hit everyone picked", () => {
  assert.equal(heroTargets("Spellcasting · Black Hole (Huge +8)", "Everyone in a huge area: Spellcasting vs Raw Strength"), 12);
  assert.equal(heroTargets("Spellcasting · Frost Nova (Medium +4)", "A 10 ft burst of cold around you."), 12);
  assert.equal(heroTargets("Grenade (blast)", ""), 12);
  assert.equal(heroTargets("Spellcasting · Chain Lightning (Medium +4)", "Lightning jumps between up to 3 targets."), 3);
});
test("a plain weapon with a range is one target", () => {
  assert.equal(heroTargets("Ranged Weapons · Pistol (30 ft)", ""), 1);
});
