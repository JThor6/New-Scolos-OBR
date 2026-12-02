// Jake, Dec 1: Heat Eater Wisp 2 died on its card but its token never got the Dead label (or flipped). Owlbear keeps a
// token's name and the label shown under it separately; a token whose name differs from its label (renamed in
// Owlbear, duplicated) was never found. A token now matches by either.
import { test } from "node:test";
import assert from "node:assert/strict";
import { tokensOf, tokIs } from "../logic/tokens.js";

const tok = (name, label, layer = "CHARACTER") => ({ type: "IMAGE", layer, name, text: { plainText: label } });
test("a token is found by the label under it too", () => {
  const items = [tok("Heat Eater Wisp 1", "Heat Eater Wisp 2"), tok("Heat Eater Wisp 3", "Heat Eater Wisp 3")];
  assert.equal(tokensOf(items, "Heat Eater Wisp 2").length, 1);
  assert.ok(tokIs(items[0], "heat eater wisp 2")); assert.ok(tokIs(items[0], "Heat Eater Wisp 1"));
  assert.ok(!tokIs(items[1], "Heat Eater Wisp 2"));
  assert.ok(!tokIs(tok("Heat Eater Wisp 2", "Heat Eater Wisp 2", "MAP"), "Heat Eater Wisp 2"));
});
