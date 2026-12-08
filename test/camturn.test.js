// Jake, Dec 8: as the GM, Dead Jed Clone's turn moved the camera to an empty spot. The GM's camera took the first item with
// that name, even a hidden or stale copy. Now: shown tokens before hidden ones, then the one moved most recently.
import { test } from "node:test";
import assert from "node:assert/strict";
import { turnToken } from "../logic/tokens.js";

const tok = (id, name, o = {}) => ({ id, name, layer: "CHARACTER", type: "IMAGE", position: { x: 0, y: 0 }, visible: true, ...o });
test("GM: a shown token beats a hidden copy with the same name", () => {
  const items = [tok("old", "Dead Jed Clone", { visible: false, lastModified: "2026-12-08T15:00:00Z" }), tok("pog", "Dead Jed Clone", { lastModified: "2026-12-08T14:00:00Z" })];
  assert.equal(turnToken(items, "Dead Jed Clone", true)?.id, "pog");
});
test("two shown copies: the one moved most recently", () => {
  const items = [tok("a", "Dead Jed Clone", { lastModified: "2026-12-01T10:00:00Z" }), tok("b", "Dead Jed Clone", { lastModified: "2026-12-08T15:10:00Z" })];
  assert.equal(turnToken(items, "Dead Jed Clone", true)?.id, "b");
  assert.equal(turnToken(items, "Dead Jed Clone", false)?.id, "b");
});
test("only a hidden one: the GM still goes there, players don't", () => {
  const items = [tok("h", "Easy Hive Runner 1", { visible: false })];
  assert.equal(turnToken(items, "Easy Hive Runner 1", true)?.id, "h");
  assert.equal(turnToken(items, "Easy Hive Runner 1", false), null);
});
