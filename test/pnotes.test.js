import { test } from "node:test";
import assert from "node:assert/strict";
import { pnotesFromRows, pnoteSplit, myNotesAdd, myNotesDel, pnotesHtml, MYNOTES_MAX } from "../logic/pnotes.js";

test("player notes sheet: header skipped, newest (bottom) first, blank rows dropped, hand-typed rows get an id", () => {
  const rows = [["ID", "Title", "Note", "Date"], ["a1", "Offer: Ix", "1 million credits", "Dec 14"], [], ["", "Typed by hand", "", ""]];
  const n = pnotesFromRows(rows);
  assert.deepEqual(n.map(x => x.title), ["Typed by hand", "Offer: Ix"]);
  assert.equal(n[0].id, "row4");
});
test("message saved as a note: short first line is the title", () => {
  assert.deepEqual(pnoteSplit("Offer: Thruun\n200,000 credits to stop following."), { title: "Offer: Thruun", text: "200,000 credits to stop following." });
  assert.deepEqual(pnoteSplit("The ship hums through the dark."), { title: "From the GM", text: "The ship hums through the dark." });
});
test("my notes: newest first, capped, a message saved once, empty ignored, delete", () => {
  let l = myNotesAdd([], { id: "1", text: "Nell's brother", t: 1 });
  l = myNotesAdd(l, { id: "2", text: "  ", t: 2 });
  l = myNotesAdd(l, { id: "3", text: "Offer", mid: "m1", t: 3 }); l = myNotesAdd(l, { id: "4", text: "Offer", mid: "m1", t: 4 });
  assert.deepEqual(l.map(n => n.id), ["3", "1"]);
  assert.deepEqual(myNotesDel(l, "3").map(n => n.id), ["1"]);
  let big = []; for (let i = 0; i < MYNOTES_MAX + 5; i++) big = myNotesAdd(big, { id: "x" + i, text: "t" });
  assert.equal(big.length, MYNOTES_MAX);
});
test("section: players see the GM's notes with no delete or add; the GM gets both; text is escaped", () => {
  const gm = [{ id: "a", title: "Offer <Ix>", text: "1 million", date: "Dec 14" }];
  const p = pnotesHtml(gm, [], { isGM: false });
  assert.match(p, /Offer &lt;Ix&gt;/); assert.doesNotMatch(p, /data-pgdel|pnGo/); assert.match(p, /pmGo/);
  const g = pnotesHtml(gm, [], { isGM: true });
  assert.match(g, /data-pgdel="a"/); assert.match(g, /pnGo/);
  assert.doesNotMatch(pnotesHtml(gm, [{ id: "m", text: "x", t: 1 }], { live: false }), /pnx|<textarea|pnGo|pmGo|pnRe/); // the pop-out copy is read-only (only the switch buttons)
  assert.match(pnotesHtml(null, [], { err: "Sheet Bridge needs its new version" }), /Sheet Bridge needs/);
});

// Dec 14 (Jake): two purple buttons at the top switch between the GM's notes and my notes, so nobody scrolls past one
// to reach the other (ALL shows both, as before)
test("section: ALL / FROM THE GM / MY NOTES buttons, each part its own section", () => {
  const h = pnotesHtml([{ id: "a", title: "Offer: Ix", text: "1M" }], [{ id: "m", text: "x", t: 1 }], {});
  assert.match(h, /class="wipchip on" data-s="all">ALL</);
  assert.match(h, /data-s="pg">FROM THE GM</); assert.match(h, /data-s="pm">MY NOTES</);
  assert.match(h, /class="wipsec" data-s="pg"><div class="pnsh">FROM THE GM/);
  assert.match(h, /class="wipsec" data-s="pm"><div class="pnsh">MY NOTES/);
});
