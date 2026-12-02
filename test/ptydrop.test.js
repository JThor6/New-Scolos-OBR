// Jake, Dec 1: no PUT PARTY ON THE TABLE button when the whole party is already on the map
import { test } from "node:test";
import assert from "node:assert/strict";
import { partyOffMap } from "../logic/tokens.js";

test("who's still off the map", () => {
  const list = [{ id: "a", name: "Raxx" }, { id: "b", name: "Mort" }];
  assert.deepEqual(partyOffMap(list, ["Raxx", "Mort the Invisible"]).map(c => c.id), []);
  assert.deepEqual(partyOffMap(list, ["Raxx"]).map(c => c.id), ["b"]);
  assert.deepEqual(partyOffMap(list, ["Raxx", "", null]).map(c => c.id), ["b"]);
});
