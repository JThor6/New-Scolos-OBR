import { test } from "node:test";
import assert from "node:assert/strict";
import { withPending } from "../logic/wounds.js";

// Dec 6 (Jake: "clicked the Hive Runner dead, it blinked, went normal, then reverse"): a copy of the encounter read from
// Google while the DEAD tap is still saving must not undo the tap on screen.
const stale = [["Encounter"], [], ["Name"], ["Hive Runner 1", "", "Mook", "", "", "", "", "", "", "", "", "", "", "", "", "X", "X", "X", "", ""]];
test("a stale read keeps a DEAD tap that's still saving", () => {
  const pending = { "4|20": { on: true, until: 2000 } };
  const v = withPending(stale, pending, 1000);
  assert.equal(v[3][19], "TRUE");
  assert.equal(stale[3][19], "", "the fetched copy itself isn't changed");
});
test("a wound box being cleared stays cleared", () => {
  const v = withPending(stale, { "4|16": { on: false, until: 2000 } }, 1000);
  assert.equal(v[3][15], "");
});
test("once the save has settled, the fresh read wins", () => {
  assert.equal(withPending(stale, { "4|20": { on: true, until: 500 } }, 1000)[3][19], "");
});
