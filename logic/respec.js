// RESPEC (Jake, Dec 6): any player can rebuild their character's attributes and skills, always inside the rules.
// Nothing is gained or lost: every XP point the character has earned (Current XP + Spent XP) comes back to re-spend,
// the starting picks are redone (42-point attribute buy, the 8 starting skill slots), and level / attribute points
// follow the XP re-spent, exactly as they do on the sheet (level = XP spent / 10, attribute points = level).
// step(rank): the sheet's chart, cost to go from rank to rank + 1 (null off the chart).
import { ATTRS, ATTR_COST, ATTR_SETS, requiredSkill, needsSpec, baseShort, chooseOpts } from "./chargen.js";

export const START_SLOTS = { "1": 1, "0": 3, "-2": 2, "-3": 2 }; // one +1, three 0, two -2, two -3
const ONLY = { prayer: "Priest", spellcasting: "Mage", hacking: "Hacker", telekinesis: "Subject Zero", "spirit tether": "Revenant" };
const base = (name) => String(name).replace(/\s*\(.*$/, "").trim().toLowerCase();
export const levelFromXp = (spent) => Math.floor(spent / 10);

export function raiseCost(from, to, step) {
  let c = 0;
  for (let r = from; r < to; r++) { const s = step(r); if (s == null) return null; c += s; }
  return c;
}

// Skills. rows: [{ name, attr, slot, level }]; slot: 1, 0, -2, -3 for a starting skill, "" for one bought with XP
// (it starts Untrained at -4). had: skill names already on the sheet (a type-only skill the GM allowed stays allowed).
export function checkSkills(rows, { step, type, xpTotal, had = [], trainedRoom = 16, untrainedRoom = 8 }) {
  const errors = [], used = {};
  let xpCost = 0, trained = 0, untrained = 0;
  const live = rows.filter(r => String(r.name ?? "").trim());
  const seen = new Set(), hadB = new Set(had.map(base));
  for (const r of live) {
    const name = String(r.name).trim(), k = base(name);
    if (seen.has(name.toLowerCase())) errors.push(`${name} is on the list twice.`);
    seen.add(name.toLowerCase());
    if (!ATTRS.includes(r.attr)) errors.push(`Pick an attribute for ${name}.`);
    if (ONLY[k] && ONLY[k] !== type && !hadB.has(k)) errors.push(`${name.replace(/\s*\(.*$/, "")} is for ${ONLY[k]}s only.`);
    const slot = r.slot === "" || r.slot == null ? null : Number(r.slot);
    if (slot != null) used[slot] = (used[slot] || 0) + 1;
    const from = slot == null ? -4 : slot, lvl = Number(r.level);
    if (!(lvl >= from)) { errors.push(`${name} can't go below ${from > 0 ? "+" : ""}${from}.`); continue; }
    const c = raiseCost(from, lvl, step);
    if (c == null) errors.push(`${name}: ${lvl} is off the cost chart.`); else xpCost += c;
    if (lvl >= -3) trained++; else untrained++;
  }
  for (const [s, n] of Object.entries(START_SLOTS)) {
    const got = used[s] || 0, label = (+s > 0 ? "+" : "") + s;
    if (got !== n) errors.push(`Starting slots: use the ${label} slot ${n === 1 ? "once" : n + " times"} (now ${got}).`);
  }
  const need = requiredSkill(type);
  if (need && !live.some(r => base(r.name) === need.toLowerCase())) errors.push(`${type}s must have ${need}.`);
  if (trained > trainedRoom) errors.push(`Only ${trainedRoom} trained skills fit on the sheet.`);
  if (untrained > untrainedRoom) errors.push(`Only ${untrainedRoom} untrained skills fit on the sheet.`);
  if (xpCost > xpTotal) errors.push(`That costs ${xpCost} XP; you have ${xpTotal}.`);
  return { errors, xpCost, xpLeft: xpTotal - xpCost, level: levelFromXp(xpCost) };
}

// Attributes. list: [{ a, start, final }]; start: the 42-point buy (-3..+3); final: after attribute points.
export function checkAttrs(list, { step, points }) {
  const errors = [];
  let startCost = 0, used = 0;
  for (const { a, start, final } of list) {
    const c = ATTR_COST[String(start)];
    if (c == null) { errors.push(`${a}: the starting value must be from -3 to +3.`); continue; }
    startCost += c;
    if (!(final >= start)) { errors.push(`${a} can't be lower than where it started.`); continue; }
    const r = raiseCost(start, final, step);
    if (r == null) errors.push(`${a}: ${final} is off the cost chart.`); else used += r;
  }
  if (startCost > 42) errors.push(`The starting buy costs ${startCost} points; you have 42.`);
  if (used > points) errors.push(`Raises cost ${used} attribute points; you have ${points}.`);
  return { errors, startCost, used, left: points - used };
}

// The sheet only keeps final attributes and the points spent (F10), not the starting buy. Find a starting set that
// fits: lower each attribute 0-3 steps so the raises cost exactly what was spent and the buy fits in 42 (the most
// expensive buy that fits first, since characters spend all 42; then the one with the fewest raises). null when nothing fits (then start = final).
export function guessStarts(finals, spent, step) {
  let best = null;
  const go = (i, acc) => {
    if (i === ATTRS.length) {
      let sc = 0, rc = 0;
      for (const a of ATTRS) { const c = ATTR_COST[String(acc[a])]; if (c == null) return; sc += c;
        const r = raiseCost(acc[a], finals[a], step); if (r == null) return; rc += r; }
      const drop = ATTRS.reduce((t, a) => t + finals[a] - acc[a], 0); // fewest raises: the most likely starting set
      if (sc <= 42 && rc === spent && (!best || sc > best.sc || (sc === best.sc && drop < best.drop))) best = { sc, drop, starts: { ...acc } };
      return;
    }
    const a = ATTRS[i];
    for (let d = 0; d <= 3; d++) go(i + 1, { ...acc, [a]: finals[a] - d });
  };
  go(0, {});
  return best ? best.starts : null;
}

// Before -> after, one short line per change, for the summary screen.
export function respecSummary(before, after) {
  const out = [], sg = (n) => (n > 0 ? "+" : "") + n;
  for (const a of ATTRS) if (before.attrs[a] !== after.attrs[a]) out.push(`${a} ${sg(before.attrs[a])} → ${sg(after.attrs[a])}`);
  const map = (rows) => new Map(rows.filter(r => String(r.name).trim()).map(r => [String(r.name).trim().toLowerCase(), r]));
  const b = map(before.skills), n = map(after.skills);
  for (const [k, r] of n) {
    const o = b.get(k);
    if (!o) out.push(`New skill: ${r.name} ${sg(r.level)}`);
    else if (o.level !== r.level || o.attr !== r.attr) out.push(`${r.name} ${sg(o.level)} → ${sg(r.level)}${o.attr !== r.attr ? ` (now ${r.attr})` : ""}`);
  }
  for (const [k, o] of b) if (!n.has(k)) out.push(`Removed: ${o.name}`);
  if (before.level !== after.level) out.push(`Level ${before.level} → ${after.level}`);
  if (before.xpLeft !== after.xpLeft) out.push(`XP to spend ${before.xpLeft} → ${after.xpLeft}`);
  return out;
}

// Which attribute set (0-based) these starting values are, in any order; null for a custom buy.
export function setOf(starts) {
  const key = (a) => a.slice().sort((x, y) => x - y).join();
  const k = key(ATTRS.map(a => Number(starts[a])));
  const i = ATTR_SETS.findIndex(s => key(s) === k);
  return i < 0 ? null : i;
}

// Pick a set: its values go on the attributes in order, and any raises bought with attribute points ride along.
export function applySet(rows, set) {
  return rows.map((r, i) => ({ ...r, start: set[i], final: set[i] + (r.final - r.start) }));
}
// Inside a set, giving an attribute another value swaps it with the attribute that had it (the set stays whole).
export function swapInSet(rows, idx, v) {
  const out = rows.map(r => ({ ...r })), me = out[idx], j = out.findIndex((r, i) => i !== idx && r.start === v);
  const gain = (r) => r.final - r.start;
  if (j >= 0) { const o = out[j], g = gain(o); o.start = me.start; o.final = o.start + g; }
  const g = gain(me); me.start = v; me.final = v + g;
  return out;
}

// Skills that need a specialty (Jake, Dec 6: Academic Specialty in RESPEC had no way to say which subject).
// bases: the Skill List names ("Academic Specialty (Choose One)", "Pilot (Choose One: Spacecraft, ...)").
// The sheet keeps them as "Academic Specialty (Botany)". specSplit: { base, spec, opts } for such a skill, else null.
export function specSplit(name, bases) {
  const nm = String(name ?? "").trim(), lo = nm.toLowerCase();
  if (!nm) return null;
  for (const b of bases || []) {
    if (!needsSpec(b)) continue;
    const head = baseShort(b).toLowerCase(), opts = chooseOpts(b);
    if (lo === String(b).toLowerCase() || lo === head) return { base: b, spec: "", opts };
    const m = nm.match(/^(.*?)\s*\((.*)\)\s*$/);
    if (m && m[1].trim().toLowerCase() === head && !/^choose one/i.test(m[2])) return { base: b, spec: m[2].trim(), opts };
  }
  return null;
}
export const specName = (base, spec) => String(spec || "").trim() ? `${baseShort(base)} (${String(spec).trim().slice(0, 40)})` : baseShort(base);
export function specErrors(rows, bases) {
  const out = [];
  for (const r of rows) { const sp = specSplit(r.name, bases); if (sp && !sp.spec) out.push(`${baseShort(sp.base)}: pick which kind${sp.opts ? ` (${sp.opts.join(", ")})` : ", e.g. Botany"}.`); }
  return out;
}
