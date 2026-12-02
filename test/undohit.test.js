// Jake, Dec 2: a GM ↶ UNDO for the last few hits (wrong enemy attacked, wrong button): the newest wound auto damage
// marked comes off first, up to 3 in a row, and only recent ones
import { test } from "node:test";
import assert from "node:assert/strict";
import { undoPick } from "../logic/wounds.js";

const now = 1_000_000_000;
test("newest first, recent only, three in a row at most", () => {
  const b = { a: { k: "mon", name: "Arm 1", i: 3, at: now - 60e3 }, old: { k: "mon", name: "X", i: 0, at: now - 40 * 60e3 },
    c: { k: "pc", name: "Raxx", i: 0, at: now - 5e3 }, noat: { k: "mon", name: "Y", i: 0 } };
  assert.equal(undoPick(b, now, 0)?.id, "c");
  delete b.c; assert.equal(undoPick(b, now, 1)?.id, "a");
  assert.equal(undoPick(b, now, 3), null); // three undone already
  delete b.a; assert.equal(undoPick(b, now, 2), null); // only old / undated left
});
