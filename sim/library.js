// Odds for a library of encounters: node sim/library.js <lib.json> [runs] -> writes the odds back in (e.odds)
// Reads every row through the same code as the FIGHT tab (monAttackList), so a tab that prints odds here also loads there.
import { readFileSync, writeFileSync } from "node:fs";
import { run, PARTY, HURT, reseed } from "./deep.js";
import { monAttackList, monDailies, monCatchphrase } from "../logic/combat.js";
import { isMook, isLightMook } from "../logic/wounds.js";
import { num } from "../logic/util.js";
const P = (n, o) => ({ n, pc: 1, adr: 1, arm: 1, m: 0, d: 0, cop: 0, ...o });
export const P47 = () => [P("Zed", { adr: 2, m: 0, d: 4, ks: 1 }), P("Vida", { m: 4, d: 3, arm: 2, sp: 3 }), P("Null", { m: 1, d: 2, arm: 2, hf: 1 })];
// four plain starting characters: bow, two-hander, sword and shield, priest
export const ORB = () => [P("Bow", { m: 2, d: 4, arm: 2 }), P("Greatsword", { m: 1, d: 3, arm: 3, ks: 1 }), P("Sword and shield", { adr: 2, m: 1, d: 1, arm: 3 }), P("Priest", { m: 0, d: 1, pr: 3, inv: 2, com: 1, arm: 2 })];
export function foesOf(rows) {
  const h = rows[0], out = [];
  for (const r of rows.slice(1)) {
    const l = monAttackList(r, h), bad = l.filter(a => num(a.val) == null || num(a.off) == null); if (bad.length) throw new Error(`${r[0]}: can't read ${JSON.stringify(bad)}`);
    const main = l.filter(a => a.targets <= 3).sort((a, b) => (+b.val + +b.off) * Math.min(b.targets, 2) - (+a.val + +a.off) * Math.min(a.targets, 2))[0], area = l.find(a => a.targets > 3);
    const f = { n: r[0], adr: num(r[4]), arm: num(r[10]), m: +main.val, d: +main.off, mook: isMook(r), tg: main.targets > 1 ? Math.min(main.targets, 2) : 0 };
    if (isLightMook(r)) f.light = 1; if (area) f.wave = [+area.val, +area.off, 3]; if (/^yes$/i.test(r[26])) f.hid = 1; if (/Shared mind/i.test(r[11])) f.mind = 1;
    monDailies(r, h); monCatchphrase(r, h); out.push(f); }
  return out;
}
export const rating = (o) => o.tpk >= 15 || o.die >= 30 ? "Deadly" : o.tpk >= 4 || o.down >= 60 ? "Hard" : o.down >= 35 || o.die >= 12 ? "Medium-Hard" : o.down >= 14 ? "Medium" : "Easy";
if (process.argv[1]?.endsWith("library.js")) {
  const file = process.argv[2], lib = JSON.parse(readFileSync(file, "utf8")), runs = +process.argv[3] || 9000, party = { ns: PARTY, p47: P47, orb: ORB };
  for (const [k, l] of Object.entries(lib)) { console.log("\n" + k); for (const e of l) { reseed(11);
    const all = foesOf(e.rows), rowsFor = [["As built", []], ...e.cuts];
    e.odds = rowsFor.map(([t, c]) => { const f = all.filter(x => !c.includes(x.n)), a = run(party[k](), f, { runs, powers: 1 }), h = run(HURT(party[k]()), f, { runs, powers: 1 }); return { t, ...a, r: rating(a), htpk: h.tpk, hdown: h.down }; });
    console.log(e.title.padEnd(26), e.odds.map(o => `${o.r} ${o.tpk}/${o.die}/${o.down} (hurt ${o.htpk})`).join(" | ")); } }
  writeFileSync(file, JSON.stringify(lib));
}
