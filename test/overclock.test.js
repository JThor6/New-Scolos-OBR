import { test } from "node:test";
import assert from "node:assert/strict";
import { INIT } from "../shared.js";
import { fxAlive, fxPlan } from "../logic/effects.js";
import { overclockFx, overclockCrew } from "../logic/combat.js";

const NOW = 1e12;
const fight = (cur, round) => ({ [INIT]: { open: true, sid: "s", cur, round },
  [INIT + "/p/h"]: { id: "h", sid: "s", name: "Cipher", total: 3, pc: true, r: 0 },
  [INIT + "/p/r"]: { id: "r", sid: "s", name: "Raxx", total: 1, pc: true, r: 0 } });
const fx = (inFight) => { const f = overclockFx(inFight); return { id: "o1", by: "Cipher", o: "Overclock", t: f.t, end: f.end, n: f.n, on: f.on, v: f.v,
  to: ["Cipher", "Raxx"], ts: NOW, sid: inFight ? "s" : "", r0: inFight ? 1 : 0, c0: inFight ? "h" : "" }; };

test("Overclock: +2 Damage Bonus on an ally's attack", () => {
  const r = { label: "Ranged Weapons", mod: 0, total: 0, atk: 1, db: 4 };
  fxPlan([fx(true)], r, { me: "Raxx", wait: null, tails: () => false });
  assert.equal(r.db, 6); assert.match(r.label, /Overclock \+2 damage/);
});
test("Overclock: lasts the round, gone when the Hacker's turn comes round again", () => {
  const e = fx(true);
  assert.equal(fxAlive(e, fight("r", 1), NOW), true);  // Raxx's turn, same round
  assert.equal(fxAlive(e, fight("h", 2), NOW), false); // the Hacker's next turn
});
test("Overclock: not on a defense roll, no damage on a non-attack", () => {
  const r = { label: "Adroitness", mod: 0, total: 0, db: null };
  fxPlan([fx(true)], r, { me: "Raxx", wait: null, tails: () => false });
  assert.equal(r.db, null);
});
test("Overclock crew: everyone once, the Hacker too", () => {
  assert.deepEqual(overclockCrew(["Raxx", "raxx ", "Mort", ""], "Cipher"), ["Cipher", "Raxx", "Mort"]);
});
test("Overclock out of a fight: stays until ✕", () => { assert.equal(overclockFx(false).end, "turn"); assert.equal(overclockFx(true).n, 1); });
