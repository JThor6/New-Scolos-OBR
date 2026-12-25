// Dec 25 2026 (Jake): Orb Psalm's dice are dealt like cards; a switch beside "screen: auto" brings the classic ones back
import { test } from "node:test"; import assert from "node:assert/strict"; import fs from "node:fs";
import { DEAL, DEAL_CSS, dealtDice, dealtBy, diceLabel, diceStep, dealCards, turnCard } from "../logic/deal.js";
const src = (f) => fs.readFileSync(new URL("../" + f, import.meta.url), "utf8");
test("dealt in Orb Psalm unless the player picked classic; New Scolos always spins", () => {
  assert.equal(dealtDice("orb", ""), true); assert.equal(dealtDice("orb", "classic"), false); for (const p of ["", "classic"]) assert.equal(dealtDice("scolos", p), false); });
test("the switch flips between two styles and says which one is on", () => {
  assert.equal(diceLabel(""), "dice: dealt"); assert.equal(diceLabel(diceStep("")), "dice: classic"); assert.equal(diceStep(diceStep("")), ""); });
test("all four cards are down before the first one turns, on both the panel and the pop-up", () => {
  assert.ok(dealtBy() < 700, "pop-up: first at 700 ms"); assert.ok(DEAL.flip <= 300, "each is done before the next one, and before the card is redrawn"); });
test("a turned card shows exactly the die that was rolled", () => {
  for (const [d, c, t] of [[1, "p", "+"], [-1, "m", "\u2212"], [0, "", ""]]) { const e = { style: {}, className: "", textContent: "?" }; dealCards([e]); assert.match(e.className, /back/); assert.equal(e.textContent, ""); turnCard(e, d, (f) => f()); assert.equal(e.textContent, t); assert.equal(e.className.split(" ").pop(), c); } });
test("the cards never set a size of their own on a die, so no window can grow", () => {
  for (const r of DEAL_CSS.match(/\.die(?:\.\w+)* \{[^}]*\}/g)) assert.doesNotMatch(r, /(^|[ ;{])(width|height|margin|padding|font-size):/, r);
  assert.match(src("index.html"), /id="diceb"/); });
