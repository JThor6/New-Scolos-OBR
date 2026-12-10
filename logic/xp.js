// XP tracker (Jake, Dec 6): the GM awards XP from the GM tab; it lands on the character sheet's XP to spend (F3).
// Total earned = XP to spend (F3) + XP spent (F4). Level is the sheet's own (F5).
import { pCell } from "./util.js";

const n0 = (x) => { const v = Number(String(x ?? "").replace(/[^\d.-]/g, "")); return Number.isFinite(v) ? Math.round(v) : 0; };
// one line per character, most XP first: { id, name, now, spent, total, level }
export function xpRows(chars) {
  return (chars || []).filter(c => c?.values).map(c => { const v = c.values, now = n0(pCell(v, "F3")), spent = n0(pCell(v, "F4"));
    return { id: c.id, name: pCell(v, "C3") || c.name || "?", now, spent, total: now + spent, level: n0(pCell(v, "F5")) }; })
    .sort((a, b) => b.total - a.total || a.name.localeCompare(b.name));
}
// the award: a whole number from 1 to 1000 (or a negative one to take a mistake back, never below 0 to spend)
export function xpAward(nowCell, amount) {
  const a = Math.round(Number(amount)); if (!Number.isFinite(a) || a === 0 || Math.abs(a) > 1000) return { err: "Pick an amount from 1 to 1000." };
  const now = n0(nowCell), next = now + a; if (next < 0) return { err: `Only ${now} XP to take back.` };
  return { now: next, cells: { F3: String(next) } };
}

// ---- Session XP (Jake, Dec 7): 1 XP for attending last session, then 1-5 group XP that everyone gets ----
const low = (s) => String(s ?? "").toLowerCase().replace(/\s+/g, " ").trim();
// the character a row label means: "Michael / Jeremy Moonsglow (was Harry)" -> "Jeremy Moonsglow" (names = the campaign's characters)
export function attendChar(label, names) {
  const l = low(label); if (!l) return null;
  const side = l.includes("/") ? l.split("/").slice(1).join("/") : l; // the character side of "Player / Character"
  const hit = (names || []).filter(n => low(n) && (side.includes(low(n)) || l.includes(low(n))));
  return hit.sort((a, b) => b.length - a.length)[0] || null; // longest match wins ("Jed" vs "Dead Jed")
}
// The session sheet's "Attendance & XP" tab: header row starts "Attendance"; player rows under it until "Players present".
// Last session = the rightmost session column with at least one name typed in it.
// Returns { session, here: [character names], rows: [{ label, name, here }] } or null when the tab isn't laid out that way.
export function attendFrom(values, names) {
  const v = values || [], hr = v.findIndex(r => (r || []).some(c => low(c) === "attendance")); if (hr < 0) return null;
  const head = v[hr], c0 = head.findIndex(c => low(c) === "attendance");
  const rows = []; for (let i = hr + 1; i < v.length; i++) { const lab = String(v[i]?.[c0] ?? "").trim(); if (!lab || /^players present|^bonus xp/i.test(lab)) break; rows.push(i); }
  if (!rows.length) return null;
  const cols = []; for (let c = c0 + 1; c < head.length; c++) { const h = low(head[c]); if (!h || /sessions attended|next session/.test(h)) continue; cols.push(c); }
  const col = [...cols].reverse().find(c => rows.some(i => String(v[i]?.[c] ?? "").trim()));
  if (col == null) return null;
  const out = rows.map(i => { const label = String(v[i][c0]).trim(); return { label, name: attendChar(label, names), here: !!String(v[i]?.[col] ?? "").trim() }; });
  return { session: String(head[col]).trim(), here: out.filter(r => r.here && r.name).map(r => r.name), rows: out };
}
// group XP is 1 to 5 (how much the group got done)
export const groupOk = (n) => Number.isInteger(n) && n >= 1 && n <= 5;
// the encounter picker holds "<sheet id>#<encounter tab>": the Attendance & XP tab lives on that sheet (Dec 7 bug)
export const sessionSheet = (encId) => { const s = String(encId || ""), k = s.indexOf("#"); return k < 0 ? s : s.slice(0, k); };
// Dec 9 (Jake): attendance goes to the ticks as they are when SEND is tapped (live picks win over the ones drawn)
export const attendWho = (pcs, livePick, drawnPick) => (pcs || []).filter(p => (livePick || drawnPick || new Set()).has(p.id));
