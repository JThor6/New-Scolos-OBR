// Dec 24 (Jake: "add more memory to it"): rolls are the biggest thing in the room. Every screen keeps its own Roll History,
// so the room only has to hold recent ones.
import test from "node:test"; import assert from "node:assert/strict";
import { rollsPatch, handsStale, ROOM_LIMIT, bytesOf } from "../logic/room.js";
const R = "com.newscolos.dice/rolls/", now = 1e12, min = 60e3, roll = (ago) => ({ ts: now - ago * min, label: "Melee Attack", text: "x".repeat(260) });
test("a new roll goes first and rolls from the last 10 minutes stay, 10 at most", () => {
  const p = rollsPatch({ [R + "a"]: Array.from({ length: 10 }, (_, i) => roll(i / 2)) }, R + "a", roll(0), 10, now);
  assert.equal(p[R + "a"].length, 10); assert.equal(p[R + "a"][0].ts, now);
});
test("my older rolls leave, but my last 3 always stay", () => {
  const p = rollsPatch({ [R + "a"]: [roll(30), roll(31), roll(32), roll(33)] }, R + "a", roll(0), 10, now);
  assert.equal(p[R + "a"].length, 3);
});
test("another player's old rolls are cut to 3, and gone after 2 days; recent ones aren't touched", () => {
  const p = rollsPatch({ [R + "a"]: [], [R + "b"]: [roll(20), roll(21), roll(22), roll(23)], [R + "c"]: [roll(3000)], [R + "d"]: [roll(1), roll(2), roll(3), roll(4)] }, R + "a", roll(0), 10, now);
  assert.equal(p[R + "b"].length, 3); assert.equal(p[R + "c"], null); assert.ok(!(R + "d" in p));
});
test("a whole table's old rolls no longer fill the room", () => {
  const md = {}; for (const k of "abcdef") md[R + k] = Array.from({ length: 10 }, (_, i) => roll(15 + i));
  assert.ok(bytesOf(md) > ROOM_LIMIT); const after = { ...md, ...rollsPatch(md, R + "a", roll(0), 10, now) }; assert.ok(bytesOf(after) < 7000, String(bytesOf(after)));
});
test("weapon-in-hand notes go for characters who aren't in the campaign, and stay when the list isn't known", () => {
  const md = { "com.newscolos.hands/s1": "2/0/1", "com.newscolos.hands/gone": "2/0/1", other: 1 };
  assert.deepEqual(handsStale(md, ["s1"]), { "com.newscolos.hands/gone": null }); assert.deepEqual(handsStale(md, []), {}); assert.deepEqual(handsStale(md, null), {});
});
