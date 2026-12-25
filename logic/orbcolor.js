// ORB PSALM COLOURS (Jake, Dec 13 2026): no purples, no browns. Stark like Symphony of the Night:
// near-black and charcoal greys, silver-white text, crimson for headings, borders and accents.
// Every purple / blue / magenta in the New Scolos look is turned into one of those by rule, so colours added later
// never slip through. The shops' neon green too. Reds, other greens, golds and plain greys are left alone (pluses, minuses, wounds keep their meaning).

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

export function toHsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  if (!d) return [0, 0, l];
  const s = d / (1 - Math.abs(2 * l - 1));
  let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h *= 60; if (h < 0) h += 360;
  return [h, s, l];
}
export function fromHsl(h, s, l) {
  const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = l - c / 2;
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return [r, g, b].map(v => Math.round((v + m) * 255));
}

// one colour -> its Orb Psalm colour
export function orbColor(r, g, b) {
  const [h, s, l] = toHsl(r, g, b);
  const cool = (h >= 195 && h <= 335 || h >= 62 && h <= 95) && s > 0.06; // 62-95: the shops' neon green (Dec 24)
  if (!cool) return [r, g, b];
  if (l <= 0.35) { const v = Math.round(l * 0.6 * 255); return [v, v, v]; }        // panels, backgrounds: near-black charcoal
  if (s >= 0.35 && l < 0.8) return fromHsl(352, 0.55, clamp(l * 0.75, 0.28, 0.4));   // headings, borders, accents: blood red
  const v = Math.round(l * 255); return [v, v, v];                                   // pale lilac text, blue-greys: silver / grey
}

const hex2 = (n) => n.toString(16).padStart(2, "0");
// swap every colour in a piece of CSS / style text
export function orbSwap(s) {
  if (!s) return s;
  s = s.replace(/#([0-9a-fA-F]{6})\b/g, (m, x) => {
    const [r, g, b] = orbColor(parseInt(x.slice(0, 2), 16), parseInt(x.slice(2, 4), 16), parseInt(x.slice(4, 6), 16));
    return "#" + hex2(r) + hex2(g) + hex2(b);
  });
  s = s.replace(/#([0-9a-fA-F]{3})(?=[;)\s,"'!])/g, (m, x) => {
    const [r, g, b] = orbColor(...[...x].map(c => parseInt(c + c, 16)));
    return "#" + hex2(r) + hex2(g) + hex2(b);
  });
  s = s.replace(/rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})/g, (m, a, b2, c) => {
    const [r, g, b] = orbColor(+a, +b2, +c);
    return m.slice(0, m.indexOf("(") + 1) + r + "," + g + "," + b;
  });
  return s;
}
