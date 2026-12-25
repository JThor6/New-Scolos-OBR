import { test } from "node:test";
import assert from "node:assert/strict";

import { attackKind } from "../logic/combat.js";
test("attackKind: melee or ranged from the attack's name (Coup de grâce needs melee)", () => {
  assert.equal(attackKind("Attack · Melee Weapons (Blades, Clubs)"), "melee");
  assert.equal(attackKind("Attack · Ranged Weapons (Lasers, Rifles, Pistols)"), "ranged");
  assert.equal(attackKind("Attack · +4 Chrome Claws"), "melee");
  assert.equal(attackKind("Attack · Snub Pistol (ranged, 30 ft, +0 dmg) +2"), "ranged");
  assert.equal(attackKind("Attack · Chain Whip (15 ft, pulls the target next to him, +3 dmg) +4"), "ranged");
  assert.equal(attackKind("Attack · +2 Steel Jaws"), "melee");
  assert.equal(attackKind("Attack · +3 Neural Spike"), "");
});

// Dec 25 (Jake): the obvious fighting skills glow during a fight
import { fightSkills, isFightSkill } from "../logic/combat.js";
test("combat skills: what you attack or cast with, in both games", () => {
  for (const n of ["Ranged Weapons (Lasers, Rifles, Pistols)", "Melee Weapon Fighting (Swords, Axes, Knives, Poles)", "Martial Arts", "Unconventional Weapons", "Spellcasting", "Prayer", "Telekinesis", "rifle"]) assert.ok(isFightSkill(n), n);
  for (const n of ["Sneak", "Insight", "Knowledge (Medical)", "Acting / Impersonation", "Dance", "Streetwise", "Public Speaking", "Hacking", "Physical Lockpicking", ""]) assert.ok(!isFightSkill(n), n); });
test("combat skills: trained ones only, unless that's none of them", () => {
  const s = (n, trained = true) => ({ n, trained });
  assert.deepEqual(fightSkills([s("Sneak"), s("Ranged Weapons"), s("Prayer"), s("Melee Weapon Fighting", false)]), [1, 2]);
  assert.deepEqual(fightSkills([s("Sneak"), s("Insight"), s("Melee Weapon Fighting", false)]), [2]); assert.deepEqual(fightSkills([]), []); });
