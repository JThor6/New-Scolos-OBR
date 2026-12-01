// Jake's Nov 30 night playtest list
import { test } from "node:test";
import assert from "node:assert/strict";
import { attackName, turnSkip, turnSkipTags } from "../logic/combat.js";
import { rollParts } from "../logic/combat.js";
import { labelParts } from "../shared.js";

// #2: the Success Delta card names the attack or power; a monster's range and special effects stay hidden
test("attackName: the attack or power, no details", () => {
  assert.equal(attackName("Attack · Snub Pistol (ranged, 30 ft, +0 dmg)"), "Snub Pistol");
  assert.equal(attackName("Attack · Chain Whip (15 ft, pulls the target next to him, +3"), "Chain Whip");
  assert.equal(attackName("HIT AND FADE · Melee Weapon Fighting (Las. Swords, Knives, P"), "Hit and Fade · Melee Weapon Fighting");
  assert.equal(attackName("KILL SHOT · Ranged Weapons (Lasers, Rifles, Pistols)"), "Kill Shot · Ranged Weapons");
  assert.equal(attackName("Ranged Weapons (Lasers, Rifles, Pistols) · Encourage +1"), "Ranged Weapons");
  assert.equal(attackName("Smite · Prayer"), "Smite");
  assert.equal(attackName("Spellcasting · Crystal Burst (Medium +4) · CAST"), "Crystal Burst");
  assert.equal(attackName("⚡ Meltdown · Telekinesis"), "Meltdown");
  assert.equal(attackName("Attack"), "");
  assert.equal(attackName(""), "");
});
// #8: "Armor floor" reads as "Armor"
test("Armor floor shows as Armor", () => {
  assert.deepEqual(labelParts("Adroitness · Armor floor +1"), [{ t: "Armor", v: 1 }]);
  assert.deepEqual(rollParts([0, 0, 0, 0], 1, "Adroitness · Armor floor +1").parts, [["Armor", 1]]);
});
// #12: a KO'd character still gets their turn (they press END TURN); KO'd monsters are skipped with the switch on
test("KO'd characters are never skipped; KO'd monsters are", () => {
  const v = []; v[2] = ["", "", "Bee"]; v[15] = ["", "", "", "", "", "", "x", ""]; // Down & KO'ed box marked
  assert.equal(turnSkip("Bee", [], [{ id: "1", values: v }], true), false);
  assert.equal(turnSkipTags("Grinder", { dead: [], down: ["Grinder"], up: [] }, true), true);
});
