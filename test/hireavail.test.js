import { test } from "node:test";
import assert from "node:assert/strict";
import { hireAvailOf, hireAvailSet, hireAvailDefault, hireAvailKey } from "../logic/hire.js";

const kid = { n: "Hireling: Kid" }, nov = { n: "Hireling: Novice (Street Urchin / Kid)" }, am = { n: "Hireling: Amateur" }, pro = { n: "Hireling: Professional" };
test("starting numbers: the two lower tiers 0, Professional 1", () => {
  assert.equal(hireAvailDefault(kid), 0); assert.equal(hireAvailDefault(nov), 0); assert.equal(hireAvailDefault(am), 0); assert.equal(hireAvailDefault(pro), 1);
  assert.equal(hireAvailDefault({ n: "Hireling: Elite Bodyguard" }), 1);
});
test("the GM's number wins, per shop", () => {
  let m = hireAvailSet({}, "Hireling Central", am, 3);
  assert.equal(hireAvailOf(m, "Hireling Central", am), 3);
  assert.equal(hireAvailOf(m, "Tallow Reach Market", am), 0); // another shop keeps its own count
  m = hireAvailSet(m, "Hireling Central", pro, 0); assert.equal(hireAvailOf(m, "Hireling Central", pro), 0);
});
test("a hire takes one off and never goes below 0", () => {
  let m = hireAvailSet({}, "X", pro, 1);
  m = hireAvailSet(m, "X", pro, hireAvailOf(m, "X", pro) - 1); assert.equal(hireAvailOf(m, "X", pro), 0);
  m = hireAvailSet(m, "X", pro, hireAvailOf(m, "X", pro) - 1); assert.equal(hireAvailOf(m, "X", pro), 0);
});
test("keys ignore case and spaces at the ends", () => assert.equal(hireAvailKey(" Hireling Central ", "Hireling: Amateur"), hireAvailKey("hireling central", "HIRELING: AMATEUR")));
