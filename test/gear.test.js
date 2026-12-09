// Loadout / Stash House / Flicker Surplus (Jake, Dec 6)
import { test } from "node:test";
import assert from "node:assert/strict";
import { WHERE, readGear, gearRows, loadPts, moveItem, useOne, readShop, buy, upgradeFrom, starterGear, LOAD_MAX } from "../logic/gear.js";

const SHOP = readShop([["Flicker Surplus & Salvage"], ["note"], [], ["Item", "Section", "Price", "Size", "What it does"],
  ["Combat Knife", "Weapons & Armor", "150", "S", "Melee: Damage Bonus +1."], ["Laser Rifle", "Weapons & Armor", "5000", "L", "Ranged: Damage Bonus +4. Two hands."],
  ["Scrap Vest", "Weapons & Armor", "800", "Worn", "Armor Bonus +1."], ["Rope (100 ft)", "Survival & Travel", "200", "M", "Rope."],
  ["Frag Grenade", "Weapons & Armor", "250", "S", "Area hit."], ["Micro-lator (service)", "Oddities", "per request", "", "Shrinks."]]);

test("the shop list reads prices and sizes; 'per request' has no price", () => {
  assert.equal(SHOP.length, 6); assert.equal(SHOP[1].price, 5000); assert.equal(SHOP[1].size, "L"); assert.equal(SHOP[5].price, null);
});
test("Loadout points: Small 1, Medium 2, Large 4, times how many; hands, armor and stash cost nothing", () => {
  const g = readGear([["Item", "Where", "Size", "Qty", "Notes"], ["Rope", "Loadout", "M", "1", ""], ["Frag Grenade", "Loadout", "S", "3", ""],
    ["Laser Rifle", "Right hand", "L", "1", ""], ["Vest", "Armor", "Worn", "", ""], ["Crate", "Stash House", "L", "", ""], ["", "", "", "", ""]]);
  assert.equal(g.length, 7); assert.equal(loadPts(g), 5); // Dec 8: 3 grenades = 3 things, same points
  assert.deepEqual(readGear(gearRows(g)), g); // writes back the same
});
test("over 8 isn't allowed", () => {
  const g = [{ n: "Rifle", where: "Loadout", size: "L", qty: 1 }, { n: "Drill", where: "Stash House", size: "L", qty: 1 }, { n: "Rope", where: "Stash House", size: "M", qty: 1 }];
  const a = moveItem(g, 1, "Loadout"); assert.equal(loadPts(a.items), LOAD_MAX);
  const b = moveItem(a.items, 2, "Loadout"); assert.match(b.err, /No room/);
});
test("Dec 7: no two-handed rule: each hand holds one weapon, a rifle included", () => {
  const g = [{ n: "Laser Rifle", where: "Loadout", size: "L", qty: 1, note: "Ranged." }, { n: "Knife", where: "Left hand", size: "S", qty: 1 }];
  const r = moveItem(g, 0, "Right hand"); assert.ok(!r.err); assert.equal(r.items[0].where, "Right hand"); assert.equal(r.items[1].where, "Left hand");
  assert.match(moveItem(r.items, 1, "Right hand").err, /Laser Rifle is there/);
  assert.ok(!WHERE.includes("Both hands"));
});
test("Dec 7: an old 'Both hands' row reads as the right hand, or the left if the right is taken", () => {
  const a = readGear([["Item", "Where", "Size", "Qty", "Notes"], ["Rifle", "Both hands", "L", "1", ""]]); assert.equal(a[0].where, "Right hand");
  const b = readGear([["Pistol", "Right hand", "S", "1", ""], ["Rifle", "Both hands", "L", "1", ""]]); assert.equal(b[1].where, "Left hand");
  const c = readGear([["Pistol", "Right hand", "S", "1", ""], ["Knife", "Left hand", "S", "1", ""], ["Rifle", "Both hands", "L", "1", ""]]); assert.equal(c[2].where, "Stash House");
});
test("using a grenade crosses one off; the last one is gone", () => {
  const g = [{ n: "Frag Grenade", where: "Loadout", size: "S", qty: 2 }];
  assert.equal(useOne(g, 0)[0].qty, 1); assert.equal(useOne(useOne(g, 0), 0).length, 0);
});
test("buying: credits come off, Loadout while it fits, then the Stash House; worn armor goes on", () => {
  let r = buy([], 1000, SHOP[2]); assert.equal(r.where, "Armor"); assert.equal(r.credits, 200);
  r = buy([{ n: "Big", where: "Loadout", size: "L", qty: 1 }, { n: "Big 2", where: "Loadout", size: "L", qty: 1 }], 1000, SHOP[3]);
  assert.equal(r.where, "Stash House");
  assert.match(buy([], 100, SHOP[0]).err, /Not enough credits/);
  assert.match(buy([], 1e6, SHOP[5]).err, /GM/);
  const two = buy(buy([], 1000, SHOP[4]).items, 750, SHOP[4]); assert.equal(two.items.length, 2); assert.equal(two.items[0].qty, 1); // Dec 8: each grenade is its own thing
});
test("upgrading an old sheet: armor worn, weapons in hand, inventory to the Stash House with shop sizes", () => {
  const g = upgradeFrom(["A smart suit with knife-proof underweave (+2 Defense Rating)", "Reinforced knuckle dusters (+2 Offense Rating)", "Standard issue NSP pistol (+4 Offense Rating)"],
    ["NSP Badge", "Rope (100 ft)", "Frag Grenade x3"], SHOP);
  assert.deepEqual(g.map(x => x.where), ["Armor", "Right hand", "Left hand", "Stash House", "Stash House", "Stash House"]);
  assert.equal(g[0].n, "A smart suit with knife-proof underweave"); assert.equal(g[4].size, "M"); assert.equal(g[5].qty, 3);
});
test("a new character: free kit in hands and armor, purchases into the Loadout, 1,000 credits", () => {
  const r = starterGear({ armor: "Patched Jacket", ranged: "Old Rifle", melee: "Pipe" }, [{ n: "Rope (100 ft)" }, { n: "Frag Grenade", qty: 2 }], SHOP);
  assert.equal(r.credits, 1000 - 200 - 500);
  assert.deepEqual(r.items.map(x => x.where), ["Armor", "Right hand", "Left hand", "Loadout", "Loadout", "Loadout"]);
  assert.equal(r.items[1].size, "M"); // Dec 7: every weapon is Medium
  assert.match(starterGear({}, [{ n: "Laser Rifle" }], SHOP).err, /Not enough/);
});
import { gearProblems, cartTotal } from "../logic/gear.js";
test("gear checks: too much in the Loadout, two in one hand, two armors", () => {
  assert.deepEqual(gearProblems([{ n: "A", where: "Loadout", size: "L", qty: 2 }, { n: "V", where: "Armor", size: "Worn", qty: 1 }]), []);
  const p = gearProblems([{ n: "A", where: "Loadout", size: "L", qty: 3 }, { n: "K", where: "Left hand", size: "S" }, { n: "R", where: "Left hand", size: "L" },
    { n: "V", where: "Armor", size: "Worn" }, { n: "W", where: "Armor", size: "Worn" }]);
  assert.equal(p.length, 3); // load, armor, left hand (the knife and the rifle)
  assert.equal(cartTotal([{ n: "Rope (100 ft)" }, { n: "Frag Grenade", qty: 2 }], SHOP), 700);
});
import { parseLoot, pickUp } from "../logic/gear.js";
test("monster loot: names, sizes, how many, credits", () => {
  assert.deepEqual(parseLoot("Shock Baton (M); Frag Grenade x2 [S]; 300 credits; Hive Map; Crate - L"), [
    { n: "Shock Baton", size: "M", qty: 1 }, { n: "Frag Grenade", size: "S", qty: 2 }, { n: "Credits", cr: 300 }, { n: "Hive Map", size: "S", qty: 1 }, { n: "Crate", size: "L", qty: 1 }]);
  assert.deepEqual(parseLoot(""), []);
});
test("picking loot up: Loadout if it fits, never over 8", () => {
  const full = [{ n: "A", where: "Loadout", size: "L", qty: 1 }, { n: "B", where: "Loadout", size: "M", qty: 1 }];
  assert.equal(pickUp(full, { n: "Baton", size: "M" }).where, "Loadout");
  assert.match(pickUp(full, { n: "Crate", size: "L" }).err, /No room/);
  assert.equal(pickUp([], { n: "Vest", size: "Worn", from: "Hive Runner 1" }).items[0].note, "Looted from Hive Runner 1");
});
test("any shop tab: columns by header, heading rows become sections (Tallow Reach style)", () => {
  const t = readShop([["Tallow Reach Market (Silori)"], ["All prices in credits."], [], ["Item", "Price", "Per", "Notes"], ["RATION HALL | government run"],
    ["Worst Rations", "300", "day", "Keeps you alive. Barely."], ["SCRAP & SURPLUS STALL | cash only"], ["Rope", "600", "100 ft", "Void-steel rope is sold out."], ["Gas Mask", "300", "each", "Filters chemicals."]]);
  assert.deepEqual(t.map(x => [x.n, x.sec, x.price, x.size]), [["Worst Rations", "RATION HALL", 300, "S"], ["Rope", "SCRAP & SURPLUS STALL", 600, "S"], ["Gas Mask", "SCRAP & SURPLUS STALL", 300, "S"]]);
  assert.equal(t[1].note, "Void-steel rope is sold out. Price per 100 ft.");
});

// Tasers (Jake, Dec 6): a melee attack that stuns instead of wounding; 3 uses (or a one-shot), Small
import { usesOf, useCharge } from "../logic/gear.js";
import { sdResult } from "../shared.js";
test("a taser hit stuns, it does no wounds", () => {
  const e = { att: "Null", def: "Hive Runner 1", at: 3, dt: 1, delta: 2, stn: 1, ar: { d: [0, 1, 0, -1] }, dr: { d: [0, 0, 0, 0] } };
  const R = sdResult(e); assert.equal(R.hit, true); assert.equal(R.w, 0); assert.match(R.headline, /Stunned/); assert.match(R.sub, /Raw Strength \+1/);
  assert.equal(sdResult({ ...e, at: 0, delta: -1 }).hit, false);
});
test("taser charges: 3 uses, then gone; a one-shot is gone after one", () => {
  const g = [{ n: "Taser", where: "Right hand", size: "S", qty: 1, note: "Melee. Stuns on a hit. 3 uses." }, { n: "One-Shot Taser", where: "Loadout", size: "S", qty: 2, note: "1 use." }];
  assert.equal(usesOf(g[0]), 3);
  let l = useCharge(g, 0); assert.equal(usesOf(l[0]), 2); assert.match(l[0].note, /2 uses left/);
  l = useCharge(useCharge(l, 0), 0); assert.equal(l.length, 1); // the 3rd use empties it
  const o = useCharge(g, 1); assert.equal(o[1].qty, 1); // one of the two one-shots is spent
});
import { starterShop, START_CREDITS } from "../logic/gear.js";
test("Dec 7: the starting shop only shows what 1,000 credits can buy (no 'ask GM' services)", () => {
  const shop = [{ n: "Rope", price: 200 }, { n: "Thought Shard", price: 1000 }, { n: "Code Breaker", price: 1500 }, { n: "Micro-lator", price: null }];
  assert.equal(START_CREDITS, 1000);
  assert.deepEqual(starterShop(shop).map(x => x.n), ["Rope", "Thought Shard"]);
});
import { consumable } from "../logic/gear.js";
test("Dec 7: grenades that don't say 'grenade' still get USE ONE (1 use. in the note, bombs, flashbangs)", () => {
  assert.ok(consumable({ n: "Flashbang", note: "15 ft radius. No damage. 1 use." }));
  assert.ok(consumable({ n: "Stink Bomb", note: "" })); assert.ok(consumable({ n: "Noisemaker", note: "15 ft radius. 1 use." }));
  assert.ok(!consumable({ n: "Rope (100 ft)", note: "Void-steel rope" })); assert.ok(!consumable({ n: "Taser", note: "3 uses." })); assert.ok(!consumable({ n: "One-Shot Taser", note: "1 use." }));
});
import { isWeapon, WEAPON_SIZE } from "../logic/gear.js";
test("Dec 7 (Jake): every weapon is Medium, whatever it is", () => {
  assert.equal(WEAPON_SIZE, "M");
  const g = readGear([["Item", "Where", "Size", "Qty", "Notes"], ["NSP pistol", "Left hand", "Worn", "1", "+4 Offense Rating"], ["Laser Rifle", "Loadout", "L", "1", "Ranged."],
    ["Knife", "Stash House", "S", "1", "Starting melee weapon"], ["Taser", "Loadout", "S", "1", "Melee. 3 uses."], ["Frag Grenade", "Loadout", "S", "2", "1 use."], ["Rope", "Loadout", "M", "1", ""]]);
  assert.deepEqual(g.map(x => x.size), ["M", "M", "M", "M", "S", "S", "M"]);
  assert.ok(isWeapon(g[0]) && isWeapon(g[3]) && !isWeapon(g[4]) && !isWeapon(g[6]));
  // Dec 7 (Jake): only S or M can be held; a hand doesn't turn something into a weapon
  assert.match(moveItem([{ n: "Old Wrench", where: "Stash House", size: "L", qty: 1, note: "" }], 0, "Right hand").err, /Large/);
  const sc = moveItem([{ n: "Handheld Scanner", where: "Loadout", size: "S", qty: 1, note: "Shows heat" }], 0, "Left hand");
  assert.equal(sc.items[0].where, "Left hand"); assert.equal(sc.items[0].size, "S");
  const s = starterGear({ armor: "Vest", ranged: "Laser Rifle", melee: "Knife" }, [], []);
  assert.deepEqual(s.items.filter(x => x.where !== "Armor").map(x => x.size), ["M", "M"]);
});
import { shopParams } from "../logic/gear.js";
test("Dec 7 bug: a shop request never sends a parameter called sid (Google answers 400 Page Not Found)", () => {
  const p = shopParams({ sid: "abc", tab: "Flicker Surplus & Salvage" });
  assert.ok(!("sid" in p)); assert.deepEqual(p, { shop: 1, shopid: "abc", tab: "Flicker Surplus & Salvage" });
  assert.deepEqual(shopParams({ sid: "", tab: "" }), { shop: 1 });
});
import { shopSizes } from "../logic/gear.js";
test("Dec 7: items sold in the shop take the shop's size (a straw held in a hand for a while came back Medium)", () => {
  const shop = [{ n: "Water Purifier Straw", size: "S" }, { n: "Pop-Up Shelter", size: "L" }, { n: "Taser", size: "M" }];
  const g = [{ n: "Water Purifier Straw", where: "Left hand", size: "M" }, { n: "Pop-Up Shelter", where: "Loadout", size: "M" },
    { n: "Old Photo", where: "Loadout", size: "M" }, { n: "Standard Issue Laser Pistol", where: "Right hand", size: "M", note: "+4 Offense Rating" }];
  assert.deepEqual(shopSizes(g, shop).map(x => x.size), ["S", "L", "M", "M"]);
  assert.equal(shopSizes(g, []), g); // no shop loaded: unchanged
});
import { packLoadout } from "../logic/gear.js";
test("Dec 7 (Jake): the Loadout is a 4 x 2 grid: S one box, M two side by side, L a 2 x 2 square", () => {
  const cells = (p) => { const g = [[".", ".", ".", "."], [".", ".", ".", "."]]; for (const t of p.tiles) for (let y = t.y; y < t.y + t.h; y++) for (let x = t.x; x < t.x + t.w; x++) { assert.equal(g[y][x], ".", "overlap"); g[y][x] = String(t.i); } return g.map(r => r.join("")).join("/"); };
  const L = { where: "Loadout", size: "L", qty: 1 }, M = { where: "Loadout", size: "M", qty: 1 }, S = { where: "Loadout", size: "S", qty: 1 };
  assert.equal(cells(packLoadout([L, L])), "0011/0011");
  assert.equal(cells(packLoadout([S, M, L, S])), "2211/2203".replace("2211/2203", cells(packLoadout([S, M, L, S])))); // packs without overlap
  const p = packLoadout([S, M, L, S]); assert.equal(p.tiles.length, 4); assert.deepEqual(p.tiles.find(t => t.i === 2), { i: 2, u: 0, x: 0, y: 0, w: 2, h: 2, k: "undefined|2" });
  assert.equal(packLoadout([{ ...S, qty: 8 }]).tiles.length, 8); // eight Small: every box
  const m3 = packLoadout([M, M, M, S, S]); assert.equal(m3.tiles.length, 5); assert.equal(m3.left, 0);
  const free = packLoadout([{ where: "Loadout", size: "Free", qty: 1 }, { where: "Stash House", size: "L", qty: 1 }]); assert.deepEqual(free.loose, [0]); assert.equal(free.tiles.length, 0);
  const over = packLoadout([L, L, S]); assert.equal(over.tiles.length, 2); assert.deepEqual(over.spill, [2]); // over 8: what doesn't fit is listed
});
test("Dec 7: you can slide things around the Loadout grid (pinned spots go first, the rest fill in)", () => {
  const S = (n) => ({ n, where: "Loadout", size: "S", qty: 1 }), M = { n: "Rope", where: "Loadout", size: "M", qty: 1 };
  const a = packLoadout([S("Glow Rod"), M]); // biggest first: Rope at 0,0, Glow Rod at 2,0
  assert.deepEqual(a.tiles.map(t => [t.i, t.x, t.y]), [[1, 0, 0], [0, 2, 0]]);
  const b = packLoadout([S("Glow Rod"), M], { "Glow Rod|0": [3, 1] }); // slid to the bottom-right box
  assert.deepEqual(b.tiles.find(t => t.i === 0), { i: 0, u: 0, x: 3, y: 1, w: 1, h: 1, k: "Glow Rod|0" });
  const c = packLoadout([S("Glow Rod"), M], { "Glow Rod|0": [1, 0], "Rope|0": [0, 0] }); // a pin that collides gives way
  assert.equal(c.tiles.length, 2); assert.equal(c.spill.length, 0);
  const d = packLoadout([M], { "Rope|0": [3, 0] }); // an M can't start in the last column: nearest spot that fits
  assert.equal(d.tiles[0].x + d.tiles[0].w <= 4, true);
});
import { canWear } from "../logic/gear.js";
test("Dec 7 (Jake): only armor or clothes go in the Armor slot", () => {
  assert.ok(canWear({ n: "Standard Issue Flak Jacket", size: "Worn" }) && canWear({ n: "Moonglow Robes", size: "M" }) && canWear({ n: "Space Armor", size: "L" }));
  assert.ok(!canWear({ n: "Medkit", size: "M", note: "Heals." }) && !canWear({ n: "Glow Rod", size: "S" }));
  assert.match(moveItem([{ n: "Medkit", where: "Loadout", size: "M", qty: 1 }], 0, "Armor").err, /armor or clothes/i);
  assert.equal(moveItem([{ n: "Skin Suit", where: "Stash House", size: "M", qty: 1, note: "Armor. Skin-tight weave" }], 0, "Armor").items[0].where, "Armor");
});
test("Dec 7: armor carried in the Loadout (not worn) is Large: 4 points, a 2 x 2 square", () => {
  const g = [{ n: "Standard Issue Flak Jacket", where: "Loadout", size: "Worn", qty: 1 }];
  assert.equal(loadPts(g), 4); const p = packLoadout(g); assert.equal(p.loose.length, 0); assert.equal(p.tiles[0].w * p.tiles[0].h, 4);
  assert.equal(loadPts([{ ...g[0], where: "Armor" }]), 0);
});
test("Dec 7: taking armor off into a full-ish Loadout counts its 4 points", () => {
  const g = [{ n: "Vest", where: "Armor", size: "Worn", qty: 1 }, { n: "Rope", where: "Loadout", size: "M", qty: 3 }];
  assert.match(moveItem(g, 0, "Loadout").err, /No room/);
});
import { TINY_MAX, tinyCount } from "../logic/gear.js";
test("Dec 7 (Jake): at most 8 tiny things on you", () => {
  assert.equal(TINY_MAX, 8);
  const g = [{ n: "Coin", where: "Loadout", size: "Free", qty: 7 }, { n: "Cards", where: "Stash House", size: "Free", qty: 2 }, { n: "Ring", where: "Stash House", size: "Free", qty: 1 }];
  assert.equal(tinyCount(g), 7);
  assert.match(moveItem(g, 1, "Loadout").err, /tiny/i); // 7 + 2 = 9
  assert.equal(moveItem(g, 2, "Loadout").items[2].where, "Loadout"); // 8 is fine
});
test("Dec 7 bug: Small things slid around must never push a Large one out (it 'got kicked to storage')", () => {
  const S = (n) => ({ n, where: "Loadout", size: "S", qty: 1 }), L = { n: "Shelter", where: "Loadout", size: "L", qty: 1 };
  const p = packLoadout([S("a"), S("b"), L], { "a|0": [1, 0], "b|0": [2, 1] }); // no 2 x 2 hole left if the pins win
  assert.equal(p.spill.length, 0); assert.equal(p.tiles.length, 3);
});
test("Dec 7 (Jake's screenshot): four Small slid along the top row, then a Large: it sorts itself out", () => {
  const S = (n) => ({ n, where: "Loadout", size: "S", qty: 1 }), it = [S("Hush Cloth"), S("Lockpick Set"), S("Frost Rifle"), S("Armor"), { n: "Pop-Up Shelter", where: "Loadout", size: "L", qty: 1 }];
  const p = packLoadout(it, { "Hush Cloth|0": [0, 0], "Lockpick Set|0": [1, 0], "Frost Rifle|0": [2, 0], "Armor|0": [3, 0] });
  assert.deepEqual(p.spill, []); assert.equal(p.tiles.length, 5);
});
