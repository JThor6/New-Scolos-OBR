// Jake, Dec 6: Void Grasp on two enemies did nothing you could see. Spells that pin someone ("can't move until they make
// Raw Strength at +4", "stuck until they break out (Raw Strength at +6)") put a label over each target and give them a
// BREAK FREE roll. Also: big-area spells now say their size in feet, and those still hit everyone picked.
import { test } from "node:test";
import assert from "node:assert/strict";
import { holdOf, holdLabel } from "../logic/spells.js";
import { holdFree } from "../logic/effects.js";
import { heroTargets } from "../logic/combat.js";

const GRASP = "Shadowy arms pin everyone within 10 ft of a point. They can't move until they make Raw Strength at +4.";
const BURY = "The ground swallows a group (everyone within 10 ft of a point) to the waist. They can't move until they make Raw Strength at +4.";
const ICE = "Encase one powerful enemy or a whole squad (everyone within 20 ft of a point) in ice. They're stuck until they break out (Raw Strength at +4).";
const STONE = "Encase one powerful enemy or a squad (everyone within 20 ft of a point) in rock. Stuck until they break out (Raw Strength at +6).";

test("hold spells: which attribute and difficulty breaks them", () => {
  assert.deepEqual(holdOf(GRASP), { attr: "Raw Strength", diff: 4, word: "Pinned" });
  assert.deepEqual(holdOf(BURY), { attr: "Raw Strength", diff: 4, word: "Pinned" });
  assert.deepEqual(holdOf(ICE), { attr: "Raw Strength", diff: 4, word: "Trapped" });
  assert.deepEqual(holdOf(STONE), { attr: "Raw Strength", diff: 6, word: "Trapped" });
});
test("spells that don't hold anyone have no hold", () => {
  assert.equal(holdOf("Spell attack on one target up to 60 ft. Spellcasting vs Adroitness, Damage Bonus +2."), null);
  assert.equal(holdOf("Seal a door or hatch shut. It takes a cutting tool or Raw Strength at +4 to open."), null); // Weld: a door
  assert.equal(holdOf("A cage of lightning around a squad or one powerful enemy. Leaving it is a Damage Bonus +4 hit."), null);
  assert.equal(holdOf(""), null);
});
test("the label says what happened and how to get out", () => {
  assert.equal(holdLabel("Void Grasp", holdOf(GRASP)), "🕸 Pinned · Void Grasp · Raw Strength +4 to break free");
});
test("breaking free takes only that one off the hold", () => {
  const l = [{ id: "a", o: "Void Grasp", to: ["Hive Runner 1", "Hive Runner 2"], hold: { attr: "Raw Strength", diff: 4 } }, { id: "b", o: "Encourage", to: ["Null"] }];
  const one = holdFree(l, "a", "hive runner 1");
  assert.deepEqual(one.find(e => e.id === "a").to, ["Hive Runner 2"]);
  const both = holdFree(one, "a", "Hive Runner 2");
  assert.equal(both.find(e => e.id === "a"), undefined); // nobody left held: the effect is gone
  assert.equal(both.length, 1);
});
test("hold spells with a group in feet pick several targets", () => {
  assert.equal(heroTargets("Spellcasting · Void Grasp (Medium +4)", GRASP), 12);
  assert.equal(heroTargets("Spellcasting · Bury (Medium +4)", BURY), 12);
  assert.equal(heroTargets("Spellcasting · Ice Prison (Large +6)", ICE), 12);
});
test("Large / Huge areas say their size in feet and still hit everyone picked", () => {
  const vr = "Everyone in a large area (20 ft around a point up to 120 ft away): Spellcasting vs Adroitness, Damage Bonus +4 each.";
  assert.equal(heroTargets("Spellcasting · Void Rupture (Large +6)", vr), 12);
});
