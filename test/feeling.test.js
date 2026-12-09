import { test } from "node:test";
import assert from "node:assert/strict";
import { feelMod, feelLabel, parseFeel, feelResult, roomPick, feelBanner, cleanFeel } from "../logic/feeling.js";
import { sdResult } from "../shared.js";

// Jake, Dec 9: Plant a Feeling is an opposed roll (Insight vs Intellect). The player types the feeling.
// Fits the moment +1, against the moment -2. A push is a flat -2. No damage.
test("two choices: fits +1, against -2; a push is -2 with no fit", () => {
  assert.equal(feelMod("fits"), 1); assert.equal(feelMod("against"), -2);
  assert.equal(feelMod("fits", true), -2); assert.equal(feelMod("against", true), -2);
});
test("what the player types is cleaned up: one line, no ·, short, capital first", () => {
  assert.equal(cleanFeel("  hunger "), "Hunger");
  assert.equal(cleanFeel("love · for me"), "Love for me");
  assert.equal(cleanFeel("an overwhelming sense of dread and doom"), "An overwhelming se");
  assert.equal(cleanFeel("   "), "");
});
test("labels fit in 60 characters and read back, any typed feeling", () => {
  for (const f of ["Trust", "Hunger", cleanFeel("an overwhelming sense of dread"), "Love for me"]) for (const fit of ["fits", "against"]) {
    const l = feelLabel(f, fit) + " untrained"; assert.ok(l.length <= 60, l);
    assert.deepEqual(parseFeel(l), { feel: f, room: false }); }
  assert.deepEqual(parseFeel(feelLabel("Panic", "", true)), { feel: "Panic", room: true });
  assert.equal(parseFeel("⚡ Mind Touch · Plant a feeling (Insight)"), null);
  assert.equal(parseFeel("Insight"), null);
  assert.match(feelBanner("Doubt", "against"), /against the moment -2/);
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
