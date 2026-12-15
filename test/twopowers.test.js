import { test } from "node:test";
import assert from "node:assert/strict";
import { actSlot, actMerge, actSplit, fadedWho, storedActs } from "../logic/combat.js";

const ACTIVE = {
  "bullet stop": { t: "BULLET STOP ACTIVE", armor: 2, until: "combat" },
  "avatar": { t: "AVATAR", armor: 1, skill: [/spellcasting/i, 1] },
  "hit and fade": { t: "HIT AND FADE", strike: 1, every: 1, until: "combat" },
  "disappear completely": { t: "VANISHED", strike: 1, hurt: true, until: "combat" },
  "corpse walk": { t: "CORPSE WALK", strike: 2, keep: 1 },
  "spirit walk": { t: "SPIRIT WALK", hurt: true },
  "mind over matter": { t: "MIND OVER MATTER", hold: true },
};

test("each power has its slot: combat or utility", () => {
  for (const n of ["bullet stop", "avatar", "hit and fade", "corpse walk", "flash forward", "kill shot"]) assert.equal(actSlot(n), "c", n);
  for (const n of ["disappear completely", "mind over matter", "steady hold", "spirit walk", "hive link"]) assert.equal(actSlot(n), "u", n);
});
test("one power on: its own rules, unchanged", () => {
  assert.equal(actMerge(["bullet stop"], ACTIVE), ACTIVE["bullet stop"]);
  assert.equal(actMerge([], ACTIVE), null);
});
test("Hit and Fade + Disappear Completely: unseen +1 counts once, every attack, and taking damage still matters", () => {
  const m = actMerge(["hit and fade", "disappear completely"], ACTIVE);
  assert.equal(m.strike, 1); assert.ok(m.every); assert.ok(m.hurt);
});
test("Corpse Walk + Spirit Walk: the corpse's +2 first strike stays", () => {
  const m = actMerge(["corpse walk", "spirit walk"], ACTIVE);
  assert.equal(m.strike, 2); assert.ok(m.keep); assert.ok(m.hurt);
});
test("Bullet Stop + Mind Over Matter: +2 armor and still holding", () => {
  const m = actMerge(["bullet stop", "mind over matter"], ACTIVE);
  assert.equal(m.armor, 2); assert.ok(m.hold); assert.equal(m.armT, "BULLET STOP ACTIVE");
});
test("Faded and Vanished both show for a Wraith publishing two powers", () => {
  const pa = actSplit([{ name: "Morty", n: "hit and fade", n2: "disappear completely" }]);
  assert.deepEqual(fadedWho(pa, null, null, "x", "hit and fade"), ["Morty"]);
  assert.deepEqual(fadedWho(pa, null, null, "x", "disappear completely"), ["Morty"]);
});
test("the utility slot's browser key is read like the combat one", () => {
  const ls = [["ns.active.s1~u@P", JSON.stringify({ n: "disappear completely", who: "Morty" })], ["ns.active.s1@P", JSON.stringify({ n: "hit and fade", who: "Morty" })]];
  assert.deepEqual(storedActs(ls, "P").map(x => x.n).sort(), ["disappear completely", "hit and fade"]);
});
