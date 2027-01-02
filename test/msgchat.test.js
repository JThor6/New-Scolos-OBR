// Messages like texting (Jake, Jan 1 2027)
import { test } from "node:test"; import assert from "node:assert/strict";
import { chatTabs, chatThread, chatStart, chatPick, chatKey, chatEnter } from "../logic/msgchat.js";
const P = [{ id: "p1", name: "Panda" }, { id: "p2", name: "Tony" }];
const L = [{ id: "d", from: "p9", fromName: "Null · Justin", to: "gm" }, { id: "c", from: "gm", to: "p1", toName: "Panda" }, { id: "b", from: "p1", fromName: "Vida · Panda", to: "gm" }, { id: "a", from: "gm", to: "all" }];
const ids = (l) => l.map(m => m.id).join("");
test("names: everyone, who's here, then who wrote but left", () => assert.deepEqual(chatTabs(L, P).map(t => t.name + (t.away ? "*" : "")), ["Everyone", "Panda", "Tony", "Justin*"]));
test("a conversation holds both sides, oldest first, and nobody else's", () => { assert.equal(ids(chatThread(L, ["p1"], true)), "bc"); assert.equal(ids(chatThread(L, ["all"], true)), "a"); assert.equal(ids(chatThread(L, ["p2"], true)), ""); assert.equal(ids(chatThread(L, ["all"], false)), "abcd"); });
test("a player back under a new id: one name, old messages still there", () => { const t = chatTabs(L, [...P, { id: "new", name: "Justin" }]); assert.equal(t.length, 4); assert.equal(ids(chatThread(L, ["new"], true, t)), "d"); });
test("opens on the newest unread private message", () => { assert.deepEqual(chatStart(L, new Set(["b", "d"]), ["all"]), ["p9"]); assert.deepEqual(chatStart(L, new Set(["a"]), ["p1"]), ["p1"]); });
test("picking names: one at a time, or several", () => { assert.deepEqual([...chatPick(new Set(["p1"]), "p2", false)], ["p2"]); assert.deepEqual([...chatPick(new Set(["p1"]), "p2", true)], ["p1", "p2"]); assert.deepEqual([...chatPick(new Set(["p1"]), "p1", true)], ["p1"]); assert.deepEqual([...chatPick(new Set(["p1", "p2"]), "all", true)], ["all"]); });
test("each conversation has its own draft", () => { assert.equal(chatKey(new Set(["p2", "p1"])), chatKey(new Set(["p1", "p2"]))); assert.notEqual(chatKey(new Set(["p1"])), chatKey(new Set(["all"]))); });
test("Enter sends a private message; to everyone it's a new line", () => { const e = (o) => ({ key: "Enter", ...o }); assert.ok(chatEnter(e(), false)); assert.ok(!chatEnter(e({ shiftKey: true }), false)); assert.ok(!chatEnter(e(), true)); assert.ok(chatEnter(e({ ctrlKey: true }), true)); });
test("the panel and the pop-out draw the same Messages screen (the pop-out was forgotten once)", async () => { const { readFileSync } = await import("node:fs"), src = (f) => readFileSync(new URL("../" + f, import.meta.url), "utf8");
  for (const f of ["index.html", "popout.html"]) { assert.match(src(f), /msgPane\(\{/, f); assert.doesNotMatch(src(f), /id="(?:cx|msgTx)"/, f); } });
