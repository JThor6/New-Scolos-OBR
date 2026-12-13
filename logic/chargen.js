// Character Creator rules: attribute costs, skill slots, "Choose One" skills. Pure.
export const ATTRS = ["Adroitness", "Raw Strength", "Intellect", "Charm"];
export const ATTR_COST = { "-3": 0, "-2": 1, "-1": 3, "0": 7, "1": 14, "2": 25, "3": 41 }; // from the Starting Attribute Calculator
// its preset arrays (42 each), least to most dramatic (Dec 9, Jake): the 3 / -2 / -3 / -3 set is last
export const ATTR_SETS = [[1, 1, 0, 0], [2, -1, 0, 0], [1, 1, 1, -3], [2, 1, -1, -3], [3, -2, -3, -3]];
export const LEVEL_SLOTS = [["+1", 1, 1], ["0", 0, 3], ["-2", -2, 2], ["-3", -3, 2]]; // label, level, how many
// Dec 9 (Jake): tapping a set places its values best-first along the attributes the type needs most (order = most needed first)
export const bestPlacement = (order, set) => { const vals = set.slice().sort((x, y) => y - x), out = {}; order.forEach((a, i) => { out[a] = vals[i]; }); return out; };
export const attrCostOf = (attrs) => ATTRS.reduce((s, a) => s + ATTR_COST[String(attrs[a])], 0);
export const chooseOpts = (base) => { const m = String(base).match(/\(Choose One:\s*([^)]*)\)/i); return m ? m[1].split(/\s*,\s*/).filter(Boolean) : null; };
export const needsSpec = (base) => /\(Choose One/i.test(base);
export const baseShort = (base) => String(base).replace(/\s*\((Choose One[^)]*|Type Restricted[^)]*)\)\s*/i, " ").trim();
export const specMissing = (s) => needsSpec(s.base) && !s.spec && s.name === baseShort(s.base);
// Required skill per type (Jake, Nov 29: Hacker, Subject Zero and Revenant join Priest and Mage). null = none required.
export const REQUIRED_SKILL = { Priest: "Prayer", Mage: "Spellcasting", Hacker: "Hacking", "Subject Zero": "Telekinesis", Revenant: "Spirit Tether" };
export const requiredSkill = (type) => REQUIRED_SKILL[String(type || "").trim()] || null;
// A saved Character Creator draft whose type doesn't exist in this game (Dec 13: a New Scolos Subject Zero opened in an
// Orb Psalm room) goes back to the type pick. The name, email and attributes stay; type-specific picks and skills go.
export function fixDraftType(d, types) {
  if (!d || !d.type || types.some(t => t.trim() === String(d.type).trim())) return d;
  return { ...d, type: "", god: "", major: "", minor: "", skills: [], step: 0 };
}
