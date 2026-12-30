import { test } from "node:test"; import assert from "node:assert/strict"; import { readFileSync } from "node:fs";
import { RINGS, isRing, ringSpot, ringPlan } from "../logic/pogring.js";
const pog = (o = {}) => ({ image: { width: 512, height: 512 }, grid: { dpi: 512, offset: { x: 256, y: 256 } }, position: { x: 300, y: 450 }, scale: { x: 1, y: 1 }, rotation: 0, ...o });
test("every color has its ring picture, 512 square, see-through", () => {
  for (const [k] of RINGS) { const b = readFileSync(new URL(`../rings/${k}.png`, import.meta.url)); assert.equal(b.readUInt32BE(16), 512); assert.equal(b.readUInt32BE(20), 512); assert.equal(b[25], 6); }
});
test("the ring lands exactly on a pog, at any size and turned", () => {
  assert.deepEqual(ringSpot(pog(), 150), { size: 150, x: 300, y: 450 });
  assert.deepEqual(ringSpot(pog({ scale: { x: 2, y: 2 }, rotation: 45 }), 150), { size: 300, x: 300, y: 450 });
});
test("a token held by its corner still gets a centered ring", () => {
  const s = ringSpot(pog({ grid: { dpi: 512, offset: { x: 0, y: 0 } } }), 150); assert.deepEqual([s.x, s.y], [375, 525]);
});
test("other art wears the ring as a frame around it", () => { assert.ok(ringSpot(pog({ image: { width: 800, height: 800 }, grid: { dpi: 800, offset: { x: 400, y: 400 } } }), 150).size > 150); });
test("first ring, recolor in place, taking it off, and clearing the old plain circles", () => {
  assert.deepEqual(ringPlan([], "party"), { swap: null, del: [], add: true });
  assert.deepEqual(ringPlan([{ id: "1", tag: "ring" }], "red"), { swap: "1", del: [], add: false });
  assert.deepEqual(ringPlan([{ id: "1", tag: "ring" }], ""), { swap: null, del: ["1"], add: false });
  assert.deepEqual(ringPlan([{ id: "1", tag: "band" }, { id: "2", tag: "rim" }], "party"), { swap: null, del: ["1", "2"], add: true });
});
test("a color that isn't on the list means no ring", () => { assert.equal(isRing("nope"), false); assert.equal(ringPlan([], "nope").add, false); });
test("the party and enemy rings keep drawPog's colors", () => {
  const src = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  for (const [k, s] of [["party", "neon"], ["red", "enemy"], ["gold", "amber"], ["green", "acid"]]) {
    const m = src.match(new RegExp(`${s}: +\\{[^}]*a: "(#\\w+)", b: "(#\\w+)", c: "(#\\w+)"`)); assert.deepEqual(RINGS.find(r => r[0] === k).slice(2), m.slice(1, 4)); }
});
