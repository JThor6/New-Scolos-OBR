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

// Jake, Nov 30: Reset for Battle stuck on "checking characters…" forever. One Sheet Bridge call that never answered
// held up the shared character load, and everything waiting on it. Every bridge call now gives up after a while.
import { withTimeout } from "../logic/queue.js";
test("withTimeout: a call that never answers fails after the time limit instead of hanging", async () => {
  await assert.rejects(withTimeout(new Promise(() => {}), 30, "Sheet Bridge"), /Sheet Bridge didn't answer/);
  assert.equal(await withTimeout(Promise.resolve(5), 30, "x"), 5);
});
