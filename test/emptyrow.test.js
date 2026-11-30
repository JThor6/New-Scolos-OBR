import { test } from "node:test";
import assert from "node:assert/strict";
import { isEmptySkillRow } from "../logic/sheet.js";
// Bug (Jake, Nov 29): + on an untrained skill wouldn't move it to Trained. A blank starting-slot cell (null > -4 is true in JS)
// made every empty Trained row look like an open free slot, so there was "no room".
test("isEmptySkillRow: no name and no open free slot", () => {
  assert.equal(isEmptySkillRow("", ""), true);       // blank row
  assert.equal(isEmptySkillRow("", "-4"), true);     // left by a bought skill
  assert.equal(isEmptySkillRow("", "0"), false);     // open free 0 slot: kept for a new skill
  assert.equal(isEmptySkillRow("Sneak", ""), false);
});
