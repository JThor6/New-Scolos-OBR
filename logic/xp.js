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
