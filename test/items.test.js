import { test } from "node:test";
import assert from "node:assert/strict";
import { giftOf, giveItem, bagEntry, bagAdd, bagTake, agoText, BAG_MAX } from "../logic/items.js";

test("a gift needs a name; size and count are cleaned up", () => {
  assert.equal(giftOf("  ", "S", 1), null);
  assert.deepEqual(giftOf(" Frag  Grenade ", "S", "2"), { n: "Frag Grenade", size: "S", qty: 2, note: "" });
  assert.equal(giftOf("Crate", "large", 1).size, "L");
  assert.equal(giftOf("Thing", "S", 0).qty, 1);
});
test("gift goes in the Loadout when it fits", () => {
  const r = giveItem([{ n: "Rope", where: "Loadout", size: "M", qty: 1 }], { n: "Stim", size: "S", qty: 1 });
  assert.equal(r.where, "Loadout");
  assert.equal(r.items.length, 2);
});
test("gift goes to the Stash House when the Loadout is full, never refused", () => {
  const full = [{ n: "Crate", where: "Loadout", size: "L", qty: 1 }, { n: "Crate 2", where: "Loadout", size: "L", qty: 1 }];
  const r = giveItem(full, { n: "Stim", size: "S", qty: 1 });
  assert.equal(r.where, "Stash House");
  assert.equal(r.items.find(x => x.n === "Stim").where, "Stash House");
});
test("armor is worn when the Armor slot is free", () => {
  assert.equal(giveItem([], { n: "Vest", size: "Worn" }).where, "Armor");
  assert.notEqual(giveItem([{ n: "Old Vest", where: "Armor", size: "Worn" }], { n: "Vest", size: "Worn" }).where, "Armor");
});
test("several of a thing split into separate items", () => {
  const r = giveItem([], { n: "Grenade", size: "S", qty: 3 });
  assert.equal(r.items.length, 3);
});
test("the Dropped Items bag: newest first, capped, taking one out", () => {
  let bag = [];
  bag = bagAdd(bag, bagEntry({ n: "A", size: "S" }, "Raxx", "s1", "1", 10));
  bag = bagAdd(bag, bagEntry({ n: "B", size: "M" }, "Mort", "s2", "2", 20));
  assert.deepEqual(bag.map(x => x.n), ["B", "A"]);
  assert.equal(bag[1].by, "Raxx");
  assert.deepEqual(bagTake(bag, "2").map(x => x.n), ["A"]);
  for (let i = 0; i < 60; i++) bag = bagAdd(bag, bagEntry({ n: "X" + i }, "", "", "x" + i, i));
  assert.equal(bag.length, BAG_MAX);
});
test("how long ago", () => {
  assert.equal(agoText(0, 10000), "just now");
  assert.equal(agoText(0, 5 * 60000), "5m ago");
  assert.equal(agoText(0, 3 * 3600000), "3h ago");
});

import { encounterLoot, creditsOf } from "../logic/items.js";
import { parseLoot } from "../logic/gear.js";
test("encounter loot: every monster's Loot cell, dead ones first, keyed by sheet row", () => {
  const rows = [["Name", "Loot"], ["Runner", "Stim (S); 200 credits"], ["", "x"], ["Captain", "Arc Pistol (M)"]];
  const l = encounterLoot(rows, 0, 1, (r) => r[0] === "Captain", parseLoot);
  assert.deepEqual(l.map(x => [x.from, x.dead, x.key]), [["Captain", true, "4:0"], ["Runner", false, "2:0"], ["Runner", false, "2:1"]]);
  assert.equal(l[2].it.cr, 200);
  assert.deepEqual(encounterLoot(rows, 0, -1, () => false, parseLoot), []);
});
test("credits typed any way", () => {
  assert.equal(creditsOf("1,500"), 1500);
  assert.equal(creditsOf(""), 0);
});

import { parseNotesLoot } from "../logic/items.js";
test("Jake's Loot / Notes sentences become items (Coiled Mercy, Dec 10)", () => {
  const cap = parseNotesLoot("LOOT: Shock Hook (+3 melee; a hit also costs the target their next move). The Mercy's full fuel tanks. A star chart with a meeting point: her buyer (your call who).");
  assert.deepEqual(cap.map(x => [x.n, x.size]), [["Shock Hook", "M"], ["Mercy's full fuel tanks", "S"], ["Star chart with a meeting point", "S"]]);
  assert.equal(cap[0].note, "+3 melee; a hit also costs the target their next move");
  assert.deepEqual(parseNotesLoot("LOOT: Harpoon Gun (+2 ranged, can pin).").map(x => [x.n, x.size]), [["Harpoon Gun", "M"]]);
  const dh = parseNotesLoot("200-credit chit and a bag of dried something.");
  assert.equal(dh[0].cr, 200);
  assert.equal(dh[1].n, "Bag of dried something");
  assert.equal(parseNotesLoot("Stim (S); 1,500 credits")[1].cr, 1500);
  assert.equal(parseNotesLoot("Crate (Large)")[0].size, "L");
  assert.deepEqual(parseNotesLoot(""), []);
});

import { BAG_CHARS } from "../logic/items.js";
test("the Dropped Items bag stays small enough for the room (Dec 10 bug pass)", () => {
  let bag = [];
  for (let i = 0; i < 50; i++) bag = bagAdd(bag, bagEntry({ n: "Very Long Item Name " + i, size: "M", note: "x".repeat(300) }, "Raxx Veldt · Zak", "sheet" + i, "id" + i, i));
  assert.ok(JSON.stringify(bag).length <= BAG_CHARS, "size " + JSON.stringify(bag).length);
  assert.equal(bag[0].id, "id49"); // newest kept
});
// Dec 30 (tonight's encounter sheets): loot split with " · ", and a size written first in the brackets
test("notes loot: · splits items, and a size at the start of the brackets counts", async () => {
  const { parseNotesLoot: p } = await import("../logic/items.js");
  assert.deepEqual(p("Carbine (M) · Hazard Pay (Tiny, sealed)"), [{ n: "Carbine", size: "M", qty: 1 }, { n: "Hazard Pay", size: "Free", qty: 1, note: "sealed" }]);
  assert.deepEqual(p("Grell's Vest (M, battered); 5,000 credits"), [{ n: "Grell's Vest", size: "M", qty: 1, note: "battered" }, { n: "Credits", cr: 5000 }]);
});
