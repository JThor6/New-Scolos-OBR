import { test } from "node:test";
import assert from "node:assert/strict";
import { shopSections, isSpareSec, starterShop } from "../logic/gear.js";

// Dec 9 (Jake): the Zero Level Shop lists Weapons & Armor at the end (spares), under 1,000 credits like everything else
test("Weapons & Armor always come last, the rest keep sheet order", () => {
  const shop = [{ sec: "Survival & Travel" }, { sec: "Weapons & Armor" }, { sec: "Gadgets" }, { sec: "Oddities & Misc" }, { sec: "Gadgets" }];
  assert.deepEqual(shopSections(shop), ["Survival & Travel", "Gadgets", "Oddities & Misc", "Weapons & Armor"]);
  assert.ok(isSpareSec("Weapons & Armour")); assert.ok(!isSpareSec("Gadgets"));
});
test("500-credit spares show in the starting shop; 1,001+ and ask-the-GM don't", () => {
  const s = starterShop([{ n: "Laser Rifle", price: 500 }, { n: "Recon Drone", price: 15000 }, { n: "Micro-lator", price: null }, { n: "Thought Shard", price: 1000 }]);
  assert.deepEqual(s.map(x => x.n), ["Laser Rifle", "Thought Shard"]);
});
