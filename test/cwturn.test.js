// Jake, Dec 1: on a Revenant's turn while they're Corpse Walking, the turn ring (and camera) go on the corpse, not on the
// Revenant's hidden token
import { test } from "node:test";
import assert from "node:assert/strict";
import { cwTurnName } from "../logic/corpse.js";

test("the walking corpse takes the Revenant's turn", () => {
  const st = { "Rexx the Pirate": { corpse: "Cofur Trooper 2", box: [] } };
  assert.equal(cwTurnName(st, "Rexx the Pirate"), "Cofur Trooper 2");
  assert.equal(cwTurnName(st, "rexx the pirate"), "Cofur Trooper 2");
  assert.equal(cwTurnName(st, "Morty the Ninja Wraith"), "Morty the Ninja Wraith");
  assert.equal(cwTurnName({}, "Rexx the Pirate"), "Rexx the Pirate");
  assert.equal(cwTurnName(null, ""), "");
});
