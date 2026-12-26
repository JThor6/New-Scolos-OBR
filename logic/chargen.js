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
// What a type needs from each attribute: w = weight (suggested skills 1, core / required 2, powers that roll it 2 or 1),
// fight = how much of w is only fighting skills, which every type wants. info = the type tab, list = the Skill List.
export const isFightSkill = (n) => /^(melee weapon|ranged weapon|martial arts|unconventional weapon)/i.test(String(n).trim());
export function attrNeeds(info, list) {
  const raw = String((info?.rows.find(([a]) => /^suggested skills/i.test(a)) || [])[1] || "").split(/[,;]/).map(x => x.trim()).filter(Boolean);
  const out = Object.fromEntries(ATTRS.map(a => [a, { w: 0, fight: 0, skills: [], powers: [], via: [] }]));
  // powers that roll a skill ("Roll Insight", "Attack with Prayer"): shown under that skill's attribute
  const skillOf = (t) => { const k = String(t).toLowerCase().split(/\s*[(]\s*/)[0].trim(); return list.find(x => { const b = x.name.toLowerCase(), h = b.split(/\s*[(]\s*/)[0].trim(); return h === k || b.startsWith(k + " "); }); };
  for (const p of info?.powers || []) for (const [, b] of p.rules)
    for (const m of String(b).matchAll(/(?:^|[.;:!,]\s+|\byou\s+)(?:[Rr]oll|[Aa]ttack with)\s+([A-Z][A-Za-z\/ ]*?)(?=\s+(?:to|at|against|vs\.?)\b|[.,;]|$)/g)) {
      const sk = skillOf(m[1]); if (!sk || ATTRS.includes(m[1].trim())) continue;
      const a = sk.attrs[0], nm = m[1].trim(); if (!out[a].via.some(v => v.power === p.name)) out[a].via.push({ power: p.name, skill: nm });
    }
  const AT = "(Adroitness|Raw Strength|Intellect|Charm)";
  for (const p of info?.powers || []) for (const [a, b] of p.rules) {
    const hits = new Map(); // attr -> weight; "Roll Intellect" / "Attack with Intellect" = 2, "Intellect or Raw Strength" choices = 1 each
    for (const m of String(b).matchAll(new RegExp(`(?:^|[.;:!]\\s+|\\byou\\s+)(?:roll|attack with)\\s+${AT}\\b`, "gi"))) hits.set(ATTRS.find(x => x.toLowerCase() === m[1].toLowerCase()), 2);
    for (const m of String(b).matchAll(new RegExp(`(?<!target's |their |enemy's )\\b${AT}\\s+roll\\b`, "gi"))) hits.set(ATTRS.find(x => x.toLowerCase() === m[1].toLowerCase()), 2);
    const alt = /roll/i.test(a) && String(b).match(new RegExp(`^${AT}(?:\\s*\\([^)]*\\))?\\s+or\\s+${AT}`, "i"));
    if (alt) for (const x of [alt[1], alt[2]]) { const k = ATTRS.find(y => y.toLowerCase() === x.toLowerCase()); if (!hits.has(k)) hits.set(k, 1); }
    for (const [k, w] of hits) { const have = out[k].powers.find(x => x.name === p.name);
      if (!have) { out[k].powers.push({ name: p.name, alt: w === 1 }); out[k].w += w; } else if (w === 2 && have.alt) { have.alt = false; out[k].w += 1; } }
  }
  for (const r of raw) {
    const key = r.replace(/\(.*?\)/g, "").trim().toLowerCase(), core = /\((core|required)\)/i.test(r);
    const sk = list.find(x => { const b = x.name.toLowerCase(); return b === key || b.split(/\s*[\/(]\s*/)[0].trim() === key || b.startsWith(key + " "); });
    if (!sk) continue;
    const a = sk.attrs[0]; out[a].w += core ? 2 : 1; if (isFightSkill(sk.name)) out[a].fight += core ? 2 : 1; out[a].skills.push(r.replace(/\s*\((core|required)\)/i, ""));
  }
  return out;
}
// The one or two attribute tags on a type card. Dec 26 (Jake): 5 of 8 Orb Psalm types said Adroitness only because Melee and
// Ranged count for it, so Orb Psalm leaves fighting skills out (skipFight). Where the Creator puts the best numbers
// still counts them, or fighters would start out unable to hit. A tie goes to the first in ATTRS.
export function typeTags(needs, skipFight) { if (!needs) return [];
  const w = (a) => needs[a].w - (skipFight ? needs[a].fight : 0);
  return ATTRS.filter(a => w(a) >= 1).sort((a, b) => w(b) - w(a)).slice(0, 2); }
