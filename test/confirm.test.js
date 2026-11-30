import { test } from "node:test";
import assert from "node:assert/strict";
import { barTap } from "../logic/confirm.js";

// Jake, Nov 26: END COMBAT in test mode never ended the combat
test("END COMBAT: first tap arms, second tap ends the combat", () => {
  assert.deepEqual(barTap("end", false), { run: false, arm: true });
  assert.deepEqual(barTap("end", true), { run: true, arm: false });
});
test("HEAL EVERYONE and NEW DAY also need two taps", () => {
  for (const k of ["healall", "day"]) { assert.deepEqual(barTap(k, false), { run: false, arm: true }, k); assert.deepEqual(barTap(k, true), { run: true, arm: false }, k); }
});
test("everything else runs on one tap", () => {
  for (const k of ["fight", "init", "all", "def", "prev", "next", "heal1", "cop", "tgt"]) assert.deepEqual(barTap(k, false), { run: true, arm: false }, k);
});

// Corpse track Dead box (Jake, Nov 30: "I can't mark anything here"): the armed state has to live outside the button,
// because the sheet redraws between the two taps and a new button forgets it.
import { tapTwice } from "../logic/confirm.js";
test("tapTwice: first tap arms, second tap within the window runs, even if the button was redrawn", () => {
  const a = tapTwice(0, 1000); assert.deepEqual(a, { run: false, armedAt: 1000 });
  assert.deepEqual(tapTwice(a.armedAt, 3000), { run: true, armedAt: 0 });
  assert.deepEqual(tapTwice(1000, 1000 + 6001), { run: false, armedAt: 7001 }); // too late: arms again
});
