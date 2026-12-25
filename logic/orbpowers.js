// ORB PSALM POWERS (Dec 24 2026): what the Orb Psalm types' powers do, and how every power reads in an Orb Psalm room.
// Pure: no page, no Owlbear. shared.js (table cards) and index.html (power box, active bars) use it.
import { sameName } from "./name.js";

// Table cards. Keys are the automation names (logic/orbterms.js POWER_ALIAS): "hit and fade" is Slip Between here.
export const ORB_CARDS = {
  "kill shot": { c: "ksa", t: "THE KILLING STROKE", s: "The crowd goes quiet. Next attack: +, +, +, +" },
  "hit and fade": { c: "dm", t: "SLIP BETWEEN", s: "They step into the thin space behind the world" },
  "borrowed face": { c: "wr", t: "WEAR THEIR FACE", s: "The face is right. What's under it isn't" },
  "tapping the quietwire": { c: "dp", t: "WHISPERS OF THE HUNT", s: "Someone in this place knows where it sleeps" },
  "appraiser's eye": { c: "dp", t: "KNOW THE BEAST", s: "What it is, where it's weak, and what kills it for good" },
  "avatar": { c: "av", n: "Avatar", t: "AVATAR", s: "They become the magic itself: +1 Armor, +1 Spellcasting" },
  "commune": { c: "av", t: "COMMUNE", s: "One question for their god. A vision answers, in riddles" },
  "spirit walk": { c: "rv", t: "SPIRIT WALK", s: "The body falls still. Something cold drifts through the walls" },
  "corpse walk": { c: "rv", t: "CORPSE WALK", s: "The dead get back up, and they don't feel pain" },
  "death burst": { c: "rv", t: "DEATH BURST", s: "The corpse bursts in a wave of grave-cold" },
  "echo of the dead": { c: "rv", t: "ECHO OF THE DEAD", s: "A ghost answers the call" },
  "weak spot": { c: "dm", t: "WEAK SPOT", s: "The whole party gets +2 to hit it", lab: 1 }, // the label names the enemy
  "weak spot broken": { c: "cdg", t: "SOMETHING BREAKS", s: "Player and GM: what gives way?", lab: 1 },
  "followed": { c: "dm", t: "SOMETHING FOLLOWS", s: "A thing from the thin space came back with them. The GM decides what it wants" },
  "swarm of bats": { c: "wr", t: "SWARM OF BATS", s: "A hundred wings where they stood. Blows pass through the bats" },
  "beast shape": { c: "rv", t: "BEAST SHAPE", s: "Bones shift. Something else looks back", lab: 1 },
  "blood sight": { c: "dm", t: "BLOOD SIGHT", s: "One taste, and the blood gives its owner away" },
  "name on the bills": { c: "dp", t: "NAME ON THE BILLS", s: "Someone here knows that name" },
  "feat of strength": { c: "dp", t: "FEAT OF STRENGTH", s: "No magic. Only muscle, and it holds" },
  "do you know who i am?": { c: "dp", t: "DO YOU KNOW WHO I AM?", s: "An old name still opens doors", lab: 1 },
  "an expensive education": { c: "dp", t: "AN EXPENSIVE EDUCATION", s: "There was a tutor for this: +2 on their next skill roll" },
  "the master's lesson": { c: "ff", t: "THE MASTER'S LESSON", s: "Time stops. Two turns, before anyone else can move" },
  "the whispered name": { c: "wr", t: "THE WHISPERED NAME", s: "Something from the dark begins to follow" },
};

// The bar on the sheet while a power is on. Only what differs from New Scolos, plus the new ones.
// (t stays the automation's own title for ported powers: roll labels are matched on it, and the screen swaps the words.)
export const ORB_ACTIVE = {
  "avatar": { x: "You are your major school until the scene ends: +1 Armor Bonus and +1 Spellcasting (added to your Spellcasting rolls)." },
  "spirit walk": { x: "Your spirit is out for about ten minutes. Your body lies limp and helpless, so the party has to guard it. Any damage to it snaps you back." },
  "hit and fade": { x: "For the rest of the fight: after every attack you step behind the world until your next turn. Every attack from the sheet gets +1 (unseen). Attacks against you are -2 between your turns (blind beasts and the mindless dead ignore it). Ends when the fight ends or you mark a Critical Wound." },
  "beast shape": { t: "BEAST SHAPE", x: "You're an animal for the rest of the scene. You keep your mind, attributes and wounds. No talking, no hands, no spells. A Critical Wound or worse changes you back.", until: "manual", crit: true },
  "the whispered name": { t: "THE WHISPERED NAME", x: "Until the next dawn you always know where they are, and they feel watched. Dogs bark at them. Candles gutter when they pass.", until: "manual" },
  "an expensive education": { t: "AN EXPENSIVE EDUCATION", x: "+2 on your next skill roll from the sheet, trained or not. Not attacks, Spellcasting or Prayer. Say what your tutor taught you.", until: "manual", edu: 2 },
  "the master's lesson": { t: "THE MASTER'S LESSON", x: "Time has stopped. Move, then act. No Combat Options. Enemies still roll to defend.", until: "combat", lesson: 2 },
};
export const BEASTS = {
  wolf: { t: "WOLF", x: "Fast. Your bite counts as a two-handed melee weapon (+2 damage)." },
  raven: { t: "RAVEN", x: "You fly." },
  rat: { t: "RAT", x: "You fit anywhere a rat fits." },
};

// An Expensive Education: +2 on one skill roll, never an attack, Spellcasting, Prayer, a bare attribute or a power's own roll
const EDU_NO = /^(⚡|⚔)|^(adroitness|raw strength|intellect|charm)\b|spellcast|prayer|\bsmite\b|melee|martial art|ranged weapon|unconventional|initiative|\b(sword|knife|knives|blade|axe|club|spear|hammer|brawl|boxing|bow|crossbow|thrown)\b/i;
export const eduApplies = (label) => { const l = String(label || "").trim(); return !!l && !EDU_NO.test(l); };

// The Master's Lesson: starting next round the noble's place is right before the turn that was about to start.
// list: initEntries(md) in order; id: the noble's entry; before: whose turn it was. Returns { entry id: new sort key }.
export function lessonOrder(list, id, before) {
  const me = (list || []).find(e => e.id === id), rest = (list || []).filter(e => e.id !== id), at = rest.findIndex(e => e.id === before);
  if (!me || at < 0) return {};
  const key = (e) => typeof e.k === "number" ? e.k : e.total, r2 = (n) => Math.round(n * 100) / 100, out = {};
  if (list.findIndex(e => e.id === id) + 1 === list.findIndex(e => e.id === before)) return {}; // already there
  const L = [...rest.slice(0, at), me, ...rest.slice(at)]; let below = null;
  for (let i = L.length - 1; i >= 0; i--) { let k = L[i] === me && i + 1 < L.length ? r2(below + 0.01) : key(L[i]);
    if (below !== null && k <= below) k = r2(below + 0.01);
    if (k !== key(L[i]) || L[i] === me) out[L[i].id] = k; below = k; }
  return out;
}

// Weak Spot: the first hit that lands on the marked enemy (anyone's, armor or not) breaks something. Returns the effect or null.
export const weakHit = (list, res, hit) => hit && (list || []).find(e => /^weak spot$/i.test(e?.o || "") && !e.brk && (e.to || []).some(t => sameName(t, res?.def))) || null;

// Swarm of Bats (Jake, Dec 24): bites do one-handed damage (+1 and Raw Strength); the wolf's bite is two-handed (+2). null: not a bite.
export const biteDamage = (label, rawStr) => { const l = String(label || ""), b = /wolf's bite/i.test(l) ? 2 : /swarm of bats/i.test(l) ? 1 : 0; return b ? Math.max(0, b + (Number(rawStr) || 0)) : null; };
// Did any bite from this use land? rolls: the room's rolls; since: when the bats went out; hit: is this result a hit
export const batsBit = (rolls, me, since, hit) => (rolls || []).some(r => r?.sd && r.ts >= since && sameName(r.att, me) && /swarm of bats/i.test(r.ar?.l || "") && hit(r));

// Jake's own working notes on a type tab ("Open (Jake to decide)", "On the table (not built)"): never shown to players
export const hideRow = (label) => /^(open\s*\(|on the table\b|parked\b)/i.test(String(label || "").trim());

// The power written on a new character's sheet: the type's combat power (Orb Psalm tabs list the utility powers first)
export const mainPower = (powers) => ((powers || []).find(p => p.kind === "combat") || (powers || [])[0])?.name || "";
