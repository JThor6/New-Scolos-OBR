import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
// The Sheet Bridge is pasted into Apps Script by hand: a syntax error there breaks every sheet read (Nov 29 bug)
test("SheetBridge.gs parses", () => {
  const src = readFileSync(new URL("../sheet-bridge/SheetBridge.gs", import.meta.url), "utf8");
  assert.doesNotThrow(() => new Function(src));
});
