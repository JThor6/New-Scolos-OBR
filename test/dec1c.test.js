import { test } from "node:test";
import assert from "node:assert/strict";
import { errText } from "../logic/util.js";

// Jake, Dec 1 (again): PUT PARTY ON THE TABLE still said "Couldn't put them on the table: undefined". Something rejected
// with no message (undefined, or an object without .message), so the note couldn't say what went wrong.
test("errText: never 'undefined'; reads Owlbear-style error objects", () => {
  assert.equal(errText(new Error("no map is open yet")), "no map is open yet");
  assert.equal(errText(undefined), "no reason given");
  assert.equal(errText(null), "no reason given");
  assert.equal(errText({ error: { message: "Invalid image" } }), "Invalid image");
  assert.equal(errText({ name: "TypeError" }), '{"name":"TypeError"}');
  assert.equal(errText("timed out"), "timed out");
  assert.equal(errText({}), "no reason given");
});
