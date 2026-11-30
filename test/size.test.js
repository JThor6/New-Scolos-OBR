import { test } from "node:test";
import assert from "node:assert/strict";
import { monSizeFt, monStartHidden } from "../logic/tokens.js";
// Jake, Nov 29: Large monsters go down 10 ft x 10 ft, Gigantic 15 x 15, or any size typed in; some start hidden
const H = ["Name", "Group", "Size", "Start Hidden"];
test("monSizeFt: Size column by word or feet, 5 ft if blank or unknown", () => {
  assert.equal(monSizeFt(["Grub", "", "", ""], H), 5);
  assert.equal(monSizeFt(["Ogre", "", "Large", ""], H), 10);
  assert.equal(monSizeFt(["Wyrm", "", "Gigantic", ""], H), 15);
  assert.equal(monSizeFt(["Titan", "", "20 ft", ""], H), 20);
  assert.equal(monSizeFt(["Odd", "", "medium", ""], H), 5);
  assert.equal(monSizeFt(["Ogre", "", "Large"], ["Name", "Group"]), 5); // no Size column
});
test("monStartHidden: yes / x / true", () => {
  assert.equal(monStartHidden(["A", "", "", "Yes"], H), true);
  assert.equal(monStartHidden(["A", "", "", "x"], H), true);
  assert.equal(monStartHidden(["A", "", "", "TRUE"], H), true);
  assert.equal(monStartHidden(["A", "", "", ""], H), false);
  assert.equal(monStartHidden(["A", "", "", "FALSE"], H), false);
});
test("monMachine: the Machine column (yes / x / true): no Corpse Walk into it", async () => {
  const { monMachine } = await import("../logic/tokens.js");
  const H2 = ["Name", "Machine"];
  assert.equal(monMachine(["Grinder Unit 7", "Yes"], H2), true);
  assert.equal(monMachine(["Chop Dog 1", ""], H2), false);
  assert.equal(monMachine(["Chop Dog 1", "x"], ["Name"]), false); // no column
});
test("monBlind: a Blind / Other senses column", async () => {
  const { monBlind } = await import("../logic/tokens.js");
  assert.equal(monBlind(["Cave Worm", "Yes"], ["Name", "Blind"]), true);
  assert.equal(monBlind(["Cave Worm", "x"], ["Name", "Blind / Other senses"]), true);
  assert.equal(monBlind(["Chop Dog 1", ""], ["Name", "Blind"]), false);
  assert.equal(monBlind(["Chop Dog 1", "Yes"], ["Name"]), false);
});
