// Combat: Combat Options, which skills are attacks, monster attack text, who can defend. Pure.
import { sameName, woundFor, strikeBonus } from "../shared.js";
import { nm, pCell } from "./util.js";
import { monDeadCell, monDown } from "./wounds.js";
export const CO = {
  "acid touch": { s: "Auto hit by touch. For 3 rounds the target takes 1 extra wound each round (lightest box open).", fx: { end: "rounds", n: 3, foe: 1, one: 1, t: "ACID TOUCH", x: "1 extra wound each round (lightest box open)" } },
  "attack twice": { roll: "atk", two: -1, s: "Two attacks, with the same weapon or both weapons in hand. The second gets -1." },
  "auto flank": { roll: "atk", x: 1, s: "Slips into a flanking spot and attacks with +1." },
  "charge": { roll: "melee", x: 1, s: "Double move in a straight line, then a melee attack at +1." },
  "create optical illusion double": { s: "Until their next turn, each attack on them has a 50/50 chance to hit the double.", fx: { end: "turn", t: "OPTICAL DOUBLE", x: "Each attack on them flips a coin by itself. Tails: it hits the double and misses.", coin: 1 } },
  "defend a friend": { s: "They and chosen allies within 10 ft get +1 Adroitness until their next turn.", fx: { end: "turn", ally: "many", self: 1, on: "adroit", v: 1, t: "DEFEND A FRIEND", x: "+1 on Adroitness rolls" } },
  "destroy armor": { s: "Auto hit, no damage. The target's Armor Bonus is -1 for the rest of the combat.", fx: { end: "combat", foe: 1, one: 1, stack: 2, arm: -1, t: "ARMOR DESTROYED", x: "Armor Bonus -1 for the rest of the combat (counted in Success Delta)" } },
  "encourage": { s: "One player gets +1 on all their rolls until the encourager's next turn.", fx: { end: "turn", ally: "one", self: 1, on: "all", v: 1, t: "ENCOURAGED", x: "+1 on all rolls" } },
  "exchange places": { s: "Swaps places with someone, friend or enemy. Uses their movement, not their attack.", swap: 1 }, // Dec 8: the tokens trade spots, enemies too (Jake)
  "exploding hit": { roll: "atk", s: "If it hits, the damage also lands on chosen targets within 5 ft, at -1." },
  "hide in place": { s: "Builds a cocoon out of nothing and hides in it." },
  "mark enemy": { s: "Everyone gets +1 against the marked enemy until the marker's next turn.", fx: { end: "turn", foe: 1, one: 1, vs: 1, v: 1, t: "MARKED", x: "Everyone gets +1 against it" } },
  "power grab": { s: "Wraps up an enemy and holds them in place. Neither of them can move.", fx: { end: "rounds", grab: 1, foe: 1, one: 1, t: "POWER GRAB", x: "Held in place (neither can move)" } },
  "power strike": { roll: "atk", s: "On a hit, the target flies back 10 ft. Into a wall: +1 Light Wound." },
  "retaliate": { roll: "atk", s: "Hit by an enemy's attack, they strike back right away." },
  "shadow to shadow move": { s: "Steps from one shadow to another in the room, then keeps moving." },
  "shield ally": { s: "Takes an attack meant for an ally instead." },
  "stop": { s: "The target can't move until the end of its next turn.", fx: { end: "turn", foe: 1, one: 1, t: "STOPPED", x: "Movement 0 until the end of its next turn" } },
  "super jump": { s: "Jumps as if flying until their next turn. Uses their movement, not their attack.", fx: { end: "turn", t: "SUPER JUMP", x: "Flying-jump until their next turn" } },
  "weaken": { pick: [
    { u: "Weaken: -2 on its next damage", s: "The target's next damage gets -2.", fx: { end: "combat", foe: 1, one: 1, dmg: -2, t: "WEAKENED", x: "-2 on its next damage" } },
    { u: "Weaken: -1 on its attacks until my next turn", s: "The target's attacks get -1 until the weakener's next turn.", fx: { end: "turn", foe: 1, one: 1, on: "atk", v: -1, t: "WEAKENED", x: "-1 on its attacks" } }] },
};
// Dec 8 (Jake: Acid Touch is ONE target): one: 1 = a single target (Acid Touch, Destroy Armor, Mark Enemy, Power Grab, Stop, Weaken)
export const coKey = (n) => String(n || "").replace(/\([^)]*\)/g, "").trim().toLowerCase();
// Orb Psalm (Dec 24): Phantom Double is the Optical Illusion Double under its own name (it had no coin flip at all before),
// and a few lines read differently there. orb: this is an Orb Psalm room.
const DBL = CO["create optical illusion double"];
const CO_ORB = {
  "phantom double": { s: "Until their next turn, each attack on them has a 50/50 chance to strike the phantom.", fx: { ...DBL.fx, t: "PHANTOM DOUBLE", x: "Each attack on them flips a coin by itself. Tails: it strikes the phantom and misses." } },
  "hide in place": { ...CO["hide in place"], s: "Ducks into the shadows, or melts into the scenery, and is gone." },
  "exploding hit": { ...CO["exploding hit"], s: "If it hits, the blast also catches chosen targets within 5 ft, at -1." },
  "super jump": { ...CO["super jump"], s: "Leaps as if flying until their next turn. Uses their movement, not their attack." },
};
export const coDef = (n, orb = false) => { const k = coKey(n); return (orb && CO_ORB[k]) || CO[k] || CO_ORB[k] || null; };
// COP left from max (H28) and spent (H29); null when max isn't a number
export const copLeftOf = (max, spent) => { const m = parseInt(max); return isNaN(m) ? null : Math.max(0, m - (parseInt(spent) || 0)); };
// Manage Character: options known = COP points, on a slow ladder: level 1: 1, level 4: 2, level 10: 3, level 20: 4
export const copLadder = (lvl) => lvl >= 20 ? 4 : lvl >= 10 ? 3 : lvl >= 4 ? 2 : lvl >= 1 ? 1 : 0;
// COP max (Jake, Dec 8: "− made it go up"): the sheet's COP cell (H28) when it holds a number, else the level ladder
export const copMaxOf = (cell, lvl) => { const m = parseInt(cell); return isNaN(m) ? copLadder(Number(lvl) || 0) : m; };
// Skill names that count as attacks (Kill Shot, attack Combat Options), melee and ranged
export const W_MEL = /melee|martial|\b(sword|knife|knives|blade|axe|club|spear|hammer|staff|brawl|boxing|kung fu|cqc|unarmed)/i;
export const W_RNG = /ranged|unconventional|\b(rifle|pistol|gun|blaster|laser|bow|crossbow|longbow|shortbow|sling|flintlock|musket|shotgun|sniper|grenade|thrown)/i;
export const KS_ATTACK = /ranged weapon|melee weapon|martial art|unconventional weapon|\b(sword|knife|knives|blade|axe|club|spear|hammer|brawl|boxing|kung fu|cqc|unarmed|rifle|pistol|gun|blaster|laser|bow|crossbow|longbow|shortbow|sling|flintlock|musket|shotgun|sniper|grenade|thrown)/i;
// Tier rolls (Dec 9, Jake): the GM calls the tier, the player picks it (+2 / +4 / +6 / +8) and rolls. Label "... · Surge +4 (...)"
// or "... · Big feat +6 (...)". All + always makes it, all − always misses; all − on Meltdown is the Disaster. null: not a tier roll.
export function tierRoll(label, dice, total) {
  const m = /·\s*(surge|big feat)\s*\+(\d)/i.exec(String(label || "")); if (!m) return null;
  const dc = +m[2], allP = (dice || []).every(d => d > 0), allM = (dice || []).every(d => d < 0);
  const made = allP ? true : allM ? false : total >= dc;
  return { dc, made, disaster: allM && /meltdown/i.test(label) };
}
// Dec 16 (Subject Zero tab): -, -, -, - on ANY Surge or Shockwave roll is the Disaster (Shockwave isn't a tier roll, so check it here)
export const meltDisaster = (label, dice) => /^⚡\s*meltdown/i.test(String(label || "")) && /surge|shockwave/i.test(String(label || "")) && (dice || []).length > 0 && (dice || []).every(d => d < 0);
// Kill Shot (Dec 9, Jake): weapon attacks only, never Unconventional Weapons (no grenades or thrown things)
// Orb Psalm's The Killing Stroke works with any weapon, bows and thrown ones too (Dec 23). Its Ranged Weapons skill is even
// called "(Bows, Crossbows, Hand Crossbows, Thrown)", so the "thrown" rule used to switch it off for every bow (fixed Dec 24).
export const ksWeapon = (label, orb = false) => KS_ATTACK.test(String(label || "")) && !(orb ? /unconventional|grenade|\bbomb/i : /unconventional|grenade|thrown/i).test(String(label || ""));
// Meltdown's Surge missed (Subject Zero tab): what stays on the character. +4: -2 to all rolls for the scene. +6 / +8: they
// pass out and wake with -1 until they rest. +2 or the Disaster (its own card): nothing here.
export function surgeFx(dc, disaster) {
  if (disaster || dc <= 2) return null;
  return dc <= 4 ? { t: "SURGE GONE WILD", x: "-2 to all rolls for the rest of the scene (added for you)", on: "all", v: -2, end: "scene" }
    : { t: "BURNED OUT", x: "You pass out for the rest of the scene. When you wake: -1 to all rolls until you rest (added for you)", on: "all", v: -1, end: "rest" };
}
// A daily power's kind when its type tab doesn't say: these are combat, the rest utility
export const kindOfName = (name, kinds = {}) => kinds[String(name || "").toLowerCase().trim()] || (/^(kill shot|the killing stroke|slip between|weak spot|swarm of bats|the master's lesson|hit and fade|death mark|flash forward|corpse walk|meltdown|bullet stop|hijack|avatar|commune)$/i.test(String(name || "").trim()) ? "combat" : "utility");
// An encounter card's Attack and Offense cells ("Claw +2; Bite +1") -> [{ name, val, off }]
// Split an attack cell into separate attacks at line breaks, ";" and " / ", but only OUTSIDE brackets (Dec 1, Jake:
// an attack's bracketed description with its own ; or line break turned into extra rows that ran off the card)
export function splitTop(t) { const s = String(t || ""), parts = []; let d = 0, cur = "";
  for (let i = 0; i < s.length; i++) { const ch = s[i];
    if (ch === "(" || ch === "[") d++; else if ((ch === ")" || ch === "]") && d > 0) d--;
    if (!d && (ch === "\n" || ch === ";" || (ch === "/" && /\s/.test(s[i - 1] || "") && /\s/.test(s[i + 1] || "")))) { parts.push(cur); cur = ""; continue; }
    cur += ch; }
  parts.push(cur); return parts.map(x => x.replace(/\s+/g, " ").trim()).filter(x => x && x !== "-"); }
export function monAttacks(atk, off) {
  const split = splitTop;
  const offs = split(off), parts = split(atk).filter(p => p !== "-"); if (!parts.length) return [{ name: "", val: "", off: String(off || "") }];
  return parts.map((p, i) => { const o = offs.length > 1 ? (offs[i] ?? offs[0]) : String(off || "");
    const m = p.match(/^(.*?)[\s:]*([+\-−]?\d+)$/);
    if (m) return { name: m[1].replace(/[:\s]+$/, "").trim(), val: m[2], off: o };
    // "Crushing Grip +3 (what it does…)": the number before a closing bracketed description (Dec 1)
    const b = p.match(/^(.*?)[\s:]*([+\-−]?\d+)\s*(\(.*\))$/);
    if (b && b[1].trim()) return { name: (b[1].replace(/[:\s]+$/, "").trim() + " " + b[3]).trim(), val: b[2], off: o };
    return { name: p, val: "", off: o }; });
}
// A waiting attack: which attribute defends (spells can name another), and whether this name may still roll defense
export const defAttr = (w) => w?.dfa || "Adroitness";
export function canDefend(w, name) { if (!name || sameName(name, w.att) || (w.defs || []).some(d => sameName(d, name))) return false;
  return !w.tg?.length || w.tg.some(t => sameName(t, name)); }

// Which row of the encounter's Extension Tracker is this name? Exact name first; otherwise a loose match ("Hive Runner 1"
// against a row "Hive Runner"), but only when exactly one row matches. -1: not on the tracker. (Nov 27 fix)
export function monRowOf(v, name) {
  const rows = v || [], key = nm(name); if (!key) return -1;
  const hdr = Math.max(0, rows.findIndex(r => String(r?.[0] || "").trim().toLowerCase() === "name"));
  const ex = rows.findIndex((r, i) => i > hdr && nm(r?.[0]) === key); if (ex > 0) return ex;
  const loose = rows.map((r, i) => (i > hdr && sameName(r?.[0], name) ? i : -1)).filter(i => i > 0);
  return loose.length === 1 ? loose[0] : -1;
}

// Which party character does a target / token name mean? (Nov 27: a token "Tony" for the sheet "Test(Tony)" wasn't found.)
// Exact name, then a loose match ("Raxx" -> "Raxx Veldt"), then the name inside or before brackets ("Tony" / "Test" ->
// "Test(Tony)"). Each step only counts when exactly one character fits. null: not a party member.
export function partyMatch(chars, name) {
  const list = (chars || []).filter(c => c?.values), key = nm(name); if (!key) return null;
  const nameOf = (c) => pCell(c.values, "C3");
  const parts = (n) => String(n).split(/[()[\]]/).map(nm).filter(Boolean);
  for (const fits of [(c) => nm(nameOf(c)) === key, (c) => sameName(nameOf(c), name), (c) => parts(nameOf(c)).some(p => p === key || sameName(p, name))]) {
    const hit = list.filter(fits); if (hit.length === 1) return hit[0]; if (hit.length > 1) return null;
  }
  return null;
}
// Up to 4 attacks per monster (Jake, Nov 28 #42): column H (Attack) plus any header columns named "Attack 2", "Attack 3",
// "Attack 4" (or "Attack 1" in place of H). A cell can still hold several attacks split by " / ".
// Limited uses (#43): end an attack with ×2 / x2 / (2) / 2/fight / once and the GM tab counts it down. uses 0 = unlimited.
const USES = /\s*(?:[×x]\s*(\d+)|\((\d+)\)|(\d+)\s*\/\s*(?:fight|combat|day|scene)|\b(once)\b)\s*$/i;
// One target or several (Jake, Nov 30): a monster attack hits ONE target unless its name says otherwise.
// "area", "everyone", "all within", "cone" or "burst" in the name = an area attack (up to 12 targets);
// "up to 4 targets" = that many. Returns how many targets the attack can hit.
export function attackTargets(name) {
  const t = String(name || ""), up = t.match(/\bup to (\d+) (?:targets|people|enemies|foes)\b/i);
  if (up) return Math.max(1, Math.min(12, Number(up[1])));
  return /\barea\b|\beveryone\b|\ball within\b|\bcone\b|\bburst\b/i.test(t) ? 12 : 1;
}
// How many targets a character's attack or spell hits (Jake, Dec 6: Crystal Spike, "Spell attack on one target up to
// 60 ft", let him pick several: the distance looked like an area). "one target" means one; "up to N targets" means N;
// area words (area, burst, blast, radius, cone, shockwave, everyone, all in/within) mean everyone picked. A distance
// alone ("30 ft", "up to 60 ft") is range, not an area.
export function heroTargets(label, text = "") {
  const t = String(label || "") + " \n " + String(text || "");
  // Dec 24: a plain Shockwave is one target; only "Shockwave, everyone within 10 ft" (at -2) is an area
  if (/meltdown\s*·\s*shockwave/i.test(String(label || ""))) return /everyone/i.test(String(label)) ? 12 : 1;
  if (/\bone (?:target|creature|enemy|person|foe)\b|\bsingle target\b/i.test(t)) return 1;
  const up = t.match(/\bup to (\d+) (?:targets|creatures|people|enemies|foes)\b/i);
  if (up) return Math.max(1, Math.min(12, Number(up[1])));
  return /\b(?:area|burst|blast|radius|cone|shockwave|everyone|all in|all within)\b/i.test(t) ? 12 : 1;
}
// The targets an attack really hits: the first ones picked, up to what it can hit. dropped = the rest.
export function capTargets(tg, max) {
  const list = Array.isArray(tg) ? tg : [], n = Math.max(1, Number(max) || 1);
  return { keep: list.slice(0, n), dropped: list.slice(n) };
}
export function monAttackList(row, hdr) {
  const r = row || [], h = (hdr || []).map(x => String(x ?? "").trim().toLowerCase());
  const col = (n) => h.indexOf(n), a1 = col("attack 1") >= 0 ? col("attack 1") : 7;
  const cells = [r[a1], ...["attack 2", "attack 3", "attack 4"].map(n => col(n) >= 0 ? r[col(n)] : "")];
  const split = splitTop;
  // Dec 15: the newer layout has Attack 1 | Attack 2 | Attack 3 in H, I, J, each with "(+N dmg)": no Offense column
  const offCol = h.length && /^attack/.test(h[8] || "") ? -1 : 8, offs = offCol < 0 ? [] : split(r[8]), out = [];
  cells.forEach((cell, ci) => split(cell).forEach(p => {
    const u = p.match(USES), uses = u ? Number(u[1] || u[2] || u[3]) || (u[4] ? 1 : 0) : 0, clean = u ? p.slice(0, u.index).trim() : p;
    const a = monAttacks(clean, "")[0], k = out.length;
    let off = ci === 0 && offs.length > 1 ? (offs[k] ?? offs[0]) : String(offs[0] ?? (offCol < 0 ? "0" : r[8] ?? ""));
    // "+3 dmg" / "+3 damage" in an attack's name IS that attack's damage bonus, in place of the Offense column
    // (Jake, Nov 30: Kessler's Chain Whip "+3 dmg" hits for +3, not his claws' +4 plus 3)
    const dm = String(a.name || "").match(/([+\-−]\d+)\s*(?:dmg|damage)\b/i);
    if (dm) { const v = parseInt(dm[1].replace("−", "-"), 10); off = (v >= 0 ? "+" : "") + v; }
    out.push({ ...a, off, uses, targets: attackTargets(a.name) });
  }));
  return out.length ? out : [{ name: "", val: "", off: offCol < 0 ? "0" : String(r[8] ?? ""), uses: 0, targets: 1 }];
}
// How a roll was built (Jake, Nov 29): the four dice, then each named bonus from the roll's label (" · Encourage +1"
// pieces), and whatever is left of the modifier goes to the skill / attribute named first. parts: [[name, value], ...]
export function rollParts(dice, mod, label, pb) {
  const ds = (dice || []).map(Number), dsum = ds.reduce((a, b) => a + b, 0), faces = ds.map(d => d > 0 ? "+" : d < 0 ? "−" : "0").join(" ");
  const segs = String(label || "").split(/\s*·\s*/).map(s => s.trim()).filter(Boolean), named = [], words = [];
  const open = (t) => (t.match(/\(/g) || []).length > (t.match(/\)/g) || []).length; // a name cut off mid-bracket ("Chain Whip (15 ft, +3")
  const tidy = (t) => open(t) ? t.slice(0, t.lastIndexOf("(")).trim() : t;
  const caps = segs[0] && segs[0] === segs[0].toUpperCase() && /[A-Z]/.test(segs[0]) ? segs[0].toLowerCase().replace(/\b\w/g, c => c.toUpperCase()).replace(/\b(And|Of|The)\b/g, w => w.toLowerCase()) : "";
  let rest = Number(mod) || 0;
  segs.forEach((s, i) => {
    // a power's strike bonus: "Melee Weapon Fighting +2 risen" / "+1 unseen" (Corpse Walk, Disappear, Hit and Fade)
    const pw = s.match(/^(.*?)\s+([+\-−]\d+)\s+(risen|unseen)$/i);
    if (pw) { const v = Number(pw[2].replace("−", "-")); named.push([caps || pw[3][0].toUpperCase() + pw[3].slice(1), v]); rest -= v; if (pw[1]) words.push(tidy(pw[1])); return; }
    const m = i > 0 && !open(s) ? s.match(/^(.*?)\s+([+\-−]\d+)$/) : null;
    if (m) { const v = Number(m[2].replace("−", "-")); named.push([/^armor( floor)?$/i.test(m[1]) ? "Armor floor: min +1" : m[1], v]); rest -= v; return; }
    if (i > 0 && /[+\-−]\d+$/.test(s) && !open(s)) return;
    if (!/^(attack|defense|auto|initiative|gm rolled|analog)$/i.test(s) && !(i === 0 && caps && segs.length > 1)) words.push(tidy(s));
  });
  // the power's bonus got cut off the end of a long label: the power's name at the front (or the roll's own pb) still says it
  const sb = strikeBonus(label, pb); if (sb && !named.length) { named.push([caps || sb.t, sb.v]); rest -= sb.v; }
  const base = words.length ? words[words.length - 1] : segs[0] || "Modifier";
  const parts = (rest || !named.length ? [[base, rest]] : []).concat(named);
  return { dice: dsum, faces, parts, total: dsum + (Number(mod) || 0) };
}
// Armor floor (Jake, Nov 29): with armor on (Armor Bonus above 0), a defense roll's modifier is never below +1
export const defenseFloor = (mod, armor) => (Number(armor) || 0) > 0 ? Math.max(Number(mod) || 0, 1) : Number(mod) || 0;
// Initiative: is this turn skipped? (Jake's handoff, Nov 29) Dead monsters always; with koSkip on, KO'd monsters (not a
// mook's pre-marked box) and KO'd characters too. monRows: the encounter's Extension Tracker; party: the campaign's sheets.
export function turnSkip(name, monRows, party, koSkip) {
  if (!name) return false;
  const v = monRows || [], row = monRowOf(v, name);
  if (row > 0) { const r = v[row]; return monDeadCell(r) || (koSkip && monDown(r)); }
  // Nov 30 night (Jake #12): a KO'd character still gets their turn and presses END TURN; only monsters are skipped
  return false;
}
// GM re-roll of a Success Delta result (Jake, Nov 29): roll the attack ("a") or the defense ("d") again with the same
// modifier, and work the result out again. Returns a new result that replaces the old one (rrOf), or null if the old
// one doesn't carry how its rolls were built (results from before Nov 29).
export function rerollDelta(e, side, dice, now, id) {
  // side "b" (Jake, Nov 29: re-roll everything): both rolls again, dice = 8 values (attack's 4, then defense's 4)
  if (side === "b") {
    if (!e?.ar || !e?.dr || !Array.isArray(dice) || dice.length !== 8) return null;
    const a = rerollDelta(e, "a", dice.slice(0, 4), now, id); const n0 = a && rerollDelta(a, "d", dice.slice(4), now, id);
    if (!n0) return null; n0.rrOf = e.id; n0.rr = "b"; if (n0.delta >= 0 && e.blk) n0.blk = e.blk; return n0;
  }
  const src = side === "a" ? e?.ar : e?.dr; if (!src || !Array.isArray(dice) || dice.length !== 4) return null;
  const tot = dice.reduce((x, y) => x + y, 0) + (Number(src.m) || 0);
  const at = side === "a" ? tot : e.at, dt = side === "d" ? tot : e.dt;
  const n = { ...e, id, ts: now, rrOf: e.id, rr: side, at, dt, delta: at - dt, total: at - dt,
    ar: side === "a" ? { ...src, d: dice.slice() } : e.ar, dr: side === "d" ? { ...src, d: dice.slice() } : e.dr };
  if (at - dt < 0) delete n.blk; // Stone Skin / Deflect only stop a hit; a miss doesn't use them
  return n;
}

// Monster daily powers (Jake, Nov 29): header columns "Daily", "Daily 1", "Daily 2"... on the encounter sheet, one power
// per cell: "Name: what it does". "(after hurt)" / "after injured" in it: only once the monster has taken any damage.
// A re-roll power ("re-roll" in it) re-rolls the last attack result. Each is once per day (New Day / Reset give it back).
export function monDailies(row, hdr) {
  const r = row || [], h = (hdr || []).map(x => String(x ?? "").trim().toLowerCase()), out = [];
  h.forEach((t, i) => { if (!/^daily\b/.test(t)) return; const cell = String(r[i] ?? "").trim(); if (!cell || cell === "-") return;
    const m = cell.match(/^([^:]{1,40}):\s*(.*)$/s), name0 = (m ? m[1] : cell.split(/\s+/).slice(0, 3).join(" ")).trim();
    const hurt = /\(?after (?:hurt|injured|damage)|once (?:hurt|injured)\)?/i.test(cell);
    out.push({ name: name0.replace(/\s*\((?:after|once)[^)]*\)\s*/i, "").trim(), text: (m ? m[2] : cell).trim(), hurt, rewind: /re-?roll/i.test(cell) }); });
  return out;
}
// Catchphrase (Jake, Nov 29): an encounter sheet column headed "Catchphrase". The first time that monster is hurt in a
// fight it says it, as a 💬 condition label over its token; any other condition label put on it takes the 💬 off.
export const SAY = "💬 ";
export function monCatchphrase(row, hdr) {
  const i = (hdr || []).findIndex(x => /^(catch\s*-?\s*phrase|hurt\s*line|first\s*hurt)/i.test(String(x ?? "").trim()));
  const t = i >= 0 ? String(row?.[i] ?? "").trim().replace(/^["“”']+|["“”']+$/g, "") : "";
  return t && t !== "-" ? t.slice(0, 60) : "";
}
// Power timing (Jake, Nov 29): from a type tab's rows, every "Timing" line under an Extraordinary Power, plus any other row
// whose text says whether it takes your action (Priest invocations, Commune in combat, casting a spell). [{ power, text }]
export function powerTimings(values) {
  const out = [], t = (r, i) => String(r?.[i] ?? "").trim();
  let pw = "";
  for (const r of values || []) {
    const a = t(r, 1), b = t(r, 2); if (!a) continue;
    if (/^extraordinary power|^meltdown option/i.test(a) && b) { pw = b; continue; }
    if (/^timing$/i.test(a) && b) { out.push({ power: pw || "Power", text: b }); continue; }
    const m = b.match(/[^.]*\b(take|takes|taking) your action[^.]*\./i); if (!m) continue;
    const name = /^in combat$/i.test(a) ? `${pw} (in combat)` : /^(what it does)$/i.test(a) ? pw : a === a.toUpperCase() ? a.charAt(0) + a.slice(1).toLowerCase() : a;
    out.push({ power: name, text: m[0].trim() });
  }
  return out;
}
// Corpse Walk's death burst (Revenant tab): no roll, Damage Bonus +3 minus the target's Armor Bonus -> wound level (0 = none)
export const deathBurstWound = (ab) => woundFor(3 - (Number(ab) || 0));
// Hit and Fade (Wraith): it ends once the track has a Critical Wound or worse (boxes 4-6 of LW LW LW MW CW KO D)
export const fadeEnds = (track) => !!(track?.[4] || track?.[5] || track?.[6]);
// Attacks at a Faded Wraith are -2, unless the attacker doesn't hunt by sight (Blind). An area attack that also hits
// someone else isn't changed (one roll for everyone): the GM takes the -2 off by hand for the Wraith.
// Who has Hit and Fade on: the other players (party metadata), this player's published power (player metadata: the same
// in every one of their windows), and this window's own sheet. Nov 30 fix: without the published one, the GM's other
// windows disagreed with the main panel and took the Faded label off again and again (it blinked).
export function fadedWho(partyAct, selfPub, localAct, myName, power = "hit and fade") { // power: Disappear Completely too (Dec 2)
  const out = [];
  const own = localAct ? (localAct.who || myName) : ""; // the power remembers its owner (Nov 30: not whoever this window rolls for)
  for (const p of [...(partyAct || []), selfPub, localAct && own ? { name: own, n: localAct.n } : null])
    if (p?.n === power && p.name && !out.some(n => String(n).trim().toLowerCase() === String(p.name).trim().toLowerCase())) out.push(p.name);
  return out;
}
export const fadedPenalty = (targets, isFaded, blindAttacker) =>
  !blindAttacker && targets?.length && targets.every(n => isFaded(n)) ? -2 : 0;
// Auto damage: which copy of the encounter has this monster? (Nov 30: "couldn't find Chrome Ward Enforcer 3": the window
// running auto damage had an old copy.) Tries this window's copy, then the newest saved copy in this browser.
// Returns { vals, row } or null.
export function encounterWith(name, local, saved) {
  for (const v of [local, saved]) { if (!v) continue; const r = monRowOf(v, name); if (r > 0) return { vals: v, row: r }; }
  return null;
}
// Jake, Nov 30 (NEXT didn't skip dead Chop Dog 1; the second screen and the main one disagreed): every GM window skips
// by the same list, the one the window that last changed the encounter shared with the room. tags = { dead:[], down:[] }.
// Returns true / false, or null when the shared list doesn't know that name (then the window's own copy decides).
export function turnSkipTags(name, tags, koSkip) {
  if (!name || !tags || !Array.isArray(tags.dead)) return null;
  const k = String(name).trim().toLowerCase(), has = (a) => (a || []).some(n => String(n).trim().toLowerCase() === k);
  if (has(tags.dead)) return true;
  if (has(tags.down)) return !!koSkip;
  return has(tags.up) ? false : null;
}
// Jake, Nov 30: finishing someone who's down. Melee on a KO'd target = Coup de grâce (no roll, instant death). A ranged
// shot at a KO'd target that hits (beats 0: they can't defend) kills them. Melee or ranged, from the attack's label.
const RANGED_WORDS = /\branged\b|pistol|rifle|gun|smg|shotgun|bow\b|crossbow|sling|throw|thrown|blaster|laser|cannon|missile|rocket|grenade|\bshot\b|shoot|\d+\s*ft\b|spell|smite|blast|bolt|ray\b|beam/i;
const MELEE_WORDS = /\bmelee\b|unarmed|brawl|martial|fist|punch|kick|claw|bite|jaw|blade|sword|knife|axe|club|whip|chain|hammer|spear|staff|dagger|katana|baton|tooth|fang|talon/i;
export function attackKind(label) {
  const s = String(label || "");
  if (/\branged\b/i.test(s)) return "ranged";
  if (/\bmelee\b/i.test(s)) return "melee";
  if (RANGED_WORDS.test(s)) return "ranged";
  if (MELEE_WORDS.test(s)) return "melee";
  return "";
}

// The attack or power a roll was made with, for the Success Delta card (Jake, Nov 30 night #2: "hard to tell what it
// is"). No details: a monster's range, damage or special effect in brackets stays hidden from the table.
const GENERIC_SEG = /^(attack|defense|auto|analog|gm rolled|cast|fizzled|wild magic|cast, one size up!)$/i;
export function attackName(label) {
  const segs = String(label || "").split("·").map(x => x.replace(/^⚡\s*/, "").trim()).filter(Boolean);
  let pre = "", i = 0;
  if (segs[0] && /^[A-Z][A-Z !']+$/.test(segs[0]) && segs[0].length > 3 && !GENERIC_SEG.test(segs[0])) { pre = segs[0].toLowerCase().replace(/\b\w/g, c => c.toUpperCase()).replace(/\b(And|Of|The)\b/g, w => w.toLowerCase()); i = 1; }
  if (/^spellcasting$/i.test(segs[i] || "") && segs[i + 1]) i++;
  let n = "";
  for (; i < segs.length; i++) { const sg = segs[i]; if (GENERIC_SEG.test(sg)) continue; n = sg; break; }
  if (pre && /^(Smite|Meltdown)$/i.test(pre)) n = "";
  n = n.replace(/\s+[+\-−]\d+\s+(unseen|risen)\b.*$/i, "").replace(/\s*\(.*$/, "").replace(/\s+[+\-−]\d+$/, "").trim();
  if (!pre && /^(smite|meltdown)$/i.test(n)) return n[0].toUpperCase() + n.slice(1).toLowerCase();
  return pre && n ? `${pre} · ${n}` : pre || n;
}

// Big bad guys dying (Jake, Nov 30 night #15): monsters whose Kind says Boss (or Leader / Named / Lieutenant) that are
// Dead now and weren't before. was / now: the shared monster tags ({ dead: [names] }); kinds: { name: kind }
export const BOSS_KIND = /boss|leader|named|lieutenant|villain/i;
export function bossFalls(was, now, kinds) {
  const before = new Set(((was && was.dead) || []).map(n => String(n).toLowerCase()));
  if (!was || (was.enc && now?.enc && was.enc !== now.enc)) return []; // first look or a new encounter: nobody "just" died
  return ((now && now.dead) || []).filter(n => !before.has(String(n).toLowerCase()) && BOSS_KIND.test(String((kinds || {})[n] || "")));
}
// A boss's last words: an optional "Death Line" column on the Extension Tracker (header row), like Catchphrase
export function monDeathLine(row, hdr) {
  const i = (hdr || []).findIndex(x => /^(death\s*-?\s*line|last\s*words)$/i.test(String(x ?? "").trim()));
  const t = i >= 0 ? String(row?.[i] ?? "").trim().replace(/^["“”']+|["“”']+$/g, "") : "";
  return t && t !== "-" ? t.slice(0, 70) : "";
}

// Enemy lines (Dec 1 bug hunt): optional encounter sheet columns the GM fills in. "Catchphrase" (or "Hurt Line"): the
// first time it's hurt. "Critical Line": the first time it reaches Critical Wound or KO'd. "Death Line": when it dies.
// box: the Vitality Track box just marked (0-2 Light, 3 Medium, 4 Critical, 5 KO'd, 6 Dead). Returns { kind, text } or null.
export function monLineFor(row, hdr, box) {
  if (box == null || box < 0) return null;
  if (box === 6) { const t = monDeathLine(row, hdr); return t ? { kind: "dead", text: t } : null; }
  if (box >= 4) { const i = (hdr || []).findIndex(x => /^(critical|crit)\s*-?\s*line$/i.test(String(x ?? "").trim()));
    const t = i >= 0 ? String(row?.[i] ?? "").trim().replace(/^["“”']+|["“”']+$/g, "") : "";
    if (t && t !== "-") return { kind: "crit", text: t.slice(0, 60) }; }
  const t = monCatchphrase(row, hdr); return t ? { kind: "hurt", text: t } : null;
}
// Hit and Fade / Disappear vs a Blind target (Dec 1 fix): look only at this attack's own targets, in the same order the
// roll picks them (a fresh pick, then a player's ◎ targets, then the GM's test targets). Returns the name when every one
// of them is Blind (no unseen bonus), otherwise null.
export function blindTarget(pick, pTgt, testTgt, isGM, isBlind) {
  const tg = pick?.length ? pick : !isGM && pTgt?.length ? pTgt : isGM && testTgt?.length ? testTgt : [];
  return tg.length && tg.every(n => isBlind(n)) ? tg[0] : null;
}
// Every Extraordinary Power stored in this browser for this campaign (localStorage "ns.active.<sheet>[@campaign]").
// entries: [[key, value]]. All of one browser's windows read the same list, so the GM's windows agree on who's Faded.
// live(a): optional check that a stored power is still on (a fight-long power from an old fight isn't).
export function storedActs(entries, campaign = "", live = null) {
  const out = [];
  for (const [k, v] of entries || []) {
    const m = /^ns\.active\.([^@]*)(?:@(.*))?$/.exec(String(k)); if (!m || (m[2] || "") !== (campaign || "")) continue;
    let a = null; try { a = JSON.parse(v || "null"); } catch {}
    if (a?.n && a.who && (!live || live(a))) out.push({ name: String(a.who), n: a.n });
  }
  return out;
}
// One window at a time does a job (the Faded labels, Dec 1): cur = {w, t} saved in the browser, me = this window's id.
// Held for ttl ms after its last renewal; then any window can take it.
export function leaseTake(cur, me, now, ttl = 5000) {
  const own = !cur || !cur.w || cur.w === me || now - (cur.t || 0) > ttl;
  return { own, val: own ? { w: me, t: now } : cur };
}

// A target picker tap (Jake, Dec 1): one-target options (Destroy Armor) keep only the newest pick; area pickers toggle.
export const pickToggle = (picked, n, one) => (picked || []).includes(n) ? picked.filter(x => x !== n) : one ? [n] : [...(picked || []), n];

// Picker extras (Jake, Dec 3: Corpse Walk took two tries). A body picker shows bodies only: no "Self" and no "No target"
// (both picked nothing that works). Other pickers keep them; the GM never gets "Self".
// Combat Options and the TARGET row (Jake, Dec 8): who an option is on, from the targets already picked. kind: "swap" (Exchange
// Places: anyone but you), "one" (Encourage: a friend, else you), "many" (Defend a Friend: every friend picked).
// list: the option's own buttons [{ n, pal }]. Exact name first, so "Hive Runner 1" is never "Hive Runner 10".
export function coPick(kind, targets, list, me) {
  const find = (t) => list.find(x => x.n === t) || list.find(x => sameName(x.n, t));
  const hits = [...new Set((targets || []).map(find).filter(Boolean))].filter(x => kind === "swap" ? !sameName(x.n, me) : x.pal && (kind === "one" || !sameName(x.n, me))).map(x => x.n);
  if (kind === "many") return hits;
  return hits.length ? [hits[0]] : kind === "one" ? [me] : [];
}
export const pickerExtras = (o = {}, isGM = false, me = "") => ({ self: !o.bodyOnly && !isGM && !!me, none: !o.bodyOnly });
// ---- Two ongoing powers at once (Jake, Dec 14) ----
// One combat power and one utility power can be on together. Which slot a power lives in:
const ACT_UTILITY = new Set(["disappear completely", "mind over matter", "steady hold", "spirit walk", "hive link", "beast shape", "the whispered name", "an expensive education"]);
export const actSlot = (n) => ACT_UTILITY.has(String(n || "").trim().toLowerCase()) ? "u" : "c";
// What the powers that are on do together. names: the powers on; defs: the ACTIVE table.
// Armor adds up; the unseen bonus counts once (Hit and Fade over Corpse Walk over Disappear Completely);
// hold / hurt if either has it; armT: the title of the power giving the armor.
export function actMerge(names, defs) {
  const ds = (names || []).map(n => defs[n]).filter(Boolean); if (!ds.length) return null;
  if (ds.length === 1) return ds[0];
  const sd = ds.find(d => d.strike && d.every) || ds.find(d => d.strike && d.keep) || ds.find(d => d.strike) || ds[0];
  const m = { ...sd }, arm = ds.filter(d => d.armor);
  delete m.armor; if (arm.length) { m.armor = arm.reduce((a, d) => a + d.armor, 0); m.armT = arm.map(d => d.t).join(" + "); }
  const sk = ds.find(d => d.skill); if (sk) m.skill = sk.skill; else delete m.skill;
  if (ds.some(d => d.hold)) m.hold = true;
  if (ds.some(d => d.hurt)) m.hurt = true;
  return m;
}
// A player's published powers ({ name, n, bat, n2 }) as one entry per power, for the Party view, Faded labels and auras
export const actSplit = (list) => (list || []).flatMap(p => !p ? [] : p.n2 ? [{ name: p.name, n: p.n, ...(p.bat ? { bat: p.bat } : {}) }, { name: p.name, n: p.n2 }] : [p]);
// Hijack → Overclock the crew (Jake, Dec 14): every ally's weapon +2 Damage Bonus for one round, then the gear smokes.
// In a fight it ends when the Hacker's turn comes round again; out of a fight it lasts until someone taps ✕.
export const overclockFx = (inFight) => ({ t: "OVERCLOCK", x: "+2 Damage Bonus on every weapon for one round, then the gear smokes", on: "dmg", v: 2, ...(inFight ? { end: "rounds", n: 1 } : { end: "turn" }) });
// the crew it goes on: everyone in the party, once each, the Hacker too
export const overclockCrew = (names, me = "") => { const seen = new Set(), out = [];
  for (const n of [me, ...(names || [])]) { const k = String(n || "").trim().toLowerCase(); if (k && !seen.has(k)) { seen.add(k); out.push(String(n).trim()); } }
  return out; };

// An attack Combat Option (Weaken, Destroy Armor…) asks who it's on before the roll. That pick is also the attack's
// target, so the roll doesn't ask again (Jake, Dec 15: GM rolling Mort from the Party card was asked twice).
// playerView: the roller's own sheet (targets live in pTgt); otherwise the GM's one-roll pick (pickTg).
export function coRollTargets(foes, playerView, pTgt) {
  const f = (foes || []).filter(Boolean), cur = pTgt || [];
  if (!f.length) return { pTgt: cur, pickTg: null };
  return playerView ? { pTgt: cur.length ? cur : f.slice(), pickTg: null } : { pTgt: cur, pickTg: f.slice() };
}
// Rolls that are aimed at someone (attacks, Smite, attack spells and powers). Dec 15: Smite anywhere in the label, so
// Commune's free Smite ("⚡ Commune · Free Smite (Prayer)") asks for its target too.
// Dec 24: Meltdown's Surge is a feat, not an attack. It used to ask "who are you aiming at?" and then ignore the answer.
export const atkLabel = (l) => /meltdown\s*·\s*surge/i.test(String(l || "")) ? false : KS_ATTACK.test(String(l || "")) || /\bsmite\b|spellcast|meltdown|burn their gear/i.test(String(l || ""));
// Dec 15 (Jake): pick the power, then the target, THEN roll. Never roll and then pick. The ask comes before the roll
// whether TARGETS is ON or OFF (OFF only hides the target row). picked: targets already chosen (map click, target row,
// area picker); noAsk: this attack already asked and "No target" was the answer.
export function askTargetFirst({ label, standalone, whoName, picked, noAsk }) {
  return !standalone && !whoName && !(picked > 0) && !noAsk && atkLabel(label);
}

// A roll's label, kept to what the cards show. Too long: the skill's own list goes first ("Melee Weapon Fighting (Swords, Axes,
// Knives, Poles) +2 risen" lost its "+2 risen"), then the end is cut.
export const fitLabel = (label, max = 60) => { const s = String(label || ""); return s.length <= max ? s : s.replace(/\s*\([^()]*,[^()]*\)/, "").slice(0, max); };
// HIGHLIGHT COMBAT SKILLS (Jake, Dec 25): which skills on a sheet are the obvious ones in a fight. list: [{ n, trained }] in sheet order;
// returns the places to light up. Trained ones only; someone with no trained fighting skill gets the untrained ones instead.
export const isFightSkill = (n) => !!n && (!!atkLabel(String(n)) || /^(spellcasting|prayer|telekinesis)\b/i.test(n));
export function fightSkills(list) { const all = (list || []).map((s, i) => [s, i]).filter(([s]) => isFightSkill(s?.n)), t = all.filter(([s]) => s.trained); return (t.length ? t : all).map(([, i]) => i); }
