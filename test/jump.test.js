import { test } from "node:test";
import assert from "node:assert/strict";
import { jumpHtml, jumpKey, skillAttrs } from "../logic/jump.js";
const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

test("chips: ALL first and on, then one per section", () => {
  const h = jumpHtml([["a", "Cryo"], ["b", "Fire & Ice"]], [{ keys: ["a"], html: "A" }, { keys: ["b"], html: "B" }], esc);
  assert.match(h, /^<div class="jmp"><div class="wiptabs"><button class="wipchip on" data-s="all">ALL<\/button>/);
  assert.match(h, /data-s="b">Fire &amp; Ice</);
  assert.match(h, /<div class="wipsec" data-s="a">A<\/div><div class="wipsec" data-s="b">B<\/div>/);
});
test("intro block ('*') belongs to every chip so it never hides", () => {
  const h = jumpHtml([["a", "A"], ["b", "B"]], [{ keys: "*", html: "intro" }], esc);
  assert.match(h, /data-s="a b">intro/);
});
test("one chip: no chip row", () => {
  const h = jumpHtml([["a", "A"]], [{ keys: ["a"], html: "x" }], esc);
  assert.doesNotMatch(h, /wipchip/);
});
test("keys are safe for data-s", () => {
  assert.equal(jumpKey("Zulfizer III"), "j-zulfizer-iii");
  assert.equal(jumpKey("New Scolos (the Scolos)"), "j-new-scolos-the-scolos");
});
test("skill attributes come from the text before the colon", () => {
  assert.deepEqual(skillAttrs("Intellect or Charm: Make a deal. Charm wins."), ["Intellect", "Charm"]);
  assert.deepEqual(skillAttrs("Raw Strength or Charm: intimidate"), ["Raw Strength", "Charm"]);
  assert.deepEqual(skillAttrs("Adroitness: Allows crazy climbing"), ["Adroitness"]);
  assert.deepEqual(skillAttrs(""), []);
});
test("'*Can use Raw Strength or Charm with this skill' puts Intimidation under both", () => {
  assert.deepEqual(skillAttrs("Raw Strength: *Can use Raw Strength or Charm with this skill - pick based on how you roleplay it."), ["Raw Strength", "Charm"]);
});
