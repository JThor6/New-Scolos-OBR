import { test } from "node:test";
import assert from "node:assert/strict";
import { INIT, initEntries } from "../shared.js";
import { initReorder } from "../logic/turns.js";

const md = () => ({ [INIT]: { open: true, sid: "s", cur: "a", round: 1 },
  [INIT + "/p/a"]: { id: "a", sid: "s", name: "Raxx", total: 4, pc: true, r: 0 },
  [INIT + "/p/b"]: { id: "b", sid: "s", name: "Mort", total: 2, pc: true, r: 0 },
  [INIT + "/m"]: [{ id: "c", sid: "s", name: "Hive Runner ×3", total: 3, pc: false, r: 0 }, { id: "d", sid: "s", name: "Captain", total: 1, pc: false, r: 0 }] });
const apply = (m, ch) => { for (const [k, v] of Object.entries(m)) { if (k === INIT + "/m") m[k] = v.map(e => ch[e.id] !== undefined ? { ...e, k: ch[e.id] } : e);
  else if (v?.id && ch[v.id] !== undefined) m[k] = { ...v, k: ch[v.id] }; } return m; };
const order = (m) => initEntries(m).map(e => e.name);

test("starting order is by total", () => assert.deepEqual(order(md()), ["Raxx", "Hive Runner ×3", "Mort", "Captain"]));
test("▲ moves Mort up one spot, over the Hive Runners", () => {
  const m = md(); assert.deepEqual(order(apply(m, initReorder(initEntries(m), "b", -1))), ["Raxx", "Mort", "Hive Runner ×3", "Captain"]);
});
test("Hive Link: Mort to the top in two taps; the shown totals don't change", () => {
  const m = md(); apply(m, initReorder(initEntries(m), "b", -1)); apply(m, initReorder(initEntries(m), "b", -1));
  assert.deepEqual(order(m), ["Mort", "Raxx", "Hive Runner ×3", "Captain"]);
  assert.equal(initEntries(m).find(e => e.id === "b").total, 2);
});
test("▼ moves down; top ▲ and bottom ▼ do nothing", () => {
  const m = md(); apply(m, initReorder(initEntries(m), "a", 1));
  assert.deepEqual(order(m), ["Hive Runner ×3", "Raxx", "Mort", "Captain"]);
  assert.equal(initReorder(initEntries(m), "c", -1), null); assert.equal(initReorder(initEntries(m), "d", 1), null);
});
test("ties: moving between two equal totals still moves", () => {
  const m = { [INIT]: { open: true, sid: "s" }, [INIT + "/p/a"]: { id: "a", sid: "s", name: "A", total: 2, adr: 2, pc: true, r: 0 }, [INIT + "/p/b"]: { id: "b", sid: "s", name: "B", total: 2, adr: 0, pc: true, r: 0 } };
  assert.deepEqual(order(m), ["A", "B"]); apply(m, initReorder(initEntries(m), "b", -1)); assert.deepEqual(order(m), ["B", "A"]);
});
test("a late roll still lands by its total", () => {
  const m = md(); apply(m, initReorder(initEntries(m), "b", -1));
  m[INIT + "/p/e"] = { id: "e", sid: "s", name: "Late", total: 5, pc: true, r: 0 };
  assert.equal(order(m)[0], "Late");
});
