import { test } from "node:test";
import assert from "node:assert/strict";
import { attrStartCost, attrFixCells, skillFixCells, xpFixCells } from "../logic/fix.js";

const A = (a, r, i, c) => ({ Adroitness: a, "Raw Strength": r, Intellect: i, Charm: c });

test("attrStartCost: a preset set costs 42, outside -3..+3 is not a starting set", () => {
  assert.equal(attrStartCost(A(1, 1, 0, 0)), 42);
  assert.equal(attrStartCost(A(3, -2, -3, -3)), 42);
  assert.equal(attrStartCost(A(4, 0, 0, 0)), null);
});

test("attrFixCells writes C7-C10 and F10", () => {
  assert.deepEqual(attrFixCells(A(2, -1, 0, 0), 3), { C7: 2, C8: -1, C9: 0, C10: 0, F10: 3 });
  assert.throws(() => attrFixCells(A("x", 0, 0, 0), 0));
  assert.throws(() => attrFixCells(A(0, 0, 0, 0), -1));
});

test("skillFixCells packs trained and untrained from the top and clears the rest", () => {
  const cells = skillFixCells([
    { name: "Shoot", attr: "Adroitness", level: 1, slot: 1 },
    { name: "Hacking", attr: "Intellect", level: -4, slot: "" },
    { name: "", attr: "Charm", level: 0 },                       // blank row ignored
    { name: "Melee", attr: "Raw Strength", level: -3, slot: -3 },
  ], [20, 22], [37, 38]);
  assert.deepEqual(cells, {
    B20: "Shoot", C20: "Adroitness", E20: 1, I20: 1,
    B21: "Melee", C21: "Raw Strength", E21: -3, I21: -3,
    B22: "", C22: "", E22: "", I22: "",
    B37: "Hacking", C37: "Intellect", E37: -4, I37: "",
    B38: "", C38: "", E38: "", I38: "",
  });
});

test("skillFixCells refuses too many, duplicates and missing attributes", () => {
  const s = (n, l = 0) => ({ name: n, attr: "Charm", level: l, slot: "" });
  assert.throws(() => skillFixCells([s("a"), s("b"), s("c")], [20, 21], [37, 37]), /Only 2 trained/);
  assert.throws(() => skillFixCells([s("a"), s("A")], [20, 21], [37, 37]), /twice/);
  assert.throws(() => skillFixCells([{ name: "x", attr: "", level: 0 }], [20, 21], [37, 37]), /attribute/);
});

test("a skill name starting with + or = is kept as text", () => {
  const c = skillFixCells([{ name: "+Bad", attr: "Charm", level: 0, slot: "" }], [20, 20], [37, 37]);
  assert.equal(c.B20, "'+Bad");
});

test("xpFixCells", () => {
  assert.deepEqual(xpFixCells("5", 30), { F3: 5, F4: 30 });
  assert.throws(() => xpFixCells(-1, 0));
});
