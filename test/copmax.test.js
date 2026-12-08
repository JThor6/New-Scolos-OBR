// Jake, Dec 8: the COP box showed 35 and − made it go UP. With no max in the sheet's COP cell the box showed points spent,
// not points left. The max now falls back to the level ladder (level 1: 1, 4: 2, 10: 3, 20: 4), and the box always
// shows points left out of that max.
import { test } from "node:test";
import assert from "node:assert/strict";
import { copMaxOf, copLeftOf } from "../logic/combat.js";

test("max from the sheet when it's there, else from the level", () => {
  assert.equal(copMaxOf("2", 5), 2);
  assert.equal(copMaxOf("", 5), 2);
  assert.equal(copMaxOf("", 12), 3);
  assert.equal(copMaxOf("Max", 1), 1);
  assert.equal(copMaxOf(undefined, 0), 0);
});
test("left goes DOWN as points are spent, never below 0", () => {
  const m = copMaxOf("", 5);
  assert.equal(copLeftOf(m, 0), 2); assert.equal(copLeftOf(m, 1), 1); assert.equal(copLeftOf(m, 35), 0);
});
