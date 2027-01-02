// Bug hunt, Jan 1 2027
import { test } from "node:test"; import assert from "node:assert/strict"; import { readFileSync } from "node:fs";
import { foAdd } from "../logic/fightonly.js"; import { glowPicks } from "../logic/glow.js"; import { msgReadMs } from "../logic/msgsize.js";
import { campGame, roomCamp, flipCamp, gamePatch, sheetKey, rightType, GAMECAMPS } from "../logic/gamecamp.js";
const C = "com.newscolos.campaign", G = "com.newscolos/game", O = "New Scolos Origins", H = "Crooked House";
test("the room's campaign always belongs to the room's game (Jake: Orb Psalm opened on a New Scolos character)", () => {
  assert.equal(roomCamp({ [C]: O }, "orb"), H);
  assert.equal(roomCamp({ [C]: "" }, "orb"), H);
  assert.equal(roomCamp({ [C]: "Knellbridge" }, "orb"), H); // the folder was renamed Dec 31
  assert.equal(roomCamp({ [C]: H }, "scolos"), O);
  assert.equal(roomCamp({ [C]: H, [GAMECAMPS]: { scolos: "47th Precinct" } }, "scolos"), "47th Precinct");
  for (const [c, g] of [[O, "scolos"], ["", "scolos"], [H, "orb"], ["The Danger Room", "orb"], ["The Danger Room", "scolos"], ["Brand New", "orb"]]) assert.equal(roomCamp({ [C]: c }, g), c);
});
test("flipping the game brings its campaign along, and back again", () => {
  const a = flipCamp({ [C]: "47th Precinct" }, "scolos", "orb"); assert.equal(a[C], H); assert.equal(a[GAMECAMPS].scolos, "47th Precinct");
  const b = flipCamp(a, "orb", "scolos"); assert.equal(b[C], "47th Precinct"); assert.equal(b[GAMECAMPS].orb, H);
  assert.equal(flipCamp({ [C]: "The Danger Room" }, "scolos", "orb")[C], "The Danger Room"); // the test room stays put
});
test("picking a campaign from the other game flips the game", () => {
  assert.equal(gamePatch(H, "scolos"), "orb"); assert.equal(gamePatch(O, "orb"), "scolos"); assert.equal(gamePatch("The Danger Room", "orb"), ""); assert.equal(gamePatch(H, "orb"), "");
  assert.equal(campGame("Brand New"), "");
});
test("the Danger Room remembers a character for each game, and types tell them apart", () => {
  assert.notEqual(sheetKey("k", "The Danger Room", "orb"), sheetKey("k", "The Danger Room", "scolos")); assert.equal(sheetKey("k", O, "orb"), "k");
  assert.equal(rightType("Wraith", "orb"), false); assert.equal(rightType("Mage", "orb"), true); assert.equal(rightType("Pit Fighter", "scolos"), false); assert.equal(rightType("", "orb"), true);
});
test("Targets: Anyone really switches off (an undefined value is dropped by Owlbear, null deletes)", () => {
  const s = readFileSync(new URL("../index.html", import.meta.url), "utf8"); assert.doesNotMatch(s, /setMetadata\(\{[^}]*\}? *: undefined/);
  assert.match(s, /\[FIGHTONLY\]: on \? .* : null \}/);
});
test("friendly names: a full list isn't sent again and again", () => { assert.equal(foAdd(Array.from({ length: 60 }, (_, i) => "n" + i), ["new"]), null); });
test("the lit pog stays lit while pogs move", () => {
  const t = (id, x) => ({ id, name: "Staff", position: { x, y: 0 } }), T = [{ id: "me", name: "Mort", position: { x: 0, y: 0 } }, t("a", 10), t("b", 5)];
  assert.equal(glowPicks(T, ["Staff"], { me: "Mort", lit: ["a"] })[0].id, "a"); assert.equal(glowPicks(T, ["Staff"], { me: "Mort", lit: ["a"], sel: ["b"] })[0].id, "b");
});
test("a fading message stays long enough to read", () => { assert.equal(msgReadMs(12000, 40), 12000); assert.ok(msgReadMs(12000, 600) > 30000); assert.ok(msgReadMs(12000, 5000) <= 60000); assert.equal(msgReadMs(0, 900), 0); });
test("two rooms open in one browser: every page reads its own tab's game first, and another tab's change is ignored", async () => {
  const { readdirSync } = await import("node:fs"), root = new URL("../", import.meta.url);
  for (const f of readdirSync(root).filter(f => /\.(html|js)$/.test(f))) for (const m of readFileSync(new URL(f, root), "utf8").matchAll(/(.{0,42})localStorage\.getItem\((?:"ns\.game"|LOCAL)\)/g)) assert.match(m[1], /sessionStorage\.getItem\((?:"ns\.game"|LOCAL)\) ?\?\? ?$/, f);
  assert.match(readFileSync(new URL("theme.js", root), "utf8"), /e\.key === LOCAL && \(e\.storageArea === sessionStorage/);
});
