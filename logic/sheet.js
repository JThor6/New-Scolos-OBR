// Reading a character sheet's values (rows of columns, as the Sheet Bridge sends them). Pure.
import { num, tc, pCell } from "./util.js";
import { KS_ATTACK, copMaxOf } from "./combat.js";
import { LEVEL_SLOTS } from "./chargen.js";

export const levelOf = (spent) => Math.floor(spent / 10);
// Spell / Prayer Points max: H13, or G13 on older sheets
export function ptMaxOf(v) { const h = String(v[12]?.[7] ?? "").trim(), g = String(v[12]?.[6] ?? "").trim(); return /^\d+$/.test(h) ? +h : /^\d+$/.test(g) ? +g : null; }
// COP back to full: { copSpent } to save, or null if it already is (H28 max, H29 spent... stored as spent count)
export const copEmpty = (v) => { const max = copMaxOf(v[27]?.[7], parseInt(String(v[4]?.[5] ?? "")) || 0); // Dec 8: the level ladder when H28 has no number
   const now = parseInt(String(v[28]?.[7] ?? "")) || 0; return isNaN(max) || now === max ? null : { copSpent: max }; };
// New Day for one sheet: the saves it needs (powers unused, Spell / Prayer Points full, COP full), or null
export function newDayChanges(v) {
  const out = [];
  if (/^true$/i.test(String(v[5]?.[5] ?? "").trim())) out.push({ power: false });
  if (/^true$/i.test(String(v[7]?.[5] ?? "").trim())) out.push({ utility: false });
  const max = ptMaxOf(v), now = parseInt(String(v[12]?.[5] ?? "")) || 0;
  if (/^(priest|mage)$/i.test(String(v[3]?.[2] ?? "").trim()) && max != null && now !== max) out.push({ points: max });
  const cm = copEmpty(v); if (cm) out.push(cm);
  return out.length ? out : null;
}
// Every skill with a total on the sheet (trained, then untrained), attacks first: [{ n, t, br, atk }]
export function partySkills(v) {
  const col = (r) => String(v[r - 1]?.[1] ?? "").trim();
  let tr = 0, un = 0, inv = 0;
  for (let r = 1; r <= 90; r++) { const b = col(r).toLowerCase(); if (!tr && b === "trained skills") tr = r; else if (!un && b === "untrained skills") un = r; else if (!inv && b === "inventory") inv = r; }
  const out = [], add = (a, b) => { for (let r = a; r < b; r++) { const n = col(r), t = num(pCell(v, "F" + r));
    if (n && t != null) out.push({ n: tc(n), t, br: pCell(v, "C" + r) && pCell(v, "D" + r) !== "" ? `${pCell(v, "C" + r)}|${pCell(v, "D" + r)}|${pCell(v, "E" + r)}` : "", atk: KS_ATTACK.test(n) }); } };
  if (tr) add(tr + 1, un || tr + 18); if (un) add(un + 1, inv || un + 10);
  return out.sort((a, b) => b.atk - a.atk);
}
// Removing a skill outright (Jake, Nov 29): give back every step paid from Untrained (-4) up to its rank.
// costOf(r) = cost of r -> r+1 (from the sheet's chart); a missing step counts 0.
// Free starting slots (Jake, Nov 29): the Creator gives one +1, three 0, two -2, two -3 for free. Column I of a skill
// row keeps the slot it started in (-4 = bought with XP, blank = not recorded yet). Removing a skill gives back only the
// XP bought above its slot (never more than XP Spent), and the free slot stays open for a new skill.
export const FREE_COL = "I";
export function skillRefund(rank, costOf, free = -4, spent = Infinity) { let t = 0;
  const top = Number.isFinite(Number(rank)) ? Number(rank) : -4, base = Number.isFinite(Number(free)) ? Math.max(-4, Number(free)) : -4;
  for (let r = base; r < top; r++) t += Number(costOf(r)) || 0; return Math.max(0, Math.min(t, spent)); }
// − on a skill: only down to its free slot, and only once the slot is known
export const canLower = (rank, free) => free != null && Number.isFinite(Number(free)) && rank > free;
// slots a player can still say a skill started in (given the slots already recorded on the sheet), plus -4 (bought)
export const slotChoices = (used) => [...LEVEL_SLOTS.filter(([, l, k]) => (used || []).filter(u => u === l).length < k).map(x => x[1]), -4];
// the best free slot left open by a removed skill: { row, free } or null
export function openSlot(rows) { const o = (rows || []).filter(r => !r.name && r.free != null && r.free > -4).sort((a, b) => b.free - a.free)[0];
  return o ? { row: o.row, free: o.free } : null; }
// The party at the table (Nov 29 fix): every campaign character, newest values from the Party view's list, minus OFF TABLE
export function partyAtTable(all, last, off) { const lp = new Map((last || []).map(c => [c.id, c]));
  return ((all || []).length ? all.map(c => lp.get(c.id) || c) : (last || [])).filter(c => !(off || []).includes(c.id)); }
// A skill's final total: its attribute's rank (looked up by name) + its level. null if the attribute isn't one of the four.
export function skillTotal(attrName, level, attrs) { const k = Object.keys(attrs || {}).find(a => a.toLowerCase() === String(attrName || "").trim().toLowerCase());
  const a = k == null ? null : Number(attrs[k]), l = Number(level); return a == null || !Number.isFinite(a) || !Number.isFinite(l) ? null : a + l; }
// A skill row a skill can move into: no name, and not an open free starting slot (column I above -4)
export function isEmptySkillRow(name, freeCell) { const t = String(freeCell ?? "").trim(), f = t === "" ? NaN : Number.parseInt(t.replace("+", ""), 10);
  return !String(name || "").trim() && !(Number.isFinite(f) && f > -4); }
// − SUBTRACT XP (Jake, Dec 8): can take back more than is unspent (the GM undoing an over-award). XP to spend then goes
// negative, which is how far the character is over budget, until skills come down. Never below 0 earned in total.
export function xpTakeBack(now, spent, n) {
  now = Number(now) || 0; spent = Number(spent) || 0; n = Number(n) || 0;
  if (!(n > 0)) return { err: "Type how much XP to take back." };
  if (n > now + spent) return { err: `Only ${now + spent} XP earned in total.` };
  const left = now - n; return { now: left, over: Math.max(0, -left) };
}
export const xpOver = (now) => { const n = Number(now); return Number.isFinite(n) && n < 0 ? -n : 0; };

// What to show someone with no sheet open: the table code box, the list of characters, or "Google didn't answer" with a
// TRY AGAIN button (Dec 25: the list and the code box used to call each other for ever, hundreds of requests, no message).
export function joinStep({ code, isGM, sheet, failed }) {
  if (!code || isGM || sheet) return "code";
  return failed ? "failed" : "pick";
}
// Jan 1 2027: what an error from the Sheet Bridge means. Only a sheet that's really gone un-picks a player's character (any hiccup used to: the
// page reloading while it loaded, a slow Google), and only a wrong table code asks for the code again ("decode" or "status code 500" did too).
export const lostSheet = (e) => /not in a New Scolos folder|no item with the given id|getFileById/i.test(String(e || ""));
export const badCode = (e) => /table code/i.test(String(e || ""));
