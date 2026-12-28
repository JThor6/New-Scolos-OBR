// Dec 28 2026: the clocks window counts as open only while it says it's alive (an F5 closes it without a goodbye)
import { test } from "node:test"; import assert from "node:assert/strict";
test("clocksOpen: the flag plus a fresh heartbeat", async () => {
  const box = {}; globalThis.localStorage = { getItem: k => box[k] ?? null, setItem: (k, v) => { box[k] = String(v); }, removeItem: k => { delete box[k]; }, key: () => null, length: 0 };
  const { clocksOpen } = await import("../shared.js?clk");
  assert.equal(clocksOpen(1e6), false); box["ns.clkPop"] = "1"; assert.equal(clocksOpen(1e6), false);
  box["ns.clkAlive"] = String(1e6 - 2000); assert.equal(clocksOpen(1e6), true); box["ns.clkAlive"] = String(1e6 - 9000); assert.equal(clocksOpen(1e6), false);
});
