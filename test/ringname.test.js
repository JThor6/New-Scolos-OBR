// Jake, Dec 31 (screenshot): the ring covered the top half of "Bandit 1". A ring picture is drawn over its token, name label and all.
import { test } from "node:test"; import assert from "node:assert/strict"; import { nameSync, ringWear } from "../logic/ringname.js";
const K = "com.newscolos.pogring", text = (s) => ({ plainText: s, type: "PLAIN", style: { fontSize: 24, padding: 8 } });
const T = (o = {}) => ({ id: "t", type: "IMAGE", layer: "CHARACTER", name: "Bandit 1", image: { width: 512, height: 512 }, grid: { dpi: 512, offset: { x: 256, y: 256 } }, scale: { x: 2, y: 2 }, position: { x: 9, y: 8 }, text: text("Bandit 1"), ...o });
const R = (o = {}) => ({ id: "r", type: "IMAGE", layer: "ATTACHMENT", attachedTo: "t", image: { width: 512, height: 512 }, grid: { dpi: 256, offset: { x: 256, y: 256 } }, scale: { x: 1, y: 1 }, text: text(""), metadata: { [K]: { tag: "ring", key: "red" } }, ...o });
test("a ring without the name on it gets it, fitted exactly like its token", () => {
  const t = T(), r = R(); assert.deepEqual(nameSync([t, r]).map(x => [x.id, x.token.id]), [["r", "t"]]);
  ringWear(r, t); assert.deepEqual([r.text, r.grid, r.scale, r.position], [t.text, t.grid, t.scale, t.position]); assert.notEqual(r.text, t.text); assert.deepEqual(nameSync([t, r]), []);
});
test("a renamed token renames its ring; the order Owlbear keeps things in doesn't matter", () => {
  const r = ringWear(R(), T()); assert.equal(nameSync([T({ text: text("Boss") }), r]).length, 1);
  r.text = { style: { padding: 8, fontSize: 24 }, type: "PLAIN", plainText: "Bandit 1" }; assert.deepEqual(nameSync([T(), r]), []);
});
test("art that isn't one of our pogs keeps its frame as it is (the ring is bigger than the art, so the name would land elsewhere)", () => {
  const t = T({ image: { width: 800, height: 800 } }), r = R(); assert.deepEqual(nameSync([t, r]), []); assert.equal(ringWear(r, t).text.plainText, "");
});
