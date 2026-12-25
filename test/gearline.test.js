import { test } from "node:test"; import assert from "node:assert/strict";
import * as Q from "../logic/queue.js";
const gate = () => { let open; const p = new Promise(r => { open = r; }); return { p, open }; };
const tick = () => new Promise(r => setTimeout(r, 5));
test("saveLine: a slow first save can't land after a newer one", async () => {
  const L = Q.saveLine(), sheet = [], g = gate();
  const a = L.run("s", async () => { await g.p; sheet.push("torch"); return { ok: true }; });
  const b = L.run("s", async () => { sheet.push("torch+rope"); return { ok: true }; });
  await tick(); assert.deepEqual(sheet, []); assert.equal(L.busy("s"), true); g.open(); await a; await b;
  assert.deepEqual(sheet, ["torch", "torch+rope"]); assert.equal(L.busy("s"), false);
});
test("saveLine: moves waiting in line go out as one save (the newest); a purchase is never folded away", async () => {
  const L = Q.saveLine(), sent = [], g = gate(), job = (n) => async () => { if (n === 1) await g.p; sent.push(n); return { ok: true, n }; };
  const all = [L.run("s", job(1), true), L.run("s", job(2), true), L.run("s", job(3), false), L.run("s", job(4), true), L.run("s", job(5), true)];
  await tick(); g.open(); const r = await Promise.all(all); assert.deepEqual(sent, [1, 3, 5]); assert.ok(r.every(x => x.ok));
});
test("saveLine: a failed save fails everything built on it, newest first, so undoing each ends where it started", async () => {
  const L = Q.saveLine(), g = gate(); let now = "abc"; const put = async (next, fn) => { const old = now; now = next; const r = await L.run("s", fn); if (!r.ok) now = old; return r; };
  let sent = 0; const a = put("abcd", async () => { await g.p; return { ok: false, error: "busy" }; }), b = put("abcde", async () => { sent++; return { ok: true }; });
  await tick(); g.open(); assert.equal((await a).ok, false); assert.equal((await b).error, "busy"); assert.equal(now, "abc"); assert.equal(sent, 0);
  assert.equal((await put("x", async () => ({ ok: true }))).ok, true); assert.equal((await L.run("s", async () => { throw new Error("no answer"); })).error, "no answer");
});
test("saveLine: different sheets don't wait for each other", async () => {
  const L = Q.saveLine(), g = gate(); const a = L.run("s", async () => { await g.p; return { ok: true }; }); assert.equal((await L.run("t", async () => ({ ok: true }))).ok, true); g.open(); await a;
});
