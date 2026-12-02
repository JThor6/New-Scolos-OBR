// Jake, Dec 2: Disappear Completely gets its own label over the Wraith ("Vanished 🌑"), like Faded for Hit and Fade
import { test } from "node:test";
import assert from "node:assert/strict";
import { fadedWho } from "../logic/combat.js";

test("who has a given power on", () => {
  const acts = [{ name: "Morty the Ninja Wraith", n: "disappear completely" }, { name: "Other", n: "hit and fade" }];
  assert.deepEqual(fadedWho(acts, null, null, "", "disappear completely"), ["Morty the Ninja Wraith"]);
  assert.deepEqual(fadedWho(acts, null, null, ""), ["Other"]); // Hit and Fade by default, as before
});
