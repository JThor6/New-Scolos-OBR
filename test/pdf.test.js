import test from "node:test"; import assert from "node:assert/strict"; import fs from "node:fs";
import * as PL from "../vendor/pdf-lib.js"; import fk from "../vendor/fontkit.js";
import { pdfData, pdfName, clip, shortRule, plain, gearSlots, mageSpells, skillName } from "../logic/pdfdata.js"; import { drawSheet } from "../logic/pdfsheet.js";
const font = (orb) => ({ head: fs.readFileSync(new URL(`../fonts/${orb ? "grenze-gotisch" : "bangers"}.ttf`, import.meta.url)) });
const make = async (o) => { const d = pdfData(o), b = await drawSheet(PL, fk, font(o.orb), d), pdf = await PL.PDFDocument.load(b); return { d, pages: pdf.getPageCount(), f: pdf.getForm().getFields().filter(x => x.getText).map(x => [x.getName().split("#")[0], x.getText() || ""]) }; };
const V = (c) => (a) => c[a] || "", book = ["Ice", "Void", "Fire"].flatMap(s => ["Trick", "Small", "Medium", "Large", "Huge"].flatMap(z => [1, 2, 3, 4, 5].map(i => [s, z, `${s} ${z} ${i}`, "Does a thing to someone within 60 ft. of you.", z === "Trick" ? "Free / 0" : "2 SP / +2"])));
test("only Mages and Priests get a second page", async () => {
  for (const orb of [false, true]) for (const [type, n] of [["Mercenary", 1], ["Hex Hunter", 1], ["Subject Zero", 1], ["", 1], ["Priest", 2], ["Mage", 2]])
    assert.equal((await make({ orb, V: V({ C3: "Vex", C4: type }), schools: { major: "Ice", minor: "Void" }, book })).pages, n, type); });
test("a high level Mage's spells run onto another page instead of off the paper", async () => {
  assert.ok((await make({ V: V({ C4: "Mage" }), schools: { major: ["Ice", "Void", "Fire"], minor: "" }, book })).pages >= 3); });
test("everything on the character is filled in", async () => {
  const gear = [{ n: "Longcoat", where: "Armor", size: "Worn" }, { n: "Cutlass", where: "Left hand", size: "M" }, { n: "Medkit", where: "Loadout", size: "M", note: "Heals 1 step" }, { n: "Chalk", where: "Loadout", size: "Free" }, { n: "Old rifle", where: "Stash House", size: "M" }];
  const { f } = await make({ V: V({ C3: "Raxx Veldt", C4: "Mercenary", F5: "7", F7: "1,250", H23: "3" }), gear, skills: [{ n: "Sneak", attr: "Adroitness", level: "0", total: "+2", trained: true }] }), t = f.map(x => x[1]);
  for (const w of ["Raxx Veldt", "Mercenary", "7", "1,250", "Longcoat", "Cutlass", "Medkit  (Heals 1 step)".replace("  ", " "), "Chalk", "Old rifle", "Sneak", "+2"]) assert.ok(t.some(x => x.replace(/ {2,}/g, " ") === w), w); });
test("the Loadout adds up, Tiny things and the Stash don't count", () => {
  const g = gearSlots([{ n: "Tent", where: "Loadout", size: "L" }, { n: "Rope", where: "Loadout", size: "S" }, { n: "Dice", where: "Loadout", size: "Free" }, { n: "Cannon", where: "Stash House", size: "L" }]);
  assert.equal(g.used, 5); assert.deepEqual(g.loadout.map(x => x.pts), [4, 1]); assert.deepEqual(g.tiny, ["Dice"]); assert.deepEqual(g.stash, ["Cannon"]); });
test("emoji and odd letters never stop the export", async () => { assert.equal(plain("Void Blade \u2728 \u2212 1 \u2192 2"), "Void Blade - 1 > 2");
  assert.equal((await make({ V: V({ C3: "Zo\u00eb \u0141ukasz \u{1F480}", C4: "Mercenary" }), notes: ["\u65e5\u672c"] })).pages, 1); });
test("a full sheet with 16 skills, 5 options and a packed stash still fits one page", async () => {
  const sk = Array.from({ length: 16 }, (_, i) => ({ n: "Skill number " + i, attr: "Charm", level: "0", total: "0", trained: true })), long = "Something long happens here and it goes on for a while. ".repeat(9);
  const { pages, f } = await make({ V: V({ C4: "Subject Zero" }), skills: [...sk, ...sk.slice(0, 8).map(x => ({ ...x, trained: false }))], options: ["A", "B", "C", "D", "E"], optionText: { A: long, B: long, C: long, D: long, E: long }, powers: { always: [{ name: "X", text: long }], daily: [1, 2, 3].map(i => ({ name: "P" + i, rules: [["What it does", long], ["Timing", long]] })) },
    gear: Array.from({ length: 30 }, (_, i) => ({ n: "Thing " + i, where: "Stash House", size: "S" })) });
  assert.equal(pages, 1); assert.equal(f.filter(x => /^Skill number/.test(x[1])).length, 24); assert.ok(f.some(x => /Thing 29/.test(x[1]))); });
test("clip keeps whole sentences and knows \"10 ft. is\" isn't the end of one", () => {
  assert.equal(clip("If at least 10 ft. is crossed, add +1. Then stop. X" + "x".repeat(200), 60), "If at least 10 ft. is crossed, add +1. Then stop."); assert.ok(clip("word ".repeat(80), 50).length <= 50); });
test("a power's short rule names its choices", () => {
  const r = shortRule([["What it does", "Pick one: Surge or Bullet Stop."], ["Surge", "Lift something."], ["Bullet Stop", "+2 Armor Bonus."], ["Limits", "Once."]]); assert.match(r, /Surge: Lift something\. Bullet Stop: \+2 Armor Bonus\./); assert.doesNotMatch(r, /Once/); });
test("a minor school stops at Medium", () => { const l = mageSpells(book, "Ice", "Void"); assert.equal(l.filter(x => x.school === "Ice").length, 25); assert.equal(l.filter(x => x.school === "Void").length, 15); });
test("names", () => { assert.equal(skillName("Melee Weapon Fighting (Swords, Axes, Knives, Poles)"), "Melee Weapon Fighting"); assert.equal(pdfName({ name: "Bishop/Null", orb: true }), "BishopNull - Orb Psalm Sheet.pdf"); assert.match(pdfName({ orb: false }), /blank/); });

// Dec 24: the printed sheet showed a two-hander in one hand with the other hand empty, as if a shield could go there.
import { handsMode } from "../logic/hands.js";
test("gearSlots: Orb Psalm's two-handed weapon fills both hands on paper; New Scolos doesn't care", () => {
  const g = [{ n: "Greatsword", where: "Right hand", size: "M", qty: 1, note: "Melee. Two-handed." }];
  handsMode(true); const o = gearSlots(g); handsMode(false); const n = gearSlots(g);
  assert.equal(o.right, "Greatsword"); assert.equal(o.left, "(both hands)"); assert.equal(n.left, "");
});
