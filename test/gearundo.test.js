import { test } from "node:test";
import assert from "node:assert/strict";
import { gearUndoOk, GEAR_UNDO_MS } from "../logic/gear.js";

const prev = [{ n: "Ration", qty: 2, where: "Loadout" }], after = [{ n: "Ration", qty: 1, where: "Loadout" }];
test("gear undo: shows while fresh and the gear is what the change left", () => {
  const u = { prev, after, at: 1000 };
  assert.equal(gearUndoOk(u, after, 1000 + 5e3), true);
  assert.equal(gearUndoOk(u, after, 1000 + GEAR_UNDO_MS + 1), false); // too late
  assert.equal(gearUndoOk(u, [...after, { n: "Gift", where: "Loadout" }], 2000), false); // something changed since
  assert.equal(gearUndoOk(null, after, 2000), false);
});
