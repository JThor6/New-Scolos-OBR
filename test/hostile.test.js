import { test } from "node:test"; import assert from "node:assert/strict"; import { isCard, hostileToks, redState, ringFriends, ringFoes, friendsOf } from "../logic/hostile.js"; import { fightOnly } from "../logic/fightonly.js";
const T = (id, name, o = {}) => ({ id, name, type: "IMAGE", layer: "CHARACTER", ...o }), R = "com.newscolos.pogring";
const ring = (on, key, x = {}) => ({ id: "r" + on, type: "IMAGE", layer: "ATTACHMENT", attachedTo: on, name: "Ring", metadata: { [R]: { tag: "ring", key, ...x } } });
const cards = ["Captain Oza Venn", "Ninefold", "Mercenary 1", "Mercenary 2", "Elias Rook"];
const map = [T("a", "Captain Oza Venn"), T("b", "Ninefold"), T("c", "Casino Regular"), T("d", "Elias Rook Casino Staff"), T("e", "Mercenary 1"), T("f", "Raxx"), T("g", "Doug")];
test("a token is an encounter monster by its name; a longer name is somebody else", () => {
  assert.ok(isCard("ninefold ", "Ninefold")); assert.ok(isCard("Mercenary", "Mercenary 1")); assert.ok(isCard("Runner 21", "Runner")); assert.ok(!isCard("Elias Rook Casino Staff", "Elias Rook")); assert.ok(!isCard("Mercenary 10", "Mercenary 1")); });
test("hostiles: the selected encounter's tokens, never bystanders", () => { assert.deepEqual(hostileToks(map, cards).map(t => t.id), ["a", "b", "e"]); });
test("friends: listed in the selected encounter always means hostile, whatever the ring or sheet", () => {
  assert.deepEqual(friendsOf({ sheets: ["Raxx Veldt", "Ninefold"], npcs: ["Ninefold"], pals: ["Doug", "Captain Oza Venn"], reds: [], cards }), ["Raxx Veldt", "Doug"]); });
test("friends: a red NPC is hostile, a player who likes red is still a friend", () => {
  assert.deepEqual(friendsOf({ sheets: ["Raxx Veldt", "Captain Thruun"], npcs: ["Captain Thruun"], pals: [], reds: ["Raxx", "Captain Thruun"], cards }), ["Raxx Veldt"]); });
test("a red ring by hand is hostile; the button's own red (maybe from the last encounter) isn't a mark by itself", () => {
  assert.deepEqual(ringFoes([...map, ring("c", "red"), ring("a", "red", { hr: 1 })]), ["Casino Regular"]); });
test("the Party ring marks a friend (Doug, or a monster who changed sides)", () => {
  const items = [...map, ring("g", "party"), ring("b", "party"), ring("a", "gold")]; assert.deepEqual(ringFriends(items), ["Doug", "Ninefold"]); });
test("the button: some to turn red, then all red, then back", () => {
  const h = hostileToks(map, cards); assert.deepEqual(redState([...map, ring("a", "gold")], h).todo, ["a", "b", "e"]);
  const all = [...map, ring("a", "red", { hr: 1, was: "gold" }), ring("b", "red", { hr: 1, was: "" }), ring("e", "red")]; const s = redState(all, h);
  assert.deepEqual(s.todo, []); assert.equal(s.on, true); assert.deepEqual(s.mine, ["ra", "rb"]); });
test("no hostiles on the map: the button isn't on", () => { assert.equal(redState(map, []).on, false); });
test("another encounter picked: the last one's button rings are stale, the new one's are to do", () => {
  const items = [...map, ring("a", "red", { hr: 1 }), ring("b", "red", { hr: 1 })], s = redState(items, hostileToks(items, ["Mercenary 1", "Ninefold"])); assert.deepEqual([s.todo, s.stale, s.on], [["e"], ["ra"], false]); });
const names = map.map(t => t.name), foes = cards;
test("Fight only: the selected encounter, red rings, the party and friendly NPCs; no bystanders", () => {
  assert.deepEqual(fightOnly(names, { on: true, foes, reds: [], party: ["Raxx Veldt", "Doug"] }), ["Captain Oza Venn", "Ninefold", "Mercenary 1", "Raxx", "Doug"]);
  assert.ok(fightOnly(names, { on: true, foes, reds: ["Casino Regular"], party: [] }).includes("Casino Regular")); });
test("Fight only: another encounter's monsters aren't in it", () => { assert.deepEqual(fightOnly(names, { on: true, foes: ["Mercenary 1"], party: ["Doug"] }), ["Mercenary 1", "Doug"]); });
test("off, or no enemies at all: nothing is limited", () => { assert.deepEqual(fightOnly(names, { on: false, foes, party: [] }), names); assert.deepEqual(fightOnly(names, { on: true, foes: [], party: ["Doug"] }), names); });
