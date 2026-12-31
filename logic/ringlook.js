// Every ring follows the room's game (Jake, Dec 31): jeweled iron in Orb Psalm, neon in New Scolos, and back again on a flip.
// A pog's ring is printed into its picture, so a pog made in the other game wears a ring picture on top, in the color it was printed
// with. Those are marked `auto`: the look only. They never count as a ring somebody picked (friend / foe rules, hostile.js).
// The GM's background page does the work (ringSync tells it what); shared.js setRing puts on the rings people pick.
import { RING_ITEM, RINGS } from "./pogring.js";
const VIOLET = ["violet", "Violet", "#b388ff", "#ff4fa3", "#6a5cff"]; // a color of CREATE A TOKEN that isn't in the right-click menu
export const PRINTED = [...RINGS, VIOLET]; // every color a pog can be printed with
export const RING_GAMES = ["scolos", "orb"];
export const ringFile = (key, game) => `rings/${game === "orb" ? "orb-" : ""}${key}.png`;
const file = (u) => String(u || "").split("?")[0].split("/").slice(-2).join("/");
// Which ring is printed on this picture? px and every ref.px: the same small square, RGBA. A ref is a ring picture; only its solid
// pixels are compared. Nothing close: not one of our pogs (null).
export function matchRing(px, refs, max = 26) {
  let best = null, low = max;
  for (const r of refs) { let sum = 0, n = 0;
    for (let i = 0; i < r.px.length; i += 4) if (r.px[i + 3] > 250) { n++; sum += Math.abs(px[i] - r.px[i]) + Math.abs(px[i + 1] - r.px[i + 1]) + Math.abs(px[i + 2] - r.px[i + 2]) + (px[i + 3] < 200 ? 300 : 0); }
    const d = n ? sum / n / 3 : Infinity; if (d < low) { low = d; best = r; } }
  return best && { game: best.game, key: best.key };
}
// What has to change on the map. printed(url): { game, key }, null (no ring of ours on it) or undefined (not known yet: leave it be).
// swap: [{ id, key }] ring pictures to redraw; add: [{ id, key }] tokens that need one; del: ring picture ids to take off
export function ringSync(items, game, printed) {
  const out = { swap: [], add: [], del: [] }, on = new Map();
  for (const i of items || []) { const m = i.metadata?.[RING_ITEM]; if (m?.tag === "ring" && i.attachedTo) on.set(i.attachedTo, [...(on.get(i.attachedTo) || []), i]); }
  for (const l of on.values()) for (const i of l) { const m = i.metadata[RING_ITEM]; if (!m.auto && m.key && file(i.image?.url) !== ringFile(m.key, game)) out.swap.push({ id: i.id, key: m.key }); }
  for (const t of items || []) {
    if (t.type !== "IMAGE" || t.metadata?.[RING_ITEM] || !(t.layer === "CHARACTER" || t.layer === "MOUNT")) continue;
    const mine = on.get(t.id) || [], auto = mine.filter(i => i.metadata[RING_ITEM].auto).sort((a, b) => a.id < b.id ? -1 : 1);
    if (mine.length > auto.length) { out.del.push(...auto.map(i => i.id)); continue; } // somebody picked a ring: that one shows
    const p = printed(t.image?.url); if (p === undefined) continue;
    if (!p || p.game === game) { out.del.push(...auto.map(i => i.id)); continue; }
    if (!auto.length) { out.add.push({ id: t.id, key: p.key }); continue; }
    out.del.push(...auto.slice(1).map(i => i.id)); // two GM windows both put one on
    if (auto[0].metadata[RING_ITEM].key !== p.key || file(auto[0].image?.url) !== ringFile(p.key, game)) out.swap.push({ id: auto[0].id, key: p.key });
  }
  return out;
}
