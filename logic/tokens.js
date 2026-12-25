// Map tokens: which ones belong to a monster, and keeping "hidden" monsters hidden (Jake, Nov 26). Pure.
import { nm } from "./util.js";
import { sameName } from "../shared.js";

export const isToken = (i) => i?.type === "IMAGE" && (i.layer === "CHARACTER" || i.layer === "MOUNT");
// this monster's tokens: same name (case and extra spaces don't matter)
// A token answers to its name or to the label shown under it (Owlbear keeps them apart: Dec 1, Wisp 2 never got its Dead label)
export const tokIs = (i, name) => { const k = nm(name); return !!k && isToken(i) && (nm(i.name) === k || nm(i.text?.plainText) === k); };
export const tokensOf = (items, name) => (items || []).filter(i => tokIs(i, name));
// Hide on/off for one name in the GM's list of hidden monsters
export function toggleHidden(list, name) {
  const l = (list || []).filter(Boolean), k = nm(name);
  return l.some(n => nm(n) === k) ? l.filter(n => nm(n) !== k) : [...l, name];
}
export const isHidden = (list, name) => (list || []).some(n => nm(n) === nm(name));
// Tokens that should be hidden but are showing (a token put on the map after Hide was turned on)
export function toHide(items, list) {
  const set = new Set((list || []).map(nm));
  return (items || []).filter(i => isToken(i) && set.has(nm(i.name)) && i.visible !== false).map(i => i.id);
}
// HIDE ALL / SHOW ALL for every monster on the encounter
export const allHidden = (list, names) => (names || []).length > 0 && names.every(n => isHidden(list, n));
export function setAllHidden(list, names, on) {
  const rest = (list || []).filter(n => !(names || []).some(m => nm(m) === nm(n)));
  return on ? [...rest, ...(names || [])] : rest;
}

// Camera follows the turn (Jake, Nov 27): the token whose turn it is. Exact name first, then a loose match ("Raxx" ->
// "Raxx Veldt") only when one token fits. Hidden tokens only for the GM, so a player's camera never gives one away.
export function turnToken(items, name, gm) {
  if (!nm(name)) return null;
  const toks = (items || []).filter(i => isToken(i) && (gm || i.visible !== false));
  // Dec 8 (Jake: the GM's camera went to an empty spot on Dead Jed Clone's turn): with several tokens of that name, shown
  // ones before hidden ones (only the GM sees those), then the one moved most recently
  const best = (l) => l.length < 2 ? l[0] || null : [...l].sort((a, b) => ((b.visible !== false) - (a.visible !== false)) || String(b.lastModified || "").localeCompare(String(a.lastModified || "")))[0];
  const exact = best(toks.filter(i => nm(i.name) === nm(name) || nm(i.text?.plainText) === nm(name))); if (exact) return exact;
  const loose = toks.filter(i => sameName(i.name, name)); return loose.length === 1 ? loose[0] : null;
}
// Player target order (Jake's handoff, Nov 29): enemies first, then party members; nearest to your own token first within
// each (by name when you have no token on the map). toks: [{ name, position }]. Returns unique names, yours left out.
export function orderTargets(toks, me, partyNames) {
  const P = new Set((partyNames || []).map(nm)), mine = (toks || []).find(t => sameName(t.name, me))?.position;
  const d = (t) => mine && t.position ? Math.hypot(t.position.x - mine.x, t.position.y - mine.y) : 0;
  const seen = new Set(), list = [];
  for (const t of toks || []) { const n = String(t.name || "").trim(); if (!n || sameName(n, me) || seen.has(n)) continue; seen.add(n); list.push({ n, d: d(t), pal: P.has(nm(n)) }); }
  return list.sort((a, b) => (a.pal - b.pal) || (a.d - b.d) || a.n.localeCompare(b.n)).map(x => x.n);
}
// Dead tokens flip upside down (Jake, Nov 29). d = an Owlbear item draft. key = metadata key holding { r: rotation before }.
export function flipDraft(d, down, key) { d.metadata = d.metadata || {}; const was = d.metadata[key];
  if (down && was == null) { d.metadata[key] = { r: d.rotation || 0 }; d.rotation = ((d.rotation || 0) + 180) % 360; }
  // Dec 3: flagged as flipped but sitting the way it started (a copied token, or a reset that missed it): turn it now
  else if (down && ((d.rotation || 0) % 360 + 360) % 360 === (((was.r || 0) % 360) + 360) % 360) d.rotation = ((was.r || 0) + 180) % 360;
  else if (!down && was != null) { d.rotation = was.r || 0; delete d.metadata[key]; } }
// Corpse Walk (Jake, Nov 29): the names of tokens wearing the Dead label (items = every scene item; mk = the label's
// metadata key; dead = the Dead label's text). One name per body.
export function deadBodies(items, mk, dead) {
  const ids = new Set((items || []).filter(i => i.metadata?.[mk]?.text === dead).map(i => i.metadata[mk].on));
  return [...new Set((items || []).filter(i => ids.has(i.id) && i.name).map(i => String(i.name).trim()))];
}
// Monster size on the table (Jake, Nov 29), from the encounter's "Size" column: blank = 5 ft (one square), Large = 10 ft,
// Gigantic / Huge = 15 ft, Gargantuan / Colossal = 20 ft, or a number of feet ("20 ft"). Rounded to whole 5 ft squares.
export function monSizeFt(row, hdr) {
  const i = (hdr || []).findIndex(x => /^size$/i.test(String(x ?? "").trim())); if (i < 0) return 5;
  const v = String(row?.[i] ?? "").trim().toLowerCase(), n = parseInt(v, 10);
  if (Number.isFinite(n) && n > 0) return Math.max(5, Math.round(n / 5) * 5);
  return /^large/.test(v) ? 10 : /^(gigantic|huge)/.test(v) ? 15 : /^(gargantuan|colossal)/.test(v) ? 20 : 5;
}
// "Pog Size (ft)" column (Jake, Dec 6): how big the pog lands on the table, in feet, exactly (one square = 5 ft).
// Smaller than a square is fine (a 4 ft Easy Hive Runner), and so is in-between (a 6 ft Hive Captain). Blank or no
// column: the Size column decides, as before (monSizeFt).
export function monPogFt(row, hdr) {
  const i = (hdr || []).findIndex(x => /^pog\s*(?:size)?\s*(?:\(ft\)|ft|feet)?$/i.test(String(x ?? "").trim()));
  if (i >= 0) { const n = parseFloat(String(row?.[i] ?? "").replace(",", ".")); if (Number.isFinite(n) && n > 0) return Math.max(1, Math.min(60, n)); }
  return monSizeFt(row, hdr);
}
// The pog's scale (one square = 1) and whether it sits on a grid line: whole even squares (10 ft, 20 ft) do.
export function pogScale(ft) {
  const k = Math.max(0.2, (Number(ft) || 5) / 5);
  return { k, onLine: Number.isInteger(k) && k % 2 === 0 };
}
// "Start Hidden" column: yes / x / true puts the token down hidden from players
export function monStartHidden(row, hdr) {
  const i = (hdr || []).findIndex(x => /^start\s*hidden$/i.test(String(x ?? "").trim())); if (i < 0) return false;
  return /^(yes|y|x|true|hidden)$/i.test(String(row?.[i] ?? "").trim());
}
// "Machine" column (Jake, Nov 30): constructs like Grinder Unit 7. A Revenant can't Corpse Walk into a machine.
export function monMachine(row, hdr) {
  const i = (hdr || []).findIndex(x => /^machine$/i.test(String(x ?? "").trim())); if (i < 0) return false;
  return /^(yes|y|x|true)$/i.test(String(row?.[i] ?? "").trim());
}
// "Blind" column (header "Blind" or "Blind / Other senses", Jake Nov 30): hunts by smell, sound, heat or mind, not
// sight. The Wraith's unseen bonuses (Hit and Fade, Disappear's first strike) don't work on it.
export function monBlind(row, hdr) {
  const i = (hdr || []).findIndex(x => /^blind\b/i.test(String(x ?? "").trim())); if (i < 0) return false;
  return /^(yes|y|x|true)$/i.test(String(row?.[i] ?? "").trim());
}
// a character's token: its exact name, or the only token whose first word matches the character's first word
// (Nov 30: a token just called "Morty" for "Morty the Ninja")
export function tokFor(toks, n) { const ex = (toks || []).find(x => nm(x.name) === nm(n)); if (ex) return ex;
  const w = nm(n).split(/\s+/)[0], c = (toks || []).filter(x => nm(x.name).split(/\s+/)[0] === w); if (c.length === 1) return c[0];
  // Dec 1 ("the Faded mark won't appear"): sheet "Mort", token "Morty the Ninja Wraith": the first word starts the same way
  if (w.length >= 3 && !c.length) { const p = (toks || []).filter(x => { const f = nm(x.name).split(/\s+/)[0]; return f.startsWith(w) || w.startsWith(f) && f.length >= 3; });
    if (p.length === 1) return p[0]; }
  return null; }
// The "Faded" labels (Hit and Fade): which to take off and which tokens need one. marks: [{id, on (token id), n (age)}].
// mine: a player's window manages only its own character's token; the GM's window (no mine) manages them all.
export function fadeLabelPlan(want, marks, toks, mine = "") {
  const wantIds = new Set((want || []).map(n => tokFor(toks, n)?.id).filter(Boolean));
  const own = mine ? tokFor(toks, mine)?.id : null;
  const seen = new Set(), del = [];
  for (const m of [...(marks || [])].sort((a, b) => (a.n || 0) - (b.n || 0))) {
    if (mine && m.on !== own) continue;
    if (!wantIds.has(m.on) || seen.has(m.on)) del.push(m.id); else seen.add(m.on);
  }
  const add = [...wantIds].filter(id => !seen.has(id) && (!mine || id === own));
  return { del, add };
}
// PUT PARTY ON THE TABLE: who to put down. chars: the saved party list (an entry can be missing its sheet values, or be
// empty: Jake, Dec 1, the button failed with "undefined" on the GM screen). only: one character's id. off: off the table.
export function partyDropList(chars, only = "", off = []) {
  const o = new Set(off || []);
  return (chars || []).filter(c => c && c.id && !o.has(c.id) || (c && only && c.id === only))
    .map(c => ({ id: c.id, name: String(c.values?.[2]?.[2] ?? c.name ?? "").trim() }))
    .filter(c => c.name && (!only || c.id === only));
}
// Reset for Battle (Jake, Dec 1): which monsters go back to hidden: every row marked Start Hidden (dead or not, since
// Reset clears Dead too). rows: the encounter tab's values.
export function startHiddenNames(rows) {
  const v = rows || [], h = v.findIndex(r => String(r?.[0] ?? "").trim().toLowerCase() === "name"); if (h < 0) return [];
  return v.slice(h + 1).filter(r => String(r?.[0] ?? "").trim() && monStartHidden(r, v[h])).map(r => String(r[0]).trim());
}

// Party characters with no token on the map yet (names on the map: every picture's name). Same match as PUT PARTY ON
// THE TABLE uses; empty = the whole party is on the table, so the button hides (Jake, Dec 1).
export const partyOffMap = (list, onMap) => (list || []).filter(c => !(onMap || []).some(n => n && sameName(n, c.name)));
// The TARGET bar (Jake, Dec 3: on a tiny laptop it listed every player too, and he couldn't find the enemies): enemies only.
export const enemyNames = (names, partyNames) => { const P = (partyNames || []).filter(Boolean);
  return (names || []).filter(n => !P.some(p => sameName(p, n))); };
// Death burst (Dec 3): who is next to the corpse. box: the corpse token's bounds, p: another token's centre. Touching
// means its centre is within one square of the corpse's edge (diagonals count).
export function nextTo(box, p, dpi) {
  if (!box || !p) return false;
  const dx = Math.max(box.min.x - p.x, 0, p.x - box.max.x), dy = Math.max(box.min.y - p.y, 0, p.y - box.max.y);
  return Math.hypot(dx, dy) <= dpi * 1.05;
}
// Dead pogs that never turned upside down (Jake, Dec 3: twice in one night): tokens wearing the Dead label with no flip
// on record. toks: [{id, metadata}], marks: [{on, text}], key: the flip metadata key. Returns token ids to turn.
export function unflippedDead(toks, marks, deadText, key) {
  const dead = new Set((marks || []).filter(m => m?.text === deadText).map(m => m.on));
  return (toks || []).filter(t => dead.has(t.id) && t.metadata?.[key] == null).map(t => t.id);
}
// A party character's pog (Jake, Dec 3: Wounded / Unconscious never showed on "Morty the Ninja Wraith" for the sheet "Mort"):
// the exact name first, then the one pog whose first word matches (tokFor). Party characters only: monsters stay exact.
export const pcToken = (toks, name) => tokFor(toks, name);
// Targeting (Jake, Dec 6): who shows in a target picker, in what order, and how. names: candidate token names (already
// in a useful order, e.g. nearest first); partyNames: the campaign's characters; stateOf(n): "dead" | "down" | "".
// Dead never shows (nothing to aim at). Down (KO'd / Unconscious) shows, flagged: any hit kills them.
// Attacks list enemies first; heals and buffs (alliesFirst) list the party first. Each entry: { n, pal, down }.
export function targetList(names, partyNames, stateOf, alliesFirst = false) {
  const P = (partyNames || []).filter(Boolean), seen = new Set(), out = [];
  for (const raw of names || []) { const n = String(raw || "").trim(); if (!n || seen.has(n)) continue; seen.add(n);
    const st = (stateOf && stateOf(n)) || ""; if (st === "dead") continue;
    out.push({ n, pal: P.some(p => sameName(p, n)), down: st === "down" }); }
  return out.map((x, i) => [x, i]).sort((a, b) => (alliesFirst ? b[0].pal - a[0].pal : a[0].pal - b[0].pal) || a[1] - b[1]).map(x => x[0]);
}

// Dec 25 (Jake, on his phone: 25 targets filled the screen): "Riot Robot 1" to "Riot Robot 5" become one line, the name once and a
// button for each number. Three or more of the same side; it sits where the first of them stood. raw lists (undo, bodies) stay.
export function groupTargets(list) {
  const base = (x) => { const m = x.raw ? null : /^(.*\S)\s+#?(\d+)$/.exec(x.n); return m && { k: (x.foe ? "f|" : "p|") + m[1].toLowerCase(), b: m[1], num: m[2] }; };
  const by = new Map(); for (const x of list || []) { const b = base(x); if (b) (by.get(b.k) || by.set(b.k, []).get(b.k)).push({ ...x, num: b.num }); }
  const out = [], done = new Set();
  for (const x of list || []) { const b = base(x), g = b && by.get(b.k); if (!g || g.length < 3) { out.push(x); continue; }
    if (done.has(b.k)) continue; done.add(b.k); out.push({ group: b.b, foe: x.foe, items: g.sort((p, q) => p.num - q.num) }); }
  return out;
}
// Exchange Places (Jake, Dec 8): the two tokens trade spots. { moves: [{ id, position }] } or { err }
export function swapPlan(items, me, ally) {
  if (sameName(me, ally)) return { err: "Pick someone else: you can't swap places with yourself." };
  const a = turnToken(items, me, true), b = turnToken(items, ally, true);
  if (!a) return { err: `No token for ${me} on the map.` }; if (!b) return { err: `No token for ${ally} on the map.` };
  return { moves: [{ id: a.id, position: { ...b.position } }, { id: b.id, position: { ...a.position } }] };
}

// ---- TOKEN MAKER (Jake, Dec 14 2026): GM TOOLS, a pog from any art, no stat block needed ----
// Ring colours offered (the same pog styles the extension already draws): enemies red, the rest for allies and NPCs
export const TOKEN_RINGS = [["enemy", "Enemy"], ["neon", "Ally"], ["violet", "Violet"], ["acid", "Acid"], ["amber", "Amber"]];
// Pog sizes in feet, as the encounter tabs use them (Dec 6): small drones 3, mooks 4, standard 5, captains 6, Large 10, Huge 15
export const TOKEN_FT = [3, 4, 5, 6, 10, 15];
export const tokenName = (n) => String(n || "").replace(/[\\/:*?"<>|]/g, "").replace(/\s+/g, " ").trim().slice(0, 60) || "Token";
// What makes a saved pog different: the art, how it's framed, the ring and the name. Same key = reuse the saved pog
// (PUT ON THE TABLE twice doesn't save it to Drive twice); the size isn't part of it (Owlbear scales the same file).
export const tokenKey = (art, f, ring, name) => [String(art || "").length, String(art || "").slice(-48), f?.z ?? 1, f?.x ?? 50, f?.y ?? 50, ring, tokenName(name)].join("|");

// Tokens the roller has selected on the map, as attack targets (Jake, Dec 15: pick the target first by clicking its
// token, then roll): character / mount layer pictures only, never the roller themself.
export function selTargetNames(items, self) {
  const me = String(self || "").trim().toLowerCase();
  return [...new Set((items || []).filter(i => i?.type === "IMAGE" && (i.layer === "CHARACTER" || i.layer === "MOUNT"))
    .map(i => String(i.name || "").trim()).filter(n => n && n.toLowerCase() !== me))].slice(0, 12);
}
