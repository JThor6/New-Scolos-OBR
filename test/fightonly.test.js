import { test } from "node:test"; import assert from "node:assert/strict"; import { fightOnly, fightFoes } from "../logic/fightonly.js";
const map = ["Casino Regular", "Mercenary 1", "Mercenary 2", "Mercenary 3", "Harrow", "Raxx", "Doug", "Mort"];
const entries = [{ name: "Raxx Veldt", pc: true }, { name: "Mercenary ×2", mem: ["Mercenary 1", "Mercenary 2"] }, { name: "Harrow", mem: ["Harrow"] }];
const fight = { on: true, open: true, entries, party: ["Raxx Veldt", "Mort"] };
test("fight only: the party and the living monsters in initiative, no bystanders, no dead group member", () => {
  assert.deepEqual(fightOnly(map, fight), ["Mercenary 1", "Mercenary 2", "Harrow", "Raxx", "Mort"]);
});
test("off: anyone", () => { assert.deepEqual(fightOnly(map, { ...fight, on: false }), map); });
test("no initiative yet, or no monsters in it: nothing is limited", () => {
  assert.deepEqual(fightOnly(map, { ...fight, open: false }), map); assert.deepEqual(fightOnly(map, { ...fight, entries: [entries[0]] }), map); });
test("someone the GM adds to initiative by hand can be aimed at", () => {
  assert.ok(fightOnly(map, { ...fight, entries: [...entries, { name: "Doug", pc: false }] }).includes("Doug")); });
test("a crowd too big for the bar's member list still counts, all of it", () => {
  const mem = Array.from({ length: 20 }, (_, i) => `Runner ${i + 1}`); assert.ok(fightFoes([{ name: "Runner ×24", mem }]).includes("Runner")); });
