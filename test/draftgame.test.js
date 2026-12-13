import { test } from "node:test";
import assert from "node:assert/strict";
import { fixDraftType } from "../logic/chargen.js";
import { ORB_TYPES, NS_TYPES } from "../logic/orbterms.js";

// Jake, Dec 13: a New Scolos Subject Zero draft opened in an Orb Psalm room showed "Couldn't load: No tab named Subject Zero"
test("a draft whose type isn't in this game goes back to the type pick, keeping the name", () => {
  const d = fixDraftType({ step: 2, type: "Subject Zero", god: "", major: "", minor: "", name: "Testuo", skills: [{ name: "Telekinesis" }] }, ORB_TYPES);
  assert.equal(d.type, ""); assert.equal(d.step, 0); assert.equal(d.name, "Testuo"); assert.deepEqual(d.skills, []);
});
test("a draft with a type from this game is left alone", () => {
  const d = { step: 2, type: "Revenant", name: "R", skills: [{ name: "Spirit Tether" }] };
  assert.equal(fixDraftType(d, ORB_TYPES), d);
  const e = { step: 1, type: "Hacker", name: "H", skills: [] };
  assert.equal(fixDraftType(e, NS_TYPES), e);
});
