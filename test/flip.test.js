import { test } from "node:test";
import assert from "node:assert/strict";
import { flipDraft } from "../logic/tokens.js";
// Jake, Nov 29: Dead tokens turn upside down; un-Dead puts back the exact rotation from before
test("flipDraft: down remembers the old rotation, up restores it, never flips twice", () => {
  const K = "flip", d = { rotation: 30, metadata: {} };
  flipDraft(d, true, K); assert.equal(d.rotation, 210); assert.deepEqual(d.metadata[K], { r: 30 });
  flipDraft(d, true, K); assert.equal(d.rotation, 210);          // second screen: no double flip
  flipDraft(d, false, K); assert.equal(d.rotation, 30); assert.equal(d.metadata[K], undefined);
  flipDraft(d, false, K); assert.equal(d.rotation, 30);          // never flipped: left alone
  const e = { rotation: 270, metadata: {} }; flipDraft(e, true, K); assert.equal(e.rotation, 90);
});
