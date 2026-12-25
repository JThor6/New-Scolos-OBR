// Dec 25 (Jake, on his phone): 25 targets filled the screen, nothing scrolled, and Back was off the top.
import test from "node:test"; import assert from "node:assert/strict";
import { groupTargets } from "../logic/tokens.js"; import { panelSize } from "../logic/views.js";
const T = (n, o = {}) => ({ n, foe: true, ...o });
test("three or more numbered copies share one line, in number order, where the first one stood", () => {
  const g = groupTargets([T("Riot Robot 2"), T("Null"), T("Riot Robot 10"), T("Riot Robot 1"), T("Grisk")]);
  assert.deepEqual(g.map(x => x.group ? [x.group, x.items.map(i => i.num)] : x.n), [["Riot Robot", ["1", "2", "10"]], "Null", "Grisk"]); });
test("two copies, friends, and names that only look alike stay as they are", () => {
  assert.equal(groupTargets([T("Guard 1"), T("Guard 2")]).filter(x => x.group).length, 0);
  assert.equal(groupTargets([T("Guard 1"), T("Guard 2"), T("Guard 3", { foe: false })]).filter(x => x.group).length, 0);
  assert.equal(groupTargets([T("Unit 7"), T("Units 8"), T("Unit"), T("7")]).length, 4); });
test("nobody is lost and each keeps its own full name", () => {
  const l = [...Array(25)].map((_, i) => T(`${["Easy Hive Runner", "Hard Hive Captain", "Medium Hive Runner", "Riot Robot", "Tough Enforcer"][i % 5]} ${1 + (i / 5 | 0)}`, { down: i === 3 }));
  const g = groupTargets(l); assert.equal(g.length, 5); assert.deepEqual(g.flatMap(x => x.items.map(i => i.n)).sort(), l.map(x => x.n).sort()); assert.equal(g.flatMap(x => x.items).filter(i => i.down).length, 1); });
test("undo lists and body lists (raw) are never grouped", () => assert.equal(groupTargets([{ n: "A 1", raw: 1 }, { n: "A 2", raw: 1 }, { n: "A 3", raw: 1 }]).length, 3));
test("a phone or tablet held sideways: the panel is never taller than the screen", () => {
  for (const m of ["phone", "tablet"]) for (const vh of [320, 360, 390, 430]) assert.ok(panelSize(m, "L", 844, vh)[1] <= vh - 60, m + " " + vh); });
