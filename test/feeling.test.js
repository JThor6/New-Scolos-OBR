import { test } from "node:test";
import assert from "node:assert/strict";
import { feelMod, feelLabel, parseFeel, feelResult, roomPick, feelBanner } from "../logic/feeling.js";
import { sdResult } from "../shared.js";

// Jake, Dec 9: Plant a Feeling is an opposed roll (Insight vs Intellect). Fits the moment +1, fights it -2. No damage.
test("fit modifiers: +1 fits, 0 neither, -2 fights; a push adds nothing (its -2 is on the button)", () => {
  assert.equal(feelMod("fits"), 1); assert.equal(feelMod("none"), 0); assert.equal(feelMod("fights"), -2);
  assert.equal(feelMod("fits", true), 0);
});
test("labels fit in 60 characters and read back", () => {
  for (const f of ["Trust", "Doubt", "Fear"]) for (const fit of ["fits", "none", "fights"]) {
    const l = feelLabel(f, fit) + " untrained"; assert.ok(l.length <= 60, l);
    assert.deepEqual(parseFeel(l), { feel: f, room: false }); }
  assert.deepEqual(parseFeel(feelLabel("Fear", "", true)), { feel: "Fear", room: true });
  assert.equal(parseFeel("⚡ Mind Touch · Plant a feeling (Insight)"), null);
  assert.equal(parseFeel("Insight"), null);
  assert.match(feelBanner("Doubt", "fights"), /fights the moment -2/);
});
test("the card for a feeling never shows damage or wounds", () => {
  const base = { att: "Mort", def: "Hive Captain", fl: "Fear", ar: { d: [0, 0, 1, 0], m: 1 }, dr: { d: [0, 0, 0, 0], m: 1 } };
  const win = sdResult({ ...base, at: 2, dt: 1, delta: 1 });
  assert.equal(win.hit, true); assert.equal(win.w, 0); assert.equal(win.dmg, null); assert.match(win.headline, /fear takes hold/i);
  const lose = sdResult({ ...base, at: 0, dt: 1, delta: -1 });
  assert.equal(lose.hit, false); assert.equal(lose.headline, "Resisted");
  const room = sdResult({ ...base, flr: 1, at: 1, dt: 1, delta: 0 }); // tie goes to the roller
  assert.equal(room.hit, true); assert.match(room.headline, /room feels fear/i);
  assert.equal(feelResult({ flr: 1, def: "X", fl: "Trust" }, false).headline, "No one feels it");
});
test("push: highest Intellect suggested, every tie marked, unknown last", () => {
  const r = roomPick([{ n: "Grunt", i: 0 }, { n: "Boss", i: 2 }, { n: "Odd", i: "" }, { n: "Brain", i: "2" }, { n: "boss", i: 5 }]);
  assert.deepEqual(r.map(x => x.n), ["Boss", "Brain", "Grunt", "Odd"]);
  assert.deepEqual(r.filter(x => x.top).map(x => x.n), ["Boss", "Brain"]);
  assert.equal(roomPick([]).length, 0);
});
