import { test } from "node:test";
import assert from "node:assert/strict";
import { cwRedirect } from "../logic/corpse.js";
import { fadeLabelPlan, tokFor } from "../logic/tokens.js";
// Jake, Nov 30: "Corpse Walk won't work for marking damage and then explode". An attack aimed at the corpse's token was
// left out of the defense rolls (the corpse's monster row is Dead), so no Success Delta and no wound ever reached the
// corpse's track. The Revenant inside defends instead, and the wound lands on the corpse's track by the Revenant's name.
const st = { "Dead Jed": { corpse: "Chop Dog 1", box: [false, false, false, true, true, true, false] } };
test("cwRedirect: an attack at a walked corpse is defended by the Revenant inside it", () => {
  assert.deepEqual(cwRedirect(st, ["Chop Dog 1"]), ["Dead Jed"]);
  assert.deepEqual(cwRedirect(st, ["chop dog 1", "Rexx"]), ["Dead Jed", "Rexx"]);
});
test("cwRedirect: nobody inside, or the Revenant picked as well: no change, no doubles", () => {
  assert.deepEqual(cwRedirect({}, ["Chop Dog 1"]), ["Chop Dog 1"]);
  assert.deepEqual(cwRedirect(st, ["Chop Dog 1", "Dead Jed"]), ["Dead Jed"]);
  assert.deepEqual(cwRedirect(st, []), []);
  assert.equal(cwRedirect(st, undefined), undefined);
});
// Jake, Nov 30: "Wraith needs to have Faded above head". The label was only put on by a GM window; the Wraith's own
// window now labels its own token too, and must never touch anyone else's label.
const toks = [{ id: "tM", name: "Morty" }, { id: "tR", name: "Rexx" }];
test("fadeLabelPlan: GM window labels every Faded character's token, once", () => {
  assert.deepEqual(fadeLabelPlan(["Morty the Ninja"], [], toks), { del: [], add: ["tM"] });
  const marks = [{ id: "a", on: "tM", n: 1 }, { id: "b", on: "tM", n: 2 }, { id: "c", on: "tR", n: 3 }];
  assert.deepEqual(fadeLabelPlan(["Morty"], marks, toks), { del: ["b", "c"], add: [] });
});
test("fadeLabelPlan: a player's window only adds or removes the label on its own token", () => {
  const marks = [{ id: "c", on: "tR", n: 3 }]; // Rexx's label (someone else's): left alone
  assert.deepEqual(fadeLabelPlan(["Morty"], marks, toks, "Morty"), { del: [], add: ["tM"] });
  assert.deepEqual(fadeLabelPlan([], [{ id: "a", on: "tM", n: 1 }, ...marks], toks, "Morty"), { del: ["a"], add: [] });
});
test("tokFor: exact name, else the only token sharing the first word", () => {
  assert.equal(tokFor(toks, "Rexx").id, "tR");
  assert.equal(tokFor(toks, "Morty the Ninja").id, "tM");
  assert.equal(tokFor([...toks, { id: "t2", name: "Morty Two" }], "Morty the Ninja"), null);
});
// The real "won't mark damage" bug: the Revenant's own Vitality Track handler was bound to every ".box" on the sheet,
// so it took over the corpse's boxes too (a tap on the corpse's track crashed instead of marking it).
test("the sheet's Vitality Track handler doesn't take over the corpse track's boxes", async () => {
  const { readFileSync } = await import("node:fs");
  const src = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  assert.ok(!/querySelectorAll\("\.box"\)\.forEach\(b => b\.onclick/.test(src), 'bind ".box[data-w]", not every ".box"');
});
