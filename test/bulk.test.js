// Jake, Dec 8: moving characters to Stasis and deleting them one at a time took way too long.
import { test } from "node:test";
import assert from "node:assert/strict";
import { bulkRun, bulkSettle, slowTwice } from "../logic/bulk.js";
const L = ["a", "b", "c", "d"].map(id => ({ id }));
test("every one is done, never more than max at once, one failure doesn't stop the rest", async () => {
  let now = 0, top = 0;
  const r = await bulkRun([...L, { id: "a" }], async (x) => { top = Math.max(top, ++now); await new Promise(z => setTimeout(z, 5)); now--; if (x.id === "b") throw new Error("nope"); return { ok: x.id !== "c", error: "owned" }; }, { max: 2 });
  assert.equal(top, 2); assert.deepEqual(r.ok.map(x => x.id).sort(), ["a", "d"]);
  assert.deepEqual(r.bad.map(b => [b.item.id, b.error]).sort(), [["b", "nope"], ["c", "owned"]]);
});
test("a late answer that really went through counts as done", () => {
  const r = bulkSettle({ ok: [], bad: [{ item: L[0], error: "didn't answer" }, { item: L[1], error: "x" }] }, [L[1]]);
  assert.deepEqual(r.ok, [L[0]]); assert.equal(r.bad.length, 1);
  assert.equal(bulkSettle({ ok: [], bad: [{ item: L[0] }] }, null).bad.length, 1);
});
test("a double-click doesn't confirm", () => { assert.ok(!slowTwice(1000, 1200)); assert.ok(slowTwice(1000, 2000)); assert.ok(!slowTwice(1000, 7000)); assert.ok(!slowTwice(0, 900)); });
