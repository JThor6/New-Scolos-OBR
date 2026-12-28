import { test } from "node:test";
import assert from "node:assert/strict";
import { num, sgn, nm, tc, pCell } from "../logic/util.js";
import { pickWoundBox, woundSaid, trackOf, healTrack, isMook, monDeadCell } from "../logic/wounds.js";
import { castOdds, schoolsFromNotes, spellMath, spellFx, SPELL_SIZES } from "../logic/spells.js";
import { coDef, copLeftOf, copLadder, KS_ATTACK, W_MEL, W_RNG, kindOfName, monAttacks, defAttr, canDefend } from "../logic/combat.js";
import { levelOf, ptMaxOf, copEmpty, newDayChanges, partySkills } from "../logic/sheet.js";
import { attrCostOf, ATTR_SETS, ATTRS, chooseOpts, needsSpec, baseShort, specMissing } from "../logic/chargen.js";

// ---- util
test("num reads sheet text: signs, commas, unicode minus, blanks", () => {
  assert.equal(num("+2"), 2); assert.equal(num("−3"), -3); assert.equal(num("1,200"), 1200); assert.equal(num(""), null); assert.equal(num("x"), null);
});
test("sgn, nm, tc", () => {
  assert.equal(sgn(3), "+3"); assert.equal(sgn(-1), "-1");
  assert.equal(nm("  Hive   Runner "), "hive runner");
  assert.equal(tc("knowledge of the void"), "Knowledge of the Void");
});
test("pCell reads A1 cells from rows", () => { const v = [["a", "b"], ["c", " d "]]; assert.equal(pCell(v, "B2"), "d"); assert.equal(pCell(v, "C9"), ""); });

// ---- wounds
const T = (...on) => Array.from({ length: 7 }, (_, i) => on.includes(i));
test("pickWoundBox: each wound level starts at its box", () => {
  assert.equal(pickWoundBox(T(), 1), 0); assert.equal(pickWoundBox(T(), 2), 3); assert.equal(pickWoundBox(T(), 3), 4);
  assert.equal(pickWoundBox(T(), 4), 5); assert.equal(pickWoundBox(T(), 5), 6);
});
test("pickWoundBox: full boxes move right, all full = already dead", () => {
  assert.equal(pickWoundBox(T(0, 1, 2), 1), 3); assert.equal(pickWoundBox(T(3, 4), 2), 5);
  assert.equal(pickWoundBox(T(0, 1, 2, 3, 4, 5, 6), 1), -1); assert.equal(pickWoundBox(T(6), 5), -1);
});
test("woundSaid", () => {
  assert.equal(woundSaid("Raxx", 6, 5), "Dead marked on Raxx");
  assert.equal(woundSaid("Raxx", 3, 1), "Medium Wound marked on Raxx (boxes full, moved right)");
  assert.equal(woundSaid("Raxx", -1, 2), "Raxx is already dead");
});
test("trackOf reads row 16 B-H", () => { const v = []; v[15] = ["Vitality", "X", "", "", "X", "", "", "TRUE"]; assert.deepEqual(trackOf(v), T(0, 3, 6)); });
test("healTrack: one step shifts left, full clears wounds, Dead stays", () => {
  assert.deepEqual(healTrack(T(0, 1, 3), false), T(0, 2));
  assert.deepEqual(healTrack(T(0, 1, 2, 3, 4, 5, 6), true), T(6));
});
test("isMook / monDeadCell", () => {
  assert.ok(isMook(["Goon Mook"])); assert.ok(isMook(["Goon", "", "Minions"])); assert.ok(!isMook(["Hive Runner", "", "Brute"]));
  const r = []; r[19] = "TRUE"; assert.ok(monDeadCell(r)); r[19] = "FALSE"; assert.ok(!monDeadCell(r));
});

// ---- spells
test("castOdds: 4 Fudge dice", () => {
  assert.equal(castOdds(0, 0), 62); assert.equal(castOdds(0, 2), 19); assert.equal(castOdds(4, 0), 100); assert.equal(castOdds(0, 5), 0);
});
test("spell sizes: SP, difficulty, Damage Bonus", () => { assert.deepEqual(SPELL_SIZES.find(z => z[0] === "Medium"), ["Medium", 4, 4, 3]); });
test("schoolsFromNotes", () => {
  assert.deepEqual(schoolsFromNotes(["", "Major school: Fexgem", "minor school: Solar Wind"]), { major: "Fexgem", minor: "Solar Wind" });
  assert.deepEqual(schoolsFromNotes([]), { major: "", minor: "" });
});
test("spellMath: attacks, areas, resisted spells", () => {
  const a = spellMath("Spell attack on one target up to 60 ft. Spellcasting vs Adroitness, Damage Bonus +2.");
  assert.deepEqual([a.atk, a.db, a.dfa, a.area], [true, 2, "Adroitness", false]);
  const b = spellMath("Everyone in a huge area: Spellcasting vs Adroitness, Damage Bonus +5.");
  assert.equal(b.area, true); assert.equal(b.atk, true);
  const c = spellMath("Spellcasting vs the highest Intellect. They forget the last minute.");
  assert.deepEqual([c.atk, c.vs, c.dfa], [false, true, "Intellect"]);
  const d = spellMath("A wall of ice. Anyone crossing it: Spellcasting vs Adroitness, Damage Bonus +2.");
  assert.equal(d.atk, false);
});
test("spellFx: names match loosely", () => { assert.equal(spellFx(" Stone Skin ").nohit, 1); assert.equal(spellFx("Kindle"), null); });

// ---- combat
test("coDef ignores notes in brackets", () => { assert.ok(coDef("Attack Twice (2nd weapon)")); assert.ok(coDef("ENCOURAGE")); assert.equal(coDef("Fly"), null); });
test("copLeftOf", () => { assert.equal(copLeftOf("3", "1"), 2); assert.equal(copLeftOf("2", "5"), 0); assert.equal(copLeftOf("", "1"), null); assert.equal(copLeftOf("2", ""), 2); });
test("copLadder: options known by level", () => { assert.deepEqual([0, 1, 3, 4, 9, 10, 19, 20].map(copLadder), [0, 1, 1, 2, 2, 3, 3, 4]); });
test("attack skills: Kill Shot and Combat Options", () => {
  for (const s of ["Ranged Weapons", "Melee Weapon Fighting", "Martial Arts", "Laser Pistol", "Knife"]) assert.ok(KS_ATTACK.test(s), s);
  for (const s of ["Sneak", "Spellcasting", "Prayer", "Piloting"]) assert.ok(!KS_ATTACK.test(s), s);
  assert.ok(W_MEL.test("Knife")); assert.ok(W_RNG.test("Laser Pistol")); assert.ok(!W_MEL.test("Rifle"));
});
test("kindOfName: type tab first, then the built-in combat list", () => {
  assert.equal(kindOfName("Kill Shot"), "combat"); assert.equal(kindOfName("Lockpick Sense"), "utility");
  assert.equal(kindOfName("Kill Shot", { "kill shot": "utility" }), "utility");
});
test("monAttacks splits several attacks and their offense", () => {
  assert.deepEqual(monAttacks("Claw +2; Bite +1", "2; 3"), [{ name: "Claw", val: "+2", off: "2" }, { name: "Bite", val: "+1", off: "3" }]);
  assert.deepEqual(monAttacks("+1", "2"), [{ name: "", val: "+1", off: "2" }]);
  assert.deepEqual(monAttacks("", "1"), [{ name: "", val: "", off: "1" }]);
});
test("defAttr / canDefend", () => {
  assert.equal(defAttr(null), "Adroitness"); assert.equal(defAttr({ dfa: "Intellect" }), "Intellect");
  const w = { att: "Goon", tg: ["Raxx", "Mort"], defs: ["Mort"] };
  assert.equal(canDefend(w, "Raxx"), true); assert.equal(canDefend(w, "Mort"), false); assert.equal(canDefend(w, "Goon"), false); assert.equal(canDefend(w, "Jeremy"), false);
  assert.equal(canDefend({ att: "Goon" }, "Jeremy"), true);
});

// ---- sheet
const sheet = () => { const v = Array.from({ length: 40 }, () => []);
  v[3][2] = "Mage"; v[5][5] = "TRUE"; v[7][5] = "FALSE"; v[12][5] = "2"; v[12][7] = "6"; v[27][7] = "3"; v[28][7] = "1";
  v[19][1] = "Trained Skills"; v[20] = ["", "Spellcasting", "", "", "", "+1"]; v[21] = ["", "laser pistol", "", "", "", "+2"];
  v[22][1] = "Untrained Skills"; v[23] = ["", "Sneak", "", "", "", "-1"]; v[25][1] = "Inventory"; return v; };
test("levelOf / ptMaxOf", () => { assert.equal(levelOf(39), 3); const v = sheet(); assert.equal(ptMaxOf(v), 6); v[12][7] = ""; v[12][6] = "4"; assert.equal(ptMaxOf(v), 4); });
test("newDayChanges: power back, points full, COP full", () => {
  assert.deepEqual(newDayChanges(sheet()), [{ power: false }, { points: 6 }, { copSpent: 3 }]);
});
test("copEmpty: nothing to do when already full; no max: the level ladder (Dec 8)", () => { const v = sheet(); v[28][7] = "3"; assert.equal(copEmpty(v), null);
  v[27][7] = ""; v[4][5] = "5"; assert.deepEqual(copEmpty(v), { copSpent: 2 }); v[28][7] = "2"; assert.equal(copEmpty(v), null); });
test("partySkills: attacks first, title case", () => {
  assert.deepEqual(partySkills(sheet()).map(s => [s.n, s.t, s.atk]), [["Laser Pistol", 2, true], ["Spellcasting", 1, false], ["Sneak", -1, false]]);
});

// ---- character creator
test("attribute presets all cost 42", () => {
  for (const set of ATTR_SETS) assert.equal(attrCostOf(Object.fromEntries(ATTRS.map((a, i) => [a, set[i]]))), 42, String(set));
});
test("Choose One skills", () => {
  const base = "Knowledge (Choose One: Religion, Xenology)";
  assert.deepEqual(chooseOpts(base), ["Religion", "Xenology"]); assert.ok(needsSpec(base)); assert.equal(baseShort(base), "Knowledge");
  assert.ok(specMissing({ base, name: "Knowledge" })); assert.ok(!specMissing({ base, name: "Knowledge Religion", spec: "Religion" }));
  assert.equal(chooseOpts("Sneak"), null);
});

// ---- Auto damage and test-mode auto defense (Jake, Nov 27)
import { monRowOf } from "../logic/combat.js";
import { pcDown, monDown } from "../logic/wounds.js";
const TRACK = [["Name", "", "Kind"], ["Hive Runner", "", ""], ["Officer Vane", "", ""], ["Hive Runner 2", "", ""]];
test("monRowOf: exact name first, then a single loose match (Hive Runner 1 -> row Hive Runner)", () => {
  assert.equal(monRowOf(TRACK, "Hive Runner 2"), 3);
  assert.equal(monRowOf(TRACK, "Hive Runner 1"), 1);
  assert.equal(monRowOf(TRACK, "officer  vane"), 2);
  assert.equal(monRowOf(TRACK, "Nobody"), -1);
  assert.equal(monRowOf([["Name"], ["Hive Runner A"], ["Hive Runner B"]], "Hive Runner"), -1); // two loose matches: don't guess
});
const pcVals = (marks) => { const v = Array.from({ length: 16 }, () => []); v[15] = ["", ...marks]; return v; };
test("pcDown: KO'd or Dead on the Vitality Track", () => {
  assert.equal(pcDown(pcVals(["x", "", "", "", "", "", ""])), false);
  assert.equal(pcDown(pcVals(["x", "x", "x", "x", "x", "x", ""])), true);
  assert.equal(pcDown(pcVals(["", "", "", "", "", "", "x"])), true);
});
const monR = (name, boxes, dead = "") => { const r = [name, "", ""]; r.length = 20; boxes.forEach((b, i) => r[12 + i] = b); r[19] = dead; return r; };
test("monDown: KO or Dead box, or the Dead column; a mook's pre-marked KO box doesn't count", () => {
  assert.equal(monDown(monR("Hive Runner", ["TRUE", "", "", "", "", "", ""])), false);
  assert.equal(monDown(monR("Hive Runner", ["", "", "", "", "", "TRUE", ""])), true);
  assert.equal(monDown(monR("Hive Runner", ["", "", "", "", "", "", ""], "TRUE")), true);
  assert.equal(monDown(monR("Grunt Mook", ["", "", "", "TRUE", "TRUE", "TRUE", ""])), false);
  assert.equal(monDown(monR("Grunt Mook", ["", "", "", "TRUE", "TRUE", "TRUE", "TRUE"])), true);
  assert.equal(monDown(monR("Hive Runner", ["", "", "", "", "", "FALSE", ""])), false);
});

// ---- Which party character a target / token name means (Nov 27: "couldn't find Tony")
import { partyMatch } from "../logic/combat.js";
const PC = (n) => ({ id: n, values: [[], [], ["", "", n]] });
test("partyMatch: exact, loose (Raxx -> Raxx Veldt), or the part in brackets (Tony -> Test(Tony)); never a guess", () => {
  const chars = [PC("Test(Tony)"), PC("Raxx Veldt"), PC("David Bowie"), PC("Mort")];
  assert.equal(partyMatch(chars, "Test(Tony)")?.id, "Test(Tony)");
  assert.equal(partyMatch(chars, "tony")?.id, "Test(Tony)");
  assert.equal(partyMatch(chars, "Test")?.id, "Test(Tony)");
  assert.equal(partyMatch(chars, "Raxx")?.id, "Raxx Veldt");
  assert.equal(partyMatch(chars, "Hive Runner 1"), null);
  assert.equal(partyMatch([PC("Test(Tony)"), PC("Test(Justin)")], "Test"), null); // two fit: don't guess
  assert.equal(partyMatch(null, "Tony"), null);
});

// ---- Reset for Battle (Jake, Nov 27): every box off, Dead too
import { battleReset } from "../logic/wounds.js";
test("battleReset: clears the whole Vitality Track including Dead; nothing to do on a clean sheet", () => {
  assert.deepEqual(battleReset(pcVals(["x", "", "", "x", "", "", "x"])), { track: Array(7).fill(false) });
  assert.equal(battleReset(pcVals(["", "", "", "", "", "", ""])), null);
});

// ---- Priest Heal (Jake, Nov 29): 1 Invocation, heals 1 (one step: every box slides left); nothing to heal -> null
import { healStep } from "../logic/wounds.js";
test("healStep: one step of healing, Dead stays; null when there are no wounds to heal", () => {
  assert.deepEqual(healStep(pcVals(["x", "x", "", "", "", "", ""])), { track: [true, false, false, false, false, false, false] });
  assert.deepEqual(healStep(pcVals(["", "", "", "", "x", "", ""])), { track: [false, false, false, true, false, false, false] });
  assert.equal(healStep(pcVals(["", "", "", "", "", "", ""])), null);
  assert.equal(healStep(pcVals(["", "", "", "", "", "", "x"])), null); // only Dead: healing can't undo that
});

// ---- Hidden monsters stay off the players' initiative bar (Jake, Nov 28 #41)
import { visibleBar } from "../logic/turns.js";
const INITK = "com.newscolos.init";
const barMd = (cur, sub = 0) => ({ [INITK]: { sid: "s", open: true, cur, sub, round: 2, removed: [] },
  [INITK + "/m"]: [{ id: "m:Odo", sid: "s", name: "Odo Grisk", total: 9, mem: ["Odo Grisk"] }, { id: "m:Hive Runner", sid: "s", name: "Hive Runner ×2", total: 5, mem: ["Hive Runner 1", "Hive Runner 2"] }],
  [INITK + "/p/a"]: { id: "a", sid: "s", name: "Raxx", total: 7, pc: true } });
test("visibleBar: hidden monsters left out; during a hidden turn the players' bar stays on the last visible one", () => {
  const v = visibleBar(barMd("m:Odo"), ["Odo Grisk"]);
  assert.deepEqual(v.list.map(e => e.name), ["Raxx", "Hive Runner ×2"]);
  assert.equal(visibleBar(barMd("a"), ["Odo Grisk"]).cur, "a");
  assert.equal(visibleBar(barMd("m:Hive Runner", 1), ["Hive Runner 2"]).cur, "m:Hive Runner"); // member 2 hidden: stay on member 1's chip
  assert.equal(visibleBar(barMd("m:Odo"), []).cur, "m:Odo");
});

// ---- Back a round (Jake, Nov 27 #28): same turn, one round earlier (never below round 1)
import { roundBack } from "../logic/turns.js";
test("roundBack: round goes down by one, the turn stays on the same person", () => {
  const nx = roundBack(barMd("a"));
  assert.equal(nx.round, 1); assert.equal(nx.cur, "a"); assert.equal(nx.auto, 0);
  assert.equal(roundBack({ [INITK]: { open: true, cur: "a", round: 1 } }), null);
});

// ---- Monsters: up to 4 attacks (Attack 1-4 columns) and limited uses (Jake, Nov 28 #42 #43)
import { monAttackList } from "../logic/combat.js";
test("monAttackList: column H plus Attack 2-4 header columns; a trailing ×2 / (2) / once limits uses", () => {
  const hdr = ["Name", "Group", "Type", "RS", "ADR", "INT", "CHA", "Attack", "Offense", "", "Armor"]; hdr[20] = "Attack 2"; hdr[21] = "Attack 3"; hdr[22] = "Attack 4";
  const row = ["Odo Grisk", "", "Boss", "1", "2", "0", "0", "Shock Maul +3", "2"]; row[20] = "Fire Blast +4 ×1"; row[21] = "Net Gun +2 (2)"; row[22] = "";
  const l = monAttackList(row, hdr);
  assert.deepEqual(l.map(a => [a.name, a.val, a.uses]), [["Shock Maul", "+3", 0], ["Fire Blast", "+4", 1], ["Net Gun", "+2", 2]]);
  assert.equal(l[1].off, "2"); // the monster's Offense unless the attack says otherwise
  assert.deepEqual(monAttackList(["Rat", "", "", "", "", "", "", "Bite +1 once / Claw +2", "1"], null).map(a => [a.name, a.uses]), [["Bite", 1], ["Claw", 0]]);
});

// ---- How a roll was built (Jake, Nov 29: on the Success Delta card he couldn't see how attack/defense were made)
import { rollParts } from "../logic/combat.js";
test("rollParts: dice, the named bonuses from the label, and the base modifier", () => {
  const p = rollParts([1, 1, -1, 0], 4, "Attack · Shock Maul · Encourage +1");
  assert.equal(p.dice, 1); assert.equal(p.faces, "+ + − 0");
  assert.deepEqual(p.parts, [["Shock Maul", 3], ["Encourage", 1]]);
  assert.equal(p.total, 5);
  const d = rollParts([0, 0, 1, 0], 1, "Adroitness · Defense · auto");
  assert.deepEqual(d.parts, [["Adroitness", 1]]);
  assert.equal(rollParts([], 2, "").total, 2);
  // a monster attack name cut off at 60 characters right after "+3" (of "+3 dmg") is the name, not a +3 bonus (Nov 30)
  const w = rollParts([1, 0, 0, 0], 4, "Attack · Chain Whip (15 ft, pulls the target next to him, +3");
  assert.deepEqual(w.parts, [["Chain Whip", 4]]); assert.equal(w.total, 5);
  // Corpse Walk's first strike shows as its own +2
  const cw = rollParts([0, 0, 0, 0], 5, "CORPSE WALK · Melee Weapon Fighting +2 risen");
  assert.deepEqual(cw.parts, [["Melee Weapon Fighting", 3], ["Corpse Walk", 2]]);
  const hf = rollParts([0, 0, 0, 0], 4, "HIT AND FADE · Ranged Weapons +1 unseen");
  assert.deepEqual(hf.parts, [["Ranged Weapons", 3], ["Hit and Fade", 1]]);
});
test("monAttackList: \"+3 dmg\" in the name is that attack's damage bonus (Kessler's whip)", () => {
  const hdr = ["Name", "", "", "", "", "", "", "Attack", "Offense", "", "", "", "", "", "", "", "", "", "", "", "", "Attack 2", "", "", "", "", "", "Attack 3"];
  const row = ["Kessler", "", "", "", "", "", "", "4", "+4 Chrome Claws", "", "", "", "", "", "", "", "", "", "", "", "", "Chain Whip (15 ft, pulls the target next to him, +3 dmg) +4", "", "", "", "", "", "Snub Pistol (ranged, 30 ft, +0 dmg) +2"];
  const at = monAttackList(row, hdr);
  assert.deepEqual(at.map(a => [a.val, a.off]), [["4", "+4 Chrome Claws"], ["+4", "+3"], ["+2", "+0"]]);
});

// ---- Rules floors (Jake's handoff, Nov 29)
import { defenseFloor } from "../logic/combat.js";
import { sdResult } from "../shared.js";
test("defenseFloor: with armor on, a defense modifier is never below +1; no armor, no floor", () => {
  assert.equal(defenseFloor(-1, 1), 1); assert.equal(defenseFloor(0, 2), 1); assert.equal(defenseFloor(3, 1), 3);
  assert.equal(defenseFloor(-1, 0), -1); assert.equal(defenseFloor(-1, null), -1);
});
test("sdResult: a negative damage bonus counts as 0 on a hit (melee offense floor)", () => {
  assert.equal(sdResult({ delta: 2, db: -1, ab: 0, att: "A", def: "B" }).dmg, 2);
  assert.equal(sdResult({ delta: 2, db: 3, ab: 1, att: "A", def: "B" }).dmg, 4);
});

// ---- Automatic condition labels (Jake's handoff, Nov 29): Dead, Unconscious, Wounded (while the wound penalty lasts)
import { autoMarks, AUTO_MARKS } from "../logic/wounds.js";
test("autoMarks: Dead alone; Unconscious overrides Wounded (Jake, Nov 29); Wounded while the penalty lasts", () => {
  assert.deepEqual(autoMarks(false, false, false), []);
  assert.deepEqual(autoMarks(false, false, true), ["Wounded 🩸"]);
  assert.deepEqual(autoMarks(true, false, true), ["Unconscious 💤"]); // KO'd: Wounded comes off
  assert.deepEqual(autoMarks(true, true, true), ["Dead ☠️"]); // dead: Wounded comes off
  assert.ok(AUTO_MARKS.includes("Wounded 🩸") && !AUTO_MARKS.includes("Stopped 🕒")); // Stopped is put on by hand only
});

// ---- Automatic unconscious skip (Jake's handoff, Nov 29)
import { turnSkip } from "../logic/combat.js";
test("turnSkip: dead or KO'd monsters and KO'd characters are skipped; mooks' pre-marked KO box doesn't count", () => {
  const mon = [["Name"], monR("Odo Grisk", ["", "", "", "", "", "TRUE", ""]), monR("Grunt Mook", ["", "", "", "TRUE", "TRUE", "TRUE", ""]), monR("Hive Runner 1", ["", "", "", "", "", "", ""], "TRUE")];
  const party = [{ id: "a", values: Object.assign(pcVals(["x", "", "", "", "", "x", ""]), { 2: ["", "", "Raxx"] }) }, { id: "b", values: Object.assign(pcVals(["", "", "", "", "", "", ""]), { 2: ["", "", "Mort"] }) }];
  assert.equal(turnSkip("Odo Grisk", mon, party, true), true);
  assert.equal(turnSkip("Odo Grisk", mon, party, false), false); // switch off: only the dead are skipped
  assert.equal(turnSkip("Grunt Mook", mon, party, true), false);
  assert.equal(turnSkip("Hive Runner 1", mon, party, false), true);
  assert.equal(turnSkip("Raxx", mon, party, true), false); // Nov 30 night #12: KO'd characters get their turn
  assert.equal(turnSkip("Mort", mon, party, true), false);
});

import { rerollDelta } from "../logic/combat.js";
test("rerollDelta: new defense dice, same modifier, result worked out again", () => {
  const e = { id: "sd-a-b", at: 3, dt: 1, delta: 2, total: 2, db: 4, ab: 1, blk: "Stone Skin", ar: { d: [1, 1, 0, 0], m: 1, l: "Melee" }, dr: { d: [0, 0, 0, 0], m: 1, l: "Adroitness" } };
  const n = rerollDelta(e, "d", [1, 1, 1, 1], 99, "sd-a-b-r1");
  assert.equal(n.dt, 5); assert.equal(n.at, 3); assert.equal(n.delta, -2); assert.equal(n.rrOf, "sd-a-b");
  assert.equal(n.blk, undefined); assert.deepEqual(n.dr.d, [1, 1, 1, 1]); assert.deepEqual(n.ar, e.ar);
  const a = rerollDelta(e, "a", [-1, -1, 0, 0], 99, "x");
  assert.equal(a.at, -1); assert.equal(a.delta, -2);
  assert.equal(rerollDelta({ id: "old", at: 1, dt: 0 }, "a", [0, 0, 0, 0], 1, "y"), null);
});

import { partyAtTable } from "../logic/sheet.js";
test("partyAtTable: someone switched back ON shows up, the Party view's newer values win", () => {
  const all = [{ id: "a", v: 1 }, { id: "b", v: 1 }], last = [{ id: "a", v: 2 }]; // b was OFF when the Party view last drew
  assert.deepEqual(partyAtTable(all, last, []), [{ id: "a", v: 2 }, { id: "b", v: 1 }]);
  assert.deepEqual(partyAtTable(all, null, ["a"]), [{ id: "b", v: 1 }]);
  assert.deepEqual(partyAtTable([], last, []), [{ id: "a", v: 2 }]);
});
test("rerollDelta: everything again (both rolls)", () => {
  const e = { id: "x", at: 3, dt: 1, delta: 2, ar: { d: [1, 1, 0, 0], m: 1 }, dr: { d: [0, 0, 0, 0], m: 1 } };
  const n = rerollDelta(e, "b", [1, 1, 1, 1, -1, -1, 0, 0], 5, "x~r");
  assert.equal(n.at, 5); assert.equal(n.dt, -1); assert.equal(n.delta, 6); assert.equal(n.rr, "b"); assert.equal(n.rrOf, "x");
  assert.equal(rerollDelta(e, "b", [0, 0, 0, 0], 5, "y"), null);
});

import { monDailies } from "../logic/combat.js";
test("monDailies: Daily columns, after-hurt and re-roll powers", () => {
  const hdr = ["Name", "", "", "", "", "", "", "Attack", "Offense", "", "", "", "", "", "", "", "", "", "", "", "", "Attack 2", "Daily 1", "Daily 2"];
  const row = ["Techno Wizard", "", "", "", "", "", "", "4", "+3 Spell Attack", "", "", "", "", "", "", "", "", "", "", "", "", "Arc Burst (10 ft, +2 dmg) +4 once", "Rewind: re-roll one whole exchange", "Charge (after hurt): move twice this turn"];
  const d = monDailies(row, hdr);
  assert.deepEqual(d.map(x => [x.name, x.hurt, x.rewind]), [["Rewind", false, true], ["Charge", true, false]]);
  const at = monAttackList(row, hdr);
  assert.equal(at[1].name, "Arc Burst (10 ft, +2 dmg)"); assert.equal(at[1].val, "+4"); assert.equal(at[1].off, "+2"); assert.equal(at[1].uses, 1);
});

import { monCatchphrase } from "../logic/combat.js";
test("monCatchphrase: the Catchphrase column, quotes trimmed", () => {
  const hdr = ["Name", "Group", "Catchphrase"];
  assert.equal(monCatchphrase(["Maximum Pain", "", "\"Time to get serious!\""], hdr), "Time to get serious!");
  assert.equal(monCatchphrase(["Scorpion", "", ""], hdr), "");
  assert.equal(monCatchphrase(["x"], ["Name"]), "");
});

import { majorHealSteps, healSteps } from "../logic/wounds.js";
test("Major Healing: 1 step, +1 on a success at +2, +2 on a success by 3 (Dec 26)", () => {
  assert.equal(majorHealSteps(1), 1); assert.equal(majorHealSteps(2), 2); assert.equal(majorHealSteps(4), 2); assert.equal(majorHealSteps(5), 3);
  assert.equal(majorHealSteps(undefined), 1);
});
test("healSteps: n steps left, nothing to heal is null", () => {
  const v = []; v[15] = ["", "X", "X", "X", "X", "", "", ""]; // three Light + Medium marked
  const one = healSteps(v, 1).track, two = healSteps(v, 2).track;
  assert.equal(one.filter(Boolean).length, 3); assert.equal(two.filter(Boolean).length, 2);
  const none = []; none[15] = ["", "", "", "", "", "", "", ""]; assert.equal(healSteps(none, 2), null);
});

import { attackTargets, capTargets } from "../logic/combat.js";
test("attackTargets: one target unless the name says area / everyone / cone / burst / up to N targets (Nov 30)", () => {
  assert.equal(attackTargets("Chain Whip (15 ft, pulls the target next to him, +3 dmg)"), 1);
  assert.equal(attackTargets("Snub Pistol (ranged, 30 ft, +0 dmg)"), 1);
  assert.equal(attackTargets("Scream Burst (everyone within 15 ft, +2 dmg)"), 12);
  assert.equal(attackTargets("Micro-missile Salvo (10 ft area, +3 dmg)"), 12);
  assert.equal(attackTargets("Arc Burst (10 ft, +2 dmg)"), 12);
  assert.equal(attackTargets("Flame Cone"), 12);
  assert.equal(attackTargets("Chain Lightning (up to 4 targets)"), 4);
  assert.equal(attackTargets("Chain Lightning"), 1);
  assert.equal(attackTargets(""), 1);
  const row = ["Kessler", "", "", "", "", "", "", "4", "+4 Claws", "", "", "", "", "", "", "", "", "", "", "", "", "Scream Burst (everyone within 15 ft) +3"];
  const hdr = ["Name", "", "", "", "", "", "", "Attack", "Offense", "", "", "", "", "", "", "", "", "", "", "", "", "Attack 2"];
  assert.deepEqual(monAttackList(row, hdr).map(a => a.targets), [1, 12]);
});
test("capTargets: keeps the first picks up to what the attack can hit", () => {
  assert.deepEqual(capTargets(["Bee", "Morty", "Jead"], 1), { keep: ["Bee"], dropped: ["Morty", "Jead"] });
  assert.deepEqual(capTargets(["Bee", "Morty"], 12), { keep: ["Bee", "Morty"], dropped: [] });
  assert.deepEqual(capTargets(null, 1), { keep: [], dropped: [] });
});

import { monMarkState, marksToRestore } from "../logic/wounds.js";
// Bug (Nov 30): Chop Dog 1 was Dead on the encounter sheet but its token had no Dead label, and nothing put it back.
test("marksToRestore: a Dead or KO'd monster whose token lost its label gets it back", () => {
  const rows = [["Name"], ["Chop Dog 1", "Chop Dog", "Minion", ...Array(9).fill(""), "", "", "", "X", "X", "X", "X", "TRUE"],
    ["Chop Dog 2", "Chop Dog", "Minion", ...Array(9).fill(""), "", "", "", "X", "X", "X"],
    ["Kessler Vane", "", "Boss", ...Array(9).fill(""), "X", "X", "X", "X", "X", "X", "", ""],
    ["Mother Static", "", "Boss", ...Array(9).fill(""), "X", "", "", "", "", "", "", ""]];
  const toks = [{ id: "a", name: "Chop Dog 1" }, { id: "b", name: "Chop Dog 2" }, { id: "c", name: "Kessler Vane" }, { id: "d", name: "Mother Static" }];
  assert.deepEqual(marksToRestore(rows, toks, []), ["Chop Dog 1", "Kessler Vane"]); // dead dog, KO'd boss
  assert.deepEqual(marksToRestore(rows, toks, [{ on: "a", text: "Dead ☠️" }, { on: "c", text: "Unconscious 💤" }]), []);
  assert.deepEqual(marksToRestore(rows, toks, [{ on: "a", text: "Unconscious 💤" }]), ["Chop Dog 1", "Kessler Vane"]); // wrong label
  assert.deepEqual(marksToRestore(rows, toks, [{ on: "a", text: "👻 Mort" }, { on: "c", text: "Unconscious 💤" }], "👻 "), []); // Corpse Walk body
  assert.deepEqual(marksToRestore(rows, [{ id: "z", name: "Somebody" }], []), []); // no token for them: nothing
  assert.deepEqual(monMarkState(rows[2]), { dead: false, ko: false, wounded: false }); // a mook's pre-marks mean nothing
  assert.deepEqual(monMarkState(rows[3]), { dead: false, ko: true, wounded: true });
});

import { encounterWith } from "../logic/combat.js";
// Bug (Nov 30): auto damage said it couldn't find "Chrome Ward Enforcer 3": the window running it had an old copy.
test("encounterWith: finds the monster in the newest saved copy when this window's copy is old", () => {
  const hdr = ["Name"], old = [hdr, ["Hive Runner 1"]], fresh = [hdr, ["Kessler"], ["Chrome Ward Enforcer 3"]];
  assert.deepEqual(encounterWith("Chrome Ward Enforcer 3", old, fresh), { vals: fresh, row: 2 });
  assert.deepEqual(encounterWith("Hive Runner 1", old, fresh), { vals: old, row: 1 });
  assert.equal(encounterWith("Nobody", old, fresh), null);
  assert.deepEqual(encounterWith("Kessler", null, fresh), { vals: fresh, row: 1 });
  assert.equal(encounterWith("Kessler", null, null), null);
});

// Jake, Nov 30: encounters can be tabs of a session sheet ("Encounter: The Pit Wakes")
import { encSplit } from "../logic/util.js";
test("encSplit: plain sheet id = its Extension Tracker tab; id#tab = that tab", () => {
  assert.deepEqual(encSplit("abc"), { id: "abc", tab: "Extension Tracker" });
  assert.deepEqual(encSplit("abc#Encounter: The Pit Wakes"), { id: "abc", tab: "Encounter: The Pit Wakes" });
  assert.deepEqual(encSplit(""), { id: "", tab: "Extension Tracker" });
});
test("Dec 28: Frozen Room follows its text: Adroitness only in Orb Psalm, every roll in New Scolos; walls and floors wait for someone to cross", async () => {
  const { spellFx: fx, spellMath: sm, saveOf: so } = await import("../logic/spells.js");
  assert.match(fx("Frozen Room", "Everyone but you, your own party too, rolls Adroitness at -1 while they're in it.").x, /Adroitness/); assert.doesNotMatch(fx("Frozen Room", "Everyone but you rolls at -1.").x, /Adroitness/); assert.ok(fx("Drain"));
  for (const t of ["Anyone crossing it: Spellcasting vs Adroitness, Damage Bonus +3.", "Anyone who steps on it: Spellcasting vs Adroitness, Damage Bonus +3."]) { assert.equal(sm(t).atk, false); assert.equal(sm(t).db, 3); }
  assert.equal(so("A blinding flash in a room (up to 30 ft across). Everyone who fails Adroitness at +2 is blind until their next turn, your own party too unless they look away.").word, "Blinded");
});
