import { test } from "node:test";
import assert from "node:assert/strict";
import { storedActs, fadedWho } from "../logic/combat.js";

// Jake, Dec 1: "Faded still blinks". Testing alone, the GM starts Morty's Hit and Fade in a window showing Morty's sheet
// (test mode). The GM's other windows (panel, GM screen) never saw it, took the label off, and that window put it back.
// Every window in one browser shares storage, so they all read every stored power now and agree.
test("storedActs: every power stored in this browser for this campaign", () => {
  const ls = [
    ["ns.active.s1@47th Precinct", JSON.stringify({ n: "hit and fade", who: "Morty the Ninja Wraith" })],
    ["ns.active.s2@47th Precinct", ""],
    ["ns.active.s3@New Scolos Origins", JSON.stringify({ n: "hit and fade", who: "Mort" })],
    ["ns.active.s4@47th Precinct", "{bad json"],
    ["ns.active.s5@47th Precinct", JSON.stringify({ n: "hit and fade" })], // no owner: skipped
    ["ns.sheetId@47th Precinct", "s1"],
  ];
  assert.deepEqual(storedActs(ls, "47th Precinct"), [{ name: "Morty the Ninja Wraith", n: "hit and fade" }]);
  assert.deepEqual(storedActs([["ns.active.s9", JSON.stringify({ n: "x", who: "Raxx" })]], ""), [{ name: "Raxx", n: "x" }]);
});
test("a GM window not showing Morty still counts him as Faded", () => {
  const ls = [["ns.active.s1@P", JSON.stringify({ n: "hit and fade", who: "Morty the Ninja Wraith" })]];
  assert.deepEqual(fadedWho(storedActs(ls, "P"), null, null, "Raxx"), ["Morty the Ninja Wraith"]);
});
test("storedActs: a fight-long power left over from an old fight doesn't count", () => {
  const ls = [["ns.active.s1", JSON.stringify({ n: "hit and fade", who: "Mort", sid: "old" })], ["ns.active.s2", JSON.stringify({ n: "hit and fade", who: "Raxx", sid: "now" })]];
  assert.deepEqual(storedActs(ls, "", (a) => a.sid === "now").map(x => x.name), ["Raxx"]);
});
import { leaseTake } from "../logic/combat.js";
// Jake, Dec 1: "Faded STILL flashing": several GM windows each put the label on and took it off. One window holds the job.
test("leaseTake: one window holds it; another takes over only when it lapses", () => {
  assert.deepEqual(leaseTake(null, "A", 1000), { own: true, val: { w: "A", t: 1000 } });
  assert.equal(leaseTake({ w: "A", t: 1000 }, "B", 3000).own, false);
  assert.equal(leaseTake({ w: "A", t: 1000 }, "A", 3000).own, true);
  assert.equal(leaseTake({ w: "A", t: 1000 }, "B", 7000).own, true);
});
