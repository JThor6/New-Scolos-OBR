import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
// The Sheet Bridge is pasted into Apps Script by hand: a syntax error there breaks every sheet read (Nov 29 bug)
test("SheetBridge.gs parses", () => {
  const src = readFileSync(new URL("../sheet-bridge/SheetBridge.gs", import.meta.url), "utf8");
  assert.doesNotThrow(() => new Function(src));
});
// Dec 25 (Jake: "make sure nothing's gotten away from the other"): the front page's Equipped list was written once, when the character was made
const src = readFileSync(new URL("../sheet-bridge/SheetBridge.gs", import.meta.url), "utf8");
const bridgeFn = (name) => new Function(src + `\n;return typeof ${name} === "function" ? ${name} : null;`)();
const fakeSheet = (cells) => ({ cells, writes: 0, getRange(a) { const s = this, m = /^([A-Z])(\d+)(?::([A-Z])(\d+))?$/.exec(a), c0 = m[1].charCodeAt(0), c1 = (m[3] || m[1]).charCodeAt(0), r0 = +m[2], r1 = +(m[4] || m[2]);
  const each = (f) => Array.from({ length: r1 - r0 + 1 }, (_, i) => Array.from({ length: c1 - c0 + 1 }, (_, j) => f(String.fromCharCode(c0 + j) + (r0 + i), i, j)));
  return { getDisplayValues: () => each(k => String(s.cells[k] ?? "")), getDisplayValue: () => String(s.cells[a] ?? ""), setValues: (v) => { s.writes++; each((k, i, j) => { s.cells[k] = v[i][j]; }); }, setValue: (v) => { s.writes++; s.cells[a] = v; } }; } });
const front = (extra = {}) => fakeSheet({ B45: "Inventory", E45: "Equipped", G45: "Notes", G23: "Melee Damage Bonus", H23: "0", H24: "0", H25: "0", ...extra });
const G = [["Item", "Where", "Size", "Qty", "Notes"], ["Boiled Leather", "Armor", "Worn", 1, ""], ["Short Sword", "Loadout", "M", 1, "Melee."], ["Longbow", "Right hand", "M", 1, "Ranged. Two-handed."], ["Rope", "Stash House", "S", 1, ""]];
const E = (s) => [46, 47, 48, 49, 50].map(r => s.cells["E" + r] ?? "").filter(Boolean);
test("front page: Equipped follows the Gear tab, and anything you typed there yourself stays", () => {
  const f = bridgeFn("frontGear"); assert.ok(f, "the bridge has no frontGear yet");
  const s = front({ E46: "Boiled Leather (+2 armor)", E47: "Short Sword (one-handed, +1 damage)", E48: "face bandana" }); f(s, G);
  assert.deepEqual(E(s), ["Boiled Leather (armor)", "Longbow (both hands)", "face bandana"]);
  const n = s.writes; f(s, G); assert.equal(s.writes, n, "nothing changed: nothing written");
  f(s, G.map(r => r[0] === "Longbow" ? ["Longbow", "Stash House", "M", 1, ""] : r)); assert.deepEqual(E(s), ["Boiled Leather (armor)", "face bandana"]); });
test("front page: old New Scolos wording is replaced, not doubled", () => { const s = front({ E46: "Scrap metal plating (+2 Defense Rating)", E47: "Stolen Pistol (+4 Offense Rating)" }); bridgeFn("frontGear")(s, [G[0], ["Stolen Pistol", "Right hand", "M", 1, "Ranged."]]); assert.deepEqual(E(s), ["Stolen Pistol (right hand)"]); });
test("front page: Orb Psalm damage and armor are written only where the sheet really has those boxes", () => {
  const f = bridgeFn("frontGear"), s = front(); f(s, G, "0/4/2"); assert.deepEqual([s.cells.H23, s.cells.H24, s.cells.H25], [0, 4, 2]);
  const bad = front({ G23: "" }); f(bad, G, "0/4/2"); assert.equal(bad.cells.H25, "0", "a sheet with the block out of place is left alone");
  const junk = front(); f(junk, G, "x/=A1/9"); assert.equal(junk.cells.H25, "0"); });
test("front page: a sheet without the Equipped heading is left alone, and an = in a name can't become a formula", () => {
  const f = bridgeFn("frontGear"), old = fakeSheet({ B45: "Inventory" }); f(old, G); assert.equal(old.writes, 0);
  const s = front(); f(s, [G[0], ["=EVIL()", "Right hand", "M", 1, ""]]); assert.match(E(s)[0], /^'=EVIL/); });
