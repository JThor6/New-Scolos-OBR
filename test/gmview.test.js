import { test } from "node:test";
import assert from "node:assert/strict";
import { GM_VIEWS, gmViewOf, gmPlace, gmViewForDrag } from "../logic/gmview.js";

test("four GM views, FIGHT first, no emoji on the buttons", () => {
  assert.deepEqual(GM_VIEWS.map(v => v.k), ["run", "party", "prep", "set"]);
  assert.deepEqual(GM_VIEWS.map(v => v.label), ["FIGHT", "PARTY", "SESSION", "SETTINGS"]);
});
test("saved view is kept; nothing or junk saved opens RUN", () => {
  assert.equal(gmViewOf("party"), "party");
  assert.equal(gmViewOf("prep"), "prep");
  assert.equal(gmViewOf(""), "run");
  assert.equal(gmViewOf("settings"), "run");
  assert.equal(gmViewOf(undefined), "run");
});
test("PARTY is only the party; every switch and the clean-up are in SETTINGS; the rest stays with the fight", () => {
  for (const id of ["gmGive", "giveBox", "dropBox", "gmXp", "xpBox", "gmDay", "gmCop", "gmCop0", "offChips", "pcAll", "campWrap", "gShopBar"]) assert.equal(gmPlace(id), "party", id);
  for (const id of ["gmGame", "gmGameSw", "gmRespec", "gmSkipKo", "gmCam", "adBtn", "flipGo", "flipKoGo", "gmRoom", "cwResetGo", "nukeSet", "stBox", "msgLogBox"]) assert.equal(gmPlace(id), "set", id);
  for (const id of ["encBox", "mlist", "gmFx", "gmClr", "gmHealW", "monAll", "gmReset", "testBtn", "monRe"]) assert.equal(gmPlace(id), "run", id);
});
test("dragging a file over a view button opens it; no file, no switch", () => {
  assert.equal(gmViewForDrag("prep", true), "prep");
  assert.equal(gmViewForDrag("prep", false), null);
  assert.equal(gmViewForDrag("nope", true), null);
});
