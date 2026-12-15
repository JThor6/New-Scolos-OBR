import { test } from "node:test";
import assert from "node:assert/strict";
import { msgImgOk, msgImgUrl, msgImgDl, msgReady, msgAdd, MSG_ROOM_CHARS } from "../logic/msgs.js";
import { myNotesAdd, pnotesHtml } from "../logic/pnotes.js";
import { msgHistHtml } from "../shared.js";

const ID = "1AbCdEfGhIjKlMnOpQrStUvWxYz012345";
test("picture ids: only real Drive ids make addresses", () => {
  assert.ok(msgImgOk(ID)); assert.equal(msgImgOk("x"), false); assert.equal(msgImgOk('"><script>'), false);
  assert.equal(msgImgUrl(ID, 600), `https://lh3.googleusercontent.com/d/${ID}=w600`);
  assert.match(msgImgDl(ID), /export=download&id=/); assert.equal(msgImgUrl("bad"), "");
});
test("a picture with no words can be sent; nothing at all can't", () => {
  assert.ok(msgReady("", ID)); assert.ok(msgReady("Look", "")); assert.equal(msgReady("  ", ""), false);
});
test("a picture message barely touches the room's storage", () => {
  const m = { id: "a1", ts: 1, from: "gm", fromName: "GM", to: "all", toName: "everyone", text: "", img: ID, stay: true };
  assert.ok(JSON.stringify(msgAdd([], m)).length < MSG_ROOM_CHARS / 10);
});
test("Message History shows the picture with DOWNLOAD", () => {
  const h = msgHistHtml([{ id: "a1", ts: 1, from: "gm", fromName: "GM", to: "all", toName: "everyone", text: "The ship", img: ID }], "p1", false, []);
  assert.match(h, /<img src="https:\/\/lh3/); assert.match(h, /DOWNLOAD/); assert.match(h, /The ship/);
});
test("SAVE TO MY NOTES keeps the picture, even with no words", () => {
  const l = myNotesAdd([], { id: "n1", mid: "a1", t: 1, title: "From GM", text: "", img: ID });
  assert.equal(l.length, 1); assert.equal(l[0].img, ID);
  assert.match(pnotesHtml([], l, {}), /lh3\.googleusercontent\.com/);
  assert.equal(myNotesAdd([], { id: "n2", t: 1, text: "" }).length, 0);
});
