// Dec 24 2026: Ferrow's Dockside Goods is the starting shop in Orb Psalm rooms (100 gold), prices from Jake's Dec 18 list
import test from "node:test"; import assert from "node:assert/strict";
import { startShop, starterShop, readShop, buy, spareNote } from "../logic/gear.js";
import { starterShopFor } from "../logic/hire.js";
import { heldAs } from "../logic/hands.js";
const ROWS = [["Ferrow's Dockside Goods"], ["note"], [], ["Item", "Section", "Price", "Size", "What it does"],
  ["Torch", "Survival & Travel", "1", "S", "Burns for one hour."], ["Flash Powder Pouch", "Bombs", "25", "S", "5 ft. Radius / Aim for a point using Unconventional Weapons skill. No damage. 1 use."],
  ["One-Handed Weapon", "Weapons", "10", "M", "Melee. One-handed. Sword, axe, mace, your pick. Damage +1."], ["Two-Handed Weapon", "Weapons", "20", "M", "Melee. Two-handed. Greatsword, halberd, your pick. Damage +2."],
  ["Throwing Dagger", "Weapons", "3", "S", "One-handed. Throw it or stab with it. Damage +1."], ["Shield", "Weapons", "10", "M", "Shield. Armor +1 while you hold it."], ["Magic thing", "Oddities", "500", "S", "Too dear."]];
test("each game has its own starting shop", () => {
  assert.equal(startShop(true).tab, "Ferrow's Dockside Goods"); assert.ok(startShop(true).sid); assert.equal(startShop(true).cap, 100);
  assert.equal(startShop(false).sid, ""); assert.equal(startShop(false).cap, 1000);
});
test("Ferrow's hides anything over 100 gold", () => {
  assert.deepEqual(starterShop(readShop(ROWS), 100).filter(x => x.price > 100), []); assert.equal(starterShop(readShop(ROWS)).length, 7);
});
test("a new Orb Psalm character can keep shopping after the first thing they buy", () => {
  const gear = Array(6).fill({ n: "x" });
  assert.equal(starterShopFor({ type: "Pit Fighter", gear, orb: true }), true); assert.equal(starterShopFor({ type: "Mercenary", gear }), false);
  assert.equal(starterShopFor({ type: "NPC", gear: [], orb: true }), false);
});
test("Ferrow's weapons land with the right size and hands", () => {
  const shop = readShop(ROWS), one = (n) => buy([], 100, shop.find(x => x.n === n)).items[0];
  assert.equal(heldAs(one("One-Handed Weapon")).db, 1); assert.equal(heldAs(one("Two-Handed Weapon")).two, true); assert.equal(heldAs(one("Shield")).k, "shield");
  assert.equal(one("Throwing Dagger").size, "S"); assert.equal(heldAs(one("Throwing Dagger")).thr, true);
});
test("two flash powders take two Small boxes, not one", async () => {
  const { loadPts } = await import("../logic/gear.js"); const s = readShop(ROWS).find(x => /Flash/.test(x.n));
  const a = buy([], 100, s), b = buy(a.items, a.credits, s); assert.equal(loadPts(b.items), 2);
});
test("the spare weapons note fits each game", () => { assert.doesNotMatch(spareNote(true), /any one works the same/); assert.match(spareNote(false), /any one works the same/); });
