// Pog ring colors (Jake, Dec 30): right-click a pog, tap a color. It must be the SAME ring every pog has (arcs, notches, ticks,
// glow), only recolored: a plain circle looked wrong. The ring is part of a pog's picture, so a see-through picture of the ring
// alone (rings/<key>.png, made by drawPog's code: test/make-rings.mjs) sits over it. shared.js `setRing` puts it on the map.
export const RING_ITEM = "com.newscolos.pogring"; // metadata key on the ring picture
// key, name, then drawPog's three colors (the first four are POG_STYLES in index.html: the party's, enemy, amber, acid)
export const RINGS = [["party", "Party", "#19e6ff", "#ff2bd6", "#7a5cff"], ["red", "Red", "#ff2b3d", "#ff8a1a", "#d4002f"], ["gold", "Gold", "#ffd23a", "#ff7a1a", "#ffb000"],
  ["green", "Green", "#7dff3a", "#00e5c7", "#d6ff3a"], ["blue", "Blue", "#2f7bff", "#19c8ff", "#3d4dff"], ["purple", "Purple", "#a64dff", "#d07aff", "#6a3dff"],
  ["pink", "Pink", "#ff4fc3", "#ff9ad8", "#d41f9a"], ["orange", "Orange", "#ff8a1a", "#ffb84d", "#ff5a1a"], ["white", "White", "#ffffff", "#b8c8e0", "#e8f0ff"]];
export const isRing = (key) => RINGS.some(([k]) => k === key);
// Our own pogs are square 512 pictures: the ring lands exactly on the printed one. Any other token wears it as a frame, a bit bigger than its art.
export const isPog = (t) => t?.image?.width === 512 && t?.image?.height === 512;
// Where the ring goes for a token, worked out from the token itself (Owlbear's bounds grow when a token is turned): { size, x, y } on the map
export function ringSpot(t, sceneDpi) {
  const k = sceneDpi / (t.grid?.dpi || sceneDpi), im = t.image || {}, off = t.grid?.offset || { x: 0, y: 0 }, sx = t.scale?.x ?? 1, sy = t.scale?.y ?? 1;
  const dx = (im.width / 2 - off.x) * k * sx, dy = (im.height / 2 - off.y) * k * sy, a = (t.rotation || 0) * Math.PI / 180;
  const side = Math.max(im.width * Math.abs(sx), im.height * Math.abs(sy)) * k;
  return { size: side * (isPog(t) ? 1 : 1.14), x: t.position.x + dx * Math.cos(a) - dy * Math.sin(a), y: t.position.y + dx * Math.sin(a) + dy * Math.cos(a) };
}
// What to do for one token. `have` = what's on it now ([{ id, tag }]); one ring picture gets recolored, anything else is replaced
export function ringPlan(have, key) {
  const on = isRing(key);
  if (on && have.length === 1 && have[0].tag === "ring") return { swap: have[0].id, del: [], add: false };
  return { swap: null, del: have.map(h => h.id), add: on };
}
