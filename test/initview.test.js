import { test } from "node:test"; import assert from "node:assert/strict";
import { barView, barScroll } from "../logic/initview.js";
const L = [{ id: "a", name: "Null", total: 6, pc: true }, { id: "m:Hive", name: "Hive Runner ×3", total: 4, pc: false, mem: ["Hive Runner 1", "Hive Runner 2", "Hive Runner 3"] }, { id: "b", name: "Vida", total: 0, pc: true }, { id: "c", name: "Bot", total: -1, pc: false }];
test("bar: who went, who's up, who's next, which side", () => {
  const { rows, wrap } = barView(L, { cur: "m:Hive", sub: 1, gm: true });
  assert.deepEqual(rows.map(r => r.state), ["done", "now", "next", ""]); assert.deepEqual(rows.map(r => r.side), ["party", "foe", "party", "foe"]);
  assert.deepEqual(rows.map(r => r.total), ["+6", "+4", "0", "-1"]); assert.equal(rows[1].part, "2 of 3"); assert.equal(wrap, null);
});
test("bar: players don't see which group member is up; their own turn says so", () => {
  assert.equal(barView(L, { cur: "m:Hive", sub: 1 }).rows[1].part, "");
  assert.equal(barView(L, { cur: "a", me: "a" }).rows[0].tag, "YOUR TURN"); assert.equal(barView(L, { cur: "m:Hive", me: "b" }).rows[2].tag, "YOU'RE NEXT");
});
test("bar: the last one's turn shows who starts the next round after a round marker", () => {
  const v = barView(L, { cur: "c", me: "a" }); assert.deepEqual([v.wrap.id, v.wrap.tag, v.wrap.state], ["a", "YOU'RE NEXT", "next"]); assert.equal(v.rows[0].state, "done");
  assert.equal(barView([L[0]], { cur: "a" }).wrap, null); assert.equal(barView([], {}).rows.length, 0); assert.deepEqual(barView(L, {}).rows.map(r => r.state), ["", "", "", ""]);
});
test("bar scroll: current near the left, never past either end", () => {
  assert.equal(barScroll({ left: 0, view: 300, full: 900 }), 0); assert.equal(barScroll({ left: 400, view: 300, full: 900 }), 374);
  assert.equal(barScroll({ left: 850, view: 300, full: 900 }), 600); assert.equal(barScroll({ left: 100, view: 900, full: 500 }), 0);
});
