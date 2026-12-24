// Dec 24 2026 bug check: Subject Zero's powers and the Orb Psalm powers
import test from "node:test"; import assert from "node:assert/strict";
import { heroTargets, atkLabel, askTargetFirst, ksWeapon, coDef, kindOfName, actSlot, surgeFx } from "../logic/combat.js";
import { fxPlan, fxAlive } from "../logic/effects.js";
import { eduApplies, lessonOrder, weakHit, hideRow, ORB_CARDS } from "../logic/orbpowers.js";
import { powerCard, INIT, initEntries, sdResult } from "../shared.js";
import { swapTerms, DEFAULT_TERMS, mergeTerms } from "../logic/orbterms.js";

test("Shockwave hits one target; only the 10 ft version is an area", () => {
  assert.equal(heroTargets("⚡ Meltdown · Shockwave (Telekinesis)"), 1);
  assert.equal(heroTargets("⚡ Meltdown · Shockwave, everyone within 10 ft -2"), 12);
});
test("Surge is a feat, not an attack: it never asks for a target", () => {
  assert.equal(atkLabel("⚡ Meltdown · Surge +4 (Telekinesis)"), false);
  assert.equal(askTargetFirst({ label: "⚡ Meltdown · Surge +2 (Telekinesis)", picked: 0 }), false);
  assert.equal(atkLabel("⚡ Meltdown · Shockwave (Telekinesis)"), true);
});
test("a missed Surge leaves its penalty on the sheet (+4: -2 for the scene, +6 / +8: -1 until rest)", () => {
  assert.equal(surgeFx(2, false), null);
  assert.equal(surgeFx(4, false).v, -2);
  assert.equal(surgeFx(6, false).v, -1); assert.equal(surgeFx(8, false).v, -1);
  assert.equal(surgeFx(4, true), null); // the Disaster has its own result
});
test("The Killing Stroke works with bows and thrown weapons in Orb Psalm; Kill Shot keeps its rule in New Scolos", () => {
  const bow = "Ranged Weapons (Bows, Crossbows, Hand Crossbows, Thrown)";
  assert.equal(ksWeapon(bow, true), true);
  assert.equal(ksWeapon("Thrown spear", true), true);
  assert.equal(ksWeapon("Unconventional Weapons", true), false);
  assert.equal(ksWeapon("Thrown spear"), false);
  assert.equal(ksWeapon("Ranged Weapons (Lasers, Rifles, Pistols)"), true);
});
test("Phantom Double flips the coin like the Optical Illusion Double", () => {
  assert.equal(coDef("Phantom Double")?.fx?.coin, 1);
  assert.match(coDef("Phantom Double").fx.t, /PHANTOM/);
  assert.doesNotMatch(coDef("Hide in Place", true).s, /cocoon/i);
  assert.match(coDef("Hide in Place").s, /cocoon/i);
});
test("Orb Psalm powers land in the right daily use and slot", () => {
  for (const n of ["Weak Spot", "Swarm of Bats", "The Master's Lesson", "The Killing Stroke", "Slip Between"]) assert.equal(kindOfName(n), "combat", n);
  for (const n of ["Beast Shape", "The Whispered Name", "An Expensive Education"]) { assert.equal(kindOfName(n), "utility", n); assert.equal(actSlot(n), "u", n); }
  assert.equal(actSlot("the master's lesson"), "c");
});
const md = { [INIT]: { sid: "f", open: true, cur: "a", round: 1 }, [INIT + "/p/a"]: { id: "a", sid: "f", name: "Hex", total: 5, pc: true, r: 1 }, [INIT + "/p/b"]: { id: "b", sid: "f", name: "Ally", total: 3, pc: true, r: 1 }, [INIT + "/m"]: [{ id: "m", sid: "f", name: "Ogre", total: 1, r: 1 }] };
const WS = { id: "w", by: "Hex", o: "Weak Spot", t: "WEAK SPOT", to: ["Ogre"], vs: 1, v: 2, pw: 1, lb: "Weak Spot", end: "turn", sid: "f", r0: 1, c0: "a", ts: Date.now() };
const MARK = { ...WS, id: "k", o: "Mark Enemy", t: "MARKED", v: 1, pw: undefined, lb: undefined };
test("Weak Spot: +2 for the whole party against that enemy, on top of Mark Enemy (+3)", () => {
  const r = () => ({ label: "Melee Weapon Fighting", mod: 1, total: 1, atk: 1, tg: ["Ogre"] });
  const a = r(); fxPlan([WS], a, { me: "Ally" }); assert.equal(a.total, 3); assert.match(a.label, /Weak Spot \+2/);
  const b = r(); fxPlan([MARK, WS], b, { me: "Ally" }); assert.equal(b.total, 4);
  const c = { ...r(), tg: ["Bat"] }; fxPlan([WS], c, { me: "Ally" }); assert.equal(c.total, 1);
  assert.equal(fxAlive(WS, { ...md, [INIT]: { ...md[INIT], cur: "b" } }), true);
  assert.equal(fxAlive(WS, { ...md, [INIT]: { ...md[INIT], cur: "a", round: 2 } }), false);
});
test("Weak Spot: only the first hit on that enemy breaks something, even if armor stops the damage", () => {
  assert.equal(weakHit([WS], { def: "Ogre" }, true)?.id, "w");
  assert.equal(weakHit([WS], { def: "Ogre" }, false), null);
  assert.equal(weakHit([WS], { def: "Bat" }, true), null);
  assert.equal(weakHit([{ ...WS, brk: 1 }], { def: "Ogre" }, true), null);
});
test("Swarm of Bats: a hit on the Half Vampire goes through the bats", () => {
  const e = { id: "s", by: "Vamp", o: "Swarm of Bats", to: ["Vamp"], nohit: 1, end: "turn", sid: "f", r0: 1, c0: "a", ts: Date.now() };
  const r = { label: "Adroitness", mod: 0, total: 0 }; const acts = fxPlan([e], r, { me: "Vamp", wait: { at: 5, l: "Attack" } });
  assert.equal(r.blk, "Swarm of Bats"); assert.deepEqual(acts, []); // stays up until their next turn
  assert.equal(sdResult({ att: "Ogre", def: "Vamp", at: 5, dt: 0, delta: 5, db: 3, ab: 0, blk: r.blk }).hit, false);
});
test("An Expensive Education: any skill roll, never attacks, Spellcasting, Prayer, attributes or powers", () => {
  for (const l of ["History", "Sneak", "Con Artist", "Physical Lockpicking"]) assert.equal(eduApplies(l), true, l);
  for (const l of ["Melee Weapon Fighting", "Ranged Weapons (Bows)", "Spellcasting · Fire Bolt", "Prayer", "Smite (Prayer)", "Adroitness", "Adroitness · Initiative", "Raw Strength", "⚡ Slip Between · x", "Unconventional Weapons", "Martial Arts (Boxing)", ""]) assert.equal(eduApplies(l), false, l);
});
test("The Master's Lesson: from next round the noble acts right before whoever's turn it was", () => {
  const L = initEntries(md), k = lessonOrder(L, "b", "a"); // Ally stops time before Hex's turn
  const after = initEntries({ ...md, [INIT + "/p/b"]: { ...md[INIT + "/p/b"], k: k.b ?? md[INIT + "/p/b"].total }, [INIT + "/p/a"]: { ...md[INIT + "/p/a"], ...(k.a != null ? { k: k.a } : {}) } });
  assert.deepEqual(after.map(e => e.id), ["b", "a", "m"]);
  const L2 = initEntries(md), k2 = lessonOrder(L2, "a", "m"); const by = Object.fromEntries(L2.map(e => [e.id, k2[e.id] ?? e.total]));
  assert.deepEqual(Object.keys(by).sort((x, y) => by[y] - by[x]), ["b", "a", "m"]);
  assert.deepEqual(lessonOrder(L, "a", "a"), {}); assert.deepEqual(lessonOrder(L, "zz", "a"), {});
});
test("Jake's own design notes on a type tab never show to players", () => {
  assert.equal(hideRow("Open (Jake to decide)"), true); assert.equal(hideRow("On the table (not built)"), true);
  assert.equal(hideRow("On a roll of +, +, +, +"), false); assert.equal(hideRow("What it does"), false);
});
const SCIFI = /\b(crew|tech|gear smokes|camera|system|machine|jacked|dna|hologra|laser|ship|hull|quietwire|credits?|plasma|scan(ner)?|drone|galaxy|planet)\b/i;
test("every Orb Psalm power card reads as fantasy", () => {
  for (const n of ["kill shot", "hit and fade", "borrowed face", "tapping the quietwire", "appraiser's eye", "avatar", "commune", "spirit walk", "corpse walk", "death burst", "echo of the dead", "weak spot", "weak spot broken", "swarm of bats", "beast shape", "blood sight", "name on the bills", "feat of strength", "do you know who i am?", "an expensive education", "the master's lesson", "the whispered name"]) {
    const c = powerCard(n, "", true); assert.ok(c.t && c.s, n); assert.notEqual(c.s, "Daily Extraordinary Power", n); assert.doesNotMatch(c.t + " " + c.s, SCIFI, n); }
  assert.equal(powerCard("hit and fade", "", true).t, "SLIP BETWEEN"); assert.equal(powerCard("hit and fade").t, "HIT AND FADE");
  assert.ok(Object.keys(ORB_CARDS).length > 10);
});
test("Orb Psalm words: the crew is the party, machines are constructs, credits are gold", () => {
  const T = mergeTerms([], DEFAULT_TERMS), s = (x) => swapTerms(x, T);
  assert.equal(s("The crew has to guard it"), "The party has to guard it");
  assert.equal(s("Vex is a machine. It has no spirit to call."), "Vex is a construct. It has no spirit to call.");
  assert.equal(s("⚙ MACHINE"), "⚙ CONSTRUCT"); assert.equal(s("1 credit"), "1 gold"); assert.equal(s("1,000 credits"), "1,000 gold");
  assert.equal(s("Stash House"), "Stash");
});
test("the bats' free attack and the wolf's bite count as melee attacks on one target", async () => {
  const { KS_ATTACK, W_MEL } = await import("../logic/combat.js");
  for (const l of ["⚡ Swarm of Bats · Free attack (melee weapon)", "⚡ Beast Shape · Wolf's bite (melee weapon)"]) { assert.ok(KS_ATTACK.test(l) && W_MEL.test(l)); assert.equal(heroTargets(l), 1); assert.equal(atkLabel(l), true); }
});
test("a new character's main power is the combat one, wherever it sits on the type tab", async () => {
  const { mainPower } = await import("../logic/orbpowers.js");
  assert.equal(mainPower([{ name: "Whispers of the Hunt", kind: "utility" }, { name: "Weak Spot", kind: "combat" }]), "Weak Spot");
  assert.equal(mainPower([{ name: "Commune", kind: "combat" }]), "Commune"); assert.equal(mainPower([]), "");
});
test("Veil the Party still gives the whole party its Sneak bonus after the rename", async () => {
  const { spellFx } = await import("../logic/spells.js");
  assert.equal(spellFx("Veil the Party")?.who, "party"); assert.equal(spellFx("Veil the Crew")?.who, "party");
});
