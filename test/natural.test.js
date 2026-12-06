import { test } from "node:test";
import assert from "node:assert/strict";
import { sdResult } from "../shared.js";

// Dec 1 rule, confirmed Dec 6 ("like a natural 20"): attacker +,+,+,+ (Kill Shot too) or defender -,-,-,- = automatic hit,
// at least a Light Wound; attacker -,-,-,- = automatic miss; both sides the same = cancels, worked out as if both dice were 0.
const P = [1, 1, 1, 1], M = [-1, -1, -1, -1], Z = [0, 1, -1, 0];
const e = (ad, am, dd, dm, db = 4, ab = 1) => { const at = ad.reduce((a, b) => a + b, 0) + am, dt = dd.reduce((a, b) => a + b, 0) + dm;
  return { att: "Zedrick", def: "Odo", at, dt, delta: at - dt, db, ab, ar: { d: ad, m: am }, dr: { d: dd, m: dm } }; };

test("Kill Shot (+,+,+,+) that the defense beats still hits (Zedrick vs Odo, Dec 6)", () => {
  const r = sdResult(e(P, -3, [1, 0, 0, 0], 1)); // +1 vs +2
  assert.equal(r.hit, true); assert.ok(r.w >= 1);
});
test("an automatic hit that armor would stop is a Light Wound", () => {
  const r = sdResult(e(P, -3, [1, 0, 0, 0], 1, 0, 3)); assert.equal(r.hit, true); assert.equal(r.w, 1);
});
test("defender -,-,-,- is hit", () => { const r = sdResult(e(Z, -2, M, 5)); assert.equal(r.hit, true); assert.ok(r.w >= 1); });
test("attacker -,-,-,- misses even when the total is higher", () => { const r = sdResult(e(M, 9, Z, 0)); assert.equal(r.hit, false); });
test("both +,+,+,+ cancel: worked out as if both rolled 0", () => {
  const r = sdResult(e(P, 0, P, 2)); assert.equal(r.hit, false); // 0 vs +2
  const r2 = sdResult(e(P, 3, P, 1)); assert.equal(r2.hit, true); assert.equal(r2.dmg, 2 + 4 - 1); // 3 vs 1
});
test("a normal hit that armor stops still does nothing", () => { const r = sdResult(e(Z, 1, Z, 1, 0, 3)); assert.equal(r.hit, true); assert.equal(r.w, 0); });
