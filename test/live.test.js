import { test } from "node:test";
import assert from "node:assert/strict";
import { liveOf, liveApply, liveDiff, liveFresh, isLiveBody } from "../logic/live.js";
// Jake, Nov 30: taps waited 2-10 s on Google. Live state lives in the Owlbear room; Google is saved in the background.
const sheet = () => { const v = Array.from({ length: 30 }, () => Array(9).fill(""));
  v[15] = ["", "X", "", "", "X", "", "", ""]; v[5][5] = "FALSE"; v[7][5] = "TRUE"; v[12][5] = "3"; v[28][7] = "1"; v[11][2] = "0"; return v; };
test("liveOf reads the track, uses, points and COP", () => {
  assert.deepEqual(liveOf(sheet()), { w: "1001000", c: false, u: true, p: "3", s: "1" });
});
test("liveApply puts the room's state on a copy, with the Damage Penalty following the track", () => {
  const v = sheet(), out = liveApply(v, { w: "1111100", c: true, u: false, p: "1", s: "2" });
  assert.deepEqual(out[15].slice(1, 8), ["X", "X", "X", "X", "X", "", ""]);
  assert.equal(out[11][2], "-1"); assert.equal(out[5][5], "TRUE"); assert.equal(out[7][5], "FALSE"); assert.equal(out[12][5], "1"); assert.equal(out[28][7], "2");
  assert.equal(v[15][2], ""); // the original isn't changed
  assert.equal(liveApply(v, { w: "1000000" })[11][2], "0");
});
test("liveDiff: only what Google doesn't have yet", () => {
  assert.deepEqual(liveDiff(liveOf(sheet()), sheet()), []);
  assert.deepEqual(liveDiff({ ...liveOf(sheet()), w: "1101000", s: "2" }, sheet()), [{ track: [true, true, false, true, false, false, false] }, { copSpent: 2 }]);
});
test("liveFresh: the room wins until saved, and a little after", () => {
  assert.equal(liveFresh({ saved: 0 }, 1e9), true);
  assert.equal(liveFresh({ saved: 1, st: 1e9 - 10e3 }, 1e9), true);
  assert.equal(liveFresh({ saved: 1, st: 1e9 - 60e3 }, 1e9), false);
  assert.equal(liveFresh(null, 1), false);
});
test("isLiveBody: wound / track / uses / points / COP saves go live; anything else goes to Google as before", () => {
  assert.equal(isLiveBody({ wound: 3, on: true }), true);
  assert.equal(isLiveBody({ copSpent: 2 }), true);
  assert.equal(isLiveBody({ cells: { E20: 3 } }), false);
  assert.equal(isLiveBody({ on: true }), false);
});
