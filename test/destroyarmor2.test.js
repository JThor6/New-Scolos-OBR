// Jake, Dec 1: "used Destroy Armor on a monster, the breakdown shows it did nothing". The armor did drop, but nothing on
// the roll said so. The defense roll now names it, so the Success Delta breakdown shows where the armor went.
import { test } from "node:test";
import assert from "node:assert/strict";
import { fxPlan } from "../logic/effects.js";

const eff = { id: "a", o: "Destroy Armor", by: "Raxx", to: ["Cofur Trooper 3"], arm: -1, end: "combat", ts: Date.now() };
test("Destroy Armor shows on the monster's defense roll", () => {
  const r = { label: "Adroitness", mod: 1, total: 2, ab: 2 };
  fxPlan([eff], r, { whoName: "Cofur Trooper 3" });
  assert.equal(r.ab, 1); assert.match(r.label, /Destroy Armor/); assert.match(r.label, /armor -1/i);
});
test("stacked to -2", () => {
  const r = { label: "Adroitness", mod: 1, total: 2, ab: 2 };
  fxPlan([{ ...eff, arm: -2 }], r, { whoName: "cofur trooper 3" });
  assert.equal(r.ab, 0); assert.match(r.label, /armor -2/i);
});
test("no armor to lose: says so", () => {
  const r = { label: "Adroitness", mod: 0, total: 0, ab: 0 };
  fxPlan([eff], r, { whoName: "Cofur Trooper 3" });
  assert.equal(r.ab, 0); assert.match(r.label, /no armor/i);
});
