// Dec 24: the first wound / Used Today after a sheet loaded was never saved to Google. The page kept "what Google has" and
// "what's on screen" as the SAME rows, so marking a wound changed both and the background save saw nothing to do.
import { test } from "node:test"; import assert from "node:assert/strict";
import { rawStore, liveOf, liveDiff } from "../logic/live.js";
const sheet = () => Array.from({ length: 40 }, () => Array(12).fill(""));
test("a change on screen doesn't change what we remember Google having", () => {
  const g = rawStore(), v = sheet(); g.set("s1", v); // loadSheet: the same rows go on screen
  v[15][1] = "X"; v[5][5] = "TRUE"; v[28][7] = "1"; // a wound, Used Today, a point spent
  assert.deepEqual(liveDiff({ ...liveOf(v), saved: 0 }, g.get("s1")), [{ track: [true, false, false, false, false, false, false] }, { power: true }, { copSpent: 1 }]);
});
test("works like a Map otherwise", () => { const g = rawStore(); assert.equal(g.has("a"), false); assert.equal(g.get("a"), undefined); g.set("a", sheet()); assert.equal(g.has("a"), true); g.delete("a"); assert.equal(g.has("a"), false); g.set("b", null); assert.equal(g.get("b"), null); });
