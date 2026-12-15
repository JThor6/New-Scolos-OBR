import { test } from "node:test";
import assert from "node:assert/strict";
import { notesFrom, notesClocks } from "../logic/notes.js";

// Dec 15 (Jake): the clock slide-out shows the notes' live clocks, never the "Spare clock" blank
test("notesClocks: live clocks only, in sheet order", () => {
  const rows = [["", "Title"], ["", "2 · THE TOAST", "text"], ["", "CLOCKS", "how-to"],
    ["", "Thruun's Read", "Ticks as he reads you.", "TRUE", "FALSE", "FALSE", "FALSE"],
    ["", "Spare clock", "Rename me", "FALSE", "FALSE"], ["", "Escape", "", "FALSE", "FALSE", "FALSE"]];
  const c = notesClocks(notesFrom(rows));
  assert.deepEqual(c.map(b => b.h), ["Thruun's Read", "Escape"]);
  assert.deepEqual(c[0].clk.boxes, [true, false, false, false]);
  assert.deepEqual(notesClocks(null), []);
  assert.deepEqual(notesClocks(notesFrom([["", "T"], ["", "A", "b"]])), []);
});
