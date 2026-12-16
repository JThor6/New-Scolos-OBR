import { test } from "node:test";
import assert from "node:assert/strict";
import { atkLabel, askTargetFirst } from "../logic/combat.js";

// Dec 15 (Jake): "Pick the power, then the target, THEN roll." Never roll and then pick who it hit.
test("atkLabel: Smite from Commune counts as an attack (it rolled first, then asked who)", () => {
  for (const l of ["⚡ Commune · Free Smite (Prayer)", "Smite · Prayer", "⚔ Power Strike · Melee Weapon Fighting", "KILL SHOT · Ranged Weapons",
    "⚡ Meltdown · Shockwave (Telekinesis)", "⚡ Hijack · Burn their gear (Hacking)", "Spellcasting · Crystal Spike"]) assert.ok(atkLabel(l), l);
  for (const l of ["Adroitness", "Sneak", "⚡ Disappear Completely · Stay quiet: roll Sneak", "Prayer"]) assert.ok(!atkLabel(l), l);
});
test("askTargetFirst: asks before the roll even with TARGETS: OFF", () => {
  const base = { label: "Smite · Prayer", standalone: false, whoName: "", picked: 0, noAsk: false };
  assert.equal(askTargetFirst(base), true);
  assert.equal(askTargetFirst({ ...base, picked: 1 }), false);      // already picked (map click, target row)
  assert.equal(askTargetFirst({ ...base, noAsk: true }), false);    // already asked, "No target" chosen
  assert.equal(askTargetFirst({ ...base, standalone: true }), false);
  assert.equal(askTargetFirst({ ...base, label: "Sneak" }), false);
});
