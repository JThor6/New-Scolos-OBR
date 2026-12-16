import { test } from "node:test";
import assert from "node:assert/strict";
import { pnotesFromRows, pnoteStore, pnotesHtml, pnotesToolsHtml } from "../logic/pnotes.js";
import { msgFadeMs, msgHold } from "../logic/msgs.js";

// Dec 15 (Jake): private messages can fade or stay up, like the GM's table messages; the sender picks
test("msgFadeMs: a private message that fades gets a timer; stays-up ones and the table banner don't", () => {
  assert.equal(msgFadeMs({ to: "gm", stay: false }), 12000);
  assert.equal(msgFadeMs({ to: "p1", stay: false }), 12000);
  assert.equal(msgFadeMs({ to: "gm", stay: true }), 0);
  assert.equal(msgFadeMs({ to: "gm" }), 0); // old messages: stayed up
});
// Dec 15 (Panda): every message that came in stole the focus, so typing stopped. While someone is typing, a new card
// waits until they've stopped for a moment.
test("msgHold: hold new cards while the person is typing (keys in the last 2.5 s)", () => {
  assert.equal(msgHold(10_000, 11_000), true);
  assert.equal(msgHold(10_000, 13_000), false);
  assert.equal(msgHold(0, 13_000), false);
});
// Dec 15 (Jake): a GM note can be pinned: players can't remove it until the GM does; the GM sees which ones are pinned
test("pinned GM notes: stored as a tag, read back, no ✕ for players, marked for the GM", () => {
  const raw = pnoteStore("Meet at the docks", "", true);
  assert.match(raw, /\[pin\]/);
  const [n] = pnotesFromRows([["ID", "Title", "Note", "Date"], ["a1", "Offer", raw, "Dec 15"]]);
  assert.equal(n.pin, true); assert.equal(n.text, "Meet at the docks");
  const pl = pnotesHtml([n], [], { isGM: false, hidden: [] });
  assert.ok(!/data-pghide="a1"/.test(pl)); assert.match(pl, /PINNED/);
  const tools = pnotesToolsHtml([n], {});
  assert.match(tools, /data-ptpin="a1"/); assert.match(tools, /UNPIN/);
  // a picture and a pin together
  const [p] = pnotesFromRows([["h"], ["b", "T", pnoteStore("x", "AbCdEfGhIjKlMnOpQrSt", true), ""]]);
  assert.equal(p.pin, true); assert.equal(p.img, "AbCdEfGhIjKlMnOpQrSt"); assert.equal(p.text, "x");
});
test("pop-out notes are live for a player's own things (delete my notes, remove GM notes) but not the GM's ✕", () => {
  const h = pnotesHtml([{ id: "g", title: "T", text: "x" }], [{ id: "m", t: 1, text: "mine" }], { isGM: true, gmDel: false });
  assert.ok(!/data-pgdel/.test(h)); assert.match(h, /data-pmdel="m"/);
});
