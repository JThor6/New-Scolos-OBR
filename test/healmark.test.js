// Jake, Dec 8: Vida Suvi got healed and the Wounded 🩸 label stayed over her pog. The GM's lost-label check only ever
// added labels; now it also catches a character whose pog carries a Dead / Unconscious / Wounded label the Vitality
// Track no longer backs, so the label comes off within seconds whoever's window did the healing.
import { test } from "node:test";
import assert from "node:assert/strict";
import { pcMarksToRestore } from "../logic/wounds.js";

const toks = [{ id: "v", name: "Vida Suvi Clone" }, { id: "z", name: "Zedrick Salt Clone" }];
test("healed clean: a leftover Wounded label needs fixing", () => {
  assert.deepEqual(pcMarksToRestore([{ name: "Vida Suvi Clone", w: "0000000" }], toks, [{ on: "v", text: "Wounded 🩸" }]), ["Vida Suvi Clone"]);
});
test("healed from KO'd to Critical: Unconscious left over needs fixing", () => {
  assert.deepEqual(pcMarksToRestore([{ name: "Vida Suvi Clone", w: "1111100" }], toks, [{ on: "v", text: "Unconscious 💤" }, { on: "v", text: "Wounded 🩸" }]), ["Vida Suvi Clone"]);
});
test("labels that match, catchphrases and other labels are left alone", () => {
  assert.deepEqual(pcMarksToRestore([{ name: "Vida Suvi Clone", w: "0000000" }], toks, [{ on: "v", text: "💬 Not today" }, { on: "v", text: "Stopped 🕒" }]), []);
  assert.deepEqual(pcMarksToRestore([{ name: "Vida Suvi Clone", w: "1000000" }], toks, []), []);
  assert.deepEqual(pcMarksToRestore([{ name: "Zedrick Salt Clone", w: "0000100" }], toks, [{ on: "z", text: "Wounded 🩸" }]), []);
});
