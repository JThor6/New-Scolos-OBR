// Jake, Dec 3: Rexx was inside a corpse (the room says so) but the sheet showed no Corpse Walk bar and no death burst
// button: the bar only followed the browser that started it. It follows the room now.
import { test } from "node:test";
import assert from "node:assert/strict";
import { cwActive } from "../logic/corpse.js";

const room = { "Rexx": { corpse: "Cofur Trooper 2", box: [] } };
test("cwActive: the room's Corpse Walk shows even when this window never started it", () => {
  assert.deepEqual(cwActive(null, room, "Rexx"), { n: "corpse walk", corpse: "Cofur Trooper 2", who: "Rexx" });
});
test("cwActive: a local power stays; a local Corpse Walk gets the room's body", () => {
  assert.deepEqual(cwActive({ n: "hit and fade" }, room, "Rexx"), { n: "hit and fade" });
  assert.deepEqual(cwActive({ n: "corpse walk", corpse: "" }, room, "Rexx").corpse, "Cofur Trooper 2");
  assert.equal(cwActive(null, {}, "Rexx"), null);
});
