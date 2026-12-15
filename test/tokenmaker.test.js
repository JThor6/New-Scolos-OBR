import { test } from "node:test";
import assert from "node:assert/strict";
import { tokenName, tokenKey, TOKEN_FT, TOKEN_RINGS } from "../logic/tokens.js";

test("token names: safe for Drive and Owlbear, never empty", () => {
  assert.equal(tokenName('  Hive  "Queen"/Mother '), "Hive QueenMother"); assert.equal(tokenName(""), "Token");
  assert.equal(tokenName("x".repeat(90)).length, 60);
});
test("same art, frame, ring and name: the saved pog is reused; any change makes a new one", () => {
  const f = { z: 1.2, x: 40, y: 50 }, k = tokenKey("data:abc", f, "enemy", "Drone");
  assert.equal(tokenKey("data:abc", { ...f }, "enemy", "Drone"), k);
  assert.notEqual(tokenKey("data:abc", { ...f, z: 1.3 }, "enemy", "Drone"), k);
  assert.notEqual(tokenKey("data:abc", f, "neon", "Drone"), k);
  assert.notEqual(tokenKey("data:abd", f, "enemy", "Drone"), k);
  assert.notEqual(tokenKey("data:abc", f, "enemy", "Drone 2"), k);
});
test("sizes and rings on offer", () => { assert.deepEqual(TOKEN_FT, [3, 4, 5, 6, 10, 15]); assert.equal(TOKEN_RINGS[0][0], "enemy"); });
