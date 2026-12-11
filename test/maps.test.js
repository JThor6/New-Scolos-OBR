import { test } from "node:test";
import assert from "node:assert/strict";
import { sizeFromName, findGrid, guessSquares, withAcross, mapPlace, mapName, tidySquare } from "../logic/maps.js";
// Jake, Dec 9 2026: drop a map in, it works out the squares and lands at 5 ft a square in Owlbear

// a fake battle map: noisy stone texture, a few big blobs (rooms), thin dark grid lines every `px` from (ox, oy)
function fakeMap(w, h, px, ox, oy, { grid = true, seed = 7 } = {}) {
  let s = seed; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const lum = new Float64Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let v = 120 + rnd() * 50 + (((x / 37) | 0) % 2) * 10;
    if ((x - w / 3) ** 2 + (y - h / 2) ** 2 < (h / 4) ** 2) v -= 50; // a round room
    if (grid) { const gx = ((x - ox) % px + px) % px, gy = ((y - oy) % px + px) % px; if (gx < 1.5 || gy < 1.5) v -= 35; }
    lum[y * w + x] = v;
  }
  return lum;
}

test("sizeFromName: reads 30x20 style sizes from the file name", () => {
  assert.deepEqual(sizeFromName("Cave_30x20.jpg"), { across: 30, down: 20 });
  assert.deepEqual(sizeFromName("Tavern [24 x 18].png"), { across: 24, down: 18 });
  assert.deepEqual(sizeFromName("map 40X30 grid.webp"), { across: 40, down: 30 });
  assert.equal(sizeFromName("1920x1080 wallpaper.jpg"), null); // too many squares: that's a pixel size
  assert.equal(sizeFromName("Dungeon level 2.png"), null);
});
test("mapName: tidy name without extension or size tag", () => {
  assert.equal(mapName("cave_lair_30x20.jpg"), "cave lair");
  assert.equal(mapName("Tavern [24 x 18].png"), "Tavern");
  assert.equal(mapName(".png"), "Map");
});
test("findGrid: finds a 70 px grid and where its lines are", () => {
  const w = 700, h = 490, lum = fakeMap(w, h, 70, 13, 40);
  const g = findGrid(lum, w, h);
  assert.equal(g.found, true);
  assert.ok(Math.abs(g.px - 70) < 1, "px " + g.px);
  assert.ok(Math.abs(g.ox - 13) <= 2, "ox " + g.ox);
  assert.ok(Math.abs(g.oy - 40) <= 2, "oy " + g.oy);
});
test("findGrid: an odd spacing (49.5 px) and a small one (24 px)", () => {
  let g = findGrid(fakeMap(594, 396, 49.5, 0, 0), 594, 396);
  assert.ok(g.found && Math.abs(g.px - 49.5) < 1, "px " + g.px);
  g = findGrid(fakeMap(480, 360, 24, 5, 5), 480, 360);
  assert.ok(g.found && Math.abs(g.px - 24) < 1, "px " + g.px);
});
test("findGrid: no grid drawn -> not found", () => {
  const g = findGrid(fakeMap(600, 400, 70, 0, 0, { grid: false }), 600, 400);
  assert.equal(g.found, false);
});
test("guessSquares: name first, then the grid, then about 100 px a square", () => {
  assert.equal(guessSquares(2100, 1400, "keep_30x20.jpg", { found: true, px: 50 }).how, "name");
  assert.equal(guessSquares(2100, 1400, "keep_30x20.jpg", null).px, 70);
  const g = guessSquares(2100, 1400, "keep.jpg", { found: true, px: 70.4, ox: 3, oy: 4 });
  assert.equal(g.how, "grid"); assert.equal(g.px, 70); assert.equal(g.across, 30); assert.equal(g.down, 20);
  const q = guessSquares(2000, 1500, "art.jpg", { found: false });
  assert.equal(q.how, "guess"); assert.equal(q.across, 20);
});
test("tidySquare: snaps to a whole number of squares only when close", () => {
  assert.equal(tidySquare(70.4, 2100), 70);
  assert.equal(tidySquare(74, 2100), 74);
});
test("withAcross: the GM's arrows change squares across", () => {
  const r = withAcross(2100, 1400, 25);
  assert.equal(r.px, 84); assert.equal(r.across, 25); assert.equal(r.down, 16.7);
});
test("mapPlace: the map's grid line lands on an Owlbear grid corner, near the centre of the view", () => {
  const r = mapPlace(2100, 1400, 70, 13, 40, 150, { x: 1000, y: 800 });
  assert.ok(r.position.x % 150 === 0 && r.position.y % 150 === 0);
  assert.deepEqual(r.offset, { x: 13, y: 40 }); assert.equal(r.dpi, 70);
  // the map's middle ends up within one square of the view's middle
  const k = 150 / 70, midX = r.position.x + (1050 - 13) * k, midY = r.position.y + (700 - 40) * k;
  assert.ok(Math.abs(midX - 1000) <= 75 && Math.abs(midY - 800) <= 75);
});

// Jake's Tom Cartos map (Dec 10): faint white grid every 68 px at 1500 wide (140 px a square on the 3080 px map: 22 x 17
// squares) under big boulders and cliffs. The finder used to pick 340 px across and 136 px down (5x and 2x), so the map
// came in far too small and the two directions disagreed.
import { readFileSync } from "node:fs";
import { findPeriod } from "../logic/maps.js";
test("findPeriod: Tom Cartos map, the real 68 px grid wins over big-shape multiples (both directions)", () => {
  const f = JSON.parse(readFileSync(new URL("./fixture-tomcartos-grid.json", import.meta.url)));
  const px = findPeriod(Float64Array.from(f.x), 12, f.w / 3), py = findPeriod(Float64Array.from(f.y), 12, f.h / 3);
  assert.ok(Math.abs(px.p - 68.2) < 1, "across: " + px.p);
  assert.ok(Math.abs(py.p - 68.2) < 1, "down: " + py.p);
});

import { suggestSizes } from "../logic/maps.js";
test("suggestSizes: a gridless map gets standard sizes that fit in whole squares, best first", () => {
  const s = suggestSizes(3080, 2380); // Tom Cartos size: 140 px -> 22 x 17
  assert.equal(s[0].across, 22); assert.equal(s[0].down, 17);
  assert.ok(s.length >= 2 && s.length <= 3);
  const t = suggestSizes(2000, 1400); // 100 px -> 20 x 14 (and 50 px -> 40 x 28, 200 px -> 10 x 7)
  assert.ok(t.some(o => o.across === 20 && o.down === 14));
  assert.deepEqual(suggestSizes(300, 200), []); // too small for any standard size
});
test("findGrid: random blobs with no grid are not a grid (Dec 10: it read 3 squares across)", () => {
  const w = 1500, h = 1050, lum = new Float32Array(w * h).fill(100); let sd = 3; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  for (let k = 0; k < 60; k++) { const cx = rnd() * w, cy = rnd() * h, r = 10 + rnd() * 60, v = 60 + rnd() * 100;
    for (let y = Math.max(0, cy - r | 0); y < Math.min(h, cy + r); y++) for (let x = Math.max(0, cx - r | 0); x < Math.min(w, cx + r); x++) if ((x - cx) ** 2 + (y - cy) ** 2 < r * r) lum[y * w + x] = v; }
  assert.equal(findGrid(lum, w, h).found, false);
});
