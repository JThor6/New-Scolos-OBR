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

test("GM tools: edit changes title and text, keeps the date; unknown id changes nothing; blank title says From the GM", async () => {
  const { pnoteEdit } = await import("../logic/pnotes.js");
  const l = [{ id: "a", title: "Offer", text: "100,000", date: "Dec 14" }, { id: "b", title: "B", text: "x", date: "" }];
  const e = pnoteEdit(l, "a", " Offer: Thruun ", "200,000 credits");
  assert.deepEqual(e[0], { id: "a", title: "Offer: Thruun", text: "200,000 credits", date: "Dec 14" });
  assert.deepEqual(e[1], l[1]);
  assert.deepEqual(pnoteEdit(l, "zz", "t", "x"), l);
  assert.equal(pnoteEdit(l, "b", "  ", "y")[1].title, "From the GM");
});
test("GM tools: cards look like the players' (title, date, text) with EDIT and ✕; the open one is a form; escaped", async () => {
  const { pnotesToolsHtml } = await import("../logic/pnotes.js");
  const gm = [{ id: "a", title: "Offer <Ix>", text: "1 million", date: "Dec 14" }, { id: "b", title: "Names", text: "Blur", date: "" }];
  const h = pnotesToolsHtml(gm, { camp: "New Scolos Origins" });
  assert.match(h, /Offer &lt;Ix&gt;/); assert.match(h, /data-ptedit="a"/); assert.match(h, /data-ptdel="b"/); assert.match(h, /id="ptGo"/);
  assert.match(h, /class="pnc"/); // same card as REFERENCE
  const e = pnotesToolsHtml(gm, { edit: { id: "a", t: "Offer \"Ix\"", x: "2 million" } });
  assert.match(e, /data-ptsave="a"/); assert.match(e, /value="Offer &quot;Ix&quot;"/); assert.match(e, />2 million<\/textarea>/);
  assert.doesNotMatch(e, /data-ptedit="a"/); assert.match(e, /data-ptedit="b"/);
  assert.match(pnotesToolsHtml(null, {}), /Reading the notes/);
  assert.match(pnotesToolsHtml([], {}), /Nothing for the players yet/);
  assert.match(pnotesToolsHtml(gm, { sheet: "https://docs.google.com/spreadsheets/d/X" }), /Open the sheet/);
});

test("players remove the GM's notes from their own screen; bring back; the GM's view ignores it", async () => {
  const { pnHideAdd } = await import("../logic/pnotes.js");
  const gm = [{ id: "a", title: "A", text: "x" }, { id: "b", title: "B", text: "y" }];
  const h = pnHideAdd(pnHideAdd([], "a"), "a"); assert.deepEqual(h, ["a"]);
  const p = pnotesHtml(gm, [], { isGM: false, hidden: h });
  assert.doesNotMatch(p, /<b>A<\/b>/); assert.match(p, /data-pghide="b"/); assert.match(p, /BRING BACK REMOVED \(1\)/);
  assert.match(pnotesHtml(gm, [], { isGM: false, hidden: ["a", "b"] }), /You removed all of them/);
  const g = pnotesHtml(gm, [], { isGM: true, hidden: ["a"] }); assert.match(g, /<b>A<\/b>/); assert.doesNotMatch(g, /pghide|BRING BACK/);
});

import { pnotePic, pnoteStore } from "../logic/pnotes.js";
test("Dec 15: a picture saved to Session Notes comes back as a picture", () => {
  const id = "1AbCdEfGhIjKlMnOpQrStUv";
  assert.equal(pnoteStore("", id), `[pic:${id}]`); assert.equal(pnoteStore("Look", id), `Look\n[pic:${id}]`); assert.equal(pnoteStore("Look", ""), "Look");
  const n = pnotesFromRows([["ID", "Title", "Note", "Date"], ["a", "From the GM", `[pic:${id}]`, "Dec 15"], ["b", "Map", `The vault\n[pic:${id}]`, "Dec 15"]]);
  assert.equal(n.length, 2); assert.equal(n[1].img, id); assert.equal(n[1].text, ""); assert.equal(n[0].text, "The vault"); assert.equal(n[0].img, id);
  assert.deepEqual(pnotePic("no picture"), { text: "no picture", img: "" });
});
