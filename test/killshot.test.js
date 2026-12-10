import { test } from "node:test";
import assert from "node:assert/strict";
import * as C from "../logic/combat.js";

// Dec 9 (Jake): Kill Shot doesn't work with Unconventional Weapons (no grenades or thrown things)
test("Kill Shot: weapon attacks yes, Unconventional / grenades / thrown no", () => {
  assert.equal(typeof C.ksWeapon, "function");
  for (const s of ["Ranged Weapons", "Melee Weapon Fighting", "Martial Arts", "Laser Pistol", "Knife", "Sniper Rifle"]) assert.ok(C.ksWeapon(s), s);
  for (const s of ["Unconventional Weapons", "Unconventional Weapons (Grenades)", "Frag Grenade", "Thrown Weapons", "Sneak", "Spellcasting"]) assert.ok(!C.ksWeapon(s), s);
});
