import { test } from "node:test";
import assert from "node:assert/strict";
import { cellQueue } from "../logic/queue.js";
// Bug (Jake, Nov 29): taps in Manage Character while a save was still going were dropped (add a skill, then + did nothing)
test("cellQueue: changes made during a save wait, merged, newest value wins", () => {
  const q = cellQueue();
  assert.equal(q.take(), null);
  q.add({ E40: -4, B40: "Sneak" });
  q.add({ E40: -3, F3: 9, F4: 1 });
  assert.deepEqual(q.take(), { E40: -3, B40: "Sneak", F3: 9, F4: 1 });
  assert.equal(q.take(), null);
  q.add({ F3: 1 }); q.clear(); assert.equal(q.take(), null);
});
