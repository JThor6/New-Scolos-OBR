// Jake, Dec 16: grenades USE = throw it (Unconventional Weapons roll, its own Damage Bonus, area), then crossed off.
import { test } from "node:test"; import assert from "node:assert/strict";
import { isThrownItem, grenadeInfo, consumable, isHealItem } from "../logic/gear.js";
const frag = { n: "Frag Grenade", note: "5 ft. Radius / Aim for a point using Unconventional Weapons skill, explodes outward in a 5 ft. radius. Your roll is the attack against each target's Adroitness, Damage Bonus +2. 1 use." };
const flash = { n: "Flashbang", note: "5 ft. Radius / Aim for a point using Unconventional Weapons skill, explodes outward in a 5 ft. radius. Your roll is the attack against each target's Adroitness. No damage: anyone hit is blind. 1 use." };
const plasma = { n: "Plasma Grenade", note: "10 ft. Radius / Aim for a point using Unconventional Weapons skill, explodes outward in a 10 ft. radius. Your roll is the attack against each target's Adroitness, Damage Bonus +6, ignores Armor. 1 use." };
test("frag: thrown, +2, 5 ft area", () => { assert.ok(isThrownItem(frag)); assert.deepEqual(grenadeInfo(frag), { db: 2, radius: 5, noArmor: false }); });
test("flashbang: thrown, no damage", () => { assert.ok(isThrownItem(flash)); assert.equal(grenadeInfo(flash).db, null); });
test("plasma: +6, ignores armor flagged", () => { const g = grenadeInfo(plasma); assert.equal(g.db, 6); assert.ok(g.noArmor); });
test("GM-given grenade with no text: frag +2, smoke none", () => {
  assert.ok(isThrownItem({ n: "Frag Grenade", note: "" })); assert.equal(grenadeInfo({ n: "Frag Grenade", note: "" }).db, 2);
  assert.equal(grenadeInfo({ n: "Smoke Grenade", note: "" }).db, null); });
test("not grenades: rations, rad filter, medkit", () => {
  assert.ok(!isThrownItem({ n: "Worst Rations (1 day)", note: "Keeps you alive." }));
  assert.ok(!isThrownItem({ n: "Rad Filter", note: "One use: breathe extremely toxic air." }));
  const mk = { n: "Medkit", note: "Cannot be applied in combat, used outside of combat and heals 1 step to the left" }; assert.ok(isHealItem(mk) && !consumable(mk)); });
