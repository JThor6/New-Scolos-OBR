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
