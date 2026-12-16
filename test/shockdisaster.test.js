// Jake's Subject Zero tab: -, -, -, - on any Surge OR Shockwave roll is the Disaster. Shockwave rolls weren't checked (Dec 16).
import { test } from "node:test"; import assert from "node:assert/strict";
import { meltDisaster } from "../logic/combat.js";
const M = [-1, -1, -1, -1], P = [1, -1, 0, -1];
test("Shockwave all minus is the Disaster", () => { assert.equal(meltDisaster("⚡ Meltdown · Shockwave (Telekinesis)", M), true);
  assert.equal(meltDisaster("⚡ Meltdown · Shockwave, everyone within 10 ft", M), true); });
test("Surge all minus is the Disaster", () => assert.equal(meltDisaster("⚡ Meltdown · Surge +4 (Telekinesis)", M), true));
test("not all minus, or not Meltdown: no Disaster", () => { assert.equal(meltDisaster("⚡ Meltdown · Shockwave (Telekinesis)", P), false);
  assert.equal(meltDisaster("Telekinesis", M), false); assert.equal(meltDisaster("⚡ Mind Over Matter · Big feat +4 (Telekinesis)", M), false); });
