// Bug fixes from the Dec 2 2026 session (Jake, Dec 3)
import { test } from "node:test";
import assert from "node:assert/strict";
import { pickerExtras } from "../logic/combat.js";
import { cwNewlyDead, cwBurstHere } from "../logic/corpse.js";
import { enemyNames, nextTo, flipDraft, unflippedDead } from "../logic/tokens.js";
import { rollLine } from "../shared.js";

// 1. Corpse Walk took two tries: its body picker also showed "Self" and "No target", which picked nothing useful
test("Corpse Walk body picker: bodies only, no Self and no No target", () => {
  assert.deepEqual(pickerExtras({ bodyOnly: true }, false, "Raxx Veldt"), { self: false, none: false });
  assert.deepEqual(pickerExtras({}, false, "Raxx Veldt"), { self: true, none: true }); // other pickers unchanged
  assert.deepEqual(pickerExtras({}, true, "GM"), { self: false, none: true });
});

// 2. The corpse died from a hit (auto damage, GM's window): the death burst never asked the Revenant's player
test("cwNewlyDead: true only when the corpse turns Dead", () => {
  const a = { Raxx: { corpse: "Grasping Arm 1", box: [] } }, b = { Raxx: { ...a.Raxx, dead: true } };
  assert.equal(cwNewlyDead(a, b, "Raxx"), true);
  assert.equal(cwNewlyDead(b, b, "Raxx"), false);
  assert.equal(cwNewlyDead({}, {}, "Raxx"), false);
});
test("cwBurstHere: the Revenant's player picks; the GM only when no player has that Corpse Walk on", () => {
  const pa = [{ name: "Raxx Veldt", n: "corpse walk" }];
  assert.equal(cwBurstHere({ isGM: false, me: "Raxx Veldt", who: "Raxx Veldt", partyAct: [] }), true);
  assert.equal(cwBurstHere({ isGM: false, me: "Mort", who: "Raxx Veldt", partyAct: pa }), false);
  assert.equal(cwBurstHere({ isGM: true, me: "", who: "Raxx Veldt", partyAct: pa }), false);
  assert.equal(cwBurstHere({ isGM: true, me: "", who: "Raxx Veldt", partyAct: [] }), true);
});
test("nextTo: only tokens touching the corpse count for the death burst", () => {
  const box = { min: { x: 0, y: 0 }, max: { x: 150, y: 150 } }, dpi = 150;
  assert.equal(nextTo(box, { x: 225, y: 75 }, dpi), true);   // the square beside it
  assert.equal(nextTo(box, { x: 225, y: 225 }, dpi), true);  // diagonal
  assert.equal(nextTo(box, { x: 525, y: 75 }, dpi), false);  // three squares away
});

// 6. The TARGET bar (small screens) listed every player as well as the enemies
test("enemyNames: the target bar shows enemies only", () => {
  assert.deepEqual(enemyNames(["Grasping Arm 1", "Raxx Veldt", "Mort", "Cofur Trooper 1"], ["Raxx Veldt", "Mort"]), ["Grasping Arm 1", "Cofur Trooper 1"]);
});

// 5. Some dead pogs didn't turn upside down
test("flipDraft: a token marked flipped but sitting upright flips again", () => {
  const d = { rotation: 0, metadata: { flip: { r: 0 } } }; // copied / reset token: old flag, upright
  flipDraft(d, true, "flip"); assert.equal(d.rotation, 180);
});
test("unflippedDead: tokens wearing Dead with no flip get turned", () => {
  const toks = [{ id: "a", metadata: {} }, { id: "b", metadata: { flip: { r: 0 } }, rotation: 180 }, { id: "c", metadata: {} }];
  const marks = [{ on: "a", text: "Dead ☠️" }, { on: "b", text: "Dead ☠️" }, { on: "c", text: "Wounded 🩸" }];
  assert.deepEqual(unflippedDead(toks, marks, "Dead ☠️", "flip"), ["a"]);
});

// 7. Raxx's roll card said "skill rank -1": the sheet calls it Skill Level (Con Artist: Charm +1, Skill Level -1)
test("roll card names the sheet's Skill Level", () => {
  const html = rollLine({ label: "Con Artist (Silver Tongue)", dice: [-1, -1, 0, 0], mod: -1, total: -3, at: "Charm", av: 1, sr: -1, ts: 0, who: "x" }, true);
  assert.match(html, /Con Artist \(Silver Tongue\) <small>skill level/);
});
