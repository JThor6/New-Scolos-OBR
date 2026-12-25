import test from "node:test"; import assert from "node:assert/strict";
import { fightNext, screenMode, screenStep, panelSize, fontFor, SCREENS } from "../logic/views.js";
test("Fight View: the switch is off, so nothing opens by itself", () => {
  assert.deepEqual(fightNext({ auto: false, open: true, was: false }), { on: false, byAuto: false }); });
test("Fight View: switch on, a fight starts and ends", () => {
  const a = fightNext({ auto: true, open: true, was: false }); assert.deepEqual(a, { on: true, byAuto: true });
  assert.deepEqual(fightNext({ auto: true, open: true, was: true, ...a }), a);
  assert.deepEqual(fightNext({ auto: true, open: false, was: true, ...a }), { on: false, byAuto: false }); });
test("Fight View: opened by hand, combat ending leaves it alone", () => {
  assert.deepEqual(fightNext({ auto: true, open: false, was: true, on: true, byAuto: false }), { on: true, byAuto: false }); });
test("Fight View: back to the full sheet mid-fight stays there until the next fight", () => {
  assert.equal(fightNext({ auto: true, open: true, was: true, on: false }).on, false);
  assert.equal(fightNext({ auto: true, open: true, was: false, on: false }).on, true); });
test("Fight View: the page loads in the middle of a fight", () => {
  assert.equal(fightNext({ auto: true, open: true, was: null }).on, true); assert.equal(fightNext({ auto: true, open: false, was: null }).on, false); });
test("screen: worked out from the window", () => {
  assert.equal(screenMode({ vw: 1920, vh: 1000 }), "computer"); assert.equal(screenMode({ vw: 390, vh: 844, touch: true }), "phone");
  assert.equal(screenMode({ vw: 844, vh: 390, touch: true }), "phone"); assert.equal(screenMode({ vw: 1180, vh: 820, touch: true }), "tablet");
  assert.equal(screenMode({ vw: 1366, vh: 600 }), "tablet"); assert.equal(screenMode({ vw: 1366, vh: 700 }), "computer"); assert.equal(screenMode({}), "computer"); });
test("screen: the player's pick wins, junk doesn't", () => { assert.equal(screenMode({ pick: "computer", vw: 390 }), "computer"); assert.equal(screenMode({ pick: "watch", vw: 390 }), "phone"); });
test("screen: the line steps through every choice and back", () => { let p = ""; const s = []; for (let i = 0; i < 4; i++) s.push(p = screenStep(p)); assert.deepEqual(s, [...SCREENS, ""]); });
test("screen: the panel never asks for more than the screen", () => {
  for (const vw of [320, 390, 430]) { const [w, h] = panelSize("phone", "L", vw, 800); assert.ok(w <= vw && h < 800); }
  assert.ok(panelSize("tablet", "L", 1180, 820)[0] <= 470); assert.equal(panelSize("computer", "L", 1900, 1000), null); });
test("text: small print grows, headings don't, computers are untouched", () => {
  assert.equal(fontFor(9, "computer"), 9); assert.ok(fontFor(7, "phone") >= 12.5); assert.ok(fontFor(9, "tablet") >= 12); assert.equal(fontFor(24, "phone"), 24);
  for (let p = 6; p < 24; p += .5) assert.ok(fontFor(p + .5, "phone") >= fontFor(p, "phone")); });
// Dec 25 (Jake: opened it on my phone and Auto didn't go to phone mode). Owlbear hadn't said how big its window was, and nobody asked the phone itself
test("screen: a phone is a phone even when Owlbear doesn't answer, or the browser asks for the desktop site", () => {
  assert.equal(screenMode({ vw: 0, vh: 0, touch: true, sw: 390, sh: 844 }), "phone"); assert.equal(screenMode({ vw: 0, vh: 0, touch: true, sw: 915, sh: 412 }), "phone", "sideways");
  assert.equal(screenMode({ vw: 980, vh: 2100, touch: true, sw: 412, sh: 915 }), "phone", "desktop site"); assert.equal(screenMode({ vw: 0, vh: 0, touch: true, sw: 820, sh: 1180 }), "tablet"); });
test("screen: a computer stays a computer, answer or not", () => {
  assert.equal(screenMode({ vw: 0, vh: 0, sw: 1920, sh: 1080 }), "computer"); assert.equal(screenMode({ vw: 1900, vh: 950, sw: 1920, sh: 1080 }), "computer"); assert.equal(screenMode({ vw: 0, touch: true, sw: 1920, sh: 1080 }), "computer", "a big touch screen");
  assert.equal(screenMode({ pick: "computer", touch: true, sw: 390, sh: 844 }), "computer", "their own pick still wins"); });
test("the CHARACTER in a tab's name is the tab's own colour (black when it's picked)", async () => { // Dec 25 (Jake): "header span" greyed it out
  const s = (await import("node:fs")).readFileSync(new URL("../index.html", import.meta.url), "utf8"); assert.match(s, /header \.tab \.twide \{[^}]*color:inherit/); });
