import test from "node:test"; import assert from "node:assert/strict"; import fs from "node:fs";
import { joinStep } from "../logic/sheet.js";
test("no character picked yet: code box, then the list", () => { assert.equal(joinStep({ code: "" }), "code"); assert.equal(joinStep({ code: "x" }), "pick"); assert.equal(joinStep({ code: "x", isGM: true }), "code"); });
test("Google didn't answer: say so and wait for a tap, never ask again by itself", () => assert.equal(joinStep({ code: "x", failed: true }), "failed"));
