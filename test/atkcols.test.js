// Dec 15 (Jake): encounter sheets list attacks in a row: Attack 1 | Attack 2 | Attack 3 (columns H, I, J), each one
// "Weapon +attack (+damage dmg, notes)". No Attack-number column and no separate Offense column.
import { test } from "node:test";
import assert from "node:assert/strict";
import { monAttackList } from "../logic/combat.js";
import { monstersFromTracker } from "../logic/sim.js";
const H = ["Name", "Group", "Kind", "Raw Str", "Adroitness", "Intellect", "Charm", "Attack 1", "Attack 2", "Attack 3", "Armor", "Special"];
const row = ["Captain Thruun", "Crew", "Boss", "1", "3", "2", "2", "Tentacle Grapple +5 (+3 dmg, holds the target)", "Cutlass +5 (+3 dmg)", "Hand Cannon (60 ft) +5 (+4 dmg)", "2", ""];
test("three attacks in a row, each with its own damage", () => {
  const l = monAttackList(row, H);
  assert.equal(l.length, 3);
  assert.deepEqual(l.map(a => [a.val, a.off]), [["+5", "+3"], ["+5", "+3"], ["+5", "+4"]]);
});
test("the fight sim reads attack 1's number and damage", () => {
  const { monsters } = monstersFromTracker([H, row]);
  assert.equal(monsters[0].atk.mod, 5); assert.equal(monsters[0].atk.db, 3);
});
test("old layout (Attack, Offense) still works", () => {
  const h = ["Name", "Group", "Kind", "Raw Str", "Adroitness", "Intellect", "Charm", "Attack", "Offense", "Defense", "Armor", "Special"];
  const { monsters } = monstersFromTracker([h, ["Punk", "", "Minion", "0", "1", "0", "0", "Shiv +2", "1", "0", "0", ""]]);
  assert.equal(monsters[0].atk.mod, 2); assert.equal(monsters[0].atk.db, 1);
});
import { npcFromMonster } from "../logic/hire.js";
test("Convert to NPC reads the new attack columns", () => {
  const c = npcFromMonster(H, row);
  assert.ok(c.skills.some(s => /Tentacle Grapple/.test(s.name)) && c.skills.some(s => /Hand Cannon/.test(s.name)));
});
