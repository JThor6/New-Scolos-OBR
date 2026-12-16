import { test } from "node:test";
import assert from "node:assert/strict";
import { hireNewDay } from "../logic/hire.js";

// Dec 15 (Jake): "Low T's Professional's contract is up" popped up with no hirelings in play. A hireling left on the
// room's list whose sheet is gone (let go, archived, a test) must not count down or be announced, and drops off the list.
test("New Day: hirelings whose sheet isn't in the campaign any more are dropped, not announced", () => {
  const l = [{ id: "gone", name: "Low T's Professional", days: 1 }, { id: "here", name: "Raxx's Amateur", days: 1 }];
  const r = hireNewDay(l, { ids: ["here", "x"] });
  assert.deepEqual(r.ended.map(h => h.id), ["here"]);
  assert.deepEqual(r.list.map(h => h.id), ["here"]);
});
test("New Day: no sheet list known yet = nothing dropped (old behaviour)", () => {
  const r = hireNewDay([{ id: "a", name: "A", days: 1 }]);
  assert.deepEqual(r.ended.map(h => h.id), ["a"]);
});
