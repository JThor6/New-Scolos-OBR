import { test } from "node:test"; import assert from "node:assert/strict";
import { RINGS, ringColor, darker, ringParts, ringPlan } from "../logic/ring.js";
const pog = { image: { width: 512, height: 512 } }, art = { image: { width: 800, height: 800 } };
test("a pog's new ring covers its printed band and leaves the face alone", () => {
  const [band, rim] = ringParts(pog, 512, "red"), edge = (p) => [p.dia / 2 - p.w / 2, p.dia / 2 + p.w / 2];
  const [a, b] = edge(band); assert.ok(a <= 192 && a >= 186); assert.ok(b >= 240 && b <= 246);
  assert.ok(edge(rim)[0] > a && edge(rim)[1] <= 246); assert.equal(rim.color, "#ff2b3d");
});
test("other art gets a thinner ring at the edge", () => { const [band] = ringParts(art, 512, "cyan"); assert.ok(band.dia / 2 - band.w / 2 > 225); });
test("no color, or one that isn't on the list, means no ring", () => { assert.deepEqual(ringParts(pog, 150, ""), []); assert.deepEqual(ringParts(pog, 150, "nope"), []); });
test("changing color recolors the circles in place", () => {
  const p = ringPlan([{ id: "1", tag: "band" }, { id: "2", tag: "rim" }], ringParts(pog, 150, "gold"));
  assert.deepEqual(p, { recolor: [{ id: "1", color: darker("#ffd23a") }, { id: "2", color: "#ffd23a" }], del: [], add: [] });
});
test("first ring, taking it off, and cleaning up doubles", () => {
  const parts = ringParts(pog, 150, "gold");
  assert.equal(ringPlan([], parts).add.length, 2);
  assert.deepEqual(ringPlan([{ id: "1", tag: "band" }, { id: "2", tag: "rim" }], []), { recolor: [], del: ["1", "2"], add: [] });
  const d = ringPlan([{ id: "1", tag: "band" }, { id: "2", tag: "rim" }, { id: "3", tag: "rim" }], parts); assert.equal(d.del.length, 3); assert.equal(d.add.length, 2);
});
test("colors are all different and readable", () => { assert.equal(new Set(RINGS.map(r => r[1])).size, RINGS.length); assert.ok(RINGS.every(([k]) => /^#[0-9a-f]{6}$/.test(ringColor(k)))); assert.equal(darker("#ffffff", 0.5), "#808080"); });
