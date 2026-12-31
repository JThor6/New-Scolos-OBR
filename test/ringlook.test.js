// Jake, Dec 31: Orb Psalm gets jeweled iron rings, New Scolos keeps neon, and flipping the game changes every ring on the map.
import { test } from "node:test"; import assert from "node:assert/strict"; import { existsSync } from "node:fs";
import { PRINTED, RING_GAMES, ringFile, matchRing, ringSync } from "../logic/ringlook.js"; import { ringFriends, ringFoes, redState } from "../logic/hostile.js"; import { ringColor } from "../logic/ironring.js";
const K = "com.newscolos.pogring", T = (id, url = id) => ({ id, name: id, type: "IMAGE", layer: "CHARACTER", image: { url } }), R = (id, on, key, game, o = {}) => ({ id, type: "IMAGE", layer: "ATTACHMENT", attachedTo: on, image: { url: "https://x/obr/" + ringFile(key, game) }, metadata: { [K]: { tag: "ring", key, ...o } } });
const looks = { neon: { game: "scolos", key: "red" }, iron: { game: "orb", key: "gold" }, art: null }, seen = (u) => looks[u];
test("every color has a picture in both looks", () => { for (const g of RING_GAMES) for (const [k] of PRINTED) assert.ok(existsSync(new URL("../" + ringFile(k, g), import.meta.url)), k + g); });
test("a pog printed in the other game's look gets this game's ring in the same color; the rest are left alone", () => {
  const items = [T("neon"), T("iron"), T("art"), T("unread")];
  assert.deepEqual(ringSync(items, "orb", seen), { swap: [], add: [{ id: "neon", key: "red" }], del: [] });
  assert.deepEqual(ringSync(items, "scolos", seen).add, [{ id: "iron", key: "gold" }]);
});
test("flipping back takes it off, and doing it twice changes nothing", () => {
  const items = [T("neon"), R("r", "neon", "red", "orb", { auto: 1 })];
  assert.deepEqual(ringSync(items, "orb", seen), { swap: [], add: [], del: [] }); assert.deepEqual(ringSync(items, "scolos", seen).del, ["r"]);
});
test("a ring somebody picked keeps its color and changes its look; it replaces the automatic one", () => {
  const p = R("p", "neon", "green", "scolos"), items = [T("neon"), p, R("r", "neon", "red", "orb", { auto: 1 })];
  assert.deepEqual(ringSync(items, "orb", seen), { swap: [{ id: "p", key: "green" }], add: [], del: ["r"] });
});
test("two GM windows both added one: one goes", () => { assert.deepEqual(ringSync([T("neon"), R("b", "neon", "red", "orb", { auto: 1 }), R("a", "neon", "red", "orb", { auto: 1 })], "orb", seen).del, ["b"]); });
test("an automatic red or Party ring makes nobody a foe or a friend, and hostiles can still be turned red", () => {
  const items = [T("neon"), R("r", "neon", "red", "orb", { auto: 1 }), T("pal"), R("q", "pal", "party", "orb", { auto: 1 })];
  assert.deepEqual(ringFoes(items), []); assert.deepEqual(ringFriends(items), []); assert.deepEqual(redState(items, [items[0]]).todo, ["neon"]);
});
test("reading the printed ring: the closest one, or none", () => {
  const px = (v, a = 255) => [v, v, v, a, v, v, v, a], refs = [{ game: "scolos", key: "red", px: px(200) }, { game: "orb", key: "red", px: px(100) }];
  assert.deepEqual(matchRing(px(105), refs), { game: "orb", key: "red" }); assert.equal(matchRing(px(150), refs), null); assert.equal(matchRing(px(100, 0), refs), null);
});
test("the iron ring runs through the same three colors", () => { const st = { a: "#ff0000", b: "#00ff00", c: "#0000ff" }; assert.deepEqual(ringColor(st, -Math.PI / 2), [255, 0, 0]); assert.ok(ringColor(st, -Math.PI / 2 + 2 * Math.PI * .33)[1] > 250); });
