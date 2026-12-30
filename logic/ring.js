// Pog ring colors (Jake, Dec 30): right-click a pog, tap a color. The ring on a pog is part of its picture, so a new color
// is drawn over it: two circles stuck to the token. shared.js `setRing` puts them on the map.
export const RING_ITEM = "com.newscolos.pogring"; // metadata key on the circles
export const RINGS = [["red", "#ff2b3d"], ["orange", "#ff8a1a"], ["gold", "#ffd23a"], ["green", "#4dff5a"], ["cyan", "#19e6ff"],
  ["blue", "#3d6bff"], ["purple", "#a64dff"], ["pink", "#ff4fc3"], ["white", "#ffffff"]];
export const ringColor = (key) => (RINGS.find(([k]) => k === key) || [])[1] || "";
// A darker version of a color, for the band under the bright rim
export const darker = (hex, by = 0.28) => "#" + [1, 3, 5].map(i => Math.round(parseInt(hex.slice(i, i + 2), 16) * by).toString(16).padStart(2, "0")).join("");
// Our own pogs (drawPog) are square 512 pictures whose band runs from 192 to 240 out of 256. Any other token gets a thinner
// ring at its very edge, so the art stays clear.
export const isPog = (t) => t?.image?.width === 512 && t?.image?.height === 512;
// The circles for one token `d` wide: [{ tag, dia, w, color }], bottom first. Strokes are centered on their circle.
export function ringParts(t, d, key) {
  const c = ringColor(key); if (!c || !(d > 0)) return [];
  const at = (tag, mid, w, color) => ({ tag, dia: d * mid / 256, w: d * w / 512, color });
  return isPog(t) ? [at("band", 216, 54, darker(c)), at("rim", 230, 20, c)] : [at("band", 244, 24, darker(c)), at("rim", 250, 12, c)];
}
// What to do for one token: recolor the circles it has, or start over. `have` = its circles now ([{ id, tag }])
export function ringPlan(have, parts) {
  const same = parts.length && have.length === parts.length && parts.every(p => have.filter(h => h.tag === p.tag).length === 1);
  if (same) return { recolor: parts.map(p => ({ id: have.find(h => h.tag === p.tag).id, color: p.color })), del: [], add: [] };
  return { recolor: [], del: have.map(h => h.id), add: parts };
}
