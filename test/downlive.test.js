import { test } from "node:test";
import assert from "node:assert/strict";
import { liveApply, liveOf } from "../logic/live.js";
import { downNow } from "../logic/wounds.js";

// Dec 9 (Jake): an enemy shot a player who was KO'd and no coup de grace. The sheet as loaded was unhurt; the room's
// live entry had KO marked. "Down" must read the live wounds.
test("down reads the live wounds, not the sheet as it was loaded", () => {
  const sheet = Array.from({ length: 30 }, () => Array(10).fill(""));
  sheet[2][2] = "Rexx";
  assert.equal(downNow(sheet, null), false);
  const ko = { ...liveOf(sheet), w: "1111110", t: Date.now() };
  assert.equal(downNow(sheet, ko, Date.now()), true);
});
