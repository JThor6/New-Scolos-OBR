import { test } from "node:test";
import assert from "node:assert/strict";
import { cwFreshBox, cwFor, cwBySid, cwIsCorpse, cwHit } from "../logic/corpse.js";
// Jake, Nov 30: Corpse Walk part 2. The corpse's track lives with the Revenant; hits on the Revenant mark it.
const S = { "Rexx the Pirate": { corpse: "Chop Dog 1", sid: "s1", box: cwFreshBox(true), armor: 0 } };
test("cwFreshBox: minion keeps Medium/Critical/KO pre-marked, others all open", () => {
  assert.deepEqual(cwFreshBox(true), [false, false, false, true, true, true, false]);
  assert.deepEqual(cwFreshBox(false), [false, false, false, false, false, false, false]);
});
test("cwFor / cwBySid / cwIsCorpse find the right entry", () => {
  assert.equal(cwFor(S, " rexx the pirate ").corpse, "Chop Dog 1");
  assert.equal(cwFor(S, "Jead Merc"), null);
  assert.equal(cwBySid(S, "s1").corpse, "Chop Dog 1");
  assert.equal(cwIsCorpse(S, "chop dog 1"), true);
  assert.equal(cwIsCorpse(S, "Chop Dog 2"), false);
});
test("cwHit: marks the corpse track like any wound; the Dead box means destroyed", () => {
  let e = { box: cwFreshBox(true) };
  let r = cwHit(e, 1); assert.equal(r.i, 0); assert.equal(r.dead, false); assert.deepEqual(r.box.slice(0, 3), [true, false, false]);
  e = { box: [true, true, true, true, true, true, false] };
  r = cwHit(e, 1); assert.equal(r.i, 6); assert.equal(r.dead, true);
  assert.deepEqual(e.box, [true, true, true, true, true, true, false]); // the entry itself isn't changed
});
test("cwToggle: wound boxes flip both ways; Dead can be marked but never unmarked", async () => {
  const { cwToggle } = await import("../logic/corpse.js");
  assert.deepEqual(cwToggle([false, false, false, true, true, true, false], 0), [true, false, false, true, true, true, false]);
  assert.deepEqual(cwToggle([true, false, false, true, true, true, false], 0), [false, false, false, true, true, true, false]);
  assert.deepEqual(cwToggle([true, false, false, false, false, false, false], 6), [true, false, false, false, false, false, true]);
  assert.equal(cwToggle([true, true, true, true, true, true, true], 6), null); // dead stays dead
  assert.equal(cwToggle([true, false, false, false, false, false, true], 2), null); // nothing changes once it's dead
});

// Jake, Nov 30: Reset for Battle wipes the room's Corpse Walk list, but the Revenant's own Corpse Walk bar stayed on.
import { cwEnded } from "../logic/corpse.js";
test("cwEnded: my entry was in the room list and now it's gone (a reset), not before the GM has saved it", () => {
  const was = { "Rexx the Pirate": { corpse: "Kessler Vane" } };
  assert.equal(cwEnded(was, {}, "Rexx the Pirate"), true);           // reset cleared it
  assert.equal(cwEnded({}, {}, "Rexx the Pirate"), false);           // just started, GM hasn't saved it yet
  assert.equal(cwEnded(was, was, "rexx the pirate"), false);         // still in
  assert.equal(cwEnded({ Other: {} }, {}, "Rexx the Pirate"), false); // someone else's ended
});

// Jake, Nov 30: "the corpse took a critical hit and didn't get marked". Attacks aim at the corpse's token (the Revenant's
// own token is hidden), so a hit on the corpse's name has to find the Revenant inside it.
import { cwByCorpse } from "../logic/corpse.js";
test("cwByCorpse: the Revenant entry for a corpse name", () => {
  const st = { "Rexx the Pirate": { corpse: "Kessler Vane, the Chrome Butcher", box: [] } };
  assert.equal(cwByCorpse(st, "kessler vane, the chrome butcher")?.who, "Rexx the Pirate");
  assert.equal(cwByCorpse(st, "Mother Static"), null);
});
