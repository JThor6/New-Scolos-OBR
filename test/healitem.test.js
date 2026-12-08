// Jake, Dec 8: Medkit gets a USE that heals someone. One character can be helped by 2 healing items a day; a third
// is refused with the reason. The Medkit's own text says it can't be used in combat and heals 1 step.
import { test } from "node:test";
import assert from "node:assert/strict";
import { isHealItem, healItemSteps, healItemNoCombat, healItemOk, HEAL_ITEMS_MAX, consumable } from "../logic/gear.js";

const medkit = { n: "Medkit", size: "M", note: "Cannot be applied in combat, used outside of combat and heals 1 step to the left, maximum 2 can cand be used per day on one character" };
test("Medkit is a healing item, 1 step, not in combat, and not used up", () => {
  assert.ok(isHealItem(medkit)); assert.equal(healItemSteps(medkit), 1); assert.ok(healItemNoCombat(medkit)); assert.ok(!consumable(medkit));
  assert.ok(!isHealItem({ n: "Rope (100 ft)", note: "Rope." }));
  assert.ok(!isHealItem({ n: "Combat Knife", note: "Melee: Damage Bonus +1." }));
  assert.equal(healItemSteps({ n: "Combat Stim", note: "Heals two steps. 1 use." }), 2);
  assert.ok(!healItemNoCombat({ n: "Combat Stim", note: "Heals two steps. 1 use." }));
});
test("2 a day per character; the third is refused with why", () => {
  assert.equal(HEAL_ITEMS_MAX, 2);
  assert.equal(healItemOk(0, "Vida", medkit, false).ok, true);
  assert.equal(healItemOk(1, "Vida", medkit, false).ok, true);
  const no = healItemOk(2, "Vida", medkit, false); assert.equal(no.ok, false); assert.match(no.why, /2 healing items today/);
  const fight = healItemOk(0, "Vida", medkit, true); assert.equal(fight.ok, false); assert.match(fight.why, /combat/);
});
