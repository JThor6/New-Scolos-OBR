// Jake, Dec 28: the initiative bar after F5 / a week later (pictures), the ☰ list cut off at half the screen, and speed
import { test } from "node:test"; import assert from "node:assert/strict";
import * as V from "../logic/initview.js"; import * as T from "../logic/turns.js"; import { INIT } from "../shared.js";
const tok = (name, url, visible = true) => ({ type: "IMAGE", layer: "CHARACTER", name, visible, image: { url } });
const mort = { id: "a", name: "Mort Clone", total: 2, pc: true }, hive = { id: "m", name: "Easy ×2", total: 1, mem: ["Easy 1", "Easy 2"] };
test("pictures survive a reload: a token seen before still has its picture when the map isn't there", () => {
  const seen = V.rememberArt({}, [tok("Mort Clone", "https://x/mort"), tok("Easy 1", "https://x/easy")], [mort, hive], { gm: true });
  assert.equal(V.artOf([], mort, { saved: seen }), "https://x/mort"); assert.equal(V.artOf([], hive, { saved: seen }), "https://x/easy");
  assert.equal(V.rememberArt(seen, [tok("Mort Clone", "https://x/mort")], [mort], {}), null, "nothing new: nothing to save");
});
test("the token on the map always wins over a remembered picture", () => {
  assert.equal(V.artOf([tok("Mort Clone", "https://x/new")], mort, { saved: { "mort clone": "https://x/old" } }), "https://x/new");
  assert.equal(V.rememberArt({ "mort clone": "https://x/old" }, [tok("Mort Clone", "https://x/new")], [mort], {})["mort clone"], "https://x/new");
});
test("a player's bar never remembers a hidden token's picture; the memory stays small", () => {
  assert.equal(V.rememberArt({}, [tok("Mort Clone", "https://x/m", false)], [mort], { gm: false }), null);
  const big = Object.fromEntries(Array.from({ length: 90 }, (_, i) => ["n" + i, "https://x/" + i])), s = V.rememberArt(big, [tok("Mort Clone", "https://x/m")], [mort], {});
  assert.equal(Object.keys(s).length, 80); assert.equal(s["mort clone"], "https://x/m");
});
test("a picture that failed is tried again later, not given up on until the next F5", () => {
  const r = [1, 2, 3, 9].map(V.artRetryMs); assert.ok(r.every(x => x > 0)); assert.ok(r[0] < r[1] && r[1] < r[2]); assert.equal(r[2], r[3]);
});
test("small pictures for the bar: only Google Drive pogs have a small version", () => {
  assert.equal(V.thumb("https://lh3.googleusercontent.com/d/abc-1_2"), "https://lh3.googleusercontent.com/d/abc-1_2=w96");
  assert.equal(V.thumb("https://lh3.googleusercontent.com/d/abc=w512"), "https://lh3.googleusercontent.com/d/abc=w512"); assert.equal(V.thumb("https://images.owlbear.rodeo/x"), "https://images.owlbear.rodeo/x");
});
test("the ☰ list may use the whole screen under its top edge, not half", () => { assert.equal(V.listMaxH(900), 810); assert.equal(V.listMaxH(200), 200); });
test("the bar opens once per fight, not again for every name that joins or dies", () => {
  assert.equal(T.barKey(3, false), T.barKey(12, false)); assert.notEqual(T.barKey(3, false), T.barKey(3, true)); assert.equal(T.barKey(0, false), T.barKey(0, true));
});
const st = { sid: "s", open: true, round: 1, cur: "a", sub: 0 }, md = { [INIT]: st }, nx = { ...st, cur: "m", auto: 0 }, hold = { seen: T.turnKey(st), st: nx, until: 1000 };
test("NEXT shows at once and an unrelated room update can't flick it back", () => {
  assert.equal(T.holdTurn(md, hold, 500)[INIT].cur, "m");
  assert.deepEqual(T.holdTurn({ [INIT]: { ...st, removed: ["z"] } }, hold, 500)[INIT].removed, ["z"]); // everything else in the update still counts
});
test("the hold lets go: too old, the turn really moved, the fight ended, or there is none", () => {
  assert.equal(T.holdTurn(md, hold, 1001), md); const other = { [INIT]: { ...st, cur: "q" } }; assert.equal(T.holdTurn(other, hold, 500), other);
  const over = { [INIT]: { ...st, open: false } }; assert.equal(T.holdTurn(over, hold, 500), over); assert.equal(T.holdTurn(md, null, 500), md);
});
