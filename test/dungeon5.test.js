// The Dungeon Clock with five players (Jake, Jan 1 2027: "really test this dungeon thing")
import { test } from "node:test"; import assert from "node:assert/strict"; import { readFileSync } from "node:fs";
import * as D from "../logic/dungeon.js";
const S = (o) => ({ ...D.dunNew(), ...o });
test("tapping Torch while one burns doesn't burn a second one", () => { const r = D.lightUp(S({ lt: "torch", left: 1 }), "torch", { torch: 3 }); assert.match(r.err || "", /already/); });
test("a lantern put out (or swapped for a torch, or put out to sleep) keeps the oil that's left", () => {
  let s = S({ lt: "lantern", left: 3 }); const out = D.putOut(s); assert.equal(out.lt, ""); let r = D.lightUp(out, "lantern", { lantern: 1, oil: 0 }); assert.equal(r.s.left, 3); assert.equal(r.take, "");
  r = D.lightUp(s, "torch", { torch: 1 }); assert.equal(r.take, "torch"); r = D.lightUp(D.putOut(r.s), "lantern", { lantern: 1, oil: 1 }); assert.equal(r.s.left, 3); assert.equal(r.take, "");
  assert.equal(D.lightUp(D.restNight(s), "lantern", { lantern: 1 }).s.left, 3);
  s = D.hourPass(D.hourPass(D.hourPass(r.s, { oil: 0 }).s, { oil: 0 }).s, { oil: 0 }); assert.equal(s.dark, true); assert.match(D.lightUp(s.s, "lantern", { lantern: 1, oil: 0 }).err, /oil/); // used up
  assert.equal(D.lightUp(D.putOut(S({ lt: "spell", left: 1 })), "spell", {}).s.left, 2); // a spell is cast again
});
test("only what the people here carry counts", () => { const g = { a: [{ n: "Torch", qty: 1, where: "Loadout" }], gone: [{ n: "Torch", qty: 5, where: "Loadout" }] }; assert.equal(D.supplies(g, ["a"]).torch, 1); assert.equal(D.supplies(g).torch, 6); });
test("nobody eats twice in the same hour", () => { const P = ["a", "b"]; assert.deepEqual(D.whoEats(S({ h: 24 }), P), P); assert.deepEqual(D.whoEats(D.ateNow(S({ h: 24 }), ["a"]), P), ["b"]); assert.deepEqual(D.whoEats(S({}), P), []); });
test("one person's ration bag can feed the rest: from whoever has the most", () => { const g = { a: [{ n: "Rations (1 day)", qty: 1, where: "Loadout" }], b: [{ n: "Ration Bag (7 rations)", qty: 6, where: "Loadout" }], c: [] };
  assert.deepEqual(D.sharePlan(g, ["c", "d"], ["a", "b", "c", "d"]), ["b", "b"]); assert.deepEqual(D.sharePlan({ a: g.a }, ["c", "d"], ["a", "c", "d"]), ["a"]); });
test("someone who joins on day two walks in fed", () => { const s = D.joinIn(D.ateNow(S({ h: 30 }), ["a"]), ["a", "new"]); assert.equal(D.hunger(s, "new").v, 0); assert.equal(D.hunger({ ...s, h: 54 }, "new").v, -1); });
test("an old copy of the room never takes an hour back", () => { /* (on screen, from the room) */ assert.equal(D.newer({ h: 1, v: 1 }, { h: 2, v: 2 }), true); assert.equal(D.newer({ h: 3, v: 3 }, { h: 2, v: 2 }), false); assert.equal(D.newer({ h: 1 }, { h: 2 }), true); assert.equal(D.newer(null, { h: 2, v: 2 }), true); });
test("flint and steel", () => { const g = { a: [{ n: "Flint and Steel", qty: 1, where: "Loadout" }], b: [] }; assert.equal(D.hasFlint(g, ["a", "b"]), true); assert.equal(D.hasFlint(g, ["b"]), false); });
test("five players, three days in: every torch, flask and ration is accounted for", () => {
  const L = (n, qty = 1) => ({ n, qty, where: "Loadout" }), g = { a: [L("Torch"), L("Torch"), L("Torch"), L("Ration Bag (7 rations)", 7)], b: [L("Hooded Lantern"), L("Lantern Oil Flask"), L("Lantern Oil Flask"), L("Rations (1 day)")], c: [L("Rations (1 day)"), L("Rations (1 day)")], d: [], e: [L("Torch"), L("Rations (1 day)")] }, P = Object.keys(g);
  const take = (k, who) => { const id = (who ? [who] : P).find(p => D.takeOne(g[p], k)); if (!id) return false; g[id] = D.takeOne(g[id], k).items; return true; };
  let s = D.dunNew(), lit = 0, hours = 0; const go = (k) => { const r = D.lightUp(s, k, D.supplies(g, P)); assert.ok(!r.err, r.err); s = r.s; if (r.take) assert.ok(take(r.take)); };
  const walk = () => { while (s.lt) { const r = D.hourPass(s, D.supplies(g, P)); s = r.s; hours++; if (r.take) assert.ok(take(r.take)); } };
  go("torch"); walk(); go("lantern"); walk(); assert.equal(hours, 4 + 8); assert.deepEqual([D.supplies(g).torch, D.supplies(g).oil], [0, 0]);
  for (let day = 1; day <= 3; day++) { while (s.h < day * 24) s = D.hourPass(s, {}).s; assert.equal(D.need(s, "d").v, -1, "day " + day);
    const due = D.whoEats(s, P), own = due.filter(p => take("ration", p)), left = due.filter(p => !own.includes(p)), from = D.sharePlan(g, left, P); from.forEach(p => assert.ok(take("ration", p))); s = D.drankNow(D.ateNow(s, [...own, ...left.slice(0, from.length)])); }
  assert.equal(D.supplies(g).ration, 0); // 11 rations: 5 + 5 + 1
  assert.deepEqual(P.map(p => D.hunger({ ...s }, p).v).sort(), [-1, -1, -1, -1, 0].sort());
});
test("the rules button says what the clock really does", () => { const t = JSON.stringify(D.DUN_RULES); for (const x of ["1 hour", "4 hours", "2 hours", "-1", "-2", "week", "third day"]) assert.ok(t.includes(x), x); });
test("the page: several undos, a live count, and only the main panel tells the clocks window", () => { const s = readFileSync(new URL("../index.html", import.meta.url), "utf8"); assert.match(s, /id="dunRules"/); assert.match(s, /DUN\.undos/); assert.match(s, /supplies\(DUN\.gears, dunIds\(\)\)/); });
