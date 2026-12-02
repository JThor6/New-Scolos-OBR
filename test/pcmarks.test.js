// Jake, Dec 2: Deckhand 3 crit Morty and no Wounded 🩸 showed on his token. The lost-label check now covers party
// characters too (Dead, Unconscious and Wounded), and Wounded on monsters.
import { test } from "node:test";
import assert from "node:assert/strict";
import { pcMarksToRestore, marksToRestore } from "../logic/wounds.js";

const toks = [{ id: "m", name: "Morty the Ninja Wraith" }, { id: "r", name: "Rexx the Pirate" }, { id: "a", name: "Grasping Arm 1" }];
test("a wounded character missing the label", () => {
  const chars = [{ name: "Morty the Ninja Wraith", w: "1111100" }, { name: "Rexx the Pirate", w: "1000000" }];
  assert.deepEqual(pcMarksToRestore(chars, toks, []), ["Morty the Ninja Wraith"]);
  assert.deepEqual(pcMarksToRestore(chars, toks, [{ on: "m", text: "Wounded 🩸" }]), []);
  assert.deepEqual(pcMarksToRestore([{ name: "Rexx the Pirate", w: "1111110" }], toks, [{ on: "r", text: "Wounded 🩸" }]), ["Rexx the Pirate"]); // KO'd: Unconscious
  assert.deepEqual(pcMarksToRestore([{ name: "Rexx the Pirate", w: "1111110" }], toks, [{ on: "r", text: "Unconscious 💤" }]), []);
});
test("a wounded monster missing the label", () => {
  const rows = [["t"], [], ["Name"], ["Grasping Arm 1", "G", "Brute", "", "", "", "", "", "", "", "", "", "X", "X", "X", "X", "X", "", "", ""]];
  assert.deepEqual(marksToRestore(rows, toks, []), ["Grasping Arm 1"]);
});
