// Jake's Nov 30 night playtest list
import { test } from "node:test";
import assert from "node:assert/strict";
import { attackName, turnSkip, turnSkipTags, monLineFor } from "../logic/combat.js";
import { rollParts } from "../logic/combat.js";
import { labelParts } from "../shared.js";

// #2: the Success Delta card names the attack or power; a monster's range and special effects stay hidden
test("attackName: the attack or power, no details", () => {
  assert.equal(attackName("Attack · Snub Pistol (ranged, 30 ft, +0 dmg)"), "Snub Pistol");
  assert.equal(attackName("Attack · Chain Whip (15 ft, pulls the target next to him, +3"), "Chain Whip");
  assert.equal(attackName("HIT AND FADE · Melee Weapon Fighting (Las. Swords, Knives, P"), "Hit and Fade · Melee Weapon Fighting");
  assert.equal(attackName("KILL SHOT · Ranged Weapons (Lasers, Rifles, Pistols)"), "Kill Shot · Ranged Weapons");
  assert.equal(attackName("Ranged Weapons (Lasers, Rifles, Pistols) · Encourage +1"), "Ranged Weapons");
  assert.equal(attackName("Smite · Prayer"), "Smite");
  assert.equal(attackName("Spellcasting · Crystal Burst (Medium +4) · CAST"), "Crystal Burst");
  assert.equal(attackName("⚡ Meltdown · Telekinesis"), "Meltdown");
  assert.equal(attackName("Attack"), "");
  assert.equal(attackName(""), "");
});
// #8 changed Dec 6 (Jake: "Armor +3" read as Vida's armor, which is +1): the floor says what it is
test("Armor floor shows as Armor floor: min +1, never as plain Armor", () => {
  assert.deepEqual(labelParts("Adroitness · Armor floor +1"), [{ t: "Armor floor: min +1", v: 1 }]);
  assert.deepEqual(labelParts("Adroitness · Armor +3"), [{ t: "Armor floor: min +1", v: 3 }]); // rolls saved before Dec 6
  assert.deepEqual(rollParts([0, 0, 0, 0], 1, "Adroitness · Armor floor +1").parts, [["Armor floor: min +1", 1]]);
});
// #12: a KO'd character still gets their turn (they press END TURN); KO'd monsters are skipped with the switch on
test("KO'd characters are never skipped; KO'd monsters are", () => {
  const v = []; v[2] = ["", "", "Bee"]; v[15] = ["", "", "", "", "", "", "x", ""]; // Down & KO'ed box marked
  assert.equal(turnSkip("Bee", [], [{ id: "1", values: v }], true), false);
  assert.equal(turnSkipTags("Grinder", { dead: [], down: ["Grinder"], up: [] }, true), true);
});

// Dec 1 bug hunt: an enemy can say something when first hurt, when critically hurt, and when it dies
test("monLineFor: hurt, critical and death lines", () => {
  const hdr = ["Name", "Catchphrase", "Critical Line", "Death Line"], row = ["Thruun", "Scroll. Now.", "\"Fine! Fine.\"", "Tell my crew..."];
  assert.deepEqual(monLineFor(row, hdr, 1), { kind: "hurt", text: "Scroll. Now." });
  assert.deepEqual(monLineFor(row, hdr, 4), { kind: "crit", text: "Fine! Fine." });
  assert.deepEqual(monLineFor(row, hdr, 5), { kind: "crit", text: "Fine! Fine." });
  assert.deepEqual(monLineFor(row, hdr, 6), { kind: "dead", text: "Tell my crew..." });
  assert.deepEqual(monLineFor(["X", "", "", ""], hdr, 4), null);
  assert.deepEqual(monLineFor(["X", "Ow", "", ""], hdr, 4), { kind: "hurt", text: "Ow" }); // no critical line: the hurt line (said once)
  assert.deepEqual(monLineFor(["X", "Ow"], ["Name", "Hurt Line"], 0), { kind: "hurt", text: "Ow" });
});

// Dec 1 bug hunt: "the Faded mark won't appear" — Mort's sheet name is "Mort", his token is "Morty the Ninja Wraith"
import { tokFor, fadeLabelPlan } from "../logic/tokens.js";
test("tokFor: a sheet name that's the start of the token's name finds the token", () => {
  const toks = [{ id: "t1", name: "Morty the Ninja Wraith" }, { id: "t2", name: "Chrome Ward Enforcer 1" }];
  assert.equal(tokFor(toks, "Mort")?.id, "t1");
  assert.deepEqual(fadeLabelPlan(["Mort"], [], toks, "Mort"), { del: [], add: ["t1"] });
  assert.equal(tokFor([{ id: "a", name: "Chop Dog 1" }, { id: "b", name: "Chop Dog 2" }], "Chop"), null); // two matches: none
});

import { looseName } from "../shared.js";
test("looseName: Mort is Morty the Ninja Wraith; two full names don't loosely match", () => {
  assert.equal(looseName("Mort", "Morty the Ninja Wraith"), true);
  assert.equal(looseName("Chrome Ward Enforcer 1", "Chrome Ward Enforcer 2"), false);
  assert.equal(looseName("Morty the Ninja", "Mortimer Smith"), false);
});

// Dec 1: Morty's Hit and Fade +1 didn't count on Grinder Unit 7 (not Blind). A Blind Chop Dog left in another target list
// counted as "the target is Blind". Only this attack's own targets count, and only if they're all Blind.
import { blindTarget } from "../logic/combat.js";
test("blindTarget: only this attack's targets, all Blind", () => {
  const blind = (n) => /chop dog/i.test(n);
  assert.equal(blindTarget(null, ["Grinder Unit 7"], ["Chop Dog 1"], false, blind), null); // player: their own pick
  assert.equal(blindTarget(null, ["Chop Dog 1"], [], false, blind), "Chop Dog 1");
  assert.equal(blindTarget(["Grinder Unit 7"], ["Chop Dog 1"], ["Chop Dog 2"], true, blind), null); // a fresh pick wins
  assert.equal(blindTarget(null, ["Chop Dog 1"], ["Grinder Unit 7"], true, blind), null); // GM: the test targets, not a player's
  assert.equal(blindTarget(null, [], ["Chop Dog 1", "Grinder Unit 7"], true, blind), null); // mixed: not all Blind
});
