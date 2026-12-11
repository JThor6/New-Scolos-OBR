import { test } from "node:test";
import assert from "node:assert/strict";
import { encSheets, encSheetOf, encFirstOn } from "../logic/encpick.js";

const list = [
  { id: "A#Encounter: Pit", name: "12/02/2026 On Silori Part 2 › Pit" },
  { id: "A#Encounter: Mercy", name: "12/02/2026 On Silori Part 2 › Mercy" },
  { id: "B", name: "Scratch" },
  { id: "M#Encounter: X", name: "Misc › Grab Bag › X", misc: true },
];
test("encounter picker: grouped by sheet, newest first, each sheet's fights under it", () => {
  const s = encSheets(list);
  assert.deepEqual(s.map(x => x.name), ["12/02/2026 On Silori Part 2", "Scratch", "Misc › Grab Bag"]);
  assert.deepEqual(s[0].encs.map(e => e.name), ["Pit", "Mercy"]);
  assert.deepEqual(s[1].encs, [{ id: "B", name: "Extension Tracker" }]);
  assert.equal(s[2].misc, true);
});
test("encounter picker: the current encounter's sheet; a new sheet starts on its first fight", () => {
  const s = encSheets(list);
  assert.equal(encSheetOf(s, "A#Encounter: Mercy"), "A");
  assert.equal(encSheetOf(s, "Z#Encounter: Q"), "");
  assert.equal(encFirstOn(s, "A"), "A#Encounter: Pit");
});
