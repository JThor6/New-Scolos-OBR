import { test } from "node:test";
import assert from "node:assert/strict";
import { gmNextShow } from "../logic/turns.js";
test("NEXT TURN on the sheet: test mode, after a roll this turn, on the sheet tab", () => {
  assert.equal(gmNextShow({ test: true, rolledK: "s|1|pc-a|0|Null", key: "s|1|pc-a|0|Null", onSheet: true }), true);
  assert.equal(gmNextShow({ test: false, rolledK: "k", key: "k", onSheet: true }), false); // test mode off
  assert.equal(gmNextShow({ test: true, rolledK: "", key: "k", onSheet: true }), false);  // no roll yet
  assert.equal(gmNextShow({ test: true, rolledK: "s|1|pc-a|0|Null", key: "s|1|pc-b|0|Vida Suvi", onSheet: true }), false); // turn moved
  assert.equal(gmNextShow({ test: true, rolledK: "k", key: "k", onSheet: false }), false); // GM tab open
});
