// Dec 15 (Jake): picking the target first (clicking its token on the map), then rolling the attack (Kill Shot) asked
// for the target again. Tokens selected on the map count as the picked target.
import { test } from "node:test";
import assert from "node:assert/strict";
import { selTargetNames } from "../logic/tokens.js";
const tok = (name, layer = "CHARACTER", type = "IMAGE") => ({ name, layer, type });
test("selected monster token = the target", () => {
  assert.deepEqual(selTargetNames([tok("Captain Thruun")], "Raxx Veldt"), ["Captain Thruun"]);
});
test("yourself, maps and drawings don't count", () => {
  assert.deepEqual(selTargetNames([tok("Raxx Veldt"), tok("Map", "MAP"), tok("x", "DRAWING", "SHAPE")], "Raxx Veldt"), []);
});
