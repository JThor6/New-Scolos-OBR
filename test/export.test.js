import { test } from "node:test";
import assert from "node:assert/strict";
import { sessionExport, exportName } from "../logic/export.js";

// Dec 15 (Jake): after the game, one file with everything (messages, pictures, notes, what happened) to hand to an AI
// that builds the wiki
test("sessionExport: messages, picture links, players' notes, table events and map pictures in one Markdown file", () => {
  const md = sessionExport({
    title: "New Scolos Origins", date: "Dec 16 2026", since: 0,
    msgs: [{ id: "1", ts: 2000, from: "gm", fromName: "GM", to: "all", text: "Thruun raises a glass.", img: "AbCdEfGhIjKlMnOpQrStUv" },
      { id: "2", ts: 1000, from: "p1", fromName: "Raxx · Zak", to: "gm", toName: "GM", text: "I pocket the codes" }],
    notes: [{ id: "a", title: "Offer: Thruun", text: "Half the bounty", pin: true }],
    events: [{ ts: 1500, who: "Raxx Veldt", label: "KILL SHOT · Ranged Weapons", total: 7 }],
    maps: [{ name: "Gaming Room", url: "https://example.com/map.jpg" }],
  });
  assert.match(md, /^# New Scolos Origins: session of Dec 16 2026/);
  assert.match(md, /Thruun raises a glass/); assert.match(md, /lh3\.googleusercontent\.com\/d\/AbCdEfGhIjKlMnOpQrStUv/);
  assert.match(md, /Private, Raxx · Zak to the GM/);
  assert.ok(md.indexOf("I pocket") < md.indexOf("Thruun raises"), "oldest first");
  assert.match(md, /Offer: Thruun \(pinned\)/); assert.match(md, /KILL SHOT/); assert.match(md, /Gaming Room/);
});
test("sessionExport: only messages since the session started; empty parts say so", () => {
  const md = sessionExport({ title: "T", date: "d", since: 5000, msgs: [{ id: "1", ts: 1000, from: "gm", to: "all", text: "old" }], notes: [], events: [], maps: [] });
  assert.ok(!/old/.test(md)); assert.match(md, /No messages/);
});
test("exportName: a safe file name", () => {
  assert.equal(exportName("New Scolos: Origins!", new Date(2026, 11, 16)), "New Scolos Origins Session 2026-12-16.md");
});
