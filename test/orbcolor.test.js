import { test } from "node:test";
import assert from "node:assert/strict";
import { orbColor, orbSwap, toHsl } from "../logic/orbcolor.js";

const isGrey = ([r, g, b]) => r === g && g === b;
const hue = (c) => toHsl(...c)[0];

test("purple headings become crimson", () => {
  const c = orbColor(0xa9, 0x9b, 0xe0); // the lilac section headings in Jake's screenshot
  assert.ok(hue(c) > 340 || hue(c) < 10, "red hue");
});
test("navy panels become neutral, darker grey", () => {
  const c = orbColor(0x23, 0x28, 0x3b);
  assert.ok(isGrey(c)); assert.ok(c[0] < 0x28);
});
test("pale lilac text becomes silver grey", () => assert.ok(isGrey(orbColor(0xe6, 0xdc, 0xff))));
test("reds, greens, golds and greys are left alone", () => {
  for (const c of [[0xc4, 0x1e, 0x3a], [0x4c, 0xaf, 0x50], [0xff, 0xd7, 0x00], [0x88, 0x88, 0x88], [0, 0, 0], [255, 255, 255]])
    assert.deepEqual(orbColor(...c), c);
});
test("no purple or blue survives a swap", () => {
  const css = "color:#bb99ff; background:rgba(15,17,28,.9); border:1px solid #6b5aa0; outline:#aab; box-shadow:0 0 4px rgb(140,60,220)";
  const out = orbSwap(css);
  for (const m of out.matchAll(/#([0-9a-f]{6})|rgba?\((\d+),(\d+),(\d+)/g)) {
    const c = m[1] ? [0, 2, 4].map(i => parseInt(m[1].slice(i, i + 2), 16)) : [+m[2], +m[3], +m[4]];
    const [h, s] = toHsl(...c);
    assert.ok(!(h >= 195 && h <= 335 && s > 0.06), "still cool: " + m[0]);
  }
  assert.match(out, /rgba\(\d+,\d+,\d+,\.9\)/, "alpha kept");
});
test("ids that look like colours are not touched", () => assert.equal(orbSwap("#add{color:red}"), "#add{color:red}"));
