import { test } from "node:test";
import assert from "node:assert/strict";
import { kindOfName } from "../logic/combat.js";
// Jake, Nov 29: the Wraith's combat power is now Hit and Fade (replaces Death Mark)
test("kindOfName: Hit and Fade is a combat power", () => {
  assert.equal(kindOfName("Hit and Fade"), "combat");
});

// Jake, Nov 30 check: Hit and Fade said it ends on a Critical Wound, but nothing ended it.
import { fadeEnds, fadedPenalty, fadedWho } from "../logic/combat.js";
test("fadeEnds: a Critical Wound (or KO or Dead) on the track ends Hit and Fade", () => {
  assert.equal(fadeEnds([true, true, true, true, false, false, false]), false); // Medium: still fading
  assert.equal(fadeEnds([false, false, false, false, true, false, false]), true); // Critical
  assert.equal(fadeEnds([false, false, false, false, false, true, false]), true); // KO
  assert.equal(fadeEnds([]), false);
});
test("fadedPenalty: -2 on an attack at a Faded target, not from a Blind attacker, only when every target is Faded", () => {
  const faded = (n) => n === "Morty";
  assert.equal(fadedPenalty(["Morty"], faded, false), -2);
  assert.equal(fadedPenalty(["Morty"], faded, true), 0);          // blind attacker doesn't care
  assert.equal(fadedPenalty(["Morty", "Jead"], faded, false), 0); // area with someone else in it: GM does it by hand
  assert.equal(fadedPenalty([], faded, false), 0);
});

// Bug (Nov 30): the GM turned on Hit and Fade for Morty in the main panel. The GM's other windows (Party pop-out, GM
// screen) didn't have Morty's sheet, so they took the Faded label off; the main panel put it back: it blinked.
// Every window must agree: the GM's own published power (player metadata, shared by all the GM's windows) counts.
test("fadedWho: every window of the same player agrees on who is Faded", () => {
  const pub = { name: "Morty the Ninja", n: "hit and fade" };
  const mainPanel = fadedWho([], pub, { n: "hit and fade" }, "Morty the Ninja");
  const otherWindow = fadedWho([], pub, null, "");
  assert.deepEqual(mainPanel, ["Morty the Ninja"]);
  assert.deepEqual(otherWindow, ["Morty the Ninja"]);
  assert.deepEqual(fadedWho([{ name: "Zed", n: "hit and fade" }, { name: "Ann", n: "avatar" }], null, null, ""), ["Zed"]);
  assert.deepEqual(fadedWho([], pub, null, "Morty the Ninja").length, 1); // no doubles
  assert.deepEqual(fadedWho([], pub, { n: "hit and fade" }, "Morty the Ninja"), ["Morty the Ninja"]);
});
// Bug (Nov 30, 8 pm): "Faded blinks on BOTH pogs" (Morty and Mystery Miner). A window rolling for Mystery Miner (Party
// view) paired Morty's Hit and Fade with the name it was rolling for. The power remembers whose it is.
test("fadedWho: the power's own owner counts, not whoever this window is rolling for", () => {
  assert.deepEqual(fadedWho([], null, { n: "hit and fade", who: "Morty the Ninja Wraith" }, "Mystery Miner Secret of P"), ["Morty the Ninja Wraith"]);
  assert.deepEqual(fadedWho([], { name: "Morty the Ninja Wraith", n: "hit and fade" }, { n: "hit and fade", who: "Morty the Ninja Wraith" }, "Mystery Miner"), ["Morty the Ninja Wraith"]);
});

// Bug (Nov 30, 8:17 pm): Morty's long weapon name pushed "+1 unseen" off the 60-character label. Roll History showed
// "HIT AND FADE skill rank +4" and "Other +1". The +1 must show as Hit and Fade, and the skill row must name the skill.
import { rollLine, strikeBonus, baseOfLabel } from "../shared.js";
import { rollParts } from "../logic/combat.js";
test("Hit and Fade +1 shows even when the label cut it off", () => {
  const label = "HIT AND FADE · Melee Weapon Fighting (Las. Swords, Knives, P";
  assert.deepEqual(strikeBonus(label), { t: "Hit and Fade (unseen)", v: 1 });
  assert.equal(strikeBonus("HIT AND FADE · Ranged Weapons +1 unseen"), null); // still in the label: read there, not twice
  assert.equal(strikeBonus("Ranged Weapons · Zed is blind: no unseen bonus"), null);
  assert.equal(baseOfLabel(label), "Melee Weapon Fighting");
  const html = rollLine({ label, dice: [1, 1, -1, 1], mod: 7, total: 9, at: "Adroitness", av: 2, sr: 4, ts: 0, who: "x" }, true);
  assert.match(html, /Melee Weapon Fighting <small>skill level/);
  assert.match(html, /\+ Hit and Fade \(unseen\)<\/span><b>\+1/);
  assert.doesNotMatch(html, /Other/);
  const p = rollParts([1, 1, -1, 1], 7, label);
  assert.deepEqual(p.parts, [["Melee Weapon Fighting", 6], ["Hit and Fade", 1]]);
  // newer rolls carry the bonus themselves (From the Shadows can't be read from the name alone)
  assert.deepEqual(strikeBonus("FROM THE SHADOWS · Sneak Attack With A Really Long Weapon Name", ["From the Shadows (unseen)", 1]), { t: "From the Shadows (unseen)", v: 1 });
  assert.equal(strikeBonus("FROM THE SHADOWS · Sneak Attack With A Really Long Weapon Name"), null);
});
