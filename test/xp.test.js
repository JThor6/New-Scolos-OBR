import { test } from "node:test";
import assert from "node:assert/strict";
import { xpRows, xpAward } from "../logic/xp.js";
const sheet = (name, now, spent, lvl) => { const v = Array.from({ length: 6 }, () => Array(8).fill("")); v[2][2] = name; v[2][5] = String(now); v[3][5] = String(spent); v[4][5] = String(lvl); return v; };
test("XP chart: total = to spend + spent, most first", () => {
  const r = xpRows([{ id: "a", values: sheet("Null", 20, 30, 3) }, { id: "b", values: sheet("Vida Suvi", 100, 0, 0) }, { id: "c" }]);
  assert.deepEqual(r.map(x => [x.name, x.total, x.now, x.level]), [["Vida Suvi", 100, 100, 0], ["Null", 50, 20, 3]]);
});
test("awarding XP adds to XP to spend; taking back can't go below 0", () => {
  assert.deepEqual(xpAward("20", 50), { now: 70, cells: { F3: "70" } });
  assert.match(xpAward("20", -30).err, /Only 20/);
  assert.match(xpAward("20", 0).err, /1 to 1000/);
});

// Dec 9 (Jake): ticking who came by hand, then +1 XP, only blinked. The send read the ticks from when the box was drawn
// (none), not the ticks made after. It sends to the ticks as they are now.
import { attendWho } from "../logic/xp.js";
test("attendance goes to who's ticked now", () => {
  const pcs = [{ id: "a", name: "Raxx" }, { id: "b", name: "Mort" }];
  assert.deepEqual(attendWho(pcs, new Set(["b"]), new Set()).map(p => p.name), ["Mort"]);   // ticked after the draw
  assert.deepEqual(attendWho(pcs, null, new Set(["a"])).map(p => p.name), ["Raxx"]);       // untouched: the drawn picks
});
