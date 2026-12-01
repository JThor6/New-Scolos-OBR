import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { partyDropList } from "../logic/tokens.js";

// Jake, Dec 1: a copied session sheet ("Copy of 12/02/2026 On Silori Part 2") in the 47th Precinct folder showed as one
// encounter and failed with "No tab named Extension Tracker". Any sheet's encounter tabs count, whatever the sheet's name.
const gs = readFileSync(new URL("../sheet-bridge/SheetBridge.gs", import.meta.url), "utf8");
const encTabs = new Function(gs + "; return encTabs;")();
test("encTabs: a sheet's Encounter tabs, whatever the sheet is called", () => {
  const r = encTabs("id1", "Copy of 12/02/2026 On Silori Part 2", ["Adventure Notes", "Encounter: Wreck Stragglers", "Table Log", "encounter - The Pit"], 5);
  assert.deepEqual(r.map(e => e.id), ["id1#Encounter: Wreck Stragglers", "id1#encounter - The Pit"]);
  assert.equal(r[0].name, "Copy of 12/02/2026 On Silori Part 2 › Wreck Stragglers");
  assert.equal(r[0].t, 5);
});
test("encTabs: an Extension Tracker tab is the sheet itself; a sheet with no encounter tabs isn't listed", () => {
  assert.deepEqual(encTabs("s", "Scratch", ["Extension Tracker", "Notes"], 1), [{ id: "s", name: "Scratch", t: 1 }]);
  assert.deepEqual(encTabs("s", "Shopping", ["Notes"], 1), []);
});

// Jake, Dec 1: PUT PARTY ON THE TABLE on the GM screen failed with an "undefined" error; one pog at a time worked.
// A saved party entry with no sheet values (or an empty slot) broke the whole button.
test("partyDropList: entries without values or empty slots don't break it; off-the-table characters stay off", () => {
  const v = (n) => [[], [], ["", "", n]];
  const chars = [{ id: "a", values: v("Raxx") }, null, { id: "b", name: "Mort" }, { id: "c", values: v("Bellum") }, { id: "d", values: v("") }];
  assert.deepEqual(partyDropList(chars, "", ["c"]), [{ id: "a", name: "Raxx" }, { id: "b", name: "Mort" }]);
  assert.deepEqual(partyDropList(chars, "c", []), [{ id: "c", name: "Bellum" }]);
  assert.deepEqual(partyDropList(null), []);
});
import { encFix } from "../logic/util.js";
test("encFix: a picked sheet that turned out to be a session sheet moves to its first Encounter tab", () => {
  const list = [{ id: "x#Encounter: A" }, { id: "x#Encounter: B" }, { id: "y" }];
  assert.equal(encFix("x", list), "x#Encounter: A");
  assert.equal(encFix("y", list), "y");
  assert.equal(encFix("x#Encounter: B", list), "x#Encounter: B");
  assert.equal(encFix("z", list), "z"); // unknown sheets are left alone
  assert.equal(encFix("", list), "");
});
