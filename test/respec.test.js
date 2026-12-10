import { test } from "node:test";
import assert from "node:assert/strict";
import { raiseCost, checkSkills, checkAttrs, guessStarts, respecSummary, setOf, applySet, swapInSet, specSplit, specName, specErrors } from "../logic/respec.js";

// the sheet's chart: -4->-3 1, -3->-2 1, -2->-1 2, -1->0 4, 0->1 7, 1->2 11, 2->3 16, 3->4 22, 4->5 29
const CH = { "-4": 1, "-3": 1, "-2": 2, "-1": 4, "0": 7, "1": 11, "2": 16, "3": 22, "4": 29 };
const step = (r) => CH[String(r)] ?? null;
const start8 = () => [
  { name: "Shoot", attr: "Adroitness", slot: 1, level: 1 },
  { name: "Melee", attr: "Raw Strength", slot: 0, level: 0 },
  { name: "Notice", attr: "Intellect", slot: 0, level: 0 },
  { name: "Drive", attr: "Adroitness", slot: 0, level: 0 },
  { name: "Athletics", attr: "Raw Strength", slot: -2, level: -2 },
  { name: "Stealth", attr: "Adroitness", slot: -2, level: -2 },
  { name: "Persuade", attr: "Charm", slot: -3, level: -3 },
  { name: "Medicine", attr: "Intellect", slot: -3, level: -3 },
];

test("raiseCost follows the chart", () => {
  assert.equal(raiseCost(-4, -3, step), 1);
  assert.equal(raiseCost(0, 2, step), 18);
  assert.equal(raiseCost(4, 6, step), null);
});

test("a clean starting build passes and costs no XP", () => {
  const r = checkSkills(start8(), { step, type: "Mercenary", xpTotal: 20 });
  assert.deepEqual(r.errors, []);
  assert.equal(r.xpCost, 0); assert.equal(r.xpLeft, 20); assert.equal(r.level, 0);
});

test("raises and XP-bought skills cost XP; level follows XP spent", () => {
  const rows = start8(); rows[0].level = 2; // +1 -> +2: 11
  rows.push({ name: "Hacking", attr: "Intellect", slot: "", level: -3 }); // bought: -4 -> -3: 1, but Hacking is Hacker-only
  let r = checkSkills(rows, { step, type: "Mercenary", xpTotal: 20 });
  assert.ok(r.errors.some(e => /Hackers only/.test(e)));
  r = checkSkills(rows, { step, type: "Mercenary", xpTotal: 20, had: ["Hacking"] }); // the GM had allowed it before
  assert.deepEqual(r.errors, []); assert.equal(r.xpCost, 12); assert.equal(r.level, 1);
});

test("rules the player can't break", () => {
  const rows = start8(); rows[1].slot = 1; // two +1 slots, two 0 slots
  let r = checkSkills(rows, { step, type: "Mercenary", xpTotal: 0 });
  assert.ok(r.errors.some(e => /\+1 slot once/.test(e)) && r.errors.some(e => /0 slot 3 times/.test(e)));
  r = checkSkills(start8().map((s, i) => i === 0 ? { ...s, level: 3 } : s), { step, type: "Mercenary", xpTotal: 10 });
  assert.ok(r.errors.some(e => /costs 27 XP; you have 10/.test(e)));
  r = checkSkills(start8().map((s, i) => i === 1 ? { ...s, level: -1 } : s), { step, type: "Mercenary", xpTotal: 10 });
  assert.ok(r.errors.some(e => /below 0/.test(e)));
  r = checkSkills(start8(), { step, type: "Mage", xpTotal: 0 });
  assert.ok(r.errors.some(e => /Mages must have Spellcasting/.test(e)));
});

test("attributes: 42-point buy plus attribute points", () => {
  const L = (s, f) => [["Adroitness", s[0], f[0]], ["Raw Strength", s[1], f[1]], ["Intellect", s[2], f[2]], ["Charm", s[3], f[3]]].map(([a, start, final]) => ({ a, start, final }));
  let r = checkAttrs(L([1, 1, 0, 0], [2, 1, 0, 0]), { step, points: 11 });
  assert.deepEqual(r.errors, []); assert.equal(r.startCost, 42); assert.equal(r.used, 11); assert.equal(r.left, 0);
  r = checkAttrs(L([2, 1, 0, 0], [2, 1, 0, 0]), { step, points: 0 });
  assert.ok(r.errors.some(e => /costs 53 points/.test(e)));
  r = checkAttrs(L([1, 1, 0, 0], [3, 1, 0, 0]), { step, points: 11 });
  assert.ok(r.errors.some(e => /cost 27 attribute points; you have 11/.test(e)));
  r = checkAttrs(L([1, 1, 0, 0], [0, 1, 0, 0]), { step, points: 0 });
  assert.ok(r.errors.some(e => /lower than where it started/.test(e)));
});

test("guessStarts finds the starting buy from final values and points spent", () => {
  const fin = { Adroitness: 2, "Raw Strength": 1, Intellect: 0, Charm: 0 };
  assert.deepEqual(guessStarts(fin, 11, step), { Adroitness: 1, "Raw Strength": 1, Intellect: 0, Charm: 0 });
  assert.deepEqual(guessStarts({ Adroitness: 1, "Raw Strength": 1, Intellect: 0, Charm: 0 }, 0, step), { Adroitness: 1, "Raw Strength": 1, Intellect: 0, Charm: 0 });
  assert.equal(guessStarts({ Adroitness: 3, "Raw Strength": 3, Intellect: 3, Charm: 3 }, 0, step), null);
});

test("respecSummary lists only what changed", () => {
  const A = { Adroitness: 1, "Raw Strength": 1, Intellect: 0, Charm: 0 };
  const before = { attrs: A, skills: start8(), level: 1, xpLeft: 5 };
  const sk = start8(); sk[1] = { ...sk[1], name: "Brawl" }; sk[0] = { ...sk[0], level: 2 };
  const after = { attrs: { ...A, Charm: 1 }, skills: sk, level: 2, xpLeft: 0 };
  assert.deepEqual(respecSummary(before, after), ["Charm 0 → +1", "Shoot +1 → +2", "New skill: Brawl 0", "Removed: Melee", "Level 1 → 2", "XP to spend 5 → 0"]);
});

test("sets: find, apply and swap inside a set (raises ride along)", () => {
  assert.equal(setOf({ Adroitness: 0, "Raw Strength": 1, Intellect: 1, Charm: 0 }), 0);
  assert.equal(setOf({ Adroitness: -3, "Raw Strength": 3, Intellect: -3, Charm: -2 }), 4); // Set 5 since Dec 9
  assert.equal(setOf({ Adroitness: 1, "Raw Strength": 1, Intellect: 1, Charm: 1 }), null);
  const rows = [{ a: "Adroitness", start: 1, final: 2 }, { a: "Raw Strength", start: 1, final: 1 }, { a: "Intellect", start: 0, final: 0 }, { a: "Charm", start: 0, final: 0 }];
  assert.deepEqual(applySet(rows, [2, -1, 0, 0]).map(r => [r.start, r.final]), [[2, 3], [-1, -1], [0, 0], [0, 0]]);
  assert.deepEqual(swapInSet(rows, 2, 1).map(r => [r.start, r.final]), [[0, 1], [1, 1], [1, 1], [0, 0]]);
});

test("specialty skills: Academic Specialty needs a subject, Pilot one of its options", () => {
  const B = ["Academic Specialty (Choose One)", "Pilot (Choose One: Spacecraft, Watercraft, Land craft)", "Insight"];
  assert.deepEqual(specSplit("Academic Specialty", B), { base: B[0], spec: "", opts: null });
  assert.deepEqual(specSplit("Academic Specialty (Choose One)", B), { base: B[0], spec: "", opts: null });
  assert.equal(specSplit("Academic Specialty (Botany)", B).spec, "Botany");
  assert.deepEqual(specSplit("Pilot (Spacecraft)", B).opts, ["Spacecraft", "Watercraft", "Land craft"]);
  assert.equal(specSplit("Insight", B), null);
  assert.equal(specName(B[1], "Watercraft"), "Pilot (Watercraft)");
  assert.equal(specName(B[0], ""), "Academic Specialty");
  assert.deepEqual(specErrors([{ name: "Academic Specialty" }, { name: "Pilot (Spacecraft)" }, { name: "Insight" }], B), ["Academic Specialty: pick which kind, e.g. Botany."]);
});
