// The Vitality Track: 7 boxes (3 Light, Medium, Critical, Down & KO'ed, Dead). Pure.
import { tokFor } from "./tokens.js";
import { liveApply, liveWins } from "./live.js";
export const BOX_START = [0, 0, 3, 4, 5, 6];             // wound level 1..5 -> its first box
export const BOX_NAME = ["Light Wound", "Light Wound", "Light Wound", "Medium Wound", "Critical Wound", "Down & KO'ed", "Dead"];
export const WOUNDS = ["LW", "LW", "LW", "MW", "CW", "KO", "D"];
export const WOUND_DMG = ["1-2", "1-2", "1-2", "3-4", "5-6", "7-8", "9+"]; // damage that lands in each box
// Which box a wound of level w (1..5) marks: its first open box, moving right when full. -1 = already dead.
export function pickWoundBox(marks, w) {
  const start = BOX_START[w];
  for (let i = start; i < 7; i++) if (!marks[i]) return i;
  return -1;
}
// What auto damage says it did
export function woundSaid(name, i, w) {
  const start = BOX_START[w];
  return i < 0 ? `${name} is already dead` : `${BOX_NAME[i]} marked on ${name}${i > start ? " (boxes full, moved right)" : ""}`;
}
// A character sheet's track (row 16, columns B-H) as 7 true/false
export const trackOf = (v) => "BCDEFGH".split("").map((c, i) => !!String(v[15]?.[i + 1] ?? "").trim());
// Healing: one step (every box shifts left) or full (all wounds off). Dead always stays: uncheck it by hand.
export function healTrack(was, full) {
  const six = was.slice(0, 6);
  return (full ? Array(6).fill(false) : six.slice(1).concat(false)).concat(was[6]);
}
// Monster rows on an encounter's Extension Tracker tab: name in A, type in C, boxes M-S (12-18), Dead in T (19)
export const isMook = (r) => /\b(mook|minion)s?\b/i.test(String(r?.[0] ?? "") + " " + String(r?.[2] ?? ""));
// Light Minion (Jake, Dec 1): a mook that dies to ANY hit, whatever the Delta (Kind or name says "Light Minion")
export const isLightMook = (r) => /\blight\s+minions?\b/i.test(String(r?.[0] ?? "") + " " + String(r?.[2] ?? ""));
// Which box (0-6) a wound of level w marks on a monster row (marks: its 7 boxes M-S as true/false). -1 = already dead.
export const monWoundBox = (r, marks, w) => isLightMook(r) ? (marks[6] ? -1 : 6) : pickWoundBox(marks, w);
export const monDeadCell = (r) => /^(true|x|yes|dead)$/i.test(String(r?.[19] ?? "").trim());
// Down (KO'd or Dead): no defense roll for them (Jake, Nov 27). A mook's KO box comes pre-marked, so only Dead counts there.
const onCell = (x) => !!String(x ?? "").trim() && !/^false$/i.test(String(x).trim());
export const pcDown = (v) => { const t = trackOf(v); return t[5] || t[6]; };
// Dec 9 (Jake): down / dead with the room's live wounds on top (a player KO'd in this fight hasn't reached the sheet yet)
export const liveTrack = (v, e, now = Date.now()) => trackOf(liveWins(e, now, 0) ? liveApply(v, e) : v);
export const downNow = (v, e, now) => { const t = liveTrack(v, e, now); return !!(t[5] || t[6]); };
export const monDown = (r) => monDeadCell(r) || onCell(r?.[18]) || (!isMook(r) && onCell(r?.[17]));
// Reset for Battle (Nov 27): every Vitality Track box off, Dead included. null when the track is already clean.
export const battleReset = (v) => trackOf(v).some(Boolean) ? { track: Array(7).fill(false) } : null;
// Priest Heal (Nov 29): one step of healing (healTrack), or null when there's no wound to heal (Dead never counts)
export const healStep = (v) => { const was = trackOf(v); return was.slice(0, 6).some(Boolean) ? { track: healTrack(was, false) } : null; };
// Automatic condition labels (Nov 29): Dead alone; otherwise Unconscious while KO'd and Wounded while the wound
// penalty lasts (Critical Wound or KO'd box marked). Stopped is a hand-placed condition, never touched by these.
export const AUTO_MARKS = ["Dead ☠️", "Unconscious 💤", "Wounded 🩸"];
// Dead overrides everything; Unconscious overrides Wounded (Jake, Nov 29): only one label on a downed token
export const autoMarks = (ko, dead, wounded) => dead ? [AUTO_MARKS[0]] : ko ? [AUTO_MARKS[1]] : wounded ? [AUTO_MARKS[2]] : [];
// Major Healing (Priest, 2 invocations; Jake's rule in the Master, changed Nov 29): two steps left automatically, then a
// Prayer roll at difficulty +2: success one more step, success by 3 or more two more steps.
export const MAJOR_HEAL_DIFF = 2;
export const majorHealSteps = (total) => { const t = Number(total), d = MAJOR_HEAL_DIFF;
  return 2 + (!Number.isFinite(t) || t < d ? 0 : t - d >= 3 ? 2 : 1); };
// heal n steps: every box slides left n times (Dead stays, like Heal)
export function healSteps(v, n) { let was = trackOf(v); if (!was.slice(0, 6).some(Boolean)) return null;
  for (let k = 0; k < n && was.slice(0, 6).some(Boolean); k++) was = healTrack(was, false); return { track: was }; }
// A monster row's condition: dead (9+ box or the Dead cell), KO'd and wounded (never for mooks: their boxes come pre-marked)
export function monMarkState(r) {
  const dead = monDeadCell(r) || onCell(r?.[18]), mook = isMook(r);
  return { dead, ko: !dead && !mook && onCell(r?.[17]), wounded: !dead && !mook && (onCell(r?.[16]) || onCell(r?.[17])) };
}
// Dead / KO'd monsters whose token is missing its label (Nov 30: Chop Dog 1 dead on the sheet, no label on the map).
// tokens: [{id, name}], marks: [{on, text}]. Tokens with a mark starting with skipPrefix (a Corpse Walk body) are left alone.
export function marksToRestore(rows, tokens, marks, skipPrefix = "") {
  const v = rows || [], hdr = Math.max(0, v.findIndex(r => String(r?.[0] ?? "").trim().toLowerCase() === "name")), out = [];
  const key = (x) => String(x ?? "").toLowerCase().replace(/\s+/g, " ").trim();
  for (let i = hdr + 1; i < v.length; i++) {
    const r = v[i], name = String(r?.[0] ?? "").trim(); if (!name) continue;
    const st = monMarkState(r), want = autoMarks(st.ko, st.dead, st.wounded)[0];
    if (!(st.dead || st.ko || st.wounded)) continue; // Dead / Unconscious / Wounded (Wounded added Dec 2)
    const toks = (tokens || []).filter(t => key(t.name) === key(name));
    const missing = toks.some(t => { const on = (marks || []).filter(m => m?.on === t.id);
      if (skipPrefix && on.some(m => String(m.text || "").startsWith(skipPrefix))) return false;
      return !on.some(m => m.text === want); });
    if (missing && !out.includes(name)) out.push(name);
  }
  return out;
}
// GM ↶ UNDO (Jake, Dec 2): which marked wound comes off next. boxes: { resultId: { k, name, i, at } } as auto damage
// saved them; the newest one from the last 20 minutes, and none once `run` (undone in a row) reaches 3.
export const undoPick = (boxes, now, run = 0, max = 3) => {
  if (run >= max) return null;
  const l = Object.entries(boxes || {}).filter(([, r]) => r && r.at && now - r.at < 20 * 60e3).sort((a, b) => b[1].at - a[1].at);
  return l.length ? { id: l[0][0], rec: l[0][1] } : null;
};
// ↶ Undo turn (Jake, Dec 2). monSnap: each monster's 8 wound cells (M-T) as on/off, by name, from an Extension Tracker.
// monSnapDiff: the cells to set back (row and col are 1-based, the way the Sheet Bridge counts) to get there again.
export const monSnap = (vals) => (vals || []).slice(3).filter(r => String(r?.[0] ?? "").trim()).map(r => [String(r[0]).trim(), Array.from({ length: 8 }, (_, j) => onCell(r[12 + j]))]);
export const monSnapDiff = (snap, vals) => {
  const out = [];
  (vals || []).forEach((r, ri) => { if (ri < 3) return; const n = String(r?.[0] ?? "").trim(); const s = n && (snap || []).find(x => x[0] === n); if (!s) return;
    for (let j = 0; j < 8; j++) if (onCell(r[12 + j]) !== s[1][j]) out.push({ row: ri + 1, name: n, col: 13 + j, on: s[1][j] }); });
  return out;
};

// Same for party characters (Dec 2: Morty crit, no Wounded 🩸): chars [{ name, w: "0000100" }] (the live Vitality Track).
export function pcMarksToRestore(chars, tokens, marks, skipPrefix = "") {
  const key = (x) => String(x ?? "").toLowerCase().replace(/\s+/g, " ").trim(), out = [];
  for (const c of chars || []) {
    const w = String(c?.w || ""), dead = w[6] === "1", ko = !dead && w[5] === "1", wounded = !dead && (w[4] === "1" || w[5] === "1");
    if (!c?.name) continue;
    let toks = (tokens || []).filter(t => key(t.name) === key(c.name)); const want = autoMarks(ko, dead, wounded)[0];
    if (!toks.length) { const t = tokFor(tokens, c.name); if (t) toks = [t]; } // Dec 3: pog named longer than the sheet ("Morty the Ninja Wraith")
    // Dec 8 (Vida Suvi healed, Wounded 🩸 stayed): a Dead / Unconscious / Wounded label the track no longer backs counts too
    const missing = toks.some(t => { const on = (marks || []).filter(m => m?.on === t.id);
      if (skipPrefix && on.some(m => String(m.text || "").startsWith(skipPrefix))) return false;
      return (want && !on.some(m => m.text === want)) || on.some(m => AUTO_MARKS.includes(m.text) && m.text !== want); });
    if (missing && !out.includes(c.name)) out.push(c.name);
  }
  return out;
}
// Monster taps still saving (Jake, Dec 6: DEAD blinked back to normal): pending = { "row|col": { on, until } } (row and col
// 1-based, like the Sheet Bridge). A copy read from Google gets those taps laid over it until `until`, so a read that left
// before the save landed can't undo the tap on screen. Returns a new array; the fetched copy isn't changed.
export function withPending(vals, pending, now) {
  const keys = Object.keys(pending || {}).filter(k => pending[k] && pending[k].until > now);
  if (!keys.length || !Array.isArray(vals)) return vals;
  const out = vals.map(r => Array.isArray(r) ? [...r] : r);
  for (const k of keys) { const [row, col] = k.split("|").map(Number); if (!(row > 0 && col > 0)) continue;
    out[row - 1] = Array.isArray(out[row - 1]) ? out[row - 1] : [];
    out[row - 1][col - 1] = pending[k].on ? (col === 20 ? "TRUE" : "X") : ""; }
  return out;
}
