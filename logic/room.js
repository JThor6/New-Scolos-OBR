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
// what's taking the room: the 3 biggest keys (name, bytes), for the warning (Dec 9)
// keys grouped by kind (everything before the last "/"), biggest first: [kind, bytes, count] (Dec 9)
export function roomGroups(m, n = 5) { const g = new Map();
  for (const [k, v] of Object.entries(m || {})) { if (v == null) continue; const kind = k.replace(/^com\.newscolos[./]/, "").replace(/\/[^/]*$/, ""), b = bytesOf(v);
    const x = g.get(kind) || [kind, 0, 0]; x[1] += b; x[2] += 1; g.set(kind, x); }
  return [...g.values()].sort((a, b) => b[1] - a[1]).slice(0, n); }
export const roomBig = (m, n = 3) => Object.entries(m || {}).map(([k, v]) => [k.replace(/^com\.newscolos[./]/, ""), bytesOf(v)]).sort((a, b) => b[1] - a[1]).slice(0, n);
// Initiative entries from older fights (Jake, Dec 15: swept, still full: init/p ×18, 2.7 kB). END COMBAT only marks the
// fight closed, and every fight adds new player entries, so they piled up. The last fight's entries stay (END COMBAT can
// be undone for 30 minutes); anything from an older fight, or with no fight state at all, goes.
const INITK = "com.newscolos.init";
export function staleInit(md) {
  const p = {}, sid = md?.[INITK]?.sid || null;
  for (const [k, v] of Object.entries(md || {})) if (k.startsWith(INITK + "/p/") && (!sid || v?.sid !== sid)) p[k] = null;
  const ms = md?.[INITK + "/m"];
  if (Array.isArray(ms)) { const keep = sid ? ms.filter(e => e?.sid === sid) : []; if (keep.length !== ms.length) p[INITK + "/m"] = keep.length ? keep : null; }
  return p;
}
const LOOTDONE = "com.newscolos/lootDone", XPLOG = "com.newscolos/xplog", LIVE = "com.newscolos.live/", COFX = "com.newscolos.cofx";
export function roomFit(md, patch, limit = ROOM_LIMIT, now = Date.now()) {
  let p = { ...(patch || {}) }, size = bytesOf(merged(md, p)), trimmed = false;
  const done = () => size > limit ? { patch: p, size, trimmed, full: true, big: roomBig(merged(md, p)) } : { patch: p, size, trimmed, full: false };
  if (size <= limit) return done();
  // old fights' initiative entries first: nobody reads them (the patch's own keys are never touched)
  for (const [k, v] of Object.entries(staleInit(merged(md, p)))) if (!(k in (patch || {}))) { p[k] = v; trimmed = true; }
  size = bytesOf(merged(md, p)); if (size <= limit) return done();
  for (const keep of [6, 3, 1]) {
    const m = merged(md, p);
    for (const [k, v] of Object.entries(m)) if (k.startsWith(ROLLS) && Array.isArray(v) && v.length > keep) { p[k] = v.slice(0, keep); trimmed = true; }
    size = bytesOf(merged(md, p)); if (size <= limit) return done();
  }
  // Dec 9: roll lists nobody has added to for 10 minutes (every screen keeps its own Roll History; the room only passes
  // new rolls around)
  for (const [k, v] of Object.entries(merged(md, p))) if (k.startsWith(ROLLS) && !(k in (patch || {})) && Array.isArray(v) && Math.max(0, ...v.map(r => r?.ts || 0)) < now - 600e3) { p[k] = null; trimmed = true; }
  size = bytesOf(merged(md, p)); if (size <= limit) return done();
  for (const k of DROPPABLE) if (k in merged(md, p) && !(k in (patch || {}))) { p[k] = null; trimmed = true; }
  size = bytesOf(merged(md, p)); if (size <= limit) return done();
  // Dec 9: "this monster's loot was already dropped" markers: the newest 30, then 10 (older fights are long over)
  for (const keep of [30, 10]) { const d = merged(md, p)[LOOTDONE]; if (Array.isArray(d) && d.length > keep && !(LOOTDONE in (patch || {}))) { p[LOOTDONE] = d.slice(-keep); trimmed = true; }
    size = bytesOf(merged(md, p)); if (size <= limit) return done(); }
  // Dec 9: the XP log keeps its newest (the GM tab only shows a few); the Google sheets have the real XP
  for (const keep of [10, 3]) { const x = merged(md, p)[XPLOG]; if (Array.isArray(x) && x.length > keep) { p[XPLOG] = x.slice(0, keep); trimmed = true; }
    size = bytesOf(merged(md, p)); if (size <= limit) return done(); }
  // live wounds already saved to Google a while ago (Google has them): oldest first. Unsaved ones are never touched.
  const olds = Object.entries(merged(md, p)).filter(([k, e]) => k.startsWith(LIVE) && !(k in (patch || {})) && e?.saved && now - (e.st || e.t || 0) > 60e3).sort((a, b) => (a[1].st || 0) - (b[1].st || 0));
  for (const [k] of olds) { p[k] = null; trimmed = true; size = bytesOf(merged(md, p)); if (size <= limit) return done(); }
  // the effects list: its newest few
  { const f = merged(md, p)[COFX]; if (Array.isArray(f) && f.length > 3 && !(COFX in (patch || {}))) { p[COFX] = f.slice(-3); trimmed = true; } }
  size = bytesOf(merged(md, p));
  return done();
}
// GM tab 🧹 FREE ROOM STORAGE (Dec 9, Jake): a patch that clears what the room only holds for a moment. Kept: the fight,
// marks, settings, unclaimed loot, wounds not yet saved to Google, and every other extension's keys.
const PASSING = ["com.newscolos.dice/applied", "com.newscolos/lootDone", "com.newscolos.kill", "com.newscolos.sheetping", "com.newscolos/swapreq",
  "com.newscolos.dice/rrreq", "com.newscolos.dice/cwreq", "com.newscolos.dice/sdcancel", "com.newscolos.dice/sdn", "com.newscolos.dice/toast", "com.newscolos.bossdown"];
export function roomClean(md, now = Date.now()) {
  const p = {};
  for (const [k, v] of Object.entries(md || {})) {
    if (k.startsWith(ROLLS) || k.startsWith("com.newscolos.cond/") || PASSING.includes(k)) p[k] = null;
    else if (k.startsWith(LIVE) && v?.saved && now - (v.st || v.t || 0) > 60e3) p[k] = null;
  }
  const x = md?.[XPLOG]; if (Array.isArray(x) && x.length > 3) p[XPLOG] = x.slice(0, 3);
  Object.assign(p, staleInit(md));
  return p;
}
// Saving a roll (Dec 24): the room holds each player's rolls from the last 10 minutes (up to `keep`) and never fewer than
// their last 3. Older ones are in every screen's own Roll History. Lists nobody added to in 2 days go. Recent rolls of other
// players are never touched.
export function rollsPatch(md, key, r, keep = 10, now = Date.now()) {
  const old = 10 * 60e3, cut = (l) => l.slice(0, keep).filter((x, i) => i < 3 || now - (x?.ts || 0) < old), p = {};
  for (const [k, v] of Object.entries(md || {})) { if (k === key || !k.startsWith(ROLLS)) continue;
    if (!Array.isArray(v) || !v.some(x => x?.ts > now - 2 * 864e5)) p[k] = null; // null deletes (undefined is dropped and did nothing)
    else if (v.length > 3 && v.every(x => now - (x?.ts || 0) >= old)) p[k] = v.slice(0, 3); }
  p[key] = cut([r, ...(Array.isArray(md?.[key]) ? md[key] : [])]); return p;
}
// Orb Psalm: "what's in hand" notes of characters who aren't in the campaign any more (ids = the characters who are)
export function handsStale(md, ids) {
  const p = {}, H = "com.newscolos.hands/"; if (!Array.isArray(ids) || !ids.length) return p;
  for (const k of Object.keys(md || {})) if (k.startsWith(H) && !ids.includes(k.slice(H.length))) p[k] = null;
  return p;
}
