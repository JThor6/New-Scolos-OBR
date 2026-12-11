// GM MAPS (Jake, Dec 9 2026): drop a battle map in, find its grid, and work out how big it goes on the table so
// one square on the map is one 5 ft square in Owlbear. Pure math: the page reads the picture's pixels and calls these.

// "Cave_30x20.jpg", "Tavern [24 x 18].png", "map 40X30 grid.webp" -> { across: 30, down: 20 }
export function sizeFromName(name) {
  const m = String(name || "").match(/(?:^|[^0-9])(\d{1,3})\s*[xX×]\s*(\d{1,3})(?![0-9])/);
  if (!m) return null;
  const across = +m[1], down = +m[2];
  return across >= 2 && down >= 2 && across <= 300 && down <= 300 ? { across, down } : null;
}

// how strongly the picture changes between neighbouring pixels, summed down each column (axis "x") or along each
// row (axis "y"). Grid lines show up as regularly spaced peaks. lum: luminance 0-255, w * h, row by row.
export function edgeProfile(lum, w, h, axis) {
  const n = axis === "x" ? w : h, out = new Float64Array(n);
  if (axis === "x") { for (let y = 0; y < h; y++) { const r = y * w; for (let x = 1; x < w; x++) out[x] += Math.abs(lum[r + x] - lum[r + x - 1]); } }
  else { for (let y = 1; y < h; y++) { const r = y * w, p = r - w; for (let x = 0; x < w; x++) out[y] += Math.abs(lum[r + x] - lum[p + x]); } }
  return out;
}

// Best repeating spacing in one profile: for each spacing p (half-pixel steps) and each starting point, how much of
// the profile sits on the "teeth" of a comb with that spacing, against what an even spread would put there.
// Every multiple of the real spacing scores about as well, so the smallest spacing close to the best one wins.
// Returns { p, phase, score } or null. score ~1 = nothing; a clear grid scores 2.5 and up.
export function findPeriod(prof, minP = 12, maxP) {
  const n = prof.length; maxP = Math.min(maxP || n / 3, n / 3);
  // take away the slow changes (lighting, big shapes) so only sharp repeating lines are left
  const k = 6, hp = new Float64Array(n);
  let acc = 0; const pre = new Float64Array(n + 1);
  for (let i = 0; i < n; i++) { acc += prof[i]; pre[i + 1] = acc; }
  for (let i = 0; i < n; i++) { const a = Math.max(0, i - k), b = Math.min(n, i + k + 1); hp[i] = Math.max(0, prof[i] - (pre[b] - pre[a]) / (b - a)); }
  let mean = 0; for (let i = 0; i < n; i++) mean += hp[i]; mean /= n;
  if (!(mean > 0)) return null;
  const res = [];
  for (let p = minP; p <= maxP; p += 0.5) {
    let best = 0, bph = 0;
    for (let ph = 0; ph < p; ph++) {
      let s = 0, c = 0;
      for (let x = ph; x < n; x += p) { const i = Math.round(x); if (i >= n) break; s += Math.max(hp[i], i > 0 ? hp[i - 1] : 0, i + 1 < n ? hp[i + 1] : 0); c++; }
      if (c >= 3) { const v = s / c; if (v > best) { best = v; bph = ph; } }
    }
    res.push({ p, phase: bph, score: best / (mean * 3) }); // a 3-pixel window: an even spread scores 1
  }
  if (!res.length) return null;
  // Dec 10 (Jake's Tom Cartos map): a big spacing has only a few teeth, so a few boulder and cliff edges can score it
  // higher than a faint real grid. The real grid is a SHARP peak (spacings a little either side score far lower) whose
  // double scores about as well (a half-square's double would score much better). Take the smallest spacing like that.
  const sharp = (r) => { const near = res.filter(o => o.p >= r.p * 0.8 && o.p <= r.p * 1.2 && Math.abs(o.p - r.p) > 1.5).map(o => o.score).sort((a, b) => a - b);
    return near.length ? r.score / Math.max(1e-9, near[Math.floor(near.length / 2)]) : 0; };
  // and on the real spacing most teeth land on a line; on a third of it only every third tooth does
  // (Jake's map: the real 68 px lands on a line 96-100% of the time; half of it ~60%, a third ~40%)
  const hp2 = [...hp].sort((a, b) => a - b), bar = hp2[Math.floor(n * 0.9)]; // the top 10% of edges count as a line
  const hits = (r) => { let h = 0, c = 0; for (let x = r.phase; x < n; x += r.p) { const i = Math.round(x); if (i >= n) break; if (Math.max(hp[i], hp[i - 1] || 0, hp[i + 1] || 0) >= bar) h++; c++; } return c ? h / c : 0; };
  const real = res.find(r => r.score >= 2.2 && sharp(r) >= 1.6 && hits(r) >= 0.8);
  // Dec 10: nothing like that = no grid (the old "best score wins" fallback read random blobs as a 3-square grid)
  if (!real) return null;
  const fine = refineP(hp, real.p); return { ...real, p: fine, phase: linePhase(hp, fine, real.phase * fine / real.p) };
}

// The half-pixel search is close but not exact, and over a big map a small error drifts the lines apart. Try spacings
// a little either side and keep the one whose lines stack up sharpest when folded onto one square.
function refineP(hp, p0) {
  const n = hp.length; let best = p0, bestV = -1;
  for (let p = p0 - 0.6; p <= p0 + 0.6001; p += 0.02) {
    const bins = Math.round(p), fold = new Float64Array(bins);
    for (let i = 0; i < n; i++) fold[Math.floor(((i % p) / p) * bins) % bins] += hp[i];
    let v = 0; for (let b = 0; b < bins; b++) v = Math.max(v, fold[b] + fold[(b + 1) % bins] + fold[(b + 2) % bins]);
    if (v > bestV) { bestV = v; best = p; }
  }
  return Math.round(best * 100) / 100;
}

// Exactly where the lines sit: fold the profile onto one square and take the middle of the peak near the comb's
// starting point (a drawn line has an edge on each side; the middle of the two is the line itself)
function linePhase(hp, p, near) {
  const n = hp.length, bins = Math.max(4, Math.round(p * 2)), fold = new Float64Array(bins);
  for (let i = 0; i < n; i++) fold[Math.floor(((i % p) / p) * bins) % bins] += hp[i];
  const at = (ph) => Math.floor(((ph % p) / p) * bins) % bins, c = at(near), span = Math.max(2, Math.round(bins * 0.06));
  let sw = 0, sx = 0;
  for (let d = -span; d <= span; d++) { const b = (c + d + bins) % bins; sw += fold[b]; sx += fold[b] * d; }
  const ph = (c + 0.5 + (sw ? sx / sw : 0)) / bins * p;
  return ((ph % p) + p) % p;
}

// The grid of a whole picture: both directions, checked against each other. Returns
// { px: pixels per square, ox, oy: where a grid line crosses (in picture pixels), score, found: true/false }
export function findGrid(lum, w, h) {
  const fx = findPeriod(edgeProfile(lum, w, h, "x"), 12, w / 3), fy = findPeriod(edgeProfile(lum, w, h, "y"), 12, h / 3);
  const ok = (f) => f && f.score >= 2.2;
  let px = null, score = 0;
  if (ok(fx) && ok(fy) && Math.abs(fx.p - fy.p) / Math.max(fx.p, fy.p) < 0.04) { px = (fx.p + fy.p) / 2; score = Math.min(fx.score, fy.score); }
  else if (ok(fx) && ok(fy)) { const b = fx.score >= fy.score ? fx : fy; px = b.p; score = b.score * 0.7; } // they disagree: weaker
  else if (ok(fx) || ok(fy)) { const b = ok(fx) ? fx : fy; px = b.p; score = b.score * 0.6; }
  if (!px || w / px < 6 || h / px < 4) return { px: null, ox: 0, oy: 0, score: 0, found: false }; // a battle map is at least 6 squares across
  return { px, ox: fx ? fx.phase % px : 0, oy: fy ? fy.phase % px : 0, score, found: score >= 2.2 };
}

// Pixels per square, tidied: maps are almost always a whole number of squares across, so snap to that when close.
export function tidySquare(px, w) {
  if (!(px > 0)) return null;
  const n = w / px, across = Math.max(1, Math.round(n));
  return Math.abs(n - across) < 0.25 ? w / across : px; // within a quarter square of a whole number
}

// The first guess shown to the GM: a size in the file name wins, then a grid found in the picture, then a plain guess
// (about 100 pixels a square, which most battle map makers use) that he corrects with the arrows.
export function guessSquares(w, h, name, grid) {
  const fromName = sizeFromName(name);
  if (fromName) return { px: w / fromName.across, ox: 0, oy: 0, how: "name", across: fromName.across, down: Math.round(h / (w / fromName.across) * 10) / 10 };
  if (grid && grid.found) { const px = tidySquare(grid.px, w); return { px, ox: grid.ox, oy: grid.oy, how: "grid", across: Math.round(w / px * 10) / 10, down: Math.round(h / px * 10) / 10 }; }
  const sug = suggestSizes(w, h); // Dec 10: a standard size that fits in whole squares, when there is one
  if (sug.length) return { px: sug[0].px, ox: 0, oy: 0, how: "guess", across: sug[0].across, down: sug[0].down };
  const across = Math.max(1, Math.round(w / 100)), px = w / across;
  return { px, ox: 0, oy: 0, how: "guess", across, down: Math.round(h / px * 10) / 10 };
}

// The GM changes "squares across" by hand: new pixels per square, keeping the grid's starting line if there was one
export function withAcross(w, h, across, ox = 0, oy = 0) {
  across = Math.max(1, Math.min(300, Math.round(across * 2) / 2));
  const px = w / across;
  return { px, ox: ox % px, oy: oy % px, across, down: Math.round(h / px * 10) / 10 };
}

// Where the map goes in the scene. sceneDpi: Owlbear's pixels per grid square. center: the middle of the GM's view.
// The map's grid line at (ox, oy) lands exactly on an Owlbear grid corner, so both grids line up, with the map
// centred on the view as near as that allows. Returns the item's position and its grid offset (picture pixels).
export function mapPlace(w, h, px, ox, oy, sceneDpi, center) {
  const k = sceneDpi / px; // scene units per picture pixel
  const want = { x: center.x + (ox - w / 2) * k, y: center.y + (oy - h / 2) * k }; // where (ox, oy) would sit if centred
  const pos = { x: Math.round(want.x / sceneDpi) * sceneDpi + 0, y: Math.round(want.y / sceneDpi) * sceneDpi + 0 }; // + 0: no -0
  return { position: pos, offset: { x: ox, y: oy }, dpi: px };
}

// File name -> map name: no extension, no size tag, tidy spaces. "cave_lair_30x20.jpg" -> "cave lair"
export function mapName(file) {
  let s = String(file || "").replace(/\.[a-z0-9]{2,5}$/i, "").replace(/[_]+/g, " ");
  s = s.replace(/[\[(]?\b\d{1,3}\s*[xX×]\s*\d{1,3}\b[\])]?/g, " ").replace(/\s+/g, " ").trim();
  return (s || "Map").slice(0, 60);
}

// No grid on the map (Jake, Dec 10: "it does a suggestion"): battle map makers draw at a few standard sizes per square.
// Suggest the ones where the picture is a whole number of squares both ways (or close), with a sensible map size
// (8 to 60 squares across), best fit first. Up to 3: [{ px, across, down }].
export const STD_PX = [50, 64, 70, 72, 75, 96, 100, 120, 128, 140, 150, 160, 180, 200, 256, 280, 300, 400];
export function suggestSizes(w, h, max = 3) {
  const out = [];
  for (const px of STD_PX) {
    const a = w / px, d = h / px; if (a < 8 || a > 60) continue;
    const off = Math.abs(a - Math.round(a)) + Math.abs(d - Math.round(d)); // 0 = both whole
    if (off > 0.2) continue;
    out.push({ px: w / Math.round(a), across: Math.round(a), down: Math.round(d * 10) / 10, off });
  }
  // whole fits first; among equal fits, about 20-35 squares across (a typical encounter map) first
  out.sort((x, y) => (x.off - y.off) || (Math.abs(x.across - 26) - Math.abs(y.across - 26)));
  const seen = new Set(); return out.filter(o => !seen.has(o.across) && seen.add(o.across)).slice(0, max).map(({ off, ...o }) => o);
}
