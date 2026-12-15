import { test } from "node:test";
import assert from "node:assert/strict";
import { hireTier, isHireItem, hireStats, hireSheet, hireNewDay, hireDays, hideHires, hireCost, hireAdd, npcFromMonster, isHireSheet, hireRate, starterShopFor } from "../logic/hire.js";

test("hireling tiers by name, and which shop rows are hirelings", () => {
  assert.equal(hireTier("Hireling: Kid"), "novice"); assert.equal(hireTier("Hireling: Professional"), "pro"); assert.equal(hireTier("Hireling: Amateur"), "amateur");
  assert.ok(isHireItem({ n: "Hireling: Kid" })); assert.ok(isHireItem({ n: "Old Mag", sec: "HIRELINGS" })); assert.ok(!isHireItem({ n: "Rope", sec: "Gear" }));
});
test("stats: the tier's, with the notes on top", () => {
  const s = hireStats({ n: "Hireling: Professional", note: "Fight +3 · Tech: Hacking +1" });
  assert.equal(s.fight, 3); assert.equal(s.tech, "Hacking"); assert.equal(s.techT, 1); assert.equal(s.adr, 1); assert.equal(s.loyal, 2);
  const k = hireStats({ n: "Hireling: Kid" }); assert.deepEqual([k.adr, k.str, k.int, k.cha, k.fight, k.loyal], [-3, -1, -2, -2, -3, -4]);
});
test("the sheet: skill totals land on the stats", () => {
  const st = hireStats({ n: "Hireling: Kid" }), h = hireSheet(st, "Raxx's Novice", "Raxx");
  const tot = (n) => { const s = h.skills.find(x => x.name.startsWith(n)); return h.attrs[s.attr] + s.level; };
  assert.equal(tot("Ranged"), -3); assert.equal(tot("Melee"), -3); assert.equal(tot("Computer"), -3); assert.equal(tot("Loyalty"), -4); assert.equal(h.type, "Hireling");
  assert.deepEqual(h.gear.map(g => g.where), ["Armor", "Right hand", "Left hand"]); assert.deepEqual([h.melee, h.ranged, h.armor], [2, 4, 2]);
  const p = hireSheet(hireStats({ n: "Hireling: Professional", note: "Melee +1" }), "X", "Raxx"), pt = (n) => { const s = p.skills.find(x => x.name.startsWith(n)); return p.attrs[s.attr] + s.level; };
  assert.equal(pt("Ranged"), 2); assert.equal(pt("Melee"), 1);
});
test("days: New Day counts down, never under 0, says who ran out", () => {
  let l = hireAdd([], { id: "a", days: 2 }); l = hireAdd(l, { id: "b", days: 1 }); l = hireAdd(l, { id: "c", days: 0 });
  const r = hireNewDay(l); assert.deepEqual(r.list.map(h => h.days), [1, 0, 0]); assert.deepEqual(r.ended.map(h => h.id), ["b"]);
  assert.equal(hireDays(r.list, "b", -1)[1].days, 0); assert.equal(hireDays(r.list, "b", 3)[1].days, 3);
  assert.equal(hireCost(500, 3), 1500); assert.equal(hireCost(500, 0), 500);
});
test("players don't see hirelings in the pick list; the GM does", () => {
  const chars = [{ id: "a" }, { id: "h" }], l = [{ id: "h", owner: "a", days: 1 }];
  assert.deepEqual(hideHires(chars, l, false).map(c => c.id), ["a"]); assert.equal(hideHires(chars, l, true).length, 2);
});
test("convert to NPC: Captain Thruun's card", () => {
  const hdr = ["Name", "Group", "Kind", "Raw Str", "Adroitness", "Intellect", "Charm", "Attack", "Offense", "Defense", "Armor", "Special", "1-2", "1-2", "1-2", "3-4", "5-6", "7-8", "9+", "Dead", "Loot / Notes", "Attack 2", "Daily 1", "Daily 2", "Catchphrase", "Size"];
  const row = ["Captain Thruun", "Thruun's crew", "Boss", "1", "3", "2", "2", "5", "+3 Tentacle Grapple", "2", "2", "Purple pirate.", "", "", "", "", "", "", "", "", "Captain's Coat (M, spare armor) · Thruun's Tube Access Codes (S, opens the tube)", "Cutlass +3", "Double Grab (once)", "Recloak (once)", "Let's drink first.", "Large"];
  const n = npcFromMonster(hdr, row);
  assert.equal(n.name, "Captain Thruun"); assert.deepEqual(n.attrs, { Adroitness: 3, "Raw Strength": 1, Intellect: 2, Charm: 2 });
  assert.deepEqual(n.skills.map(s => s.name), ["Melee Weapon: Tentacle Grapple", "Melee Weapon: Cutlass"]);
  assert.equal(n.skills[0].level + n.attrs.Adroitness, 5); assert.equal(n.melee, 3); assert.equal(n.ranged, 0); assert.equal(n.armor, 2);
  assert.ok(n.notes.some(x => /Double Grab/.test(x))); assert.ok(n.notes.some(x => /Let's drink/.test(x)));
  assert.equal(n.gear.length, 2); assert.equal(n.gear[0].where, "Stash House");
  const h = npcFromMonster(hdr, ["Ceiling Man 1", "", "Elite", "1", "3", "1", "0", "5", "+3 Harpoon Gun (30 ft, up to 2 targets)", "1", "2", "", ...Array(9).fill(""), "Shock Prod +2"]);
  assert.deepEqual(h.skills.map(s => s.name), ["Ranged Weapon: Harpoon Gun", "Melee Weapon: Shock Prod"]); assert.equal(h.ranged, 3); assert.equal(h.melee, 2);
});

test("a hireling's sheet: on the list, or typed Hireling", () => {
  assert.ok(isHireSheet([{ id: "h" }], "h", "")); assert.ok(isHireSheet([], "x", "Hireling")); assert.ok(!isHireSheet([], "x", "Mercenary"));
});

test("day rate and who gets the starting-gear shop", () => {
  assert.equal(hireRate({ rate: 250 }), 250); assert.equal(hireRate({ tier: "Professional" }), 2000); assert.equal(hireRate({}), 0);
  assert.ok(starterShopFor({ type: "Mercenary", gear: [1, 2, 3] })); assert.ok(!starterShopFor({ type: "NPC" })); assert.ok(!starterShopFor({ type: "Hireling" }));
  assert.ok(!starterShopFor({ type: "Wraith", npc: true })); assert.ok(!starterShopFor({ type: "Wraith", gear: [1, 2, 3, 4] }));
});
