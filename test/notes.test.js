import { test } from "node:test";
import assert from "node:assert/strict";
import { notesFrom, notesText, notesHtml } from "../logic/notes.js";

// The shape of Jake's "Adventure Notes" tab (On Silori Part 2): heading in B, text in C, blank rows between
const rows = [
  ["", "12/02/2026 · ON SILORI PART 2", "Arc 2 · Adventure 3 · Session 1."],
  ["", "Run order"],
  [],
  ["", "PLAYER GLOSSARY", "**Silori**: the cold planet.\n\n**Cofur**: next door."],
  ["", "1 · OPENING (read-aloud)", "The drop ship lies broken <burning>."],
];
test("notes: title first, then headings with their text; blank rows dropped", () => {
  const b = notesFrom(rows);
  assert.equal(b.length, 4);
  assert.equal(b[0].title, true); assert.equal(b[0].h, "12/02/2026 · ON SILORI PART 2");
  assert.deepEqual([b[1].h, b[1].t, b[1].title], ["Run order", "", false]);
  assert.equal(b[2].t, "**Silori**: the cold planet.\n\n**Cofur**: next door.");
});
test("notes text: escaped, **bold** kept", () => {
  assert.equal(notesText("**Silori**: a <b>"), "<b>Silori</b>: a &lt;b&gt;");
});
test("notes page html: every heading shows; empty tab says so", () => {
  const h = notesHtml(notesFrom(rows));
  assert.ok(h.includes("ON SILORI PART 2") && h.includes("PLAYER GLOSSARY") && h.includes("&lt;burning&gt;"));
  assert.ok(notesHtml([]).includes("empty"));
});

import { sessionsFromEnc, notesSheet } from "../logic/notes.js";
test("notes picker: one entry per session sheet from the encounter list, Misc left out", () => {
  const enc = [{ id: "A#Encounter: Pit", name: "12/02/2026 On Silori Part 2 › Pit" }, { id: "A#Encounter: Mercy", name: "12/02/2026 On Silori Part 2 › Mercy" },
    { id: "B", name: "Scratch" }, { id: "M#Encounter: X", name: "Misc › Grab Bag › X", misc: true }];
  assert.deepEqual(sessionsFromEnc(enc), [{ id: "A", name: "12/02/2026 On Silori Part 2" }, { id: "B", name: "Scratch" }]);
});
test("notes come from the picked sheet, else the encounter's", () => {
  assert.equal(notesSheet("P", "E"), "P");
  assert.equal(notesSheet("", "E"), "E");
});

import { sessionGroups } from "../logic/notes.js";
test("notes picker groups: this room's campaign first, then the others by name", () => {
  const l = [{ id: "1", name: "Test Session", camp: "The Danger Room" }, { id: "2", name: "On Silori Part 2", camp: "New Scolos Origins" },
    { id: "3", name: "Pilot", camp: "47th Precinct" }, { id: "4", name: "Captain Thruun's Gambit", camp: "New Scolos Origins" }];
  const g = sessionGroups(l, "The Danger Room");
  assert.deepEqual(g.map(x => x.camp), ["The Danger Room", "47th Precinct", "New Scolos Origins"]);
  assert.deepEqual(g[2].items.map(x => x.id), ["2", "4"]);
  assert.equal(sessionGroups([{ id: "9", name: "x" }], "Origins")[0].camp, "Origins"); // older bridge: no camp
});

import { notesChip } from "../logic/notes.js";
test("notes: a list of sections, brackets dropped, one section at a time", () => {
  assert.equal(notesChip("1 · OPENING (read-aloud)"), "1 · OPENING");
  const h = notesHtml(notesFrom(rows));
  assert.doesNotMatch(h, /wipchip/); // Dec 28 (Jake): 36 buttons filled the whole box; a list and NEXT replaced them
  assert.match(h, /<select class="npick"[^>]*><option value="0">PLAYER GLOSSARY<\/option><option value="1">1 · OPENING</);
  assert.match(h, /class="nsec" data-n="0">/); assert.match(h, /class="nsec" data-n="1" hidden>/); // one section showing
});

test("notes: a heading with nothing under it gets no chip and no block (Jake, Dec 11)", () => {
  const h = notesHtml(notesFrom(rows));
  assert.ok(!h.includes(">Run order<") && !h.includes("Run order"));
  assert.ok(h.includes(">PLAYER GLOSSARY<") && h.includes(">1 · OPENING<"));
});

// CLOCKS (Jake, Dec 14): a row with checkboxes on the notes tab is a clock: heading, description, then the boxes
import { clockTick, notesWithClock } from "../logic/notes.js";
const clkRows = [
  ["", "12/16/2026 · CAPTAIN THRUUN'S GAMBIT", "Arc 2."],
  ["", "CLOCKS", "Click a box to tick it; untick to undo. The row turns red when the clock fills."],
  ["", "Thruun's Read", "Ticks as he works out who's soft. Full: he knows all three. Say it out loud.", "TRUE", "FALSE", "FALSE", "FALSE", "", "", "", "", "1 / 4"],
  ["", "Spare clock", "Rename and describe: what ticks it, and what happens when it fills.", "FALSE", "FALSE", "FALSE", "FALSE", "FALSE", "FALSE", "", "", "0 / 6"],
  ["", "2 · THE TOAST", "Thruun raises a glass. TRUE story."],
];
test("clocks: a row of checkboxes becomes a clock (sheet row and first box column kept); the counter after it is ignored", () => {
  const b = notesFrom(clkRows), c = b.find(x => x.h === "Thruun's Read");
  assert.deepEqual(c.clk, { key: "r3c4", row: 3, col: 4, boxes: [true, false, false, false] });
  assert.equal(c.t, "Ticks as he works out who's soft. Full: he knows all three. Say it out loud.");
  assert.equal(b.find(x => x.h === "2 · THE TOAST").clk, undefined); // TRUE inside text is just text
});
test("clocks: drawn as boxes, not TRUE / FALSE text; the spare row and the CLOCKS how-to are left out; one CLOCKS chip", () => {
  const h = notesHtml(notesFrom(clkRows));
  assert.doesNotMatch(h, /FALSE|TRUE<|Spare clock|Click a box to tick/);
  assert.match(h, /data-clk="r3c4"/);
  assert.equal((h.match(/data-k="\d"/g) || []).length, 4 * 2); // 4 boxes + 4 dial wedges
  assert.match(h, /1 \/ 4/);
  assert.match(h, /<option value="0">CLOCKS</);
  assert.doesNotMatch(h, />Thruun's Read<\/button>/); // no chip of its own
  assert.match(h, /WHEN FULL/); // the "Full: …" part shown on its own line
});
test("clocks: a full clock is marked full", () => {
  const rows = [["", "T", ""], ["", "Alarm", "Guards come.", "TRUE", "TRUE"]];
  assert.match(notesHtml(notesFrom(rows)), /nclk full/);
});
test("clock ticks: tap the next box to tick up to it; tap the last ticked box to untick it", () => {
  const f = [false, false, false, false];
  assert.deepEqual(clockTick(f, 1), [true, false, false, false]);
  assert.deepEqual(clockTick(f, 3), [true, true, true, false]); // a jump fills everything before it
  assert.deepEqual(clockTick([true, true, false, false], 2), [true, false, false, false]);
  assert.deepEqual(clockTick([true, true, false, false], 1), [true, false, false, false]);
  assert.deepEqual(clockTick([true, false, true, false], 3), [true, true, true, false]); // odd ticks in the sheet: counted (2), so box 3 ticks up to 3
});
test("clocks: a tick updates the blocks so the page can be redrawn", () => {
  const b = notesWithClock(notesFrom(clkRows), "r3c4", [true, true, false, false]);
  assert.deepEqual(b.find(x => x.clk?.key === "r3c4").clk.boxes, [true, true, false, false]);
  assert.match(notesHtml(b), /2 \/ 4/);
});

// Dec 14 storage sweep: custom marks typed into the marks pop-up were kept in the room forever (one room ~16 kB for
// everything). The newest 30 stay; the default marks aren't stored at all.
import { marksAdd } from "../shared.js";
test("custom marks: added once, newest 30 kept, defaults not stored", () => {
  const many = Array.from({ length: 30 }, (_, i) => "m" + i);
  const r = marksAdd(many, "new");
  assert.equal(r.length, 30); assert.equal(r[r.length - 1], "new"); assert.ok(!r.includes("m0"));
  assert.deepEqual(marksAdd(["a"], "a"), ["a"]);
  assert.deepEqual(marksAdd([], "Dead ☠️"), []);
  assert.deepEqual(marksAdd(null, "b"), ["b"]);
});
test("Dec 28: the glossary gets a COPY FOR DISCORD button that holds the text as written; other sections don't", async () => {
  const { notesFrom: f, notesHtml: h } = await import("../logic/notes.js");
  const html = h(f([["Title", "x"], ["PLAYER GLOSSARY (paste in Discord)", "**Xer:** a \"world\"\n\n──────\n\n**Blur:** a man"], ["Other", "text"]]));
  assert.equal(html.match(/class="ncopy"/g).length, 1); assert.match(html, /data-ncopy="\*\*Xer:\*\* a &quot;world&quot;\n\n──────\n\n\*\*Blur:/); assert.match(html, /<b>Xer:<\/b>/);
});
import { notesStep } from "../logic/notes.js";
test("Dec 28: ◀ and NEXT stop at both ends; from Show everything, NEXT starts at the top", () => {
  assert.deepEqual([notesStep("0", 1, 3), notesStep("2", 1, 3), notesStep("0", -1, 3), notesStep("all", 1, 3)], [1, 2, 0, 0]);
});
test("Dec 28: labels in capitals stand out in a section's text; ordinary sentences don't", () => {
  const t = (s) => (notesText(s, true).match(/<b class="nlab">[^<]*/g) || []).map(x => x.slice(16));
  assert.deepEqual(t("WANTS: her ship back.\nPHASE 1: THE DEAL BREAKS (starts the fight)\nPHASE 1: THE DEAL BREAKS\nRaxx: hello\nA. THE SCROLL ANSWERS. The second"), ["WANTS:", "PHASE 1:", "PHASE 1: THE DEAL BREAKS"]);
  assert.doesNotMatch(notesText("WANTS: x"), /nlab/);
});
// Dec 30 (Jake: "if I have to flip back and forth between clocks and then a section in the notes, it's going to be really stupid")
test("clocks show inside the section that names them, and still in CLOCKS", () => {
  const b = notesFrom([["", "Title", "x"], ["", "THE BOOTH", "Shoot.\nCLOCK: The doors are closing\nRun."], ["", "Ending", "Read it."], ["", "Phase 2", "When THE DOORS ARE CLOSING fills, run."],
    ["", "The doors are closing", "Ticks: each round. Full: sealed.", "TRUE", "FALSE"], ["", "Spare clock", "Rename", "FALSE", "FALSE"]]);
  const h = notesHtml(b), sec = h.split('<div class="nsec"').slice(1);
  assert.equal((h.match(/data-clk="r5c4"/g) || []).length, 3); // the booth, phase 2 and CLOCKS
  assert.match(sec[0], /nclkin[\s\S]*data-clk="r5c4"[\s\S]*Shoot\.<\/div><div>Run\./); assert.doesNotMatch(sec[0], /CLOCK: The doors/); // the marker line itself isn't shown
  assert.doesNotMatch(sec[1], /data-clk/); assert.match(sec[2], /data-clk/);
});

test("notes read easily (Jan 1): paragraphs, numbered lines, read-aloud set apart, a full list of sections", async () => {
  const { notesBody, notesFrom: f, notesHtml: h } = await import("../logic/notes.js");
  const b = notesBody('WANTS: her ship.\n1. Ask <her>.\n\n"The air bends."\n\nHalfway:\nRun.');
  assert.equal(b.split('class="npa').length - 1, 3); assert.match(b, /class="npa say"><div>"?&?q?u?o?t?;?The air/); assert.match(b, /class="nli"><i>1\.<\/i><span>Ask &lt;her&gt;\./); assert.match(b, /class="nln">Halfway:/);
  const p = h(f([["", "T", "x"], ["", "1 · ONE", "a"], ["", "Small", "b"]])); assert.match(p, /data-noterms/); assert.match(p, /data-ngoto="0" class="">1 · ONE/); assert.match(p, /data-ngoto="1" class="sub">Small/);
});
