import { test } from "node:test";
import assert from "node:assert/strict";
import { ftApart, withinFt, untilNextTurn } from "../logic/area.js";

test("within 10 ft on 5 ft squares (edge to edge)", () => {
  assert.equal(ftApart(1), 5);                 // side by side
  assert.ok(withinFt(2, 10));                  // one square between
  assert.ok(!withinFt(3, 10));                 // two squares between
  assert.ok(withinFt(3, 10, 3, 1));            // a big (3-square) Subject Zero reaches further from its centre
  assert.ok(withinFt(1.4, 10));                // diagonal-ish distances still count
});
test("Bullet Stop's ally bonus lasts until the Subject Zero's next turn", () => {
  const at = { sid: "f1", r: 2 }, st = (round, open = true, sid = "f1") => ({ open, round, sid });
  assert.ok(untilNextTurn(at, st(2), "Raxx", "Null"));      // same round
  assert.ok(untilNextTurn(at, st(3), "Raxx", "Null"));      // next round, before Null's turn
  assert.ok(!untilNextTurn(at, st(3), "Null", "Null"));     // Null's next turn: over
  assert.ok(!untilNextTurn(at, st(4), "Raxx", "Null"));     // well past
  assert.ok(!untilNextTurn(at, st(2, false), "", "Null"));  // the fight ended
  assert.ok(!untilNextTurn(at, st(2, true, "f2"), "", "Null")); // another fight
  assert.ok(untilNextTurn({ r: 1 }, st(1, false), "", "Null")); // used out of combat
});
