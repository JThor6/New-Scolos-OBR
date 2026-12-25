// Dec 25: the 47th Precinct characters have no Gear tab yet; their first purchase builds it from the sheet's Equipped list
import test from "node:test"; import assert from "node:assert/strict"; import { upgradeFrom, readGear, gearRows } from "../logic/gear.js";
test("Zed's and Null's starting weapons become Medium weapons that say what they are", () => {
  const g = upgradeFrom(["A smart suit with small caliber- and knife-proof underweave (+2 Defense Rating)", "Reinforced knuckle dusters (+2 Offense Rating)", "Standard issue NSP semi-auto pistol (+4 Offense Rating)"], ["Notebook"], []);
  assert.deepEqual(g.map(x => [x.where, x.size, x.note]), [["Armor", "Worn", "Armor."], ["Left hand", "M", "Melee."], ["Right hand", "M", "Ranged."], ["Stash House", "S", ""]]);
  assert.deepEqual(readGear(gearRows(g)).map(x => x.size), ["Worn", "M", "M", "S"]); });
test("a Defense Rating is armor whatever it's called; no rating works as before", () => {
  assert.equal(upgradeFrom(["Living bark (+2 Defense Rating)"], [], [])[0].where, "Armor");
  assert.deepEqual(upgradeFrom(["Space Armor", "Laser Pistols", "Laser knife"], [], []).map(x => x.where), ["Armor", "Right hand", "Left hand"]); });
