// Dec 24: index.html lists every module it needs up front, so the browser fetches them all at once instead of finding
// them one layer at a time. This keeps that list true: add or remove an import and this says what to change.
import test from "node:test"; import assert from "node:assert/strict"; import { readFileSync } from "node:fs"; import { dirname, join } from "node:path";
const root = join(dirname(new URL(import.meta.url).pathname), "..");
test("index.html preloads exactly the modules it uses", () => {
  const need = new Set(), src = (f) => readFileSync(join(root, f), "utf8");
  const go = (f) => { for (const m of src(f).matchAll(/(?:^|\n)\s*(?:import|export)\s[^;]*?from\s*"(\.[^"]+)"/g)) { const [p, q] = m[1].split("?"), n = join(dirname(f), p) + (q ? "?" + q : ""); if (!need.has(n)) { need.add(n); go(n.split("?")[0]); } } };
  go("index.html"); const have = [...src("index.html").matchAll(/<link rel="modulepreload" href="(?!http)([^"]+)"/g)].map(m => m[1]);
  assert.deepEqual([...have].sort(), [...need].sort());
});
