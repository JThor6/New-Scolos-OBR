// The token's name shows on its ring (Jake, Dec 31). Owlbear draws a ring picture over the whole token, name label too, so the ring wears the
// same name, fitted exactly like the token: it lands right on the label underneath. Only on our own pogs, where the two are the same size.
import { RING_ITEM, isPog } from "./pogring.js";
const flat = (x) => x && typeof x === "object" ? Array.isArray(x) ? x.map(flat) : Object.keys(x).sort().map(k => [k, flat(x[k])]) : x ?? "";
const same = (a, b) => JSON.stringify(flat(a)) === JSON.stringify(flat(b)), copy = (x) => JSON.parse(JSON.stringify(x));
// Changes the ring item: name, size and place as its token has them. Returns the ring.
export function ringWear(ring, t) { if (isPog(t) && t.text) { ring.text = copy(t.text); ring.grid = copy(t.grid); ring.scale = copy(t.scale); ring.position = copy(t.position); } return ring; }
// Rings on the map whose name (or fit) isn't their token's: [{ id, token }]
export function nameSync(items) {
  const by = new Map((items || []).map(i => [i.id, i]));
  return (items || []).filter(i => i.metadata?.[RING_ITEM]?.tag === "ring" && i.attachedTo).map(i => ({ id: i.id, ring: i, token: by.get(i.attachedTo) }))
    .filter(({ ring, token: t }) => t && isPog(t) && t.text && (!same(ring.text, t.text) || ring.grid?.dpi !== t.grid?.dpi)).map(({ id, token }) => ({ id, token }));
}
