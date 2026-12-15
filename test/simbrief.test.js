import { test } from "node:test";
import assert from "node:assert/strict";
import { simBrief, pctSpan } from "../logic/sim.js";

const hero = (name, mod, db, adr, ab) => ({ side: "party", name, adr, ab, atk: { name: "Ranged Weapons", mod, db }, track: Array(7).fill(false), mook: false });
const foe = (name, mod, db, adr, ab, mook = false) => ({ side: "foes", name, group: name, adr, ab, mook, atk: { name: "Gun", mod, db }, oneHit: false,
  track: mook ? [false, false, false, true, true, true, false] : Array(7).fill(false) });
const party = [hero("Raxx Vell", 3, 4, 1, 2), hero("Mort", 2, 2, 2, 0), hero("Bellum Domino", 3, 4, 2, 1)];

test("easy fight: a few mooks, the party wins, nobody in danger", () => {
  const b = simBrief(party, [foe("Drone", 0, 1, 0, 0, true), foe("Drone 2", 0, 1, 0, 0, true)]);
  assert.equal(b.rating, "Easy"); assert.ok(b.win[0] >= 97); assert.deepEqual(b.tpk, [0, 0]); assert.equal(b.danger.length, 0);
  assert.equal(b.runs, 600);
});
test("deadly fight: TPK shows up and the soft target is flagged first", () => {
  const big = [foe("Riot Robot", 5, 6, 3, 4), foe("Hive Captain", 4, 5, 3, 3), foe("Enforcer", 4, 4, 2, 2)];
  const b = simBrief(party, big);
  assert.equal(b.rating, "Deadly"); assert.ok(b.tpk[1] > 20); assert.ok(b.danger.length >= 1);
  assert.equal(b.danger[0].name, "Mort"); // no armor, weakest damage
});
test("nothing to show without a party or monsters", () => { assert.equal(simBrief([], [foe("x", 0, 0, 0, 0)]), null); assert.equal(simBrief(party, []), null); });
test("notes: sheet warnings pass through; no monster attacks is called out", () => {
  const f = foe("Crate", 0, 0, 0, 0); f.atk = null;
  const b = simBrief(party, [f], { warn: ["Crate: no Attack number, it can't attack"] });
  assert.ok(b.notes.some(n => /can't attack/.test(n))); assert.ok(b.notes.some(n => /can't lose/.test(n)));
});
test("percent spans read cleanly", () => { assert.equal(pctSpan([5, 5]), "5%"); assert.equal(pctSpan([3, 9]), "3–9%"); });
