// Dec 24 2026 double check: Orb Psalm mode has to reach every copy of a module, and Swarm of Bats follows the new tab
import test from "node:test"; import assert from "node:assert/strict";

test("Orb Psalm mode reaches gear.js even when the page loaded its own stamped copy (go.html adds ?t=)", async () => {
  const H = await import("../logic/hands.js?t=1"), A = await import("../logic/ammo.js?t=1"), G = await import("../logic/gear.js?t=1");
  const g = [{ n: "Shortsword", where: "Left hand", size: "M", qty: 1, note: "Melee. One-handed." }, { n: "Greatsword", where: "Loadout", size: "M", qty: 1, note: "Melee. Two-handed." }];
  H.handsMode(true); A.ammoMode(true);
  try {
    assert.match(G.moveItem(g, 1, "Right hand").err || "", /both hands/);
    assert.equal(G.clearHands(g, 1, "Right hand").items[0].where, "Loadout");
    assert.equal(G.pickUp([], { n: "Quiver of arrows", size: "M" }).items[0].qty, 200);
  } finally { H.handsMode(false); A.ammoMode(false); }
  assert.equal(G.moveItem(g, 1, "Right hand").err, undefined); // New Scolos: no two-handed rule
});

const L = "⚡ Swarm of Bats · Bite everyone (melee weapon) +2";
test("Swarm of Bats: one bite roll against everyone picked, asks who first, keeps its whole label", async () => {
  const { heroTargets, atkLabel, attackKind, fitLabel } = await import("../logic/combat.js");
  assert.equal(heroTargets(L), 12); assert.equal(atkLabel(L), true); assert.equal(fitLabel(L), L);
});
test("bites do one-handed damage (+1 and Raw Strength), the wolf's bite two-handed (+2)", async () => {
  const { biteDamage } = await import("../logic/orbpowers.js");
  assert.equal(biteDamage(L, 2), 3); assert.equal(biteDamage(L, -3), 0); assert.equal(biteDamage(L, "+1"), 2);
  assert.equal(biteDamage("⚡ Beast Shape · Wolf's bite (melee weapon)", 2), 4);
  assert.equal(biteDamage("Melee Weapon Fighting", 2), null);
});
test("the bats heal once a bite lands: mine, from this use, and only a hit", async () => {
  const { batsBit } = await import("../logic/orbpowers.js");
  const r = (o) => ({ sd: 1, att: "Vamp", def: "Ogre", ts: 200, ar: { l: L }, h: true, ...o }), hit = (x) => x.h;
  assert.equal(batsBit([r({})], "Vamp", 100, hit), true);
  assert.equal(batsBit([r({ h: false }), r({ def: "Rat" })], "Vamp", 100, hit), true);
  assert.equal(batsBit([r({ h: false })], "Vamp", 100, hit), false);
  assert.equal(batsBit([r({ ts: 50 })], "Vamp", 100, hit), false);
  assert.equal(batsBit([r({ att: "Other" })], "Vamp", 100, hit), false);
  assert.equal(batsBit([r({ ar: { l: "Melee Weapon Fighting" } })], "Vamp", 100, hit), false);
});
test("Blood Sight's card doesn't promise memories", async () => {
  const { ORB_CARDS } = await import("../logic/orbpowers.js");
  assert.doesNotMatch(ORB_CARDS["blood sight"].s, /remember/i);
});
