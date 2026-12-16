import { test } from "node:test";
import assert from "node:assert/strict";
import { bulletStopAllyOn } from "../logic/area.js";

// Dec 15 (Jake): the Bullet Stop ring STAYS up until it's gone, and every ally inside gets +2 the whole time
test("Bullet Stop: allies inside keep +2 for as long as the ring is up", () => {
  const at = { sid: "f1", r: 2 }, st = (round, open = true, sid = "f1") => ({ open, round, sid });
  assert.ok(bulletStopAllyOn(at, st(2)));
  assert.ok(bulletStopAllyOn(at, st(3)));   // past the Subject Zero's next turn: still on
  assert.ok(bulletStopAllyOn(at, st(9)));
  assert.ok(bulletStopAllyOn({ r: 1 }, st(1, false))); // out of combat, until it's switched off
  assert.ok(!bulletStopAllyOn(at, st(2, true, "f2"))); // left over from another fight
});
