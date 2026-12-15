import { test } from "node:test";
import assert from "node:assert/strict";
import { roomClean, roomFit, bytesOf } from "../logic/room.js";
import { INIT } from "../shared.js";

// Jake, Dec 15: swept the room and it was still full: 18 player initiative entries from old fights (init/p ×18, 2.7 kB)
const room = () => {
  const md = { [INIT]: { open: false, sid: "now", endAt: 1 } };
  for (let i = 0; i < 16; i++) md[`${INIT}/p/old${i}`] = { id: "old" + i, sid: "fight" + (i % 4), name: "Player " + i, total: 2, pc: true };
  md[`${INIT}/p/a`] = { id: "a", sid: "now", name: "Raxx", total: 3, pc: true };
  md[`${INIT}/p/b`] = { id: "b", sid: "now", name: "Mort", total: 1, pc: true };
  md[`${INIT}/m`] = [{ id: "m1", sid: "now", name: "Drone", total: 2 }, { id: "m0", sid: "fight1", name: "Old Captain", total: 4 }];
  return md;
};
test("FREE ROOM STORAGE clears initiative entries from older fights", () => {
  const p = roomClean(room());
  for (let i = 0; i < 16; i++) assert.equal(p[`${INIT}/p/old${i}`], null, "old" + i);
  assert.deepEqual(p[`${INIT}/m`].map(e => e.id), ["m1"]);
});
test("it keeps the last fight's entries (END COMBAT can be undone for 30 minutes)", () => {
  const p = roomClean(room());
  assert.ok(!(`${INIT}/p/a` in p)); assert.ok(!(`${INIT}/p/b` in p)); assert.ok(!(INIT in p));
});
test("no fight state at all: every leftover entry goes", () => {
  const md = room(); delete md[INIT];
  const p = roomClean(md); assert.equal(p[`${INIT}/p/a`], null); assert.equal(p[`${INIT}/m`], null);
});
test("a full room drops old fights' initiative entries before anything that matters", () => {
  const md = room(); md.pad = "x".repeat(14000 - bytesOf(md));
  const r = roomFit(md, { [`${INIT}/p/c`]: { id: "c", sid: "now", name: "Bellum", total: 4, pc: true } });
  assert.equal(r.full, false); assert.equal(r.patch[`${INIT}/p/old0`], null); assert.ok(!(`${INIT}/p/a` in r.patch));
});
