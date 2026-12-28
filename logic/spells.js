// Mage spells: sizes, odds, what a spell's text means, and which spells do something by themselves. Pure.
export const SPELL_SIZES = [["Trick", 0, 0, null], ["Small", 2, 2, 3], ["Medium", 4, 4, 3], ["Large", 6, 6, 4], ["Huge", 8, 8, 5]]; // name, SP, difficulty, Damage Bonus (Mage tab)
// 4 dice: chance the total meets or beats the difficulty
export const FUDGE = [1, 4, 10, 16, 19, 16, 10, 4, 1]; // ways to roll -4..+4, out of 81
export const castOdds = (mod, diff) => Math.round(100 * FUDGE.reduce((a, w, i) => a + (i - 4 + mod >= diff ? w : 0), 0) / 81);
// "Major school: Cryo" / "Minor school: Ion" lines in Notes (the Character Creator writes them)
export function schoolsFromNotes(cells) {
  const out = { major: "", minor: "" };
  for (const c of cells) { const s = String(c || "");
    const a = s.match(/major school:\s*([A-Za-z ]+)/i), b = s.match(/minor school:\s*([A-Za-z ]+)/i);
    if (a && !out.major) out.major = a[1].trim(); if (b && !out.minor) out.minor = b[1].trim(); }
  return out;
}
// What a spell's text says about rolling it: an attack (Damage Bonus, against which attribute) and whether it hits several
export function spellMath(x) {
  const vs = String(x).match(/spellcasting vs\.?\s*(?:its |the highest |their )?(adroitness|raw strength|intellect|charm)/i);
  const db = String(x).match(/damage bonus\s*\+?(\d+)/i);
  const area = /everyone|up to \d+ targets|each\b|a group|squad/i.test(x);
  const dfa = vs ? vs[1].replace(/\b\w/g, c => c.toUpperCase()) : "";
  return { atk: !!(vs && db && !/crossing it|steps on it|leaving it|in its path/i.test(x)), db: db ? +db[1] : null, dfa, area, vs: !!vs };
}
// Nov 29 #38: Stone Skin, Deflect and Heat Shimmer can go on anybody (the picked / selected target, else the caster)
export const SPELL_FX = {
  "ice armor": { who: "ally", end: "combat", on: "armor", v: 1, x: "+1 Armor Bonus for the scene", tag: "+1 armor" },
  "gem armor": { who: "ally", end: "combat", on: "armor", v: 1, x: "+1 Armor Bonus for the scene", tag: "+1 armor" },
  "fire shield": { who: "self+", end: "combat", on: "armor", v: 2, x: "+2 Armor Bonus for the scene (you and allies within 10 ft)", tag: "+2 armor" },
  "crystal fortress": { who: "self+", end: "combat", on: "armor", v: 2, x: "+2 Armor Bonus while inside the bunker", tag: "+2 armor" },
  "stone skin": { who: "ally", end: "combat", once: 1, nohit: 1, x: "The next hit against them does no damage", tag: "blocks a hit" },
  "deflect": { who: "ally", end: "combat", once: 1, nohit: 1, ranged: 1, x: "The next ranged attack against them misses", tag: "blocks a shot" },
  "heat shimmer": { who: "ally", end: "turn", once: 1, on: "adroit", v: 1, x: "The next attack against them is at -1 (their dodge gets +1)", tag: "dodge +1" },
  "mirror images": { who: "self", end: "combat", coin: 1, uses: 3, x: "3 copies: each attack has a 1 in 2 chance of popping a copy instead", tag: "3 copies" },
  "burning blade": { who: "ally", end: "combat", on: "dmg", v: 1, x: "+1 Damage Bonus on their weapon for the scene", tag: "+1 damage" },
  "sharpen": { who: "ally", end: "combat", on: "dmg", v: 1, x: "+1 Damage Bonus on their blade for the scene", tag: "+1 damage" },
  "shroud": { who: "ally", end: "combat", on: "sneak", v: 1, x: "+1 to Sneak for the scene", tag: "+1 sneak" },
  "veil the crew": { who: "party", end: "combat", on: "sneak", v: 1, x: "+1 to Sneak for the scene (the whole crew)", tag: "+1 sneak" },
  "numb": { who: "foe", end: "combat", once: 1, on: "atk", v: -1, x: "-1 to their next attack", tag: "-1 next attack" },
  "drain": { who: "foe", end: "combat", on: "all", v: -1, x: "-1 to all their rolls for the scene", tag: "-1 all rolls" },
  "weaken": { who: "foe", end: "combat", on: "all", v: -1, x: "-1 to all their rolls for the scene", tag: "-1 all rolls" },
  "break armor": { who: "foe", end: "combat", arm: -99, x: "No Armor Bonus for the scene", tag: "armor gone" },
  "smoke screen": { who: "none", end: "combat", x: "Everyone attacks at -2 inside the gas (scene)", tag: "-2 inside" },
  "frozen room": { who: "none", end: "combat", x: "Everyone but the caster rolls at -1 in this room (scene)", tag: "-1 in room" },
  "slow time": { who: "foe", end: "turn", x: "They act last in the round until the caster's next turn", tag: "act last" },
  "storm sense": { who: "party", end: "manual", x: "Can't be caught off guard by an ambush today", tag: "no ambush" },
};
SPELL_FX["veil the party"] = { ...SPELL_FX["veil the crew"], x: "+1 to Sneak for the scene (the whole party)" }; // Orb Psalm's name (Dec 24)
// Dec 28 (Jake): in Orb Psalm, Frozen Room only slows dodging. The spell's own text decides, so New Scolos keeps its version.
const ADROIT_ROOM = { ...SPELL_FX["frozen room"], x: "Everyone but the caster, the party too, rolls Adroitness at -1 in this room (scene)", tag: "-1 Adroitness in room" };
export const spellFx = (n, text = "") => { const k = String(n || "").trim().toLowerCase(); return k === "frozen room" && /adroitness/i.test(text) ? ADROIT_ROOM : SPELL_FX[k] || null; };
// Spells that pin someone in place (Jake, Dec 6: Void Grasp hit two enemies and nothing showed). "They can't move until
// they make Raw Strength at +4" (Void Grasp, Bury), "stuck until they break out (Raw Strength at +6)" (Ice / Stone
// Prison). Returns { attr, diff, word } or null. A door that "takes Raw Strength at +4 to open" is not a hold.
export function holdOf(x) {
  const t = String(x || "");
  const m = t.match(/\b(can'?t move|stuck)\b[^.]*?\buntil they (?:make|break out)\s*\(?\s*(Adroitness|Raw Strength|Intellect|Charm) at \+?(\d+)/i);
  if (!m) return null;
  const attr = m[2].replace(/\b\w/g, c => c.toUpperCase()).replace("Raw strength", "Raw Strength");
  return { attr, diff: Number(m[3]), word: /stuck/i.test(m[1]) ? "Trapped" : "Pinned" };
}
// the label over a held token
export const HOLD_MARK = "🕸 ";
export const holdLabel = (spell, h) => `${HOLD_MARK}${h.word} · ${spell} · ${h.attr} +${h.diff} to break free`;
// Spells the target resists right away (Jake, Dec 6): "They lose their next action unless they make Raw Strength at +2"
// (Stun Touch), "Everyone ... who fails Adroitness at +2 is blind until their next turn" (Flare), "who fails Intellect at
// +4 falls asleep for the scene" (Dream Gas). ends: "start" = wears off when their next turn starts, "after" = when their
// next turn ends (they lost that turn), "scene" = until the GM takes it off or the fight ends.
export function saveOf(x) {
  const t = String(x || ""), cap = (a) => a.replace(/\b\w/g, c => c.toUpperCase());
  let m = t.match(/\bunless they make (Adroitness|Raw Strength|Intellect|Charm) at \+?(\d+)/i), what = "";
  if (m) what = t.slice(0, m.index); else { m = t.match(/\bwho fails (Adroitness|Raw Strength|Intellect|Charm) at \+?(\d+)\s*(.*?)(?:\.|$)/i); if (m) what = m[3]; }
  if (!m) return null;
  const w = what.toLowerCase(), base = { attr: cap(m[1].toLowerCase()), diff: Number(m[2]) };
  if (/lose (their|its) next action/.test(w)) return { ...base, word: "Stunned", fail: "loses their next action", ends: "after" };
  if (/blind/.test(w)) return { ...base, word: "Blinded", fail: "blind until their next turn", ends: "start" };
  if (/asleep/.test(w)) return { ...base, word: "Asleep", fail: "asleep for the scene", ends: "scene" };
  return { ...base, word: "Affected", fail: what.trim().replace(/^(is|are)\s+/i, ""), ends: /for the scene/.test(w) ? "scene" : "start" };
}
export const SAVE_MARK = "⚡ ";
export const saveLabel = (spell, s) => `${SAVE_MARK}${s.word} · ${spell}`;
