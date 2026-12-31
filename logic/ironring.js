// Orb Psalm's pog ring (Jake, Dec 31: "Jeweled Iron"): hammered iron, a band of colored enamel, four cut gems. Same size and the same three
// colors as New Scolos's neon ring. g: a canvas context, S: the canvas size, st: { a, b, c } as in POG_STYLES. Draws the ring only.
const T = Math.PI * 2, hex = (x) => [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16)), lerp = (x, y, t) => x.map((v, i) => Math.round(v + (y[i] - v) * t));
// The ring's color at an angle: a at the top, then b, then c, back to a (what the neon ring's gradient does)
export function ringColor(st, ang) { const p = (((ang + Math.PI / 2) / T) % 1 + 1) % 1, [A, B, C] = [st.a, st.b, st.c].map(hex);
  return p < .33 ? lerp(A, B, p / .33) : p < .66 ? lerp(B, C, (p - .33) / .33) : lerp(C, A, (p - .66) / .34); }
const rgb = (v, m = 1, add = 0) => `rgb(${v.map(x => Math.max(0, Math.min(255, Math.round(x * m + add)))).join(",")})`;
export function drawIron(g, S, st) {
  const c = S / 2, k = S / 512;
  let seed = 7; const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; }; // the same dents every time
  const ring = (r1, r2) => { g.beginPath(); g.arc(c, c, r2 * k, 0, T); g.arc(c, c, r1 * k, 0, T, true); };
  const at = (ang, r, f) => { g.save(); g.translate(c + Math.cos(ang) * r * k, c + Math.sin(ang) * r * k); g.rotate(ang + Math.PI / 2); g.scale(k, k); f(); g.restore(); };
  const stops = (q, l) => { l.forEach(([o, v]) => q.addColorStop(o, v)); return q; };
  const metal = (r1, r2, dark) => { const s = dark ? ["#0a0a0c", "#4a4b50", "#2a2b2f", "#070708"] : ["#17181b", "#b9bcc2", "#6a6d74", "#131417"];
    ring(r1, r2); g.fillStyle = stops(g.createRadialGradient(c, c, r1 * k, c, c, r2 * k), [[0, s[0]], [.35, s[2]], [.6, s[1]], [.8, s[2]], [1, s[3]]]); g.fill();
    ring(r1, r2); g.fillStyle = stops(g.createLinearGradient(S * .12, S * .08, S * .88, S * .92), [[0, "rgba(255,255,255,.42)"], [.35, "rgba(255,255,255,0)"], [.62, "rgba(0,0,0,.18)"], [1, "rgba(0,0,0,.62)"]]); g.fill(); };
  g.save();
  // iron underneath, with hammer dents
  metal(190, 241, true); g.save(); ring(190, 241); g.clip();
  for (let i = 0; i < 260; i++) { const a = rnd() * T, r = 190 + rnd() * 51, w = 2 + rnd() * 6, lit = rnd() < .5, t = rnd() * 3; at(a, r, () => { g.fillStyle = lit ? "rgba(255,255,255,.09)" : "rgba(0,0,0,.2)"; g.beginPath(); g.ellipse(0, 0, w, w * .6, t, 0, T); g.fill(); }); }
  g.restore();
  // the enamel, with engraved diamonds
  ring(202, 229); g.fillStyle = "#050506"; g.fill();
  ring(204, 227); g.fillStyle = stops(g.createConicGradient(-Math.PI / 2, c, c), [[0, st.a], [.33, st.b], [.66, st.c], [1, st.a]]); g.fill();
  ring(204, 227); g.fillStyle = stops(g.createRadialGradient(c, c, 204 * k, c, c, 227 * k), [[0, "rgba(0,0,0,.5)"], [.4, "rgba(0,0,0,0)"], [.7, "rgba(255,255,255,.2)"], [1, "rgba(0,0,0,.45)"]]); g.fill();
  for (let i = 0; i < 48; i++) if (i % 12 !== 6) at(i / 48 * T, 215.5, () => { g.fillStyle = "rgba(0,0,0,.42)"; g.beginPath(); g.moveTo(0, -8); g.lineTo(5, 0); g.lineTo(0, 8); g.lineTo(-5, 0); g.fill(); });
  metal(190, 201); metal(230, 243);
  for (let i = 0; i < 4; i++) at(i * T / 4, 236, () => { g.fillStyle = stops(g.createRadialGradient(-2, -2, 1, 0, 0, 8), [[0, "#f2f3f5"], [1, "#33353a"]]); g.beginPath(); g.arc(0, 0, 8, 0, T); g.fill(); }); // studs
  for (let i = 0; i < 4; i++) { const ang = i * T / 4 + T / 8, v = ringColor(st, ang), w = 24; at(ang, 217, () => { // gems, all standing upright
    g.rotate(-ang - Math.PI / 2); g.scale(.86, 1.16); g.shadowColor = "rgba(0,0,0,.8)"; g.shadowBlur = 6 * k;
    g.fillStyle = stops(g.createLinearGradient(-w, -w, w, w), [[0, "#d5d7dc"], [.5, "#5d6067"], [1, "#1a1b1e"]]);
    g.beginPath(); g.moveTo(0, -w - 7); g.lineTo(w + 7, 0); g.lineTo(0, w + 7); g.lineTo(-w - 7, 0); g.closePath(); g.fill(); g.shadowBlur = 0;
    const P = [[0, -w], [w, 0], [0, w], [-w, 0]], Q = P.map(p => p.map(x => x * .45)), sh = [1, .62, .42, .85];
    for (let j = 0; j < 4; j++) { const n = (j + 1) % 4; g.fillStyle = rgb(v, sh[j]); g.beginPath(); g.moveTo(...P[j]); g.lineTo(...P[n]); g.lineTo(...Q[n]); g.lineTo(...Q[j]); g.closePath(); g.fill(); }
    g.fillStyle = rgb(v, 1, 75); g.beginPath(); Q.forEach((p, j) => j ? g.lineTo(...p) : g.moveTo(...p)); g.closePath(); g.fill();
    g.fillStyle = "rgba(255,255,255,.85)"; g.beginPath(); g.arc(-w * .22, -w * .3, w * .12, 0, T); g.fill(); }); }
  g.restore();
}
