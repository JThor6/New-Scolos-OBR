import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, writeFileSync, mkdtempSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
// Every page's module script must parse, or that page won't load in Owlbear at all (Nov 29: a name clash got pushed)
test("every page's script parses", () => {
  const dir = mkdtempSync(join(tmpdir(), "ns-pages-")), root = new URL("..", import.meta.url);
  for (const f of readdirSync(root).filter(f => f.endsWith(".html"))) {
    const src = readFileSync(new URL(f, root), "utf8"), parts = [...src.matchAll(/<script type="module"[^>]*>([\s\S]*?)<\/script>/g)];
    parts.forEach((m, i) => { const p = join(dir, `${f}.${i}.mjs`); writeFileSync(p, m[1]);
      assert.doesNotThrow(() => execFileSync(process.execPath, ["--check", p], { stdio: "pipe" }), `${f} script ${i} doesn't parse`); });
  }
});
