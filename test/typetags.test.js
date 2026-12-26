// Attribute tags on the type cards (Jake, Dec 26): 5 of 8 Orb Psalm types said Adroitness first, from fighting skills and ties.
import { test } from "node:test";
import assert from "node:assert/strict";
import { attrNeeds, typeTags } from "../logic/chargen.js";

const list = Object.entries({ "Acting / Impersonation": "Charm", History: "Intellect", Insight: "Intellect", Intimidation: "Raw Strength", Investigation: "Intellect",
  "Knowledge (Choose One: Religious, Nobility, Guilds, Medical)": "Intellect", "Martial Arts (Choose One Style) / CQC, Kung Fu": "Adroitness",
  "Melee Weapon Fighting (Swords, Axes, Knives, Poles)": "Adroitness", "Physical Lockpicking": "Adroitness", "Public Speaking": "Charm",
  "Ranged Weapons (Bows, Crossbows, Hand Crossbows, Thrown)": "Adroitness", Seduction: "Charm", Sneak: "Adroitness", Streetwise: "Charm", Tracking: "Intellect",
  "Spirit Tether (Type Restricted: Only Revenant)": "Intellect", "Unconventional Weapons": "Adroitness" }).map(([name, a]) => ({ name, attrs: [a] }));
const need = (skills) => attrNeeds({ rows: [["Suggested skills", skills]], powers: [] }, list);
const T = { "Hex Hunter": "Streetwise (core), Tracking, Melee Weapon Fighting, Ranged Weapons",
  "Pit Fighter": "Melee Weapon Fighting (core), Martial Arts, Intimidation, Public Speaking",
  "Fallen Noble": "Melee Weapon Fighting (core), Public Speaking, Insight, History",
  "Half Vampire": "Sneak, Seduction, Intimidation, Melee Weapon Fighting",
  Changeling: "Sneak (core), Physical Lockpicking, Acting / Impersonation, Melee Weapon Fighting",
  Revenant: "Spirit Tether (required), Investigation, Knowledge (Religious), Insight, Intimidation" };

test("Orb Psalm tags leave out the fighting skills everyone wants", () => {
  const got = Object.fromEntries(Object.entries(T).map(([k, v]) => [k, typeTags(need(v), true)]));
  assert.deepEqual(got, { "Hex Hunter": ["Charm", "Intellect"], "Pit Fighter": ["Raw Strength", "Charm"], "Fallen Noble": ["Intellect", "Charm"],
    "Half Vampire": ["Adroitness", "Raw Strength"], Changeling: ["Adroitness", "Charm"], Revenant: ["Intellect", "Raw Strength"] });
});
test("New Scolos tags still count them, and so do the weights that place your best numbers", () => {
  const merc = need("Streetwise (core), Ranged Weapons, Melee Weapon Fighting, Unconventional Weapons");
  assert.deepEqual(typeTags(merc, false), ["Adroitness", "Charm"]);
  assert.equal(need(T["Pit Fighter"]).Adroitness.w, 3);
});
test("no tab read: no tags", () => assert.deepEqual(typeTags(null, true), []));
