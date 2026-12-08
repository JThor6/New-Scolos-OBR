// Jake, Dec 8: Acid Touch works on ONE target, not several. Same for the other options whose text names one target.
import { test } from "node:test";
import assert from "node:assert/strict";
import { coDef } from "../logic/combat.js";

test("one-target Combat Options", () => {
  for (const n of ["Acid Touch", "Destroy Armor", "Mark Enemy", "Power Grab", "Stop"]) assert.ok(coDef(n)?.fx?.one, n);
  for (const p of coDef("Weaken").pick) assert.ok(p.fx.one, "Weaken: " + p.u);
});
