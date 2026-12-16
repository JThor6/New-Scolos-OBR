import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { attack, heroFromSheet, fight, seeded } from "../logic/sim.js";

// Dec 15 (Jake): FIGHT ODDS said Deadly for Thruun, but the fight with Kill Shot up was easy. The sim must play the
// table's rules: natural +,+,+,+ / -,-,-,- and Kill Shot.
const hero = (o = {}) => ({ side: "party", name: "H", adr: 0, ab: 0, atk: { name: "Rifle", mod: 0, db: 4 }, track: Array(7).fill(false), mook: false, ...o });
const foe = (o = {}) => ({ ...hero(o), side: "foes", name: "F", ...o });
const fixed = (vals) => { let i = 0; return () => vals[i++ % vals.length]; };

test("natural +,+,+,+ always hits, even when the total loses", () => {
  // attacker +,+,+,+ (=+4), defender 0,0,0,0 with Adroitness +6: total loses by 2, but it's a natural hit (Light at least)
  const r = attack(hero(), foe({ adr: 6, ab: 9 }), fixed([0.9, 0.9, 0.9, 0.9, 0.5, 0.5, 0.5, 0.5]));
  assert.equal(r.hit, true); assert.ok(r.w >= 1);
});
test("natural -,-,-,- always misses, even when the total wins", () => {
  const r = attack(hero({ atk: { name: "Rifle", mod: 9, db: 4 } }), foe(), fixed([0, 0, 0, 0, 0.5, 0.5, 0.5, 0.5]));
  assert.equal(r.hit, false);
});
test("Kill Shot: the hero's first attack comes up +,+,+,+ and hits, then it's spent", () => {
  const h = hero({ ks: true });
  const r = attack(h, foe({ adr: 3, ab: 2 }), fixed([0.5])); // Kill Shot rolls no dice; the defender rolls 0,0,0,0
  assert.equal(r.hit, true); assert.equal(r.ks, true); assert.equal(h.ks, false);
  assert.equal(r.delta, 1); // 4 + 0 vs 0 + 3
});
test("heroFromSheet: a Mercenary with Combat Used Today open has Kill Shot ready; used = no", () => {
  const v = JSON.parse(readFileSync(new URL("./fixture-jeremy.json", import.meta.url)));
  v[3][2] = "Mercenary"; v[5][5] = "FALSE";
  assert.equal(heroFromSheet(v).ks, true);
  v[5][5] = "TRUE"; assert.equal(heroFromSheet(v).ks, false);
  v[3][2] = "Priest"; v[5][5] = "FALSE"; assert.equal(heroFromSheet(v).ks, false);
});
test("fight: Kill Shot is used once per fight, every fight (copies, not the party list)", () => {
  const p = [hero({ ks: true, name: "A" })];
  fight(p, [foe({ adr: 0 })], seeded(1)); assert.equal(p[0].ks, true);
});
import { rateWhy } from "../logic/sim.js";
test("rateWhy: Deadly because a hero dies often, even though the party usually wins", () => {
  assert.match(rateWhy({ win: 78, loss: 22, anyDead: 43, anyDown: 89 }), /a hero dies in 43%/);
  assert.match(rateWhy({ win: 40, loss: 60, anyDead: 10, anyDown: 90 }), /party loses 60%/);
  assert.equal(rateWhy({ win: 100, loss: 0, anyDead: 0, anyDown: 5 }), "");
});
