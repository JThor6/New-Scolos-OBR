// Jake, Dec 2: ↶ Undo turn puts monsters back the way they were when the turn started
import { test } from "node:test";
import assert from "node:assert/strict";
import { monSnap, monSnapDiff } from "../logic/wounds.js";

const row = (n, marks) => [n, "G", "Minion", "1", "1", "0", "0", "1", "+1", "0", "0", "", ...marks];
test("snapshot and the cells that changed since", () => {
  const before = [["t"], [], ["Name"], row("Wisp 1", ["", "", "", "X", "X", "X", "", ""]), row("Arm 1", ["", "", "", "", "", "", "", ""])];
  const snap = monSnap(before);
  assert.deepEqual(snap.map(s => s[0]), ["Wisp 1", "Arm 1"]);
  const now = JSON.parse(JSON.stringify(before));
  now[3][12] = "X"; now[3][18] = "X"; now[3][19] = "TRUE"; // Wisp 1: a Light box, then killed
  now[4][15] = "X"; // Arm 1: Medium
  const d = monSnapDiff(snap, now);
  assert.deepEqual(d, [{ row: 4, name: "Wisp 1", col: 13, on: false }, { row: 4, name: "Wisp 1", col: 19, on: false }, { row: 4, name: "Wisp 1", col: 20, on: false },
    { row: 5, name: "Arm 1", col: 16, on: false }]);
  assert.deepEqual(monSnapDiff(snap, before), []);
});
