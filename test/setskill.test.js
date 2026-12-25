// Dec 24 2026 (Jake: make the Orb Psalm weapon step obvious): the set has to match the fighting skills you took
import test from "node:test"; import assert from "node:assert/strict";
import { setNeeds, skillGap, SETS } from "../logic/hands.js";
import { SPELL_SIZES } from "../logic/spells.js";
const M = { name: "Melee Weapon Fighting (Swords, Axes, Knives, Poles)" }, R = { name: "Ranged Weapons (Bows, Crossbows, Hand Crossbows, Thrown)" }, U = { name: "Unconventional Weapons" };
test("which skills a set uses", () => {
  assert.deepEqual(setNeeds("ss"), ["melee"]); assert.deepEqual(setNeeds("bow"), ["ranged"]); assert.deepEqual(setNeeds("1x"), ["melee", "ranged"]); assert.deepEqual(setNeeds("hs"), ["ranged"]);
});
test("a bow with only a melee skill gets a warning, a matching set doesn't", () => {
  assert.match(skillGap("bow", [M], "Pit Fighter"), /Ranged Weapons/); assert.equal(skillGap("bow", [R], "Pit Fighter"), ""); assert.equal(skillGap("2h", [M], "Pit Fighter"), "");
  assert.match(skillGap("1x", [M], "Pit Fighter"), /Ranged Weapons/); assert.match(skillGap("bow", [U], "Hex Hunter"), /Ranged Weapons/);
  assert.equal(skillGap("ss", [{ name: "Martial Arts (Boxing)" }], "Pit Fighter").length > 0, true); // fists aren't swords
});
test("no warning for Mages and Priests (they fight with magic), or before a set is picked", () => {
  assert.equal(skillGap("bow", [], "Mage"), ""); assert.equal(skillGap("bow", [], "Priest"), ""); assert.equal(skillGap("", [M], "Pit Fighter"), "");
  for (const s of SETS) assert.ok(setNeeds(s.k).length);
});
test("Small attack spells are Damage Bonus +3 (Dec 24)", () => { assert.equal(SPELL_SIZES.find(z => z[0] === "Small")[3], 3); });
