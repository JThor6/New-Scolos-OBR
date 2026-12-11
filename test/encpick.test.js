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

import { encRenamed } from "../logic/encpick.js";
test("renamed encounter tab: follow it to the same spot on the same sheet (Jake, Dec 11: 'No tab named Encounter: Test')", () => {
  const before = [{ id: "S#Encounter: Test", name: "Sheet › Test" }, { id: "S#Encounter: Two", name: "Sheet › Two" }];
  const after = [{ id: "S#Encounter: Danger Boi", name: "Sheet › Danger Boi" }, { id: "S#Encounter: Two", name: "Sheet › Two" }];
  assert.equal(encRenamed("S#Encounter: Test", before, after), "S#Encounter: Danger Boi");
  assert.equal(encRenamed("S#Encounter: Gone", [], after), "S#Encounter: Danger Boi"); // not known before: the sheet's first
  assert.equal(encRenamed("S#Encounter: Two", before, after), "S#Encounter: Two"); // still there: stays
  assert.equal(encRenamed("Z#Encounter: X", before, after), ""); // the sheet isn't listed: nothing to follow
});
