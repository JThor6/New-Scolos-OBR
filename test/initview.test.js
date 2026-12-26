import { test } from "node:test"; import assert from "node:assert/strict";
import { barView, barQueue, artOf, initials } from "../logic/initview.js";
const L = [{ id: "a", name: "Null", total: 6, pc: true }, { id: "m:Hive", name: "Hive Runner ×3", total: 4, pc: false, mem: ["Hive Runner 1", "Hive Runner 2", "Hive Runner 3"] }, { id: "b", name: "Vida", total: 0, pc: true }, { id: "c", name: "Bot", total: -1, pc: false }];
test("bar: who went, who's up, who's next, which side", () => {
  const { rows, wrap } = barView(L, { cur: "m:Hive", sub: 1, gm: true });
  assert.deepEqual(rows.map(r => r.state), ["done", "now", "next", ""]); assert.deepEqual(rows.map(r => r.side), ["party", "foe", "party", "foe"]);
  assert.deepEqual(rows.map(r => r.total), ["+6", "+4", "0", "-1"]); assert.equal(rows[1].part, "2 of 3"); assert.equal(wrap, null);
});
test("bar: players don't see which group member is up; their own turn says so", () => {
  assert.equal(barView(L, { cur: "m:Hive", sub: 1 }).rows[1].part, "");
  assert.equal(barView(L, { cur: "a", me: "a" }).rows[0].tag, "YOUR TURN"); assert.equal(barView(L, { cur: "m:Hive", me: "b" }).rows[2].tag, "YOU'RE NEXT");
});
test("bar: the last one's turn shows who starts the next round after a round marker", () => {
  const v = barView(L, { cur: "c", me: "a" }); assert.deepEqual([v.wrap.id, v.wrap.tag, v.wrap.state], ["a", "YOU'RE NEXT", "next"]); assert.equal(v.rows[0].state, "done");
  assert.equal(barView([L[0]], { cur: "a" }).wrap, null); assert.equal(barView([], {}).rows.length, 0); assert.deepEqual(barView(L, {}).rows.map(r => r.state), ["", "", "", ""]);
});
const Q = (o) => barQueue(L, o).map(x => x.mark ? `R${x.mark}` : (x.state === "done" ? "<" : x.state === "now" ? "*" : "") + x.name.split(" ")[0]);
test("queue: one behind, then now, then everyone ahead into the next round", () => {
  assert.deepEqual(Q({ cur: "b", round: 2 }), ["<Hive", "*Vida", "Bot", "R3", "Null", "Hive"]);
  assert.deepEqual(Q({ cur: "c", round: 1 }), ["<Bot".replace("Bot", "Vida"), "*Bot", "R2", "Null", "Hive", "Vida"]); // last in the order: still a full road ahead
  assert.deepEqual(Q({ cur: "a", round: 1 }), ["*Null", "Hive", "Vida", "Bot", "R2", "Null"]); // the very first turn: nobody behind
  assert.deepEqual(Q({ cur: "a", round: 3 })[0], "<Bot"); assert.deepEqual(Q({ cur: "" }), ["Null", "Hive", "Vida", "Bot"]); assert.deepEqual(barQueue([], {}), []);
  assert.equal(barQueue([L[0]], { cur: "a" }).length, 1); });
test("queue: never more than one behind, whoever's turn it is; keys are unique and follow a spot when the turn moves", () => {
  for (const round of [1, 2]) for (const e of L) { const q = barQueue(L, { cur: e.id, round }); assert.ok(q.filter(x => x.state === "done").length <= 1); assert.equal(q.filter(x => x.state === "next").length, 1); assert.equal(new Set(q.map(x => x.key)).size, q.length); }
  const now = barQueue(L, { cur: "c", round: 1 }), then = barQueue(L, { cur: "a", round: 2 });
  assert.equal(now.find(x => x.state === "next").key, then.find(x => x.state === "now").key); assert.equal(now.find(x => x.state === "now").key, then.find(x => x.state === "done").key); });
test("queue: only a player's own turn gets words", () => {
  assert.equal(barQueue(L, { cur: "a", me: "a" })[0].tag, "YOUR TURN"); assert.equal(barQueue(L, { cur: "c", me: "a" }).find(x => x.id === "a").tag, "YOU'RE NEXT"); assert.ok(barQueue(L, { cur: "a" }).every(x => !x.tag));
  assert.equal(barQueue(L, { cur: "m:Hive", sub: 1, gm: true })[1].part, "2 of 3"); assert.equal(barQueue(L, { cur: "m:Hive", sub: 1 })[1].part, ""); });
test("pictures come from the map; a player never gets a hidden token's", () => {
  const T = (name, visible = true) => ({ type: "IMAGE", layer: "CHARACTER", name, visible, image: { url: "https://x/" + name.replace(/ /g, "") } });
  assert.equal(artOf([T("Null")], L[0]), "https://x/Null"); assert.equal(artOf([], L[0]), "");
  const h = [T("Hive Runner 1", false), T("Hive Runner 2"), T("Hive Runner 3")];
  assert.equal(artOf(h, L[1]), "https://x/HiveRunner2"); assert.equal(artOf(h, L[1], { gm: true, sub: 2 }), "https://x/HiveRunner3");
  assert.equal(initials("Raxx Veldt"), "RV"); assert.equal(initials("Hive Runner ×3"), "HR"); assert.equal(initials("J?"), "J"); });
