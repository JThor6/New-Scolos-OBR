// Found at the pretend table (GM and five players, everything live), Jan 1 2027
import { test } from "node:test"; import assert from "node:assert/strict"; import { readFileSync } from "node:fs";
import * as sh from "../logic/sheet.js";
const src = (f) => readFileSync(new URL("../" + f, import.meta.url), "utf8");
test("a sheet that didn't load is never forgotten; only one that's really gone is", () => {
  for (const e of ["Failed to fetch", "The Sheet Bridge didn't answer", "signal is aborted without reason", "Service invoked too many times", "", undefined]) assert.equal(sh.lostSheet(e), false, e);
  assert.equal(sh.lostSheet("That sheet is not in a New Scolos folder the bridge can use."), true); assert.equal(sh.lostSheet("No item with the given ID could be found."), true);
  assert.doesNotMatch(src("index.html"), /if \(!isGM\) setSheetId\(""\);/);
});
test("only a wrong table code throws the code away", () => { assert.equal(sh.badCode("Wrong table code."), true); for (const e of ["Failed to decode the answer", "status code 500", ""]) assert.equal(sh.badCode(e), false, e);
  assert.doesNotMatch(src("index.html"), /\/code\/i\.test/); });
test("END TURN is never under a roll card or the Success Delta card", async () => { const { turnSpot, rowLayout, cardBottom, CARD, TURN } = await import("../logic/cardspot.js");
  const hit = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
  for (const vw of [1100, 1280, 1366, 1500, 1920, 2560]) for (const left of [0, 560]) { const vh = 800, t = turnSpot(vw, vh, left), T = [t.x - t.w / 2, t.y - TURN.h, t.x + t.w / 2, t.y], { per, x0 } = rowLayout(vw, left);
    for (let slot = 0; slot < 8; slot++) { const x = x0 + (slot % per) * (CARD.w + CARD.gap), b = cardBottom(vh, Math.floor(slot / per), true); assert.ok(!hit(T, [x, b - CARD.h, x + CARD.w, b]), `${vw} ${left} card ${slot}`); }
    if (vw - left - 16 >= CARD.sd + 10) assert.ok(!hit(T, [left + 8, vh - 80 - 302, left + 8 + CARD.sd, vh - 80]), `${vw} ${left} delta`); assert.ok(T[0] >= 0 && T[2] <= vw, `${vw} ${left} on screen`); }
  assert.equal(cardBottom(800, 0, false), 720); });
