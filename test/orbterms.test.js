import { test } from "node:test";
import assert from "node:assert/strict";
import { powerKey, swapTerms, mergeTerms, termRegex, DEFAULT_TERMS, ORB_TYPES, NS_TYPES } from "../logic/orbterms.js";

test("Orb Psalm powers use their New Scolos twin's automation", () => {
  assert.equal(powerKey("The Killing Stroke"), "kill shot");
  assert.equal(powerKey(" Slip Between "), "hit and fade");
  assert.equal(powerKey("Wear Their Face"), "borrowed face");
  assert.equal(powerKey("Swarm of Bats"), "swarm of bats"); // new powers keep their own name
  assert.equal(powerKey("Kill Shot"), "kill shot");          // New Scolos unchanged
});
test("eight types each, Revenant / Mage / Priest in both", () => {
  assert.equal(ORB_TYPES.length, 8); assert.equal(NS_TYPES.length, 8);
  for (const t of ["Revenant", "Mage", "Priest"]) assert.ok(ORB_TYPES.includes(t));
});
test("words swap and keep their case", () => {
  const T = mergeTerms([]);
  assert.equal(swapTerms("OPEN THE STASIS CHAMBER", T), "OPEN THE CRYPT");
  assert.equal(swapTerms("move them to Stasis together", T), "move them to The Crypt together");
  assert.equal(swapTerms("1,000 credits to spend", T), "1,000 gold to spend");
  assert.equal(swapTerms("☢ NUKE SCREEN", T), "☢ SCOUR THE BOARD");
  assert.equal(swapTerms("the rest in your Stash House.", T), "the rest in your Stash.");
});
test("whole words only, and campaign names stay", () => {
  const T = mergeTerms([]);
  assert.equal(swapTerms("Creditsworth", T), "Creditsworth");
  assert.equal(swapTerms("New Scolos Origins", T), "New Scolos Origins");
});
test("the Conversion tab adds and changes words; header row ignored", () => {
  const T = mergeTerms([["New Scolos term", "Orb Psalm term"], ["Credits", "Gold Pieces"], ["Zero Level Shop", "Knellbridge Market"], ["", "x"]]);
  assert.equal(swapTerms("Zero Level Shop: 1,000 credits", T), "Knellbridge Market: 1,000 gold pieces");
  assert.ok(!T.some(([a]) => a === ""));
});
test("no Orb word contains a New Scolos word (the swap can't loop)", () => {
  const re = termRegex(DEFAULT_TERMS);
  for (const [, b] of DEFAULT_TERMS) assert.equal(swapTerms(b, DEFAULT_TERMS, re), b);
});
