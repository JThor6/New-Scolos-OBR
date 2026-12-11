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
test("notes jump chips: one per heading, brackets dropped; the title always shows", () => {
  assert.equal(notesChip("1 · OPENING (read-aloud)"), "1 · OPENING");
  const h = notesHtml(notesFrom(rows));
  assert.ok(h.includes('class="wiptabs"') && h.includes(">ALL<"));
  assert.ok(h.includes('data-s="n1">1 · OPENING<'));
  assert.ok(/data-s="n0 n1"><div class="ntitle">/.test(h)); // the title block is in every section
});

test("notes: a heading with nothing under it gets no chip and no block (Jake, Dec 11)", () => {
  const h = notesHtml(notesFrom(rows));
  assert.ok(!h.includes(">Run order<") && !h.includes("Run order"));
  assert.ok(h.includes(">PLAYER GLOSSARY<") && h.includes(">1 · OPENING<"));
});
