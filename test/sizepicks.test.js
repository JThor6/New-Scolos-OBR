// The GM's size buttons (Jake, Dec 26): Tiny S M L, never the word "Free"; the sheet still stores "Free".
import { test } from "node:test";
import assert from "node:assert/strict";
import { sizePicks, sizeOf } from "../logic/gear.js";

test("size buttons read Tiny S M L, with the item's own size lit", () => {
  const p = sizePicks({ n: "Mag Boots", where: "Loadout", size: "M" });
  assert.deepEqual(p.map(x => x.label), ["Tiny", "S", "M", "L"]);
  assert.deepEqual(p.filter(x => x.on).map(x => x.label), ["M"]);
});
test("Tiny saves as Free, and Worn only shows for armor", () => {
  assert.equal(sizePicks({ where: "Loadout", size: "Free" }).find(x => x.on).z, "Free");
  assert.equal(sizeOf("Tiny"), "Free");
  assert.ok(sizePicks({ where: "Armor", size: "Worn" }).some(x => x.label === "Worn" && x.on));
});
