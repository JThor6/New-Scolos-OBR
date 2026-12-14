import { test } from "node:test";
import assert from "node:assert/strict";
import { msgText, msgAdd, msgsFor, msgPopsFor, msgPinned, msgTargetOk, msgLabel } from "../logic/msgs.js";

const M = (id, from, to, stay = true, text = "hi") => ({ id, ts: 1, from, fromName: from === "gm" ? "GM" : "Zak", to, toName: to, text, stay });

test("text is tidied and capped (GM longer than players)", () => {
  assert.equal(msgText("  a   b \n\n\n\n c ", false), "a b \n\n c");
  assert.equal(msgText("x".repeat(2000), true).length, 1000);
  assert.equal(msgText("x".repeat(2000), false).length, 300);
});
test("new messages go first and old ones drop off to fit the room", () => {
  let l = [];
  for (let i = 0; i < 30; i++) l = msgAdd(l, M("m" + i, "gm", "all", true, "y".repeat(400)), 3000);
  assert.equal(l[0].id, "m29");
  assert.ok(JSON.stringify(l).length <= 3000);
  assert.equal(msgAdd([], M("big", "gm", "all", true, "z".repeat(9000)), 3000).length, 1); // always keeps the new one
});
test("who sees what: everyone sees table messages and their own private ones; the GM sees all", () => {
  const l = [M("a", "gm", "all"), M("b", "gm", "p1"), M("c", "p2", "gm"), M("d", "p1", "gm")];
  assert.deepEqual(msgsFor(l, "p1", false).map(m => m.id), ["a", "b", "d"]);
  assert.deepEqual(msgsFor(l, "p2", false).map(m => m.id), ["a", "c"]);
  assert.equal(msgsFor(l, "gmid", true).length, 4);
});
test("what pops up on a screen", () => {
  assert.equal(msgPopsFor(M("a", "gm", "all"), "p1", false), true);
  assert.equal(msgPopsFor(M("a", "gm", "all"), "gmid", true), false); // the GM wrote it
  assert.equal(msgPopsFor(M("b", "gm", "p2"), "p1", false), false);  // someone else's private
  assert.equal(msgPopsFor(M("c", "p1", "gm"), "gmid", true), true);  // a player to the GM
  assert.equal(msgPopsFor(M("c", "p1", "gm"), "p1", false), false);  // my own
});
test("the table banner: the newest message to everyone if it stays up, unless taken down", () => {
  const l = [M("s2", "gm", "all", true), M("s1", "gm", "all", true)];
  assert.equal(msgPinned(l, "").id, "s2");
  assert.equal(msgPinned(l, "s2"), null); // taken down: the older one doesn't come back
  assert.equal(msgPinned([M("p", "gm", "p1", true)], ""), null); // private never goes on the banner
});
test("no player-to-player messages", () => {
  assert.equal(msgTargetOk("gm", false), true);
  assert.equal(msgTargetOk("all", false), false);
  assert.equal(msgTargetOk("p2", false), false);
  assert.equal(msgTargetOk("all", true), true);
  assert.equal(msgTargetOk("p2", true), true);
});
test("history labels", () => {
  assert.equal(msgLabel(M("a", "gm", "all"), "p1", false), "To everyone");
  assert.equal(msgLabel(M("b", "gm", "p1"), "p1", false), "Private from the GM");
  assert.equal(msgLabel(M("c", "p1", "gm"), "gm", true), "Private from Zak");
});

test("a new message to everyone replaces the banner, even one that fades (Dec 10: the old one stayed up)", () => {
  const l = [M("f", "gm", "all", false), M("s1", "gm", "all", true)];
  assert.equal(msgPinned(l, ""), null); // the newest is a fading one: nothing stays up
  assert.equal(msgPinned([M("p", "gm", "p1", true), M("s1", "gm", "all", true)], "").id, "s1"); // a private one doesn't count
});

// Dec 14 (Jake): the envelope shows how many messages are unread (an orange badge), not just a faint dot
import { msgUnread } from "../logic/msgs.js";
test("unread count: messages from others newer than the last look; your own never count", () => {
  const l = [{ from: "gm", ts: 5 }, { from: "p1", ts: 9 }, { from: "gm", ts: 12 }, { from: "me", ts: 20 }];
  assert.equal(msgUnread(l, "me", 8), 2);
  assert.equal(msgUnread(l, "me", 0), 3);
  assert.equal(msgUnread(l, "me", 99), 0);
  assert.equal(msgUnread(null, "me", 0), 0);
});

// Dec 14 bug (Jake): a player read a message on the map card and closed it with ✕, and the badge still said unread.
// A message counts as read once it's been seen: its card closed (or faded out), or the envelope opened.
import { msgReadAdd } from "../logic/msgs.js";
test("unread count: a message whose card was closed is read, the others still count", () => {
  const l = [{ id: "a", from: "gm", ts: 10 }, { id: "b", from: "gm", ts: 11 }];
  assert.equal(msgUnread(l, "me", 0, ["a"]), 1);
  assert.equal(msgUnread(l, "me", 0, ["a", "b"]), 0);
});
test("read list: adds ids once, keeps the newest 300", () => {
  assert.deepEqual(msgReadAdd(["a"], ["b", "a"]), ["b", "a"]);
  assert.equal(msgReadAdd(Array.from({ length: 300 }, (_, i) => "x" + i), ["new"]).length, 300);
  assert.equal(msgReadAdd(Array.from({ length: 300 }, (_, i) => "x" + i), ["new"])[0], "new");
  assert.deepEqual(msgReadAdd(null, ["q"]), ["q"]);
});
test("unread count: a sender's clock running ahead can't keep a message unread once it's marked read by id", () => {
  const l = [{ id: "fut", from: "gm", ts: 9e15 }];
  assert.equal(msgUnread(l, "me", Date.now()), 1); // time alone isn't enough
  assert.equal(msgUnread(l, "me", Date.now(), msgReadAdd([], l.map(m => m.id))), 0);
});
