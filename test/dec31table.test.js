// From the Arc 2 finale's feedback (Dec 31)
import { test } from "node:test"; import assert from "node:assert/strict";
import { glowPicks } from "../logic/glow.js"; import { msgCardH, msgBelow } from "../logic/msgsize.js"; import { pnApply, pnMerge } from "../logic/pnsync.js";
const t = (id, name, x) => ({ id, name, position: { x, y: 0 } });
const T = [t("me", "Mort", 0), t("1", "Casino Staff", 900), t("2", "Casino Staff", 100), t("3", "Casino Staff", 500), t("4", "Riot Robot 1", 50), t("5", "Riot Robot 2", 60)];
const ids = (l) => l.map(x => x.id);
test("one pick lights one pog: the nearest of that name, or the one selected on the map", () => {
  assert.deepEqual(ids(glowPicks(T, ["Casino Staff"], { me: "Mort" })), ["2"]);
  assert.deepEqual(ids(glowPicks(T, ["Casino Staff"], { me: "Mort", sel: ["1"] })), ["1"]);
  assert.deepEqual(ids(glowPicks(T, ["Riot Robot 1", "Riot Robot 2"], { me: "Mort" })), ["4", "5"]);
  assert.equal(glowPicks(T, ["Casino Staff"]).length, 1); assert.deepEqual(glowPicks(T, ["Nobody"]), []);
});
test("a message card grows to its text, up to the screen, and never shrinks", () => {
  assert.equal(msgCardH(132, 90, 900), 132); assert.equal(msgCardH(132, 310.2, 900), 311); assert.equal(msgCardH(132, 2000, 900), 802);
  assert.equal(msgBelow(0, 900), 74); assert.equal(msgBelow(132, 900), 214); assert.equal(msgBelow(800, 900), 660);
});
test("player notes: shown at once, swapped for the saved one, taken back if it didn't save", () => {
  const n = { id: "tmp1", title: "A", text: "x", pend: 1000 }, l = pnApply([{ id: "old" }], { op: "add", note: n });
  assert.deepEqual(ids(l), ["tmp1", "old"]); assert.deepEqual(ids(pnApply(l, { op: "saved", tmp: "tmp1", id: "g1" })), ["g1", "old"]);
  assert.deepEqual(ids(pnApply(l, { op: "drop", id: "tmp1" })), ["old"]);
  assert.equal(pnApply([{ id: "g1", text: "x" }], { op: "edit", id: "g1", title: "B", text: "y" })[0].text, "y");
  assert.deepEqual(ids(pnMerge([{ id: "old" }], l, 2000)), ["tmp1", "old"]); // Google hasn't got it yet
  assert.deepEqual(ids(pnMerge([{ id: "g1", title: "A", text: "x" }], l, 2000)), ["g1"]);
  assert.deepEqual(ids(pnMerge([{ id: "old" }], l, 200e3)), ["old"]);
});
