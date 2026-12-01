// Owlbear's room storage holds about 16 kB for every extension together, and a write that goes over it "works" but
// stores nothing (Jake, Dec 1: NEXT TURN and END COMBAT did nothing on every screen, a player's initiative roll never
// showed). Before each write, roomFit makes room: older saved rolls go first (every browser keeps its own 200-roll log,
// so nothing is lost from Roll History), then the auto-damage list. Pure.
export const ROOM_LIMIT = 14000; // bytes; the cap is ~16 kB and other extensions share it
const ROLLS = "com.newscolos.dice/rolls/";
const DROPPABLE = ["com.newscolos.dice/applied"];
export const bytesOf = (o) => { try { return new TextEncoder().encode(JSON.stringify(o)).length; } catch { return JSON.stringify(o || {}).length * 2; } };
// what the room would hold after the write (null / undefined delete a key)
const merged = (md, patch) => { const m = { ...(md || {}) }; for (const [k, v] of Object.entries(patch || {})) { if (v == null) delete m[k]; else m[k] = v; } return m; };
// Returns { patch, size, trimmed, full }: the patch to write instead (it keeps everything asked for, plus the trims),
// the size after, whether anything was trimmed, and whether it still doesn't fit.
export function roomFit(md, patch, limit = ROOM_LIMIT) {
  let p = { ...(patch || {}) }, size = bytesOf(merged(md, p)), trimmed = false;
  if (size <= limit) return { patch: p, size, trimmed, full: false };
  for (const keep of [6, 3, 1]) {
    const m = merged(md, p);
    for (const [k, v] of Object.entries(m)) if (k.startsWith(ROLLS) && Array.isArray(v) && v.length > keep) { p[k] = v.slice(0, keep); trimmed = true; }
    size = bytesOf(merged(md, p)); if (size <= limit) return { patch: p, size, trimmed, full: false };
  }
  for (const k of DROPPABLE) if (k in merged(md, p) && !(k in (patch || {}))) { p[k] = null; trimmed = true; }
  size = bytesOf(merged(md, p));
  return { patch: p, size, trimmed, full: size > limit };
}
