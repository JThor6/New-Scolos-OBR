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
  for (const w of ["Raxx Veldt", "Mercenary", "7", "1,250", "Longcoat", "Cutlass", "Medkit", "Heals 1 step", "Chalk", "Old rifle", "Sneak", "+2"]) assert.ok(t.some(x => x.replace(/ {2,}/g, " ") === w), w); });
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

// Dec 25: going over printed sheets of the real characters. Each of these was wrong on paper.
import * as SH from "../logic/pdfsheet.js";
const texts = async (o) => (await make(o)).f;
test("six of the same thing in the Stash is one line, x6, not six lines", () => {
  const g = gearSlots([...Array(6)].map(() => ({ n: "Frag Grenade", where: "Stash House", size: "S" })).concat({ n: "Sword", where: "Stash House", size: "M" }, { n: "Rad Filter", where: "Loadout", size: "Free" }, { n: "Rad Filter", where: "Loadout", size: "Free", qty: 2 }));
  assert.deepEqual(g.stash, ["Frag Grenade x6", "Sword"]); assert.deepEqual(g.tiny, ["Rad Filter x3"]); });
test("nothing carried disappears: more than 8 Loadout or Tiny things still all print", async () => {
  const f = await texts({ V: V({ C4: "Mercenary" }), gear: [...Array(11)].flatMap((_, i) => [{ n: "Tool " + i + "a", where: "Loadout", size: "S" }, { n: "Bit " + i + "b", where: "Loadout", size: "Free" }]) }), all = f.map(x => x[1]).join(" | ");
  for (let i = 0; i < 11; i++) { assert.ok(all.includes(`Tool ${i}a`), "Tool " + i); assert.ok(all.includes(`Bit ${i}b`), "Bit " + i); } });
test("a packed Stash gets more, smaller lines instead of one line running off the page", async () => {
  const f = await texts({ V: V({ C4: "Mercenary" }), gear: [...Array(22)].map((_, i) => ({ n: "Thing number " + i, where: "Stash House", size: "S" })) }), st = f.filter(x => /^Stash/.test(x[0]) && x[1]).map(x => x[1]);
  assert.equal(st.length, 22); assert.ok(st.every(x => !x.includes(","))); });
test("a Priest's Commune says what it does in combat", () => {
  const d = pdfData({ V: V({ C4: "Priest" }), powers: { daily: [{ name: "Commune", kind: "combat", rules: [["What it does", "Ask your god one question."], ["In combat", "Instead of a question, ask your god to strike: a Smite that costs no invocations."], ["Example", "Long story."]] }] } });
  assert.match(d.powers[0].full, /In combat: .*Smite that costs no invocations/); assert.doesNotMatch(d.powers[0].full, /Long story/); });
test("+0 prints as 0, like every other number", () => { const d = pdfData({ V: V({}), skills: [{ n: "insight", level: "0", total: "+0", trained: true }] }); assert.equal(d.trained[0].total, "0"); });
test("notes beside an item: a grenade says its damage, a medkit says what it does", () => {
  const g = gearSlots([{ n: "Frag Grenade", where: "Loadout", size: "S", note: "5 ft. Radius / Aim for a point using Unconventional Weapons skill, explodes outward in a 5 ft. radius. Your roll is the attack against each target's Adroitness, Damage Bonus +2. 1 use." }, { n: "Medkit", where: "Loadout", size: "M", note: "Cannot be applied in combat, used outside of combat and heals 1 step to the left, maximum 2 can be used per day on one character" }, { n: "Rifle", where: "Right hand", size: "M", note: "Ranged. Ignores 1 Armor Bonus." }]);
  assert.equal(g.loadout[0].note, "Damage +2, 5 ft. radius"); assert.equal(g.loadout[1].note, "Heals 1 step, out of combat"); assert.equal(g.rightNote, "Ignores 1 Armor Bonus"); });
test("a line of text is measured the way it's drawn, so words never touch or cross the box", async () => {
  const doc = await PL.PDFDocument.create(), f = await doc.embedFont("Helvetica-Bold"), one = (c) => f.widthOfTextAtSize(c, 10), t = "Do You Know Who I Am? AVATAR";
  assert.ok(Math.abs(SH.textWidth(f, t, 10) - [...t].reduce((a, c) => a + one(c), 0)) < .01); });
test("a Mage's page carries the four summons", () => {
  const d = pdfData({ V: V({ C4: "Mage" }), typeRows: [["SUMMONED CREATURES", "x"], ["Small (2 SP, difficulty +2)", "Attack +0, Damage Bonus +1, Armor Bonus +1, Adroitness -1. Wounds: 1 Light, then gone. Good for fetching."], ["Huge (8 SP, difficulty +8)", "Attack +3, Damage Bonus +4, Armor Bonus +3, Adroitness +2. Wounds: Light, Light, Medium, Medium, Critical, then gone. Major school only."]] });
  assert.deepEqual(d.summons[0], { n: "Small", cost: "2 SP / +2", nums: "Attack +0, Damage +1, Armor +1, Adroitness -1", wounds: "1 Light, then gone" }); assert.equal(d.summons.length, 2); });
test("the character's own notes print", () => { const d = pdfData({ V: V({}), notes: ["God: Volzurich", "Owes Ix a favor"] }); assert.deepEqual(d.notes, ["Owes Ix a favor"]); });
import { noteFit } from "../logic/pdfdata.js";
test("a long item note ends at the end of a phrase, never in dots", () => { const ok = (n) => (q) => q.length <= n;
  assert.equal(noteFit("Meters, cutters, patch kits: needed for ship and machine repairs", ok(40)), "Meters, cutters, patch kits"); assert.equal(noteFit("Stick it on your neck and breathe anything: water, smoke", ok(45)), "Stick it on your neck and breathe anything");
  assert.equal(noteFit("Filters chemicals (filter 0)", ok(60)), "Filters chemicals (filter 0)"); assert.equal(noteFit("One very long run of words with no stops at all", ok(10)), ""); });
test("the 2 healing boxes sit in the Vitality Track band, and today's are ticked", async () => { // Dec 25 (Jake)
  for (const orb of [false, true]) { const b = await drawSheet(PL, fk, font(orb), pdfData({ orb, V: V({ C4: "Mercenary" }), healUsed: 1 })), form = (await PL.PDFDocument.load(b)).getForm();
    const h = form.getFields().filter(x => /^HealItem/.test(x.getName())), w = form.getFields().find(x => /^Wound1/.test(x.getName())), top = (x) => x.acroField.getWidgets()[0].getRectangle();
    assert.equal(h.length, 2); assert.deepEqual(h.map(x => x.isChecked()), [true, false]); for (const x of h) { const d = top(x).y - top(w).y; assert.ok(d > 40 && d < 75, "above the wound boxes: " + d); } } });
test("Combat Options: no printed total, always 4 boxes to mark off", async () => { // Dec 25 (Jake)
  for (const [max, boxes] of [[3, 4], [1, 4], [0, 4], [5, 5]]) { const b = await drawSheet(PL, fk, font(false), pdfData({ V: V({ C4: "Wraith" }), copMax: max })), form = (await PL.PDFDocument.load(b)).getForm(), names = form.getFields().map(x => x.getName());
    assert.equal(names.filter(x => /^COP\d#/.test(x)).length, boxes, "total " + max); assert.ok(!names.some(x => /^COPTotal/.test(x)), "no printed total to erase"); } });
test("players never see the words Fudge dice (Jake, Dec 25)", () => { const root = new URL("../", import.meta.url);
  for (const dir of ["", "logic/", "sheet-bridge/"]) for (const f of fs.readdirSync(new URL(dir || "./", root)).filter(f => /\.(html|js|gs)$/.test(f))) {
    const hit = fs.readFileSync(new URL(dir + f, root), "utf8").split("\n").find(l => /fudge\s*dice|\bfudge die\b|\b4dF\b/i.test(l)); assert.equal(hit, undefined, dir + f + ": " + String(hit).slice(0, 120)); } });
test("nothing on the sheet gets the viewer's blue tint, and no tick box covers its own edge", async () => { // Dec 25 (Jake)
  for (const orb of [false, true]) { const b = await drawSheet(PL, fk, font(orb), pdfData({ orb, V: V({ C4: "Mage" }), copMax: 2 })), fs2 = (await PL.PDFDocument.load(b)).getForm().getFields();
    assert.ok(fs2.length > 50); assert.ok(fs2.every(f => f.isReadOnly())); const w = fs2.find(f => /^Wound1#/.test(f.getName())).acroField.getWidgets()[0].getRectangle(); assert.ok(w.width <= 15.01, "18 wide box, 1.5 clear on each side"); } });
// Dec 25: printed all ten real characters. These only showed up on theirs.
test("real sheets: money has commas, Combat Options are capitalized, and an unnamed trait isn't printed as 'ALWAYS ON Always on'", () => {
  const d = pdfData({ V: V({ F7: "181800" }), options: ["acid touch"], optionText: { "Acid Touch": "Auto Hit." }, powers: { always: [{ name: "Always on", text: "Hard to notice." }, { name: "", text: "Sees well." }] } });
  assert.equal(d.money, "181,800"); assert.equal(d.options[0].n, "Acid Touch"); assert.equal(d.options[0].t, "Auto Hit."); assert.deepEqual(d.always.map(x => x.n), ["", ""]);
  assert.equal(pdfData({ V: V({ F7: "1,000" }) }).money, "1,000"); assert.equal(pdfData({ V: V({}) }).money, ""); });
test("real sheets: filler notes and old rating words don't print", () => {
  const g = gearSlots([{ n: "Pistol", where: "Right hand", size: "M", note: "Starting ranged weapon" }, { n: "Knife", where: "Left hand", size: "M", note: "Starting melee weapon" }]); assert.equal(g.rightNote, ""); assert.equal(g.leftNote, "");
  const d = pdfData({ V: V({}), equipped: ["Smart suit (+2 Defense Rating)", "Knuckle dusters (+2 Offense Rating)", "Pistol (+4 Offense Rating)"], inventory: [] });
  assert.doesNotMatch(JSON.stringify(d.gear), /Rating/); });
test("a rule written on several lines reads as sentences", () => assert.match(pdfData({ V: V({}), powers: { daily: [{ name: "Spirit Walk", kind: "utility", rules: [["What it does", "Leave the body."], ["Range", "Past 100 yards: Difficulty +2\nPast 200 yards: Difficulty +4\nPast 300 yards"]] }] } }).powers[0].full, /\+2\. Past 200 yards: Difficulty \+4\. Past 300/));
