import { test } from "node:test";
import assert from "node:assert/strict";
import { attendChar, attendFrom, groupOk } from "../logic/xp.js";

const names = ["Dead Jed", "Jeremy Moonsglow", "Mort", "Bellum Domino", "Raxx"];
const tab = [[], ["", "Arc 2 Attendance and XP"], [],
  ["", "Attendance", "A1/S1 8.12.2026", "11.18.2026 On Silori", "12.02.2026 On Silori Part 2", "Next session", "Sessions attended"],
  ["", "Jesse / Dead Jed", "Jesse", "Jesse", "Jesse", "", "6"],
  ["", "Michael / Jeremy Moonsglow (was Harry)", "Michael", "Michael", "", "", "8"],
  ["", "Larry / Mort", "Larry", "Larry", "Larry", "", "7"],
  ["", "R Panda / Bellum Domino", "R Panda", "", "R Panda", "", "9"],
  ["", "Zak / Raxx", "", "Zak", "Zak", "", "8"],
  ["", "Hedgehog / PX2", "", "", "", "", "0"],
  ["", "Players present", "4", "5", "4", "0"]];

test("row labels find the character", () => {
  assert.equal(attendChar("Michael / Jeremy Moonsglow (was Harry)", names), "Jeremy Moonsglow");
  assert.equal(attendChar("Hedgehog / PX2", names), null);
  assert.equal(attendChar("Jesse / Dead Jed", ["Jed", "Dead Jed"]), "Dead Jed");
});
test("last session = rightmost column with names; Next session is skipped", () => {
  const a = attendFrom(tab, names);
  assert.equal(a.session, "12.02.2026 On Silori Part 2");
  assert.deepEqual(a.here, ["Dead Jed", "Mort", "Bellum Domino", "Raxx"]);
  assert.equal(a.rows.length, 6);
  assert.equal(a.rows.find(r => r.label.startsWith("Hedgehog")).name, null);
});
test("no attendance layout: null", () => { assert.equal(attendFrom([["x"]], names), null); assert.equal(attendFrom([], names), null); });
test("group XP is 1 to 5", () => { assert.ok(groupOk(1) && groupOk(5)); assert.ok(!groupOk(0) && !groupOk(6) && !groupOk(2.5)); });
import { sessionSheet } from "../logic/xp.js";
test("the Attendance tab is read from the session sheet, not 'id#Encounter: …'", () => {
  assert.equal(sessionSheet("1Pb17ipNN#Encounter: Level 0 Shakedown (3 players)"), "1Pb17ipNN");
  assert.equal(sessionSheet("1Pb17ipNN"), "1Pb17ipNN"); assert.equal(sessionSheet(""), "");
});
