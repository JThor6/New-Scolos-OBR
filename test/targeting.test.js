import { test } from "node:test";
import assert from "node:assert/strict";
import { targetList } from "../logic/tokens.js";

const party = ["Vida Suvi", "Null"];
const st = { "Hive Runner 1": "dead", "Vex Okoro": "down" };
const stateOf = (n) => st[n] || "";

test("attack targets: enemies first, the dead left out, the downed flagged", () => {
  const l = targetList(["Null", "Hive Runner 1", "Vex Okoro", "Hive Runner 2"], party, stateOf);
  assert.deepEqual(l.map(x => x.n), ["Vex Okoro", "Hive Runner 2", "Null"]);
  assert.equal(l.find(x => x.n === "Vex Okoro").down, true);
  assert.equal(l.find(x => x.n === "Null").pal, true);
});
test("heal / buff targets: the party first", () => {
  const l = targetList(["Hive Runner 2", "Null", "Vida Suvi"], party, stateOf, true);
  assert.deepEqual(l.map(x => x.n), ["Null", "Vida Suvi", "Hive Runner 2"]);
});
test("no duplicates, blanks skipped", () => {
  assert.deepEqual(targetList(["A", "A", "", " "], [], () => "").map(x => x.n), ["A"]);
});
