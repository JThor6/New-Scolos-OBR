// Jake, Dec 8: Medkit gets a USE that heals someone. One character can be helped by 2 healing items a day; a third
// is refused with the reason. The Medkit's own text says it can't be used in combat and heals 1 step.
import { test } from "node:test";
import assert from "node:assert/strict";
import { isHealItem, healItemSteps, healItemNoCombat, healItemOk, healItemTap, HEAL_ITEMS_MAX, consumable } from "../logic/gear.js";

const medkit = { n: "Medkit", size: "M", note: "Cannot be applied in combat, used outside of combat and heals 1 step to the left, maximum 2 can cand be used per day on one character" };
test("Medkit is a healing item, 1 step, not in combat", () => {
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
// Jake, Dec 8: the count sits by the Vitality Track as boxes you can tap, so a mistake can be fixed by hand.
test("tapping the healing item boxes: an empty one adds a use, a marked one takes one back", () => {
  assert.equal(healItemTap(0, 0), 1); assert.equal(healItemTap(0, 1), 1); // either empty box: one more, they fill left to right
  assert.equal(healItemTap(1, 1), 2); assert.equal(healItemTap(1, 0), 0);
  assert.equal(healItemTap(2, 0), 1); assert.equal(healItemTap(2, 1), 1);
  assert.equal(healItemTap(undefined, 0), 1); assert.equal(healItemTap(5, 1), 1); // junk and over-the-limit counts come back into range
});

// Dec 9 (Jake): a Medkit is gone once it's used (one off the stack if you carry several)
import { healUsedUp, useOne } from "../logic/gear.js";
test("healing items are used up when used", () => {
  const medkit = { n: "Medkit", note: "Heals 1 step. Cannot be applied in combat.", size: "M", where: "Loadout" };
  assert.ok(healUsedUp(medkit));
  assert.deepEqual(useOne([medkit], 0), []);
  assert.equal(useOne([{ ...medkit, qty: 2 }], 0)[0].qty, 1);
  assert.ok(!healUsedUp({ n: "Rope", note: "Void-steel rope" }));
});
