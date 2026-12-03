// Jake, Dec 3 ("wounded not showing up above pogs", also Dec 2): a character whose pog has a longer name than the sheet
// ("Mort" / "Morty the Ninja Wraith") never got Wounded / Unconscious / Dead: the label code only found exact names.
import { test } from "node:test";
import assert from "node:assert/strict";
import { pcMarksToRestore } from "../logic/wounds.js";
import { pcToken } from "../logic/tokens.js";

test("pcMarksToRestore finds the pog when its name is longer than the sheet's", () => {
  const chars = [{ name: "Mort", w: "0000100" }]; // Critical Wound: Wounded
  const toks = [{ id: "t1", name: "Morty the Ninja Wraith" }, { id: "t2", name: "Cofur Trooper 1" }];
  assert.deepEqual(pcMarksToRestore(chars, toks, []), ["Mort"]);
  assert.deepEqual(pcMarksToRestore(chars, toks, [{ on: "t1", text: "Wounded 🩸" }]), []); // already on
});
test("pcToken: exact name first, then the one pog that starts the same way", () => {
  const toks = [{ id: "a", name: "Raxx" }, { id: "b", name: "Morty the Ninja Wraith" }];
  assert.equal(pcToken(toks, "Raxx Veldt")?.id, "a");
  assert.equal(pcToken(toks, "Mort")?.id, "b");
  assert.equal(pcToken(toks, "Bellum Domino"), null);
});
