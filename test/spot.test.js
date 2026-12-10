import { test } from "node:test";
import assert from "node:assert/strict";
import { spotPlan, spotTop } from "../logic/spot.js";
// Jake, Dec 10 2026: a short Roll History on top of a long Party pop-out showed the Party pane hanging out below it

test("short Roll History on top of a long Party pop-out: the Party pane shrinks to match", () => {
  const p = spotPlan({ party: { open: true, at: 1, want: 520 }, rules: { open: true, at: 2, want: 300 } });
  assert.deepEqual(p, { party: { h: 300 }, rules: { h: 300 } });
});
test("short Party pop-out opened over a long Roll History: Roll History shrinks to match", () => {
  assert.deepEqual(spotPlan({ rules: { open: true, at: 1, want: 640 }, party: { open: true, at: 2, want: 180 } }), { rules: { h: 180 }, party: { h: 180 } });
});
test("the top one grows: everything underneath grows with it", () => {
  assert.deepEqual(spotPlan({ init: { open: true, at: 5, want: 410 }, rules: { open: true, at: 3, want: 300 } }), { init: { h: 410 }, rules: { h: 410 } });
});
test("the top one closes: the one left goes back to its own height", () => {
  assert.deepEqual(spotPlan({ party: { open: false, at: 9, want: 200 }, rules: { open: true, at: 3, want: 600 } }), { rules: { h: 600 } });
});
test("just opened, not measured yet: everything keeps the height of the one below until it has", () => {
  assert.deepEqual(spotPlan({ rules: { open: true, at: 9 }, party: { open: true, at: 3, want: 260 } }), { rules: { h: 260 }, party: { h: 260 } });
});
test("nothing open or nothing measured: no changes", () => {
  assert.deepEqual(spotPlan({}), {});
  assert.deepEqual(spotPlan({ rules: { open: true, at: 1 } }), {});
  assert.deepEqual(spotPlan({ rules: { open: false, at: 1, want: 300 } }), {});
});
test("spotTop: the newest open pane", () => {
  assert.equal(spotTop({ rules: { open: true, at: 1 }, party: { open: true, at: 4 }, init: { open: false, at: 9 } }), "party");
  assert.equal(spotTop({}), "");
});
test("widths: everything matches the one on top (a 380-wide Dice Uplink under a 340 Party pop-out)", () => {
  assert.deepEqual(spotPlan({ rules: { open: true, at: 1, want: 700, w: 380 }, party: { open: true, at: 2, want: 220, w: 340 } }),
    { rules: { h: 220, w: 340 }, party: { h: 220, w: 340 } });
  // the Party pop-out closes: the Uplink goes back to its own size
  assert.deepEqual(spotPlan({ rules: { open: true, at: 1, want: 700, w: 380 }, party: { open: false, at: 2, want: 220, w: 340 } }), { rules: { h: 700, w: 380 } });
});
