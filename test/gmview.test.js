import { test } from "node:test";
import assert from "node:assert/strict";
import { GM_VIEWS, gmViewOf, gmPlace, gmViewForDrag } from "../logic/gmview.js";

test("three GM views, FIGHT first, no emoji on the buttons", () => {
  assert.deepEqual(GM_VIEWS.map(v => v.k), ["run", "party", "prep"]);
  assert.deepEqual(GM_VIEWS.map(v => v.label), ["FIGHT", "PARTY", "SHOPS & MAPS"]);
});
test("saved view is kept; nothing or junk saved opens RUN", () => {
  assert.equal(gmViewOf("party"), "party");
  assert.equal(gmViewOf("prep"), "prep");
  assert.equal(gmViewOf(""), "run");
  assert.equal(gmViewOf("settings"), "run");
  assert.equal(gmViewOf(undefined), "run");
});
test("party and settings go to PARTY, shops to SHOPS & MAPS, the rest stays with the fight", () => {
  for (const id of ["gmGive", "giveBox", "dropBox", "gmXp", "xpBox", "gmDay", "gmCop", "gmCop0", "offChips", "pcAll", "gmRespec", "campWrap", "gmRoom", "nukeSet", "stBox", "adWrap", "gmCam", "msgLogBox"]) assert.equal(gmPlace(id), "party", id);
  assert.equal(gmPlace("gShopBar"), "prep");
  for (const id of ["encBox", "mlist", "gmFx", "gmClr", "gmHealW", "monAll", "gmReset", "testBtn", "monRe"]) assert.equal(gmPlace(id), "run", id);
});
test("dragging a file over a view button opens it; no file, no switch", () => {
  assert.equal(gmViewForDrag("prep", true), "prep");
  assert.equal(gmViewForDrag("prep", false), null);
  assert.equal(gmViewForDrag("nope", true), null);
});
