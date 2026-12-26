// Dec 25 2026 (Jake): Orb Psalm's dice are dealt like cards; a switch beside "screen: auto" brings the classic ones back
import { test } from "node:test"; import assert from "node:assert/strict"; import fs from "node:fs";
import { DEAL, DEAL_CSS, dealtDice, dealtBy, dealtDone, diceLabel, diceStep, dealCards, turnCard } from "../logic/deal.js";
const src = (f) => fs.readFileSync(new URL("../" + f, import.meta.url), "utf8");
test("dealt in Orb Psalm unless the player picked classic; New Scolos always spins", () => {
  assert.equal(dealtDice("orb", ""), true); assert.equal(dealtDice("orb", "classic"), false); for (const p of ["", "classic"]) assert.equal(dealtDice("scolos", p), false); });
test("the switch flips between two styles and says which one is on", () => {
  assert.equal(diceLabel(""), "dice: dealt"); assert.equal(diceLabel(diceStep("")), "dice: classic"); assert.equal(diceStep(diceStep("")), ""); });
test("quick: about a second from the deal to the total, cards all down before the first turns, each done before the next", () => {
  assert.ok(dealtDone() <= 1100, String(dealtDone())); assert.ok(dealtBy() <= DEAL.first); assert.ok(DEAL.flip <= DEAL.step);
  assert.match(src("index.html"), /cards \? DEAL\.first : 900/); assert.match(src("toast.html"), /cards \? DEAL\.first : 700/); }); // New Scolos keeps its own timing
test("a turned card shows exactly the die that was rolled", () => {
  for (const [d, c, t] of [[1, "p", "+"], [-1, "m", "\u2212"], [0, "", ""]]) { const e = { style: {}, className: "", textContent: "?" }; dealCards([e]); assert.match(e.className, /back/); assert.equal(e.textContent, ""); turnCard(e, d, (f) => f()); assert.equal(e.textContent, t); assert.equal(e.className.split(" ").pop(), c); } });
test("the cards never set a size of their own on a die, so no window can grow", () => {
  for (const r of DEAL_CSS.match(/\.die(?:\.\w+)* \{[^}]*\}/g)) assert.doesNotMatch(r, /(^|[ ;{])(width|height|margin|padding|font-size):/, r);
  assert.match(src("index.html"), /id="diceb"/); });
test("Dec 26: the + and − on a card are drawn shapes, dead center, not letters that sit wherever the font puts them", () => {
  for (const c of ["p", "m"]) { assert.match(DEAL_CSS, new RegExp(`\\.die\\.${c}::after[^}]*\\{[^}]*(inset:0; margin:auto|clip-path)`)); }
  assert.match(DEAL_CSS, /\.die\.p, body\.orb\.dealt \.die\.m \{ -webkit-text-fill-color:transparent; \}/); });
test("Dec 26: the combat highlights switch sits in the grey row, just left of screen, in both games", () => {
  const s = src("index.html"); assert.equal(s.split("${hlBtn()}").length, 2); assert.match(s, /\$\{hlBtn\(\)\}<button id="scrb"/); });
