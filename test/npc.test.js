import { test } from "node:test";
import assert from "node:assert/strict";
import { NPC, npcList, npcToggle, forPlayer, mustRepick } from "../logic/npc.js";

const chars = [{ id: "a", name: "Raxx" }, { id: "b", name: "Vera (NPC)" }, { id: "c", name: "Mort" }];

test("npcList reads the room's list and ignores junk", () => {
  assert.deepEqual(npcList({ [NPC]: ["b"] }), ["b"]);
  assert.deepEqual(npcList({}), []);
  assert.deepEqual(npcList(null), []);
  assert.deepEqual(npcList({ [NPC]: "b" }), []);
  assert.deepEqual(npcList({ [NPC]: ["b", null, 3, ""] }), ["b"]);
});
test("NPC tag: tap on, tap off", () => {
  assert.deepEqual(npcToggle([], "b"), ["b"]);
  assert.deepEqual(npcToggle(["a", "b"], "b"), ["a"]);
});
test("players don't see or pick NPCs; the GM sees everyone", () => {
  assert.deepEqual(forPlayer(chars, ["b"], false).map(c => c.id), ["a", "c"]);
  assert.deepEqual(forPlayer(chars, ["b"], true).map(c => c.id), ["a", "b", "c"]);
  assert.deepEqual(forPlayer(chars, [], false).map(c => c.id), ["a", "b", "c"]);
});
test("a player holding a character that became an NPC picks again; the GM never does", () => {
  assert.equal(mustRepick("b", ["b"], false), true);
  assert.equal(mustRepick("a", ["b"], false), false);
  assert.equal(mustRepick("b", ["b"], true), false);
  assert.equal(mustRepick("", ["b"], false), false);
});
