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

// Jake, Nov 30: healing "just won't work" with lots of sheet calls going. Background reads now share 3 slots, and a
// save jumps the line instead of waiting behind them.
import { limiter } from "../logic/queue.js";
test("limiter: no more than max at once, and an urgent call goes before the waiting ones", async () => {
  const L = limiter(2), order = []; let live = 0, peak = 0;
  const job = (n, ms) => async () => { live++; peak = Math.max(peak, live); await new Promise(r => setTimeout(r, ms)); live--; order.push(n); return n; };
  const ps = [L.run(job("r1", 30)), L.run(job("r2", 30)), L.run(job("r3", 5)), L.run(job("r4", 5)), L.run(job("save", 5), true)];
  await Promise.all(ps);
  assert.equal(peak, 2);
  assert.ok(order.indexOf("save") < order.indexOf("r3"), order.join(","));
});

// Dec 24: opening the GM panel asked Google for the same notes three times at once. The same question asked again while
// the first is still out now gets the first one's answer. A save in between means the old answer may be out of date: ask again.
import { sharer } from "../logic/queue.js";
test("sharer: the same read asked twice at once goes out once, and each asker gets its own copy", async () => {
  const S = sharer(); let n = 0; const read = () => { n++; return new Promise(r => setTimeout(() => r({ ok: true, values: [[1]] }), 5)); };
  const [a, b, c] = await Promise.all([S.get("notes", read), S.get("notes", read), S.get("other", read)]);
  assert.equal(n, 2); a.values[0][0] = 9; assert.equal(b.values[0][0], 1); assert.ok(c.ok);
  await S.get("notes", read); assert.equal(n, 3); // finished: a later read is a new one
});
test("sharer: a read after a save never gets the answer from before it", async () => {
  const S = sharer(); let n = 0; const read = () => { const k = ++n; return new Promise(r => setTimeout(() => r(k), 5)); };
  const before = S.get("s1", read); S.changed(); const after = S.get("s1", read), after2 = S.get("s1", read);
  assert.deepEqual([await before, await after, await after2], [1, 2, 2]);
});
test("sharer: a read that fails fails for everyone waiting, and the next one tries again", async () => {
  const S = sharer(); const bad = () => Promise.reject(new Error("no"));
  const r = await Promise.allSettled([S.get("x", bad), S.get("x", bad)]); assert.ok(r.every(x => x.status === "rejected"));
  assert.equal(await S.get("x", async () => 4), 4);
});
