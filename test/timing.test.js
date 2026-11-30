import { test } from "node:test";
import assert from "node:assert/strict";
import { powerTimings } from "../logic/combat.js";
// Jake, Nov 29: every combat-usable power says whether it takes your action; REFERENCE lists them all
test("powerTimings: Timing rows under each power, plus 'takes your action' lines", () => {
  const v = [["", "Always on: X", "y"], ["", "Extraordinary Power: combat (once per day)", "Flash Forward"], ["", "What it does", "Reroll."],
    ["", "Timing", "Doesn't take your action. Use it any time."], ["", "Smite (2 invocations)", "Attack with Prayer. Takes your action."],
    ["", "Extraordinary Power: combat (once per day)", "Commune"], ["", "In combat", "A free Smite. It still takes your action."],
    ["", "CASTING A SPELL", "Pick a spell. Casting any spell, even a Trick, takes your action."], ["", "Healer", "No action words here."]];
  assert.deepEqual(powerTimings(v), [
    { power: "Flash Forward", text: "Doesn't take your action. Use it any time." },
    { power: "Smite (2 invocations)", text: "Takes your action." },
    { power: "Commune (in combat)", text: "It still takes your action." },
    { power: "Casting a spell", text: "Casting any spell, even a Trick, takes your action." }]);
});
