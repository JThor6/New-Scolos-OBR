// Jake, Dec 22 2026: the Gilt Grid. One pane lists a place's shops, a second pane opens for the shop you tap.
import { test } from "node:test"; import assert from "node:assert/strict";
import { DISTRICT_TAB, readDistrict, districtShops, placeName, atOf, AT_MD, whosWhere, paneSpots } from "../logic/district.js";
import { readShop } from "../logic/gear.js";
const rows = [["The Gilt Grid"], ["The casino strip on Xer."], [], ["Shop", "Where it is", "Inside", "Behind the counter", "GM: a little scene"],
  ["The Bite Zoo", "Under the slides", "It roars", "Marguerite", "SECRET"], ["the polite gun", "Black tower", "", ""], ["Gone Shop", "x", "", ""], [""]];
const list = [{ sid: "g", tab: "Always Noon Mart", file: "Gilt Grid Shops" }, { sid: "g", tab: "The Bite Zoo", file: "Gilt Grid Shops" }, { sid: "g", tab: "The Polite Gun", file: "Gilt Grid Shops" }, { sid: "s", tab: "Other" }];
test("reads the _District tab; GM columns never come through", () => { const d = readDistrict(rows);
  assert.equal(d.title, "The Gilt Grid"); assert.equal(d.intro, "The casino strip on Xer."); assert.equal(d.shops.length, 3);
  assert.deepEqual(d.shops[0], { tab: "The Bite Zoo", where: "Under the slides", inside: "It roars", keeper: "Marguerite" });
  assert.ok(!JSON.stringify(d).includes("SECRET")); });
test("no _District tab (or a normal shop tab) is not a place, and the _District tab is not a shop", () => {
  assert.equal(readDistrict([["Item", "Price"], ["Rope", "2"]]), null); assert.equal(readDistrict(null), null);
  assert.deepEqual(readShop(rows), []); assert.match(DISTRICT_TAB, /^_/); });
test("shops keep the described order, new tabs come last, missing tabs drop out", () => {
  assert.deepEqual(districtShops(list, "g", readDistrict(rows)).map(s => s.tab), ["The Bite Zoo", "The Polite Gun", "Always Noon Mart"]);
  assert.deepEqual(districtShops(list, "g", null).map(s => s.tab), ["Always Noon Mart", "The Bite Zoo", "The Polite Gun"]);
  assert.equal(districtShops([], "g", readDistrict(rows)).length, 3); }); // the list didn't load: the descriptions still work
test("place name from the sheet's name", () => { assert.equal(placeName("Gilt Grid Shops"), "Gilt Grid"); assert.equal(placeName("Hireling Central"), "Hireling Central"); assert.equal(placeName(""), "The shops"); });
test("who's where: by shop, one place only, nobody twice", () => {
  const at = (sid, tab, who) => atOf({ [AT_MD]: { sid, tab, who } });
  const w = whosWhere([at("g", "The Bite Zoo", "Raxx Veldt"), at("g", "The Bite Zoo", "Mort"), at("g", "", "Dead Jed"), at("s", "Other", "J?"), at("g", "The Polite Gun", "raxx veldt"), null], "g");
  assert.deepEqual(w, { "The Bite Zoo": ["Raxx Veldt", "Mort"], "": ["Dead Jed"] });
  assert.equal(atOf({}), null); assert.equal(atOf({ [AT_MD]: null }), null); });
test("panes: side by side when there's room, never off the screen", () => {
  assert.deepEqual(paneSpots(1920, 424), { place: { left: 424, width: 330 }, shop: { left: 762, width: 400 } });
  for (const vw of [1920, 1366, 1024, 800, 380]) { const p = paneSpots(vw, 424); for (const x of [p.place, p.shop]) assert.ok(x.left >= 8 && x.left + x.width <= vw - 8 + 0.1, vw + " " + JSON.stringify(p)); } });
