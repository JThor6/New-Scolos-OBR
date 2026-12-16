// Dec 15 bug (Jake): GM rolling Mort's attack Combat Option from the Party card picked Ceiling Man 1, then the
// attack asked for the target again. The option's foe pick must carry into the attack roll.
import { test } from "node:test";
import assert from "node:assert/strict";
import { coRollTargets } from "../logic/combat.js";
test("GM (Party card) option pick becomes the attack's target", () => {
  assert.deepEqual(coRollTargets(["Ceiling Man 1"], false, []), { pTgt: [], pickTg: ["Ceiling Man 1"] });
});
test("player with nothing picked: the option pick becomes their target", () => {
  assert.deepEqual(coRollTargets(["Ceiling Man 1"], true, []), { pTgt: ["Ceiling Man 1"], pickTg: null });
});
test("player already picked: kept", () => {
  assert.deepEqual(coRollTargets(["Ceiling Man 1"], true, ["Thruun"]), { pTgt: ["Thruun"], pickTg: null });
});
test("no foe pick: nothing changes", () => {
  assert.deepEqual(coRollTargets([], false, []), { pTgt: [], pickTg: null });
});
