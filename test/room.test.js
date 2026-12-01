import { test } from "node:test";
import assert from "node:assert/strict";
import { roomFit, bytesOf, ROOM_LIMIT } from "../logic/room.js";

const roll = (i, pad = 300) => ({ id: "r" + i, ts: i, label: "x".repeat(pad) });
const R = (p) => "com.newscolos.dice/rolls/" + p;
// Jake, Dec 1: room storage was full (every player's 10 saved rolls with long labels), so the turn write was dropped
test("roomFit: a write that would overflow trims saved rolls first and keeps what was asked for", () => {
  const md = {}; for (const p of ["gm", "a", "b", "c", "d", "e"]) md[R(p)] = Array.from({ length: 10 }, (_, i) => roll(i));
  assert.ok(bytesOf(md) > ROOM_LIMIT);
  const turn = { "com.newscolos.init": { open: true, cur: "x", round: 2 } };
  const r = roomFit(md, turn);
  assert.equal(r.full, false); assert.equal(r.trimmed, true);
  assert.deepEqual(r.patch["com.newscolos.init"], turn["com.newscolos.init"]);
  assert.ok(r.patch[R("a")].length < 10 && r.patch[R("a")][0].id === "r0"); // newest first kept
  assert.ok(r.size <= ROOM_LIMIT);
});
test("roomFit: a small write passes untouched", () => {
  const md = { [R("a")]: [roll(1)] }, p = { k: 1 };
  assert.deepEqual(roomFit(md, p), { patch: p, size: bytesOf({ ...md, ...p }), trimmed: false, full: false });
});
test("roomFit: null deletes count as freeing room; still too big says full", () => {
  const md = { big: "x".repeat(20000) };
  assert.equal(roomFit(md, { big: null }).full, false);
  assert.equal(roomFit(md, { k: 1 }).full, true);
});
import { startHiddenNames } from "../logic/tokens.js";
// Jake, Dec 1: Reset for Battle showed every hidden monster; it should go back to the sheet's Start Hidden marks
test("startHiddenNames: living monsters marked Start Hidden on the encounter", () => {
  const v = [["Title"], [], ["Name", "Group", "Kind", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "Dead", "", "", "", "", "", "", "Start Hidden"]];
  const row = (n, h, dead = "") => { const r = Array(27).fill(""); r[0] = n; r[19] = dead; r[26] = h; return r; };
  v.push(row("Hand 1", "x"), row("Hand 2", ""), row("Arm 1", "Yes", "TRUE"), row("Mouth", "yes"));
  assert.deepEqual(startHiddenNames(v), ["Hand 1", "Arm 1", "Mouth"]);
  assert.deepEqual(startHiddenNames(null), []);
});
import { fitFont } from "../logic/util.js";
// Jake, Dec 1: the Mouth's daily power didn't fit its box; long text gets smaller instead of hiding
test("fitFont: shorter text bigger, long text smaller, never below 8 px", () => {
  assert.equal(fitFont(40), 11); assert.equal(fitFont(110), 10); assert.equal(fitFont(170), 9); assert.equal(fitFont(900), 8);
});
