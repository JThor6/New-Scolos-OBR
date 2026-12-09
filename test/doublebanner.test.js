// Jake, Dec 8: an attack that hits the Optical Illusion Double gets a celebration banner for the whole table.
import { test } from "node:test";
import assert from "node:assert/strict";
import { bannerKind } from "../shared.js";
const r = (o) => ({ dice: [1, 0, -1, 0], ...o });
test("hit the double: its own banner, even on +,+,+,+", () => {
  assert.equal(bannerKind(r({ dbl: 1 })), "dbl"); assert.equal(bannerKind(r({ dbl: 2 })), "copy");
  assert.equal(bannerKind({ dice: [1, 1, 1, 1], dbl: 1 }), "dbl");
});
test("the other banners are unchanged", () => {
  assert.equal(bannerKind(r({})), ""); assert.equal(bannerKind({ dice: [1, 1, 1, 1] }), "up"); assert.equal(bannerKind({ dice: [-1, -1, -1, -1] }), "down");
  assert.equal(bannerKind(r({ ks: 1 })), "kill"); assert.equal(bannerKind(r({ spc: "Frost" })), "spell"); assert.equal(bannerKind({ dice: [], sd: 1, dbl: 1 }), "");
});
