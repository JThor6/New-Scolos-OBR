// GM "Fix mistakes" in Manage Character (Jake, Dec 6): redo a character's attributes, skills or XP after creation,
// straight onto the sheet, without the XP / attribute-point costs the normal + and − buttons charge.
import { ATTRS, ATTR_COST } from "./chargen.js";

// What the four attributes would have cost at creation (42 points to spend). null when one is outside -3..+3,
// so it can't be a starting set (raised later with attribute points).
export function attrStartCost(vals) {
  let s = 0;
  for (const a of ATTRS) { const c = ATTR_COST[String(Math.round(Number(vals[a])))]; if (c == null) return null; s += c; }
  return s;
}

// The cells to write for the attributes: C7-C10 and Attribute Points spent (F10).
export function attrFixCells(vals, spent) {
  const cells = {};
  ATTRS.forEach((a, i) => {
    const n = Math.round(Number(vals[a]));
    if (!Number.isFinite(n) || n < -5 || n > 9) throw new Error(`${a} must be a number from -5 to +9.`);
    cells["C" + (7 + i)] = n;
  });
  const sp = Math.round(Number(spent));
  if (!Number.isFinite(sp) || sp < 0) throw new Error("Attribute points spent must be 0 or more.");
  cells.F10 = sp;
  return cells;
}

// The cells to write for the skills. rows: [{ name, attr, level, slot }] in the order the GM wants them.
// Level -4 is Untrained (it goes in the Untrained rows); -3 and up is Trained. Both sections are rewritten from the
// top, so removed skills leave no gaps. trained / untrained: [first row, last row] on the sheet.
// slot: the free starting slot the skill took at creation (+1, 0, -2, -3) or "" for one bought with XP later.
export function skillFixCells(rows, trained, untrained) {
  const clean = [];
  for (const r of rows) {
    const name = String(r.name ?? "").replace(/\s+/g, " ").trim();
    if (!name) continue;
    if (!ATTRS.includes(r.attr)) throw new Error(`Pick an attribute for ${name}.`);
    const level = Math.round(Number(r.level));
    if (!Number.isFinite(level) || level < -4 || level > 10) throw new Error(`${name}: the level must be from -4 to +10.`);
    const slot = r.slot === "" || r.slot == null ? "" : Math.round(Number(r.slot));
    if (slot !== "" && !Number.isFinite(slot)) throw new Error(`${name}: bad starting slot.`);
    if (clean.some(c => c.name.toLowerCase() === name.toLowerCase())) throw new Error(`${name} is on the list twice.`);
    clean.push({ name: /^[=@+-]/.test(name) ? "'" + name : name, attr: r.attr, level, slot });
  }
  const tr = clean.filter(r => r.level >= -3), un = clean.filter(r => r.level < -3);
  const room = ([a, b]) => b - a + 1;
  if (tr.length > room(trained)) throw new Error(`Only ${room(trained)} trained skills fit on the sheet (you have ${tr.length}).`);
  if (un.length > room(untrained)) throw new Error(`Only ${room(untrained)} untrained skills fit on the sheet (you have ${un.length}).`);
  const cells = {};
  const put = (list, [from, to]) => {
    for (let row = from; row <= to; row++) {
      const r = list[row - from];
      cells["B" + row] = r ? r.name : "";
      cells["C" + row] = r ? r.attr : "";
      cells["E" + row] = r ? r.level : "";
      cells["I" + row] = r ? r.slot : "";
    }
  };
  put(tr, trained); put(un, untrained);
  return cells;
}

// XP: Current XP (F3) and Spent XP (F4).
export function xpFixCells(now, spent) {
  const a = Math.round(Number(now)), b = Math.round(Number(spent));
  if (!Number.isFinite(a) || a < 0 || !Number.isFinite(b) || b < 0) throw new Error("XP must be 0 or more.");
  return { F3: a, F4: b };
}
