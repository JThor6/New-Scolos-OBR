import { RING_ITEM, ringPlan, ringSpot } from "./logic/pogring.js";
import { ringFile } from "./logic/ringlook.js";
import { ringWear } from "./logic/ringname.js";
import { spotPlan, spotTop } from "./logic/spot.js";
import { msgsFor, msgLabel, msgImgHtml, MSG_PIC_CSS, msgText, msgAdd, msgTargetOk } from "./logic/msgs.js";
import { feelResult } from "./logic/feeling.js";
import { roomFit } from "./logic/room.js";
import { notesStep, clockTick, notesWithClock, notesHtml } from "./logic/notes.js";
import { myNotesAdd } from "./logic/pnotes.js";
import { sameName } from "./logic/name.js";
import { ORB_CARDS } from "./logic/orbpowers.js";
// Shared roll storage: each player keeps their own last rolls in room metadata.
// Per-player keys mean two people rolling at once never overwrite each other.
export const NS = "com.newscolos.dice";
export const KEEP = 10; // rolls kept per player (room metadata is capped at ~16 kB total)

export function rollKey(playerId) { return `${NS}/rolls/${playerId}`; }

// GM SCREEN's CLEAR buttons (Jake, Nov 26) put a time here for the whole room: { r: rolls cleared at, s: Success Deltas cleared at }
export const CLEARED = `${NS}/cleared`;
// Each browser's clock can be a little off, so a clear is cut per player, by that player's own newest roll at the time
// (cut.p[pid]). Players with nothing in the room then: anything over 5 minutes older than the clear. (Nov 26 fix: a GM clock
// ahead of a player's made that player's next rolls look "cleared", so their defense rolls went missing.)
export const isCleared = (r, c) => { if (!c || !r) return false; const cut = r.sd ? c.s : c.r; if (!cut) return false;
  const ts = r.ts || 0; if (typeof cut === "number") return false; // old-style marks (one clock for everyone) are ignored
  const own = cut.p?.[r.pid]; return own != null ? ts <= own : ts <= (cut.t || 0) - 5 * 60e3; };
// GM-only CLEAR button (Jake, Nov 26): k "r" = rolls, "s" = Success Delta results, "rs" = both. Tap, then ARE YOU SURE? within 4 s.
// Clears it for everyone in the room: a time mark in room metadata (every browser drops older entries from its own log) and
// the saved rolls in the room are emptied too.
// CLEAR (Jake, Nov 29): only on your own screen, never for the table. Anyone can clear, and ↶ UNDO brings it all back.
// What's hidden is a list of roll ids per screen (no clocks involved), so new rolls always show.
const myClrKey = (roomId) => "ns.myClr@" + (roomId || "local");
export function myClr(roomId) { try { const c = JSON.parse(localStorage.getItem(myClrKey(roomId)) || "{}"); return { r: c.r || [], s: c.s || [] }; } catch { return { r: [], s: [] }; } }
export const visibleRolls = (log, c) => { const r = new Set(c?.r || []), s = new Set(c?.s || []); return (log || []).filter(x => !(x.sd ? s : r).has(x.id)); };
export function clearCut(log, k, c) { const n = { r: [...(c?.r || [])], s: [...(c?.s || [])] };
  for (const x of log || []) if (x?.id && k.includes(x.sd ? "s" : "r") && !n[x.sd ? "s" : "r"].includes(x.id)) n[x.sd ? "s" : "r"].push(x.id);
  n.r = n.r.slice(-400); n.s = n.s.slice(-400); return n; }
const hasClr = (roomId, k) => { const c = myClr(roomId); return [...k].some(x => (c[x] || []).length); };
export const clearBtn = (k, label = "CLEAR", roomId = "") => `<button class="gmsclr" data-clr="${k}" data-lab="${label}" title="Clears it on your screen only (not for anyone else)">${label}</button>` +
  `<button class="gmsundo" data-undo="${k}" ${hasClr(roomId, k) ? "" : "hidden"} title="Bring back everything you cleared">↶ UNDO</button>`;
export const CLEAR_CSS = `.gmsclr { font:800 11px system-ui; letter-spacing:.5px; background:rgba(40,36,64,.8); border:1px solid #4a4170; color:#b9aee0; border-radius:6px; padding:3px 8px; cursor:pointer; }
  .gmsundo { font:800 11px system-ui; letter-spacing:.5px; background:transparent; border:1px solid #4a4170; color:#b9aee0; border-radius:6px; padding:3px 8px; cursor:pointer; margin-left:4px; } .gmsundo[hidden] { display:none; }
  .gmsclr.armed { background:rgba(91,63,158,.75); border-color:#9d86ff; color:#f0eaff; } .gmsclr:disabled { opacity:.6; cursor:default; }`;
export function bindClear(root, OBR, after) {
  root.querySelectorAll(".gmsundo").forEach(b => { if (b._bound) return; b._bound = 1; b.onclick = (ev) => { ev.preventDefault(); ev.stopPropagation();
    const room = OBR?.room?.id || "", c = myClr(room); for (const x of b.dataset.undo) c[x] = [];
    try { localStorage.setItem(myClrKey(room), JSON.stringify(c)); } catch {} b.hidden = true; after?.(b.dataset.undo); }; });
  root.querySelectorAll(".gmsclr").forEach(b => { if (b._bound) return; b._bound = 1; b.onclick = async (ev) => {
    ev.preventDefault(); ev.stopPropagation();
    const k = b.dataset.clr, lab = b.dataset.lab || "CLEAR";
    if (!b.dataset.armed) { b.dataset.armed = "1"; b.textContent = "ARE YOU SURE?"; b.classList.add("armed");
      clearTimeout(b._t); b._t = setTimeout(() => { delete b.dataset.armed; b.textContent = lab; b.classList.remove("armed"); }, 4000); return; }
    clearTimeout(b._t); delete b.dataset.armed; b.classList.remove("armed"); b.disabled = true; b.textContent = "CLEARING…";
    try {
      const room = OBR?.room?.id || "", key = "ns.rollLog@" + (room || "local");
      let log = []; try { log = JSON.parse(localStorage.getItem(key) || "[]"); } catch {}
      localStorage.setItem(myClrKey(room), JSON.stringify(clearCut(log, k, myClr(room))));
      b.textContent = "✓ CLEARED"; after?.(k);
    } catch { b.textContent = "DIDN'T CLEAR"; }
    setTimeout(() => { b.disabled = false; b.textContent = lab; }, 2000);
  }; });
}
export function allRolls(metadata) {
  const out = [];
  for (const [k, v] of Object.entries(metadata || {})) {
    if (k.startsWith(`${NS}/rolls/`) && Array.isArray(v)) out.push(...v);
  }
  out.sort((a, b) => b.ts - a.ts);
  return out;
}

// Table cards for powers that stay on (c: the look, t: card title, s: line under it)
export const POWER_CARDS = {
  "disaster": { c: "cdg", t: "☠ DISASTER ☠", s: "Everyone within 30 ft, friend or foe: 6 damage minus Armor Bonus. Then they pass out" }, // Meltdown, all minuses (Dec 24: only the roller used to see it)
  "bullet stop": { c: "bs", n: "Bullet Stop", t: "BULLET STOP ACTIVATED", s: "+2 Armor Bonus for the combat. Allies inside the 10 ft ring: +2 while it's up" },
  "avatar": { c: "av", n: "Avatar", t: "AVATAR", s: "Becomes living magic: +1 Armor, +1 Spellcasting" },
  "flash forward": { c: "ff", t: "FLASH FORWARD", s: "Sees it coming: one forced reroll every round (three a scene out of combat)" },
  "disappear completely": { c: "wr", t: "VANISHED", s: "Gone from sight" },
  "mind over matter": { c: "mm", t: "MIND OVER MATTER", s: "The world starts to float" },
  "spirit walk": { c: "rv", t: "SPIRIT WALK", s: "The body falls still. Something cold moves through the walls" },
  "corpse walk": { c: "rv", t: "CORPSE WALK", s: "The dead get back up, and they don't feel pain" },
  "death burst": { c: "rv", t: "DEATH BURST", s: "The corpse breaks apart in a ghostly shock" },
  "coup de grace": { c: "cdg", t: "☠ COUP DE GRÂCE ☠", s: "Instant death", lab: 1 }, // the label names who (Nov 30)
  "boss down": { c: "cdg", t: "☠ BOSS DOWN ☠", s: "The big one falls", lab: 1 }, // the label names who and their last words (Nov 30 night #15)
  "battle won": { c: "win", t: "⚔ BATTLE WON ⚔", s: "Every enemy is down", lab: 1 },
  "steady hold": { c: "mm", t: "STEADY HOLD", s: "Something huge stops dead in the air" },
  "hijack": { c: "dp", t: "HIJACK", s: "The tech in the room just changed sides" },
  // daily powers with no roll and nothing that stays on: a card so the table knows it was used
  "kill shot": { c: "ksa", t: "KILL SHOT ARMED", s: "Next attack: +, +, +, +" },
  "hive link": { c: "hv", t: "HIVE LINK", s: "The crew shares minds and mental skills" },
  "hit and fade": { c: "dm", t: "HIT AND FADE", s: "A blade from nowhere, then nothing" },
  "death mark": { c: "dm", t: "DEATH MARK", s: "Someone has been marked" },
  "echo of the dead": { c: "rv", t: "ECHO OF THE DEAD", s: "A ghost answers the call" },
  "appraiser's eye": { c: "dp", t: "APPRAISER'S EYE", s: "Sizing up what it's worth, and who'd pay" },
  "last rites": { c: "dp", t: "LAST RITES", s: "Jacked into a dead machine" },
  "sleeper code": { c: "dp", t: "SLEEPER CODE", s: "Something is left waiting in the system" },
  "mind touch": { c: "ff", t: "MIND TOUCH", s: "Reaching into someone's head" },
  "plant a feeling": { c: "ff", t: "PLANT A FEELING", s: "Mind Touch", lab: 1 }, // the label says which feeling and how it fits (Dec 9)
  "borrowed face": { c: "wr", t: "BORROWED FACE", s: "Wearing someone else's face" },
  "commune": { c: "av", t: "COMMUNE", s: "Asks their god one question. A cryptic vision answers" },
};
// Any other daily power: gold card with its name
// orb: an Orb Psalm room shows its own cards (logic/orbpowers.js); left out, it goes by this browser's room setting
const orbRoom = () => { try { return (sessionStorage.getItem("ns.game")??localStorage.getItem("ns.game")) === "orb"; } catch { return false; } };
export const cardOf = (n, orb = orbRoom()) => (orb && ORB_CARDS[n]) || POWER_CARDS[n] || ORB_CARDS[n] || null;
export const powerCard = (n, label, orb = orbRoom()) => n === "inv" ? { c: "inv", t: String(label || "INVOCATION"), s: "Invocation" } : cardOf(n, orb)?.lab ? { ...cardOf(n, orb), s: String(label || cardOf(n, orb).s) } : cardOf(n, orb) || { c: "dp", t: String(label || n || "POWER").toUpperCase(), s: "Daily Extraordinary Power" };

// ---------------- Success Delta ----------------
// Damage = Success Delta + Damage Bonus - defender's Armor Bonus, landing on the Vitality Track (Main Sheet row 15).
// i: 1 Light .. 5 Dead, 0 = no wound. c: the color for it.
export const WOUND_STEPS = [
  { i: 1, n: "Light Wound", s: "Light", r: "1-2", c: "#ffd36b" },
  { i: 2, n: "Medium Wound", s: "Medium", r: "3-4", c: "#ffa24d" },
  { i: 3, n: "Critical Wound", s: "Critical", r: "5-6", c: "#ff6a4d" },
  { i: 4, n: "Down & KO'ed", s: "KO'ed", r: "7-8", c: "#ff3d6e" },
  { i: 5, n: "Dead", s: "Dead", r: "9+", c: "#ff2626" },
];
export const woundFor = (dmg) => dmg >= 9 ? 5 : dmg >= 7 ? 4 : dmg >= 5 ? 3 : dmg >= 3 ? 2 : dmg >= 1 ? 1 : 0;
export const BONUS_NAME = { melee: "Melee", ranged: "Ranged", offense: "Offense", spell: "Spell", power: "Power", smite: "Smite", grenade: "Grenade" }; // short: they label a number
// One Success Delta in plain words, used by the table card and Roll History.
// e: { att, def, at, dt, delta, db?, dbk?, sp?, ab? }
// Natural rolls (Jake's Dec 1 rule, built Dec 6: "like a natural 20"). From the two rolls' dice (e.ar.d / e.dr.d):
// "hit" = attacker +,+,+,+ (Kill Shot counts) or defender -,-,-,-; "miss" = attacker -,-,-,-; "cancel" = both sides rolled
// the same kind, worked out as if both dice were 0; "" = nothing special.
export function natural(e) {
  const all = (d, v) => Array.isArray(d) && d.length === 4 && d.every(x => Number(x) === v);
  const aP = all(e?.ar?.d, 1), aM = all(e?.ar?.d, -1), dP = all(e?.dr?.d, 1), dM = all(e?.dr?.d, -1);
  if ((aP && dP) || (aM && dM)) return "cancel";
  if (aM) return "miss";
  if (aP || dM) return "hit";
  return "";
}
export function sdResult(e) {
  const nat = natural(e), sum = (d) => (d || []).reduce((a, b) => a + Number(b), 0);
  const delta = nat === "cancel" ? (e.at - sum(e.ar.d)) - (e.dt - sum(e.dr.d)) : e.delta;
  const hit = (nat === "hit" || (nat !== "miss" && delta >= 0)) && !e.dbl && !e.blk, known = e.db != null; // dbl: the attack hit an Optical Illusion Double
  // Mind Touch, Plant a Feeling (Dec 9): an opposed roll, no damage
  if (e.fl) { const hitF = nat === "hit" || (nat !== "miss" && delta >= 0), f = feelResult(e, hitF);
    return { hit: hitF, known: false, dmg: null, w: 0, headline: f.headline, sub: f.sub, tie: delta === 0 && !nat, nat, delta }; }
  // a damage bonus below 0 counts as 0 once the attack has won (Jake, Nov 29: melee offense floor)
  // an automatic hit always does at least a Light Wound (1)
  let dmg = hit && known ? delta + Math.max(0, e.db) - (e.ab ?? 0) : null;
  if (dmg != null && nat === "hit" && dmg < 1) dmg = 1;
  const w = dmg != null ? woundFor(dmg) : 0;
  // a taser (Dec 6): a hit stuns instead of wounding
  if (e.stn && hit && !e.blk && !e.dbl) return { hit, known: false, dmg: null, w: 0, headline: "Tased: Stunned", sub: `${e.def} can't move. Raw Strength +1 at the start of their turn to shake it off`, tie: delta === 0 && !nat, nat, delta };
  const headline = e.blk ? `${e.blk}!` : e.dbl ? "Hit the double!" : !hit ? (nat === "miss" ? "Fumble: miss" : "Miss") : dmg == null ? "Hit" : w ? WOUND_STEPS[w - 1].n : "Armor holds";
  const sub = e.blk ? `${e.def}'s ${e.blk} stops the hit. No damage` : e.dbl ? `It was ${e.def}'s illusion double. The attack misses` : !hit ? (nat === "miss" ? `${e.att} rolled −, −, −, −: an automatic miss` : `${e.def} beats the attack by ${-delta}`) : dmg == null ? `Add the ${e.dbk === "power" ? "power's" : "spell's"} Damage Bonus, then subtract the Armor Bonus`
    : w ? `${dmg} damage on the Vitality Track` : "Hit, but no damage gets through";
  const why = nat === "hit" ? (natural({ ar: e.ar }) === "hit" ? "+, +, +, +: automatic hit (at least a Light Wound)" : `${e.def} rolled −, −, −, −: automatic hit (at least a Light Wound)`)
    : nat === "cancel" ? "Both rolled the same: they cancel, worked out as if both dice were 0" : "";
  return { hit, known, dmg, w, headline, sub: why && hit ? `${why}. ${sub}` : nat === "cancel" ? `${why}. ${sub}` : sub, tie: delta === 0 && !nat, nat, delta };
}

// Loose name match for targets and defenders: "Raxx" matches "Raxx Veldt", case and extra spaces don't matter
// The big banner a roll gets at the bottom of everyone's screen, or "". Dec 8: "dbl" / "copy" = the attack hit an illusion
export function bannerKind(r) {
  const d = (r.dice || []).map(Number); if (d.length !== 4 || r.sd || r.cop || r.ap || r.bs) return "";
  if (r.ks) return "kill"; if (r.spc) return "spell"; if (r.dbl) return r.dbl === 2 ? "copy" : "dbl";
  return d.every(x => x === 1) ? "up" : d.every(x => x === -1) ? "down" : "";
}
export { sameName };

// Looser than sameName (Dec 1): a sheet name that starts a token's first word ("Mort" / "Morty the Ninja Wraith")
export function looseName(a, b) {
  if (sameName(a, b)) return true;
  const f = (x) => String(x || "").toLowerCase().trim().split(/\s+/)[0] || "", x = f(a), y = f(b);
  return x.length >= 3 && y.length >= 3 && x !== y && (x.startsWith(y) || y.startsWith(x)) && !(String(a).trim().includes(" ") && String(b).trim().includes(" "));
}
export function fmt(n) { return n > 0 ? `+${n}` : `${n}`; }

export function summary(r) {
  const what = r.label ? ` ${r.label}` : "";
  return `${r.who} rolled${what}: ${fmt(r.total)}`;
}

// ---------------- Initiative ----------------
// Room metadata:
//   INIT            -> { sid, open, cur, round, removed: [ids] }   (GM writes)
//   INIT/p/<player> -> { id, sid, name, total, adr, pc: true, r }   (each player writes their own)
//   INIT/m          -> [ { id, sid, name, total, adr, pc: false, r } ]  (GM: monster groups and manual adds)
export const INIT = "com.newscolos.init";
// Hidden monster names (the GM's HIDE list), shared so players' screens can leave them out (Nov 29, #41)
export const HIDDEN = "com.newscolos.hidden";
// Order: highest total first; ties go to higher Adroitness, then players before non-players, then random.
// k: the GM moved them with ▲ / ▼ (Dec 14, Hive Link): a sort key in the same space as the totals; the shown number stays the roll
const initKey = (e) => typeof e?.k === "number" ? e.k : e.total;
export function initCompare(a, b) {
  return (initKey(b) - initKey(a)) || ((b.adr || 0) - (a.adr || 0)) || ((b.pc ? 1 : 0) - (a.pc ? 1 : 0)) || (a.r - b.r);
}
export function initEntries(md) {
  const st = md?.[INIT]; if (!st?.sid) return [];
  const removed = new Set(st.removed || []), out = [];
  for (const [k, v] of Object.entries(md)) if (k.startsWith(INIT + "/p/") && v && v.sid === st.sid && !removed.has(v.id)) out.push(v);
  for (const e of (md[INIT + "/m"] || [])) if (e && e.sid === st.sid && !removed.has(e.id)) out.push(e);
  return out.sort(initCompare);
}

// Moving the turn (▶| / |◀ / END TURN). A monster group (e.g. Hive Runners ×3) keeps its members' names in `mem`
// (living ones, in card order): ▶| steps through them one at a time (st.sub) before moving on to the next spot.
export const memOf = (e) => Array.isArray(e?.mem) ? e.mem : [];
export function initMove(md, d) {
  const st = md?.[INIT] || {}, list = initEntries(md); if (!list.length) return null;
  let i = list.findIndex(e => e.id === st.cur), round = st.round || 1, sub = st.sub || 0;
  if (i < 0) { i = d > 0 ? 0 : list.length - 1; sub = d > 0 ? 0 : Math.max(0, memOf(list[i]).length - 1); }
  else if (d > 0) { if (sub < memOf(list[i]).length - 1) sub++; else { i++; sub = 0; if (i >= list.length) { i = 0; round++; } } }
  else { if (sub > 0) sub--; else { i--; if (i < 0) { i = list.length - 1; round = Math.max(1, round - 1); } sub = Math.max(0, memOf(list[i]).length - 1); } }
  return { ...st, cur: list[i].id, sub, round, auto: 0 }; // a real step ends the automatic first turn (see autoFirst)
}
// Whose token it is now, and who's on deck (token names): a player's character, or the group member whose turn it is
export function turnNames(md) {
  const st = md?.[INIT]; if (!st?.open || !st.cur) return { cur: "", deck: "" };
  const list = initEntries(md), name = (s) => { const e = list.find(x => x.id === s?.cur); if (!e) return "";
    return e.pc ? e.name : memOf(e)[Math.min(s.sub || 0, memOf(e).length - 1)] || e.name; };
  const nx = initMove(md, 1), cur = name(st), deck = nx ? name(nx) : "";
  return { cur, deck: deck === cur ? "" : deck };
}

// Token conditions ("marks"): the list everyone can pick from, kept in room metadata
export const MARKS = "com.newscolos.marks";
export const MARK_ITEM = "com.newscolos.mark"; // metadata key on the label items stuck to tokens
// Nov 29: Wounded 🩸 (put on and taken off by the wound tracking) and Stopped 🕒 (time-stop effects, by hand)
export const DEFAULT_MARKS = ["Dead ☠️", "Unconscious 💤", "Wounded 🩸", "Stopped 🕒", "Hidden 🥷"]; // Hidden: anyone sneaking (Jake, Nov 29)
// Dec 14 storage sweep: a custom mark is saved once, the newest 30 kept (it lived in the room forever before); the
// default marks are always there, so they're never stored
export const marksAdd = (list, t) => { const l = Array.isArray(list) ? list : []; return DEFAULT_MARKS.includes(t) || l.includes(t) ? l.slice(-30) : [...l, t].slice(-30); };
export const markList = (md) => Array.isArray(md?.[MARKS]) ? [...md[MARKS], ...DEFAULT_MARKS.filter(m => !md[MARKS].includes(m))] : DEFAULT_MARKS;

const head0 = (r, time, esc) => r.anon ? `<div class="hn"><span class="t">${time}</span></div>` : `<div class="hn">${esc(r.char || r.who)}${r.char ? ` <span class="pn">${esc(r.who)}</span>` : ""} <span class="t">${time}</span></div>`;
// One roll in the roll history (DICE tab and its pop-out window). histDetail = the DETAILED view.
// "Adroitness · Encourage +1 · +1 bonus · Armor floor +2" -> [{t:"Encourage",v:1},{t:"Next roll",v:1},{t:"Armor floor",v:2}]
// Only roll modifiers: "+2 damage", "no damage!" and the like are left out.
// A power's attack bonus that a long label can cut off (Jake, Nov 30: Morty's long weapon name pushed "+1 unseen" out of
// the 60-character label, so Roll History showed "HIT AND FADE skill rank +4" and "Other +1"). The prefix still says it.
// pb: [name, value] the roll saved for itself (newer rolls). Returns null when the label still carries the bonus.
const STRIKE_PREFIX = { "HIT AND FADE": ["Hit and Fade (unseen)", 1], "CORPSE WALK": ["Corpse Walk (risen)", 2], "FROM THE SHADOWS": ["From the Shadows (unseen)", 1] };
export const POWER_PREFIX = /^(HIT AND FADE|CORPSE WALK|FROM THE SHADOWS|KILL SHOT)$/;
export function strikeBonus(label, pb) {
  const l = String(label || "");
  if (/[+\-−]\d+\s+(unseen|risen)\b/i.test(l) || /is blind: no/i.test(l)) return null;
  if (Array.isArray(pb) && pb.length === 2) return { t: String(pb[0]), v: Number(pb[1]) || 0 };
  const k = l.split("·")[0].trim();
  return k === "FROM THE SHADOWS" || !STRIKE_PREFIX[k] ? null : { t: STRIKE_PREFIX[k][0], v: STRIKE_PREFIX[k][1] }; // From the Shadows: only with pb (its blind note can be cut off too)
}
// the skill a roll was made with: the first piece of the label, after a power's name ("HIT AND FADE · Melee ... (Las. Swords, P")
export function baseOfLabel(label) {
  const segs = String(label || "").split("·").map(x => x.trim()).filter(Boolean);
  let b = segs[0] || "";
  if (POWER_PREFIX.test(b) && segs[1]) b = segs[1];
  b = b.replace(/\s+[+\-−]\d+\s+(unseen|risen)\b.*$/i, "").trim();
  if ((b.match(/\(/g) || []).length > (b.match(/\)/g) || []).length) b = b.slice(0, b.lastIndexOf("(")).trim(); // cut off mid-bracket
  return b;
}
export function labelParts(label) {
  const out = [], pre = STRIKE_PREFIX[String(label || "").split("·")[0].trim()];
  for (const seg of String(label || "").split("·").slice(1).map(x => x.trim())) {
    if (/damage|risen|unseen/i.test(seg) && !/^(FROM THE SHADOWS)/.test(seg)) { const m = seg.match(/([+-−]\d+)\s*(risen|unseen)$/i); if (m) out.push({ t: pre ? pre[0] : m[2][0].toUpperCase() + m[2].slice(1), v: parseInt(m[1].replace("−", "-"), 10) }); continue; }
    let m = seg.match(/^([+-−]\d+)\s+(bonus|penalty)$/i); if (m) { out.push({ t: "Next roll", v: parseInt(m[1].replace("−", "-"), 10) }); continue; }
    m = seg.match(/^(.*?)\s+([+-−]\d+)$/); if (m && m[1]) out.push({ t: /^armor( floor)?$/i.test(m[1]) ? "Armor floor: min +1" : m[1], v: parseInt(m[2].replace("−", "-"), 10) }); // "Armor floor" reads as Armor (Jake, Nov 30 night #8)
  }
  return out;
}
export function rollLine(r, histDetail, opt = {}) {
  const face = (d) => d > 0 ? "+" : d < 0 ? "−" : "", cls = (d) => `die ${d > 0 ? "p" : d < 0 ? "m" : ""}`;
  const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const time = new Date(r.ts).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  const n = (v) => { const x = parseInt(String(v ?? "").replace("−", "-"), 10); return isNaN(x) ? null : x; };
  let label = String(r.label || ""), pen = n(r.wnd);
  // Rolls saved before the fix kept the wound inside the label, and long names cut it off ("... (wounded").
  // Take it out of the label; if the number got cut off it was -1 (the only penalty a character can still roll with).
  const wm = label.match(/\s*\((w(?:o(?:u(?:n(?:d(?:e(?:d)?)?)?)?)?)?)\b([^)]*)\)?\s*$/i);
  if (wm && (wm[1].length >= 4 || !wm[2])) { if (pen == null) pen = n((wm[2] || "").match(/-\d+/)?.[0]) ?? -1; label = label.slice(0, wm.index).trim(); }
  const wtag = pen ? `<span class="wtag">wounded ${fmt(pen)}</span>` : "";
  if (r.sd) return sdLine(r, time, histDetail, esc, opt);
  if (r.bs) r = { ...r, ap: "bullet stop" }; // the first Bullet Stop cards (Nov 24) used their own flag
  if (r.ap) { const pc = powerCard(r.ap, r.label);
    return `<div class="hl ap ${pc.c}">${head0(r, time, esc)}<div class="hr"><span class="hlbl">⚡ ${esc(pc.t)}${pc.s ? `: ${esc(pc.s)}` : ""}</span></div></div>`; }
  if (r.cop) return `<div class="hl cop">${head0(r, time, esc)}<div class="hr"><span class="hlbl">${r.anon ? "" : "⚔ "}${r.con ? `${esc(r.con)}${r.cos ? `: ${esc(r.cos)}` : ""}` : "Used a Combat Option Point"}</span><span class="tot">${r.max != null ? `${r.total}/${r.max}` : ""}</span></div></div>`;
  const dice = `<span class="dice hd">${r.dice.map(d => `<div class="${cls(d)}">${face(d)}</div>`).join("")}</span>`;
  const head = `<div class="hn">${esc(r.char || r.who)}${r.char ? ` <span class="pn">${esc(r.who)}</span>` : ""} <span class="t">${time}</span>${wtag}</div>`;
  const xc = r.ks ? " ks" : r.pw || /^⚡/.test(label) ? " pw" : "";
  if (!histDetail) return `<div class="hl${xc}">${head}<div class="hr">${dice}<span class="hlbl">${esc(label || "Roll")}</span><span class="tot">${fmt(r.total)}</span></div></div>`;
  const ds = r.dice.reduce((a, b) => a + b, 0), rows = [["Dice", ds]];
  // Every bonus added after the skill is in the label as "· Name +n" (NEXT ROLL, Combat Options, powers, Armor floor):
  // list each one, and the base (skill / attribute) is whatever is left, so the rows always add up (Jake, Nov 29)
  const parts = labelParts(label), sb = strikeBonus(label, r.pb); if (sb) parts.push(sb);
  const extra = parts.reduce((a, p) => a + p.v, 0) + (pen || 0), base = baseOfLabel(label);
  if (r.at) {
    rows.push([`${esc(r.at)} <small>attribute</small>`, n(r.av) ?? 0]);
    if (r.sr !== undefined) rows.push([`${esc(base)} <small>skill level</small>`, n(r.sr) ?? 0]);
    const other = (r.mod || 0) - (n(r.av) ?? 0) - (n(r.sr) ?? 0) - extra; if (other) rows.push(["Other", other]);
  } else {
    const other = (r.mod || 0) - extra; // the skill or attribute the roll was made with
    if (other || !parts.length) rows.push([`${esc(base || "Modifier")} <small>${base ? "skill / attribute" : ""}</small>`, other]);
  }
  for (const p of parts) rows.push([`+ ${esc(p.t)}`, p.v]);
  if (pen) rows.push([`<span class="wr">Wounded</span>`, pen]);
  const table = rows.map(([k, v]) => `<div class="br"><span>${k}</span><b>${fmt(v)}</b></div>`).join("") +
    `<div class="br res"><span>Result</span><b>${fmt(r.total)}</b></div>`;
  if (r.ks) rows[0][0] = "Dice <small>Kill Shot</small>";
  return `<div class="hl det${xc}">${head}<div class="hlbl full">${esc(label || "Roll")}</div><div class="hr">${dice}<span class="hlbl"></span><span class="tot">${fmt(r.total)}</span></div><div class="brk">${table}</div></div>`;
}
// Success Delta in Roll History: who hit whom, the damage math as a row of numbers, and the wound it lands on.
// opt.gm: the GM gets a small ⚙ to re-roll the attack or the defense (Jake, Nov 29). opt.gone: ids of results a re-roll
// replaced (crossed out). bindReroll() wires the ⚙ and the two buttons on any page that shows these lines.
function sdLine(e, time, detail, esc, opt = {}) {
  const R = sdResult(e), w = R.w ? WOUND_STEPS[R.w - 1] : null;
  const col = !R.hit ? "#9aa0b8" : w ? w.c : "#d5d9e8";
  const gone = !!opt.gone?.has?.(e.id), can = (opt.rr ?? opt.gm) && !gone && e.ar && e.dr;
  const head = `<div class="hn">${can ? `<button class="sdgear" data-rrg="${esc(e.id)}" title="Re-roll the attack or the defense">⚙</button>` : ""}${esc(e.att)} <span class="sdvs">▸</span> ${esc(e.def)} <span class="t">${time}</span>${e.rr ? ` <span class="sdrrt" title="Re-rolled: ${e.rr === "a" ? "the attack" : e.rr === "d" ? "the defense" : "everything"}">RE-ROLL</span>` : ""}${gone ? ` <span class="sdrrt">REPLACED</span>` : ""}</div>` +
    (can ? `<div class="sdrr" data-rrb="${esc(e.id)}" hidden><button data-rr="${esc(e.id)}" data-side="a" title="Roll ${esc(e.att)}'s attack again, same modifier">↻ Attack · ${esc(e.att)}</button><button data-rr="${esc(e.id)}" data-side="d" title="Roll ${esc(e.def)}'s defense again, same modifier">↻ Defense · ${esc(e.def)}</button><button class="rrall" data-rr="${esc(e.id)}" data-side="b" title="Roll the attack and the defense again, as if it never happened">↻ Re-roll everything</button></div>` : "");
  const old = gone ? " sdold" : "";
  const tag = `<span class="sdtag" style="color:${col};border-color:${col}">${esc(R.headline)}</span>`;
  const bk = (BONUS_NAME[e.dbk] || (e.sp ? "Spell" : "")) + " Damage Bonus";
  const math = !R.hit || e.fl ? `<span class="sdeq">${fmt(e.at)} vs ${fmt(e.dt)} = <b>${R.delta}</b></span>`
    : R.dmg == null ? `<span class="sdeq"><b>${R.delta}</b> Δ + ? ${e.ab != null ? `− ${e.ab} armor bonus` : ""}</span>`
    : `<span class="sdeq"><b>${R.delta}</b> Δ + ${e.db} <small>${esc((BONUS_NAME[e.dbk] ? BONUS_NAME[e.dbk] + " " : "").toLowerCase())}damage bonus</small> − ${e.ab ?? 0} <small>armor bonus</small> = <b style="color:${col}">${R.dmg}</b></span>`;
  if (!detail) return `<div class="hl sd${old}">${head}<div class="hr"><span class="sdic">Δ</span>${math}${tag}</div></div>`;
  const rows = [[`${esc(e.att)} <small>attack</small>`, fmt(e.at)], [`${esc(e.def)} <small>defense (Adroitness)</small>`, fmt(e.dt)],
    [`Success Delta <small>${R.tie ? "tie: attacker wins" : "attack − defense"}</small>`, String(R.delta)]];
  if (R.hit) { rows.push([`+ ${esc(bk)}`, e.db != null ? `+${e.db}` : "?"]); rows.push([`− ${esc(e.def)}'s Armor Bonus`, e.ab != null ? `−${e.ab}` : "?"]); }
  const table = rows.map(([k, v]) => `<div class="br"><span>${k}</span><b>${v}</b></div>`).join("") +
    `<div class="br res"><span>${R.hit ? (R.dmg != null ? "Damage" : "Damage <small>add the spell's bonus</small>") : "Result"}</span><b style="color:${col}">${R.hit ? (R.dmg ?? "?") : "Miss"}</b></div>` +
    (R.hit && R.dmg != null ? `<div class="br"><span>Vitality Track</span><b style="color:${col}">${w ? `${esc(w.n)} (${w.r})` : "No wound"}</b></div>` : "");
  return `<div class="hl sd det${old}">${head}<div class="hr"><span class="sdic">Δ</span>${math}${tag}</div><div class="brk">${table}</div></div>`;
}
// Styles for rollLine (dice colors come from each page's .die rules)
// ⚙ opens the two re-roll buttons under that line; a re-roll button calls pick(id, side)
export function bindReroll(root, pick) {
  if (!root || root.dataset.rrb) return; root.dataset.rrb = "1";
  root.addEventListener("click", (ev) => {
    const g = ev.target.closest("[data-rrg]"); if (g) { ev.stopPropagation(); const b = root.querySelector(`[data-rrb="${CSS.escape(g.dataset.rrg)}"]`); if (b) b.hidden = !b.hidden; return; }
    const r = ev.target.closest("[data-rr]"); if (r) { ev.stopPropagation(); r.disabled = true; r.textContent = "Rolling…"; pick(r.dataset.rr, r.dataset.side); }
  }, true); // capture: runs before a line's own tap (the GM screen's result list jumps to the tapped line and redraws)
}
// a re-roll asked for by anyone: the GM's panel does it (wounds, the room). { id, side, t, by }
export const RRREQ = "com.newscolos.dice/rrreq";
// Corpse Walk token work, asked by the Revenant's window and done by the GM's (players can't edit monster tokens)
export const CWREQ = "com.newscolos.dice/cwreq";
// Corpse Walk part 2: who is inside which corpse, and the corpse's own Vitality Track (logic/corpse.js)
export const CWSTATE = "com.newscolos.dice/cwstate";
// the GM's window saying "that corpse is a machine, no Corpse Walk": { who, corpse, t }
export const CWNO = "com.newscolos.dice/cwno";
export const askReroll = (OBR, id, side, by) => OBR.room.setMetadata({ [RRREQ]: { id, side, t: Date.now() + "-" + Math.random().toString(36).slice(2, 6), by: String(by || "").slice(0, 30) } });
export const replacedIds = (rolls) => new Set((rolls || []).filter(r => r.rrOf).map(r => r.rrOf));
export const ROLL_CSS = `
  .hl .sdgear { float:right; margin:-3px 0 0 6px; width:30px; height:26px; padding:0; border-radius:7px; border:1px solid #4a4466; background:#1e1830; color:#b9b0dc; font-size:15px; line-height:24px; cursor:pointer; }
  .hl .sdgear:hover { color:#c9c0f0; border-color:#5b4f9a; background:#24223a; }
  .hl .sdrr { display:flex; flex-wrap:wrap; gap:6px; margin:5px 0 2px; } .hl .sdrr button { flex:1 1 40%; } .hl .sdrr .rrall { flex-basis:100%; } .hl .sdrr button { flex:1; min-width:0; font:700 11px system-ui; padding:4px 6px; border-radius:6px; border:1px solid #4a4466; background:#1e1830; color:#c9c0f0; cursor:pointer; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
  .hl .sdrrt { margin-left:4px; padding:0 5px; border-radius:4px; border:1px solid #5a4b8a; color:#b9a9ee; font-size:9px; font-weight:800; letter-spacing:.5px; }
  .hl.sdold { opacity:.45; } .hl.sdold .sdeq { text-decoration:line-through; }
  /* roll history */
  .hl { padding:6px 2px; border-bottom:1px solid #333a55; }
  .hl .hn { font-size:12px; font-weight:700; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
  .hl .t { color:var(--dim); font-size:10px; font-weight:400; margin-left:4px; }
  .hl .pn { color:var(--dim); font-size:11px; font-weight:600; margin-left:3px; }
  .hl .wtag { margin-left:6px; color:#ff8f8f; font-size:11px; font-weight:900; }
  .hl .hr { display:flex; align-items:center; gap:8px; margin-top:4px; }
  .hl.pw { border-left:3px solid #ffc94d; padding-left:5px; background:rgba(255,201,77,.08); } .hl.pw .hlbl, .hl.pw .tot { color:#ffc94d; }
  .hl.cop { border-left:3px solid #4fc3f7; padding-left:5px; background:rgba(79,195,247,.08); } .hl.cop .hlbl, .hl.cop .tot { color:#7fd4ff; font-weight:800; }
  .hl.ap { border-left:3px solid #9d86ff; padding-left:5px; background:rgba(157,134,255,.1); } .hl.ap .hlbl { color:#c7b6ff; font-weight:800; }
  .hl.ap.ksa { border-left-color:#e04a3f; background:rgba(150,25,25,.2); } .hl.ap.ksa .hlbl { color:#ff6b5e; }
  .hl.ap.hv { border-left-color:#ff7ad9; background:rgba(255,122,217,.08); } .hl.ap.hv .hlbl { color:#ffb3ec; }
  .hl.ap.dm { border-left-color:#b3122e; background:rgba(179,18,46,.14); } .hl.ap.dm .hlbl { color:#ff4d6a; }
  .hl.ap.dp { border-left-color:#ffc94d; background:rgba(255,201,77,.08); } .hl.ap.dp .hlbl { color:#ffc94d; }
  .hl.ap.av { border-left-color:#e8b5ff; } .hl.ap.av .hlbl { color:#ffd9ff; }
  .hl.ap.ff { border-left-color:#3ee6ff; background:rgba(62,230,255,.08); } .hl.ap.ff .hlbl { color:#bff7ff; }
  .hl.ap.wr { border-left:3px dashed rgba(210,210,225,.5); background:rgba(255,255,255,.03); } .hl.ap.wr .hlbl { color:rgba(230,230,240,.6); font-style:italic; }
  .hl.ap.mm { border-left-color:#5ff0c8; background:rgba(95,240,200,.07); } .hl.ap.mm .hlbl { color:#a8ffe6; }
  .hl.ap.rv { border-left-color:#8a3fd1; background:rgba(90,20,130,.22); } .hl.ap.rv .hlbl { color:#c6ffd8; text-shadow:0 0 6px rgba(125,255,168,.6); }
  .hl.ks { border-left:3px solid #e04a3f; padding-left:5px; background:rgba(150,25,25,.2); } .hl.ks .hlbl, .hl.ks .tot { color:#ff6b5e; }
  .hl .hd { margin:0; flex:none; } .hl .die { width:20px; height:20px; font-size:14px; border-width:1.5px; }
  .hl .hlbl { flex:1; min-width:0; font-size:12px; font-weight:700; color:var(--accent); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
  .hl .hlbl.full { white-space:normal; margin-top:3px; line-height:1.25; }
  .hl .tot { flex:none; margin-left:auto; font-family:'Luckiest Guy', 'Bangers', Impact, sans-serif; font-size:19px; min-width:36px; text-align:right; padding-top:2px; }
  .hl .brk { margin:5px 0 0 2px; padding:4px 8px; border-left:2px solid #444a66; font-size:11px; }
  .hl .br { display:flex; justify-content:space-between; color:var(--dim); font-weight:700; padding:1px 0; }
  .hl .br small { font-weight:400; opacity:.75; margin-left:3px; } .hl .br b { color:var(--text, #fff); }
  .hl .br .wr, .hl .br:has(.wr) b { color:#ff8f8f; }
  .hl .br.res { border-top:1px solid #444a66; margin-top:2px; padding-top:3px; color:#fff; }
  .hl.sd { border-left:3px solid #8f97ad; padding-left:5px; background:rgba(160,170,195,.07); }
  .hl .sdvs { color:var(--dim); font-weight:400; }
  .hl .sdic { flex:none; width:20px; height:20px; border-radius:5px; background:#3a3f50; color:#d5d9e8; font-weight:900; font-size:13px; display:flex; align-items:center; justify-content:center; }
  .hl .sdeq { flex:1; min-width:0; font-size:12px; font-weight:700; color:#b9bfd2; line-height:1.3; }
  .hl .sdeq b { color:#f1f3f9; } .hl .sdeq small { font-size:10px; font-weight:600; color:var(--dim); }
  .hl .sdtag { flex:none; margin-left:auto; font-size:10px; font-weight:900; letter-spacing:.5px; text-transform:uppercase; padding:2px 6px; border:1px solid; border-radius:10px; white-space:nowrap; }
  .histdet { width:100%; margin:4px 0 2px; padding:4px; font-size:11px; font-weight:800; border:1px solid #3a3d55; border-radius:6px; background:var(--paper); color:var(--dim); cursor:pointer; }
`;

// Roll log: the room only holds each player's last 10 rolls (Owlbear's room storage is tiny),
// so every browser also keeps its own copy of the last 200 rolls it has seen in this room.
// Every page calls this with the room's rolls; it merges them in (no duplicates) and returns the newest 200.
export const LOG_MAX = 200;
export function rollLog(roomId, roomRolls) {
  // one log per Owlbear room, so the 47th Precinct room and the main game never mix
  if (!roomId) { try { roomId = atob(new URLSearchParams(location.search).get("obrref") || "").split(" ")[1]; } catch {} }
  const key = "ns.rollLog@" + (roomId || "local");
  let log = [];
  try { log = JSON.parse(localStorage.getItem(key) || "[]"); if (!Array.isArray(log)) log = []; } catch { log = []; }
  // the GM cleared the history: drop what's older than that from this browser's log as well
  let added = false; // (the old room-wide clear is gone: Nov 29, clearing is per screen and can be undone)
  const ids = new Set(log.map(r => r.id));
  for (const r of roomRolls || []) if (r?.id && !ids.has(r.id)) { log.push(r); ids.add(r.id); added = true; }
  log.sort((a, b) => b.ts - a.ts); log = log.slice(0, LOG_MAX);
  if (added) try { localStorage.setItem(key, JSON.stringify(log)); } catch {}
  return visibleRolls(log, myClr(roomId)); // this screen's CLEAR hides what was there; the log keeps it for ↶ UNDO
}

// Every write to the room goes through roomFit (logic/room.js): old saved rolls are trimmed so the write fits Owlbear's
// ~16 kB room storage instead of being dropped without a word (Jake, Dec 1: NEXT TURN and END COMBAT froze for everyone).
// Writes from one page also go one at a time, in order. warn(text): called when it still can't fit.
export function guardRoom(OBR, warn) {
  try {
    if (!OBR?.room || OBR.room.__nsGuard) return;
    const orig = OBR.room.setMetadata.bind(OBR.room); let q = Promise.resolve(), fullT = 0;
    OBR.room.setMetadata = (patch) => {
      const run = q.then(async () => {
        let md = {}; try { md = await OBR.room.getMetadata(); } catch {}
        const f = roomFit(md, patch);
        await orig(f.patch);
        if (f.full && warn && Date.now() - fullT > 20e3) try { fullT = Date.now(); // Dec 9: once every 20 s, naming the biggest users (worked out here, not in room.js)
          const g = new Map(); // grouped by kind (Dec 9). Inline, not imported: an older cached room.js must not break this page
          for (const [k, v] of Object.entries({ ...md, ...f.patch })) { if (v == null) continue; const kind = k.replace(/^com\.newscolos[./]/, "").replace(/\/[^/]*$/, ""), x = g.get(kind) || [kind, 0, 0]; x[1] += JSON.stringify(v).length; x[2] += 1; g.set(kind, x); }
          const big = [...g.values()].sort((a, b) => b[1] - a[1]).slice(0, 5);
          warn(`Owlbear's room storage is full (${Math.round(f.size / 1000)} kB). Some changes may not save. Biggest: ${big.map(([k, b, n]) => `${k}${n > 1 ? ` ×${n}` : ""} ${(b / 1000).toFixed(1)} kB`).join(", ")}.`); } catch {}
      });
      q = run.catch(() => {}); return run;
    };
    OBR.room.__nsGuard = 1;
  } catch {}
}

// ---------------- The upper-right spot (Jake, Dec 10 2026) ----------------
// REFERENCE / Roll History ("rules"), the Party pop-out ("party") and the initiative list ("init") stack in the same
// corner. Each pane says how tall it wants to be (spotWant); whatever is on top (opened last) sets the height and the
// panes underneath take the same height (logic/spot.js). Kept in localStorage so every page of the add-on sees it;
// the background page re-applies whenever any of it changes, so a pane closing still resizes the others.
export const SPOT = {
  rules: { id: "com.newscolos.rules", flag: (v) => !!v, key: "ns.popOpen" },
  party: { id: "com.newscolos.party", flag: (v) => v === "1", key: "ns.partyPop" },
  init: { id: "com.newscolos.initlist", flag: (v) => v === "1", key: "ns.initList" },
};
export const SPOT_KEYS = /^ns\.(popOpen|partyPop|initList|spotAt\.|spotWant\.|spotW\.)/;
const sget = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const sset = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, String(v)); } catch {} };
export function spotState() {
  const out = {};
  for (const [k, p] of Object.entries(SPOT)) out[k] = { open: p.flag(sget(p.key)), at: +sget("ns.spotAt." + k) || 0, want: +sget("ns.spotWant." + k) || 0, w: +sget("ns.spotW." + k) || 0 };
  return out;
}
// call when a pane is opened (it goes on top; its old height is forgotten until it measures itself again)
export function spotOpened(pane, w) { sset("ns.spotAt." + pane, Date.now()); sset("ns.spotWant." + pane, null); sset("ns.spotW." + pane, w || null); }
// the height an opening pane should start at so nothing jumps: the height of what's already there, if anything
export function spotStartH(pane, fallback) {
  const s = spotState(); delete s[pane];
  const p = spotPlan(s), h = Object.values(p)[0]?.h;
  return h > 0 ? h : fallback;
}
// Panes underneath the top one go invisible (Jake, Dec 10): REFERENCE / Roll History is see-through, so the Party
// pop-out under it showed through and the two read as one jumbled mess. They stay open, just hidden, and come back
// the moment the pane on top closes. Call once per pane page; it keeps itself up to date.
export function spotHideUnder(pane) {
  if (!document.getElementById("spotUnderCss")) document.head.insertAdjacentHTML("beforeend",
    `<style id="spotUnderCss">html.spotunder { opacity:0 !important; pointer-events:none !important; transition:none !important; }</style>`);
  const check = () => { const s = spotState(), under = s[pane]?.open && spotTop(s) !== pane; document.documentElement.classList.toggle("spotunder", !!under); };
  window.addEventListener("storage", (e) => { if (e.key && SPOT_KEYS.test(e.key)) check(); });
  check(); setTimeout(check, 300); // again once this page has marked itself open
  return check;
}
let spotT = 0;
export function spotApply(OBR, wait = 40) {
  clearTimeout(spotT);
  const go = () => {
    let plan; try { plan = spotPlan(spotState()); } catch { return; }
    for (const [k, { h, w }] of Object.entries(plan)) {
      try { OBR.popover.setHeight(SPOT[k].id, h).catch(() => {}); if (w) OBR.popover.setWidth(SPOT[k].id, w).catch(() => {}); } catch {} }
  };
  if (!wait) return go(); // a pane closing itself: right now, before its page goes away
  spotT = setTimeout(go, wait);
}
export function spotWant(OBR, pane, h) {
  h = Math.round(h); if (!(h > 0)) return;
  if (+sget("ns.spotWant." + pane) !== h) sset("ns.spotWant." + pane, h);
  spotApply(OBR);
}

// MESSAGE HISTORY (Jake, Dec 10): REFERENCE → Playing, after Roll History and Success Delta History, in the tab and the
// pop-out. Everyone sees the table's messages and their own private ones; the GM sees all of them. Newest first.
export const MSG_HIST_CSS = MSG_PIC_CSS + `.mhx { padding:6px 8px; margin:0 0 5px; border-radius:8px; border:1px solid #34304d; background:rgba(26,23,41,.85); }
  .mhx.priv { border-style:dashed; border-color:#3b7f8b; background:rgba(16,35,42,.9); }
  .mhx small { display:block; font:700 10px system-ui; letter-spacing:.5px; color:#9d97bb; margin-bottom:2px; } .mhx.priv small { color:#8fe3f0; }
  .mhx div { white-space:pre-wrap; overflow-wrap:anywhere; font-size:12.5px; line-height:1.3; color:#e8eaf5; }`;
// Dec 14: each message has SAVE TO MY NOTES (saved: the button says so); one the GM saved to Session Notes says that too
export function msgHistHtml(list, me, isGM, saved) {
  const l = msgsFor(list, me, isGM), esc = (x) => String(x ?? "").replace(/[&<>"]/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]));
  const time = (ts) => { try { return new Date(ts).toLocaleString([], { weekday: "short", hour: "numeric", minute: "2-digit" }); } catch { return ""; } };
  const got = new Set((saved || []).map(n => n?.mid).filter(Boolean));
  return l.length ? l.map(m => `<div class="mhx ${m.to === "all" ? "" : "priv"}"><small>${m.to === "all" ? "" : "PRIVATE · "}${esc(msgLabel(m, me, isGM))} · ${time(m.ts)}${m.pn ? ` · <span class="mhpn">IN SESSION NOTES</span>` : ""}</small>${m.text ? `<div>${esc(m.text)}</div>` : ""}${msgImgHtml(m.img)}`
    + (saved ? `<button class="mhsave" data-msave="${esc(m.id)}" ${got.has(m.id) ? "disabled" : ""}>${got.has(m.id) ? "✓ IN MY NOTES" : "SAVE TO MY NOTES"}</button>` : "") + `</div>`).join("")
    : `<div class="empty">No messages yet. The GM's messages to everyone show up here, and your private ones.</div>`;
}

// SESSION NOTES, one section at a time (Jake, Dec 28 2026). The heading you're on is remembered in this browser, so a GM tab redraw,
// F5 or the pop-out all land on it. at: the section's place ("0"...), "all", or nothing (= the remembered one, else the first).
export function notesShow(root, at) {
  const pg = root?.querySelector?.(".npage"); if (!pg) return; const pick = pg.querySelector(".npick"), secs = [...pg.querySelectorAll(".nsec")];
  const name = (o) => o.textContent.trim(); let was = ""; try { was = localStorage.getItem("ns.notesSec") || ""; } catch {}
  const v = at != null ? String(at) : [...pick.options].find(o => name(o) === was)?.value || "0", all = v === "all"; pick.value = v;
  const list = pg.querySelector(".nlist"), toc = pg.querySelector(".ntoc"); // Jan 1: the big name button and the full list (a copy saved before that has neither)
  if (toc) { toc.classList.remove("on"); toc.querySelector("b").textContent = all ? "Everything" : name(pick.selectedOptions[0]); toc.querySelector("small").textContent = all ? "▾" : `${+v + 1} of ${secs.length} ▾`; }
  if (list) { list.hidden = true; list.querySelectorAll("button").forEach(b => b.classList.toggle("on", b.dataset.ngoto === v)); }
  secs.forEach(s => { s.hidden = !all && s.dataset.n !== v; }); pg.querySelector(".ntop").hidden = !all;
  pg.querySelector('[data-ngo="-1"]').disabled = v === "0"; pg.querySelector('[data-ngo="1"]').disabled = v === String(secs.length - 1);
  if (at != null) { try { localStorage.setItem("ns.notesSec", name(pick.selectedOptions[0])); } catch {}
    const box = pg.closest(".notesbox"); if (box) { if (pg.getBoundingClientRect().top < (parseFloat(getComputedStyle(pg).scrollMarginTop) || 0)) pg.scrollIntoView({ block: "start" }); } else if (typeof scrollTo === "function") scrollTo(0, 0); }
}
if (typeof document !== "undefined" && document.addEventListener) {
  document.addEventListener("change", (e) => { const p = e.target?.closest?.(".npick"); if (p) notesShow(p.closest(".npage").parentElement, p.value); });
  document.addEventListener("click", (e) => { const t = e.target?.closest?.(".ntoc, [data-ngoto]"); if (!t) return; const pg = t.closest(".npage"), l = pg?.querySelector(".nlist"); if (!l) return;
    if (t.dataset.ngoto != null) return notesShow(pg.parentElement, t.dataset.ngoto);
    if (!l.hidden) return notesShow(pg.parentElement); // tapped again: back to the section
    l.hidden = false; t.classList.add("on"); pg.querySelectorAll(".nsec, .ntop").forEach(s => { s.hidden = true; }); l.querySelector(".on")?.scrollIntoView({ block: "center" }); });
  document.addEventListener("click", (e) => { const b = e.target?.closest?.(".ngo"); if (!b) return; const pg = b.closest(".npage");
    notesShow(pg.parentElement, notesStep(pg.querySelector(".npick").value, +b.dataset.ngo, pg.querySelectorAll(".nsec").length)); });
}
// COPY FOR DISCORD on the Session Notes glossary (Jake, Dec 28 2026): the panel and the notes pop-out both use this page code
export async function copyText(t) {
  try { await navigator.clipboard.writeText(t); return true; } catch {} // Owlbear's frame can block it: the old way still works
  const a = document.createElement("textarea"); a.value = t; a.style.cssText = "position:fixed;opacity:0"; document.body.appendChild(a); a.select();
  let ok = false; try { ok = document.execCommand("copy"); } catch {} a.remove(); return ok;
}
if (typeof document !== "undefined" && document.addEventListener) document.addEventListener("click", async (e) => {
  const b = e.target?.closest?.(".ncopy"); if (!b) return; const ok = await copyText(b.dataset.ncopy || "");
  b.textContent = ok ? "✓ COPIED" : "✕ BLOCKED"; setTimeout(() => { b.textContent = "COPY FOR DISCORD"; }, 2000); });
// ---------------- CLOCKS on the Session Notes (Jake, Dec 14 2026) ----------------
// A clock row on the notes tab (heading, reminder, checkboxes) shows as a card with a dial and boxes (logic/notes.js
// clockHtml). Tapping a box ticks it straight away; the boxes are written to the sheet a moment later (taps in a row are
// one write). The GM tab and the pop-out both show the notes: whichever was tapped tells the other through ns.notesView,
// which also keeps the saved copy right, so a redraw never brings an old count back.
const CLOCK_BRIDGE = "https://script.google.com/macros/s/AKfycbx5cjtXVGyFeoQx0EzJ-47gk4uXT6mXdgs90zaBmUB-zctUFm6OxD8fyWZWWuUQT0ua/exec";
export function clockPaint(card, boxes) {
  if (!card) return;
  // Dec 30: the same clock can sit in a section and in CLOCKS: every copy on the page is painted
  if (!card._twin) for (const c of card.closest?.(".npage")?.querySelectorAll(".nclk") || []) if (c !== card && c.dataset.clk === card.dataset.clk) { c._twin = true; clockPaint(c, boxes); c._twin = false; }
  const n = boxes.length, on = boxes.filter(Boolean).length, full = n > 0 && on === n;
  card.classList.toggle("full", full);
  card.querySelectorAll(".nclk-b").forEach((b, i) => { b.classList.toggle("on", !!boxes[i]); b.title = boxes[i] && i + 1 === on ? "Untick" : "Tick to " + (i + 1); });
  card.querySelectorAll(".nclk-dial .w").forEach((w, i) => w.classList.toggle("on", !!boxes[i]));
  const ct = card.querySelector(".nclk-ct"); if (ct) ct.textContent = full ? "FULL" : `${on} / ${n}`;
  card._boxes = boxes.slice();
}
const cardBoxes = (card) => card._boxes || [...card.querySelectorAll(".nclk-b")].map(b => b.classList.contains("on"));
// Keep this browser's copies in step: the published view (the pop-out reads it) and the saved copy of that sheet's notes
export function clockStore(sid, key, boxes) {
  const upd = (k, extra) => { try { const v = JSON.parse(localStorage.getItem(k) || "null"); if (!v || !Array.isArray(v.blocks) || (v.sid && v.sid !== sid)) return;
    v.blocks = notesWithClock(v.blocks, key, boxes); if (k === "ns.notesView") v.html = notesHtml(v.blocks); else delete v.html; // saved copies keep blocks only
    Object.assign(v, extra); localStorage.setItem(k, JSON.stringify(v)); } catch {} };
  upd("ns.notesView", { clk: { key, boxes, ts: Date.now() } });
  upd("ns.cache.notes." + sid, {});
}
async function clockSave(ctx, card, boxes) {
  const body = { code: localStorage.getItem("ns.code") || "", id: ctx.sid, clock: 1, tab: ctx.tab || "Adventure Notes",
    row: +card.dataset.row, col: +card.dataset.col, boxes };
  const ac = new AbortController(), t = setTimeout(() => ac.abort(), 30e3);
  try { const r = await (await fetch(CLOCK_BRIDGE, { method: "POST", body: JSON.stringify(body), signal: ac.signal })).json();
    if (!r?.ok) throw new Error(/nothing to change|main sheet|could not find/i.test(r?.error || "") ? "The Sheet Bridge needs its new version (Dec 14) to save clocks." : r?.error || "no answer");
  } catch (e) { throw new Error(e?.name === "AbortError" ? "The Sheet Bridge didn't answer." : e?.message || String(e)); }
  finally { clearTimeout(t); }
}
// CLOCKS WINDOW (Jake, Dec 28 2026: "a good section where I can see them all at once"): clocks.html, one slim column in its own spot,
// just left of the upper-right corner (notes, Party and initiative list open there), so nothing covers it and it stays up when they
// close. Opened from SESSION or the notes pop-out; the same button closes it. It says it's alive every 2 s, so an F5 can't leave a stale "open".
export const CLK_FLAG = "ns.clkPop", CLK_ALIVE = "ns.clkAlive", CLK_W = 236;
export const clocksOpen = (now = Date.now()) => { try { return localStorage.getItem(CLK_FLAG) === "1" && now - (+localStorage.getItem(CLK_ALIVE) || 0) < 6000; } catch { return false; } };
export async function clocksToggle(OBR) {
  if (clocksOpen()) { try { localStorage.removeItem(CLK_FLAG); } catch {} return false; } // clocks.html slides out and closes itself
  if (!OBR.isAvailable) { window.open("clocks.html"); return true; }
  try { localStorage.setItem(CLK_ALIVE, String(Date.now() + 4000)); localStorage.setItem(CLK_FLAG, "1"); } catch {}
  const vw = await OBR.viewport.getWidth(), u = new URL("go.html", location.href); u.searchParams.set("p", "clocks");
  const ref = new URLSearchParams(location.search).get("obrref"); if (ref) u.searchParams.set("obrref", ref);
  await OBR.popover.open({ id: "com.newscolos.clocks", url: u.href, width: CLK_W, height: 150, anchorReference: "POSITION", anchorPosition: { left: Math.max(CLK_W + 8, vw - 70 - 340 - 6), top: 70 },
    anchorOrigin: { horizontal: "RIGHT", vertical: "TOP" }, transformOrigin: { horizontal: "RIGHT", vertical: "TOP" }, disableClickAway: true, hidePaper: true }).catch(() => { try { localStorage.removeItem(CLK_FLAG); } catch {} });
  return true;
}
// Wire the clocks inside root. ctx(): { sid, tab } of the notes shown. onTick(key, boxes): the page keeps its own copy.
export function clockBind(root, ctx, onTick) {
  if (!root || root._clk) return; root._clk = true;
  root.addEventListener("click", (e) => {
    const nm = e.target.closest(".nclkin .nclk-name"); if (nm) { nm.closest(".nclk").classList.toggle("show"); return; } // in a section: tap the name for what ticks it
    const hit = e.target.closest("[data-k]"), card = hit?.closest(".nclk"); if (!card || !root.contains(card)) return;
    e.preventDefault(); e.stopPropagation();
    const c = ctx() || {}; if (!c.sid) return;
    const was = cardBoxes(card), now = clockTick(was, +hit.dataset.k), key = card.dataset.clk;
    if (!card._saved) card._saved = was.slice();
    clockPaint(card, now); clockStore(c.sid, key, now); onTick?.(key, now);
    const msg = card.querySelector(".nclk-msg"); if (msg) msg.textContent = "";
    clearTimeout(card._t); card._t = setTimeout(async () => {
      const send = cardBoxes(card); card.classList.add("busy");
      try { await clockSave(c, card, send); card._saved = send.slice(); }
      catch (er) { const back = card._saved || was; clockPaint(card, back); clockStore(c.sid, key, back); onTick?.(key, back);
        if (msg) msg.textContent = "Didn't save: " + (er?.message || er); }
      finally { card.classList.remove("busy"); }
    }, 450);
  });
}
// The other page ticked a clock: paint that card here without redrawing the notes (keeps the open section and scroll)
export function clockFollow(root, v) {
  if (!root || !v?.clk) return false;
  const card = [...root.querySelectorAll(".nclk")].find(c => c.dataset.clk === v.clk.key); if (!card) return false;
  clockPaint(card, v.clk.boxes); return true;
}

// ---------------- MY NOTES (Dec 14, Jake): each player's own notes, kept in their browser per room ----------------
export const myNotesKey = (room) => "ns.myNotes@" + (room || "");
export function myNotesGet(room) { try { const v = JSON.parse(localStorage.getItem(myNotesKey(room)) || "[]"); return Array.isArray(v) ? v : []; } catch { return []; } }
export function myNotesSet(room, l) { try { localStorage.setItem(myNotesKey(room), JSON.stringify(l)); return true; } catch { return false; } }
// SAVE TO MY NOTES buttons in Message History (panel and pop-out): list() gives the messages shown
export function msgSaveBind(root, room, list, redraw) {
  if (!root) return;
  root.querySelectorAll("[data-msave]").forEach(b => b.onclick = () => {
    const m = (list() || []).find(x => x.id === b.dataset.msave); if (!m) return;
    const t = Date.now(); myNotesSet(room, myNotesAdd(myNotesGet(room), { id: "n" + t.toString(36), mid: m.id, t, title: m.fromName ? "From " + m.fromName : "", text: m.text || "", ...(m.img ? { img: m.img } : {}) }));
    redraw?.();
  });
}

// Session Notes switch (Dec 14): remember ALL / FROM THE GM / MY NOTES per browser, and put it back after every redraw
export function pnTabKeep(root) {
  if (!root) return; let want = "all"; try { want = localStorage.getItem("ns.pnTab") || "all"; } catch {}
  const chips = root.querySelectorAll(".wipchip"); if (!chips.length) return;
  if (![...chips].some(c => c.dataset.s === want)) want = "all";
  chips.forEach(c => { c.classList.toggle("on", c.dataset.s === want); c.addEventListener("click", () => { try { localStorage.setItem("ns.pnTab", c.dataset.s); } catch {} }); });
  root.querySelectorAll(".wipsec").forEach(sec => { sec.hidden = want !== "all" && !sec.dataset.s.split(" ").includes(want); });
}

// ---------------- MESSAGES, Dec 15 (Jake and Panda) ----------------
// A soft two-note ding when a message comes in for you. The background page says which message (ns.ding); the panel and
// the pop-out (the pages you've clicked, so Chrome lets them make a sound) play it, once per message. Off with ♪ in
// Messages (ns.msgDingOff, per browser).
let dingCtx = null;
export function msgDing(id) {
  try { if (localStorage.getItem("ns.msgDingOff") === "1") return; if (id && localStorage.getItem("ns.dingDone") === id) return; } catch {}
  try { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; dingCtx = dingCtx || new AC();
    const ctx = dingCtx, go = () => { if (ctx.state !== "running") return;
      try { if (id) { if (localStorage.getItem("ns.dingDone") === id) return; localStorage.setItem("ns.dingDone", id); } } catch {}
      const t = ctx.currentTime + 0.01;
      for (const [f, d] of [[784, 0], [1175, 0.11]]) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = "sine"; o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t + d); g.gain.exponentialRampToValueAtTime(0.09, t + d + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.7);
        o.connect(g); g.connect(ctx.destination); o.start(t + d); o.stop(t + d + 0.75); } };
    if (ctx.state === "running") go(); else ctx.resume().then(go).catch(() => {}); } catch {}
}
// Pages that can play it listen for the background page's ns.ding
export function msgDingListen() { window.addEventListener("storage", (e) => { if (e.key === "ns.ding" && e.newValue) msgDing(String(e.newValue).split("|")[0]); }); }
// Typing in a message box: new cards on the map wait a moment, so the keyboard isn't taken away (logic/msgs.js msgHold)
let typedAt = 0;
export function msgTyping(el) { if (!el) return; el.addEventListener("keydown", () => { const n = Date.now(); if (n - typedAt < 400) return; typedAt = n; try { localStorage.setItem("ns.typing", String(n)); } catch {} }); }
// Send a message from any page (the panel's Messages, the Message History pop-out). targets: ["all"] / player ids (GM),
// ["gm"] (players). stay: stays up (true) or fades. who: the sender's name. Returns the new list.
export async function msgSendRoom(OBR, { isGM, me, who, targets, text, stay, players = [], extra = {} }) {
  const t = msgText(text, isGM); if (!t && !extra.img) throw new Error("Nothing to send.");
  if (!targets?.length || !targets.every(x => msgTargetOk(x, isGM))) throw new Error("Pick who it goes to.");
  const md = await OBR.room.getMetadata(); let l = md["com.newscolos/msgs"];
  for (const to of targets) { const toName = to === "all" ? "everyone" : to === "gm" ? "GM" : players.find(x => x.id === to)?.name || "a player";
    l = msgAdd(l, { id: crypto.randomUUID().slice(0, 8), ts: Date.now(), from: isGM ? "gm" : me, fromName: who, to, toName, text: t, stay: !!stay, ...extra }); }
  await OBR.room.setMetadata({ "com.newscolos/msgs": l, ...(isGM && targets[0] === "all" && stay ? { "com.newscolos/msgdown": "" } : {}) });
  return l;
}
// The GM's notes a player removed from their own screen (this browser, per room); panel and pop-out share them
export const pnHidGet = (room) => { try { const v = JSON.parse(localStorage.getItem("ns.pnHide@" + room) || "[]"); return Array.isArray(v) ? v : []; } catch { return []; } };
export const pnHidSet = (room, l) => { try { localStorage.setItem("ns.pnHide@" + room, JSON.stringify(l)); } catch {} };

// Pog ring colors (Jake, Dec 30): puts the color `key` (logic/pogring.js) around these tokens for everyone; "" takes it off.
// A player who isn't allowed to change attachments asks the GM's background page (RING_REQ) instead.
export const RING_REQ = "com.newscolos.ringreq";
const ringUrl = (key) => { let g = ""; try { g = (sessionStorage.getItem("ns.game")??localStorage.getItem("ns.game")) || ""; } catch {} return new URL(ringFile(key, g), location.href).href; }; // the room's look (logic/ringlook.js)
export async function setRing(OBR, buildImage, ids, key, seenOnly, hr) { // hr: put on by "Turn hostiles red", which remembers the ring it covers (`was`) for ringBack
  const toks = (await OBR.scene.items.getItems(ids)).filter(t => t.type === "IMAGE" && !t.metadata?.[RING_ITEM] && (!seenOnly || t.visible));
  const on = new Set(toks.map(t => t.id)), all = await OBR.scene.items.getItems(i => !!i.metadata?.[RING_ITEM] && on.has(i.attachedTo));
  const dpi = await OBR.scene.grid.getDpi(), url = ringUrl(key), swap = [], del = [], add = [];
  for (const t of toks) {
    const mine = all.filter(i => i.attachedTo === t.id); if (!key && mine.length && mine.every(i => i.metadata[RING_ITEM].auto)) continue; // OFF: it already shows its own ring, in the room's look
    const p = ringPlan(mine.map(i => ({ id: i.id, tag: i.metadata[RING_ITEM].tag })), key);
    if (p.swap) swap.push(p.swap); del.push(...p.del); if (!p.add) continue;
    const s = ringSpot(t, dpi);
    add.push(ringWear(buildImage({ url, mime: "image/png", width: 512, height: 512 }, { dpi: 512 * dpi / s.size, offset: { x: 256, y: 256 } }).position({ x: s.x, y: s.y }).rotation(t.rotation || 0)
      .attachedTo(t.id).layer("ATTACHMENT").locked(true).disableHit(true).visible(t.visible).name("Ring").metadata({ [RING_ITEM]: { tag: "ring", key, ...(hr ? { hr: 1, was: "" } : {}) } }).build(), t));
  }
  if (swap.length) await OBR.scene.items.updateItems(swap, (ds) => ds.forEach(d => { d.image.url = url; d.metadata[RING_ITEM] = { tag: "ring", key, ...(hr ? d.metadata[RING_ITEM].auto ? { hr: 1, was: d.metadata[RING_ITEM].key, wasAuto: 1 } : { hr: 1, was: d.metadata[RING_ITEM].key || "" } : {}) }; }));
  if (add.length) await OBR.scene.items.addItems(add);
  if (del.length) await OBR.scene.items.deleteItems(del);
}
export async function ringBack(OBR, ringIds) { // undoes "Turn hostiles red": the ring from before, or none
  const rings = await OBR.scene.items.getItems(ringIds), back = rings.filter(r => r.metadata[RING_ITEM]?.was).map(r => r.id), del = rings.filter(r => !r.metadata[RING_ITEM]?.was).map(r => r.id);
  if (back.length) await OBR.scene.items.updateItems(back, (ds) => ds.forEach(d => { const { was: key, wasAuto } = d.metadata[RING_ITEM]; d.image.url = ringUrl(key); d.metadata[RING_ITEM] = { tag: "ring", key, ...(wasAuto ? { auto: 1 } : {}) }; }));
  if (del.length) await OBR.scene.items.deleteItems(del);
}
