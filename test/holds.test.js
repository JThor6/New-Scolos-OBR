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

// Instant saves (Jake, Dec 6): Stun Touch, Flare, Dream Gas ask the target to roll right away
import { saveOf } from "../logic/spells.js";
import { saveDone, saveTurnClears } from "../logic/effects.js";
test("instant-save spells: attribute, difficulty, what happens on a fail, how long", () => {
  assert.deepEqual(saveOf("Touch one target. They lose their next action unless they make Raw Strength at +2."),
    { attr: "Raw Strength", diff: 2, word: "Stunned", fail: "loses their next action", ends: "after" });
  assert.deepEqual(saveOf("A blinding flash. Everyone in a room (up to 30 ft across) who fails Adroitness at +2 is blind until their next turn."),
    { attr: "Adroitness", diff: 2, word: "Blinded", fail: "blind until their next turn", ends: "start" });
  assert.deepEqual(saveOf("Everyone in a room (up to 30 ft across) who fails Intellect at +4 falls asleep for the scene."),
    { attr: "Intellect", diff: 4, word: "Asleep", fail: "asleep for the scene", ends: "scene" });
  assert.equal(saveOf("Shadowy arms pin everyone within 10 ft of a point. They can't move until they make Raw Strength at +4."), null); // a hold, not a save
  assert.equal(saveOf("Spell attack on one target up to 60 ft. Spellcasting vs Adroitness, Damage Bonus +2."), null);
});
test("a save roll: made it = off the list; failed = stays, no longer waiting to roll", () => {
  const l = [{ id: "s", o: "Flare", to: ["A", "B"], save: { pend: ["A", "B"], failed: [] } }];
  const a = saveDone(l, "s", "A", true);
  assert.deepEqual(a[0].to, ["B"]); assert.deepEqual(a[0].save.pend, ["B"]);
  const b = saveDone(a, "s", "B", false);
  assert.deepEqual(b[0].to, ["B"]); assert.deepEqual(b[0].save.pend, []); assert.deepEqual(b[0].save.failed, ["B"]);
  assert.deepEqual(saveDone(saveDone(l, "s", "A", true), "s", "B", true), []); // everyone resisted: gone
});
test("when a failed save wears off as the turn moves", () => {
  const l = [{ id: "f", save: { ends: "start", failed: ["Hive Runner 1"], pend: [] } }, { id: "s", save: { ends: "after", failed: ["Null"], pend: [] } },
    { id: "d", save: { ends: "scene", failed: ["Vida Suvi"], pend: [] } }];
  assert.deepEqual(saveTurnClears(l, "Null", "Hive Runner 1"), [{ id: "f", who: "Hive Runner 1" }, { id: "s", who: "Null" }]);
  assert.deepEqual(saveTurnClears(l, "Vida Suvi", "Null"), []); // asleep stays; Null's stun only ends when his turn ends
});
