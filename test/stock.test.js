// Jake, Dec 16: shop items can run out (Coiled Mercy: one of each). Stock column; blank = unlimited.
import { test } from "node:test"; import assert from "node:assert/strict";
import { readShop, stockLeft, stockSell } from "../logic/gear.js";
const rows = [["Coiled Mercy"], ["Item", "Section", "Price", "Size", "What it does", "Stock"],
  ["Blink Glasses", "Alien Goods", "20000", "S", "Teleport. 1 use.", "1"], ["Medkit", "Supplies", "500", "M", "heals 1 step", "2"], ["Jerky", "Supplies", "200", "S", "Chewy.", ""]];
test("stock read from the sheet; blank is unlimited", () => { const s = readShop(rows);
  assert.equal(s[0].stock, 1); assert.equal(s[1].stock, 2); assert.equal(s[2].stock, null);
  assert.equal(readShop([["Item", "Price"], ["Rope", "200"]])[0].stock, null); });
test("buying counts down to sold out", () => { const [bg, mk, jk] = readShop(rows); let sold = {};
  assert.equal(stockLeft(sold, "Coiled Mercy", bg), 1); sold = stockSell(sold, "Coiled Mercy", bg); assert.equal(stockLeft(sold, "Coiled Mercy", bg), 0);
  sold = stockSell(sold, "Coiled Mercy", mk); assert.equal(stockLeft(sold, "Coiled Mercy", mk), 1);
  assert.equal(stockLeft(sold, "Coiled Mercy", jk), null); assert.equal(stockLeft(sold, "Other Shop", bg), 1); });
test("changing the Stock number restocks", () => { const bg = readShop(rows)[0]; const sold = stockSell({}, "Coiled Mercy", bg);
  assert.equal(stockLeft(sold, "Coiled Mercy", { ...bg, stock: 2 }), 2); });
