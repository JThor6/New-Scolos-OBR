// Deep fight simulator (Jake, Dec 24 2026): like run.js, but BOTH sides use their powers. node sim/deep.js [runs]
// Party = the Origins characters as their sheets stood Dec 24. Encounters = the Arc 2 Finale sheet.
// Played: Kill Shot, Attack Twice, Exploding Hit (1 extra target), Hit and Fade, Corpse Walk (no action, +2 first hit, death
// burst on 1), Bullet Stop, Commune's free Smite, Smite, Healing; harpoons at 2 targets, the fall, Double Grab, Shield Line,
// the bracelet, the clones' shared mind, Kill Shot / Smite / Heal / reroll / Bullet Stop / Shockwave / Plasma Blast, Stampede,
// hidden panthers, snakes hanging on. Not played: movement, cover, range, talking, grapples costing a turn, items, grenades.
import { seeded, rate } from "../logic/sim.js";
import { woundFor } from "../shared.js";
import { BOX_START } from "../logic/wounds.js";
let rng = seeded(7); const d4 = () => { let s = 0; for (let i = 0; i < 4; i++) s += Math.floor(rng() * 3) - 1; return s; };
const P = (n, o) => ({ n, pc: 1, adr: 1, arm: 1, m: 4, d: 4, cop: 2, ...o });
export const PARTY = () => [
  P("Raxx", { arm: 2, cw: 1 }), P("Mort", { adr: 2, arm: 2, m: 5, d: 2, hf: 1 }), P("J?", { m: 1, pr: 6, inv: 5, com: 1 }),
  P("Dead Jed", { arm: 3, ks: 1, two: 1 }), P("Bellum", { adr: 2, ks: 1 }), P("Low T", { m: 3, bs: 1, ex: 1 })];
const F = (n, k, adr, arm, m, d, o = {}) => ({ n, adr, arm, m, d, mook: k === "m", ...o });
const N = (c, f) => Array.from({ length: c }, (_, i) => f(i + 1));
const T = (i) => F("Trooper" + i, "m", 1, 1, 0, 4, { line: 1 }), S = (i) => F("Security" + i, "m", 1, 0, 1, 3);
const thr = F("Thruun", "b", 3, 2, 5, 3, { grab: 1 }), cm = (i) => F("CeilingMan" + i, "e", 3, 2, 4, 4, { tg: 2, fall: 1 });
const hun = F("Hunter", "b", 2, 3, 4, 4, { brace: 1 }), lis = F("Listener", "b", 1, 0, 3, 4), rk = (i) => F("Rook" + i, "e", 2, 2, 3, 4, { mind: 1 });
const oza = F("Oza", "b", 3, 2, 3, 4, { ks: 1 }), sab = F("Sable", "e", 2, 1, 1, 4), cask = F("Cask", "e", 0, 2, 1, 3, { fsm: 1, inv: 3 }), nin = F("Ninefold", "e", 1, 1, 1, 4, { re: 2 }),
  gre = F("Grell", "e", 1, 2, 2, 5, { bs: 1, wave: [1, 4, 3] }), ash = F("Ash", "e", 1, 0, 2, 4, { wave: [0, 2, 3] });
const mar = F("Marigold", "b", 0, 2, 3, 5, { wave: [2, 3, 3] }), pan = (i) => F("Panther" + i, "e", 2, 0, 3, 3, { hid: 1 }), sn = (i) => F("Snake" + i, "m", 2, 0, 2, 1, { hang: 1 });
const jix = F("Jix", "e", 2, 1, 3, 2, { flee: 1 }), pk = (i) => F("Punk" + i, "m", 1, 0, 2, 2), ch = (i) => F("Chimp" + i, "m", 3, 1, 2, 1);
export const ENC = {
  "Thruun + 2 Ceiling Men": [thr, cm(1), cm(2)], "  cut Ceiling Man 2": [thr, cm(1)], "  Thruun alone": [thr],
  "Cofur: Hunter, Listener, 6 troopers": [hun, lis, ...N(6, T)], "  cut Troopers 5-6": [hun, lis, ...N(4, T)], "  cut Troopers 3-6": [hun, lis, ...N(2, T)], "  and the Listener": [hun, ...N(2, T)],
  "Ix: 2 clones, 4 security": [rk(1), rk(2), ...N(4, S)], "  cut Security 3-4": [rk(1), rk(2), ...N(2, S)], "  cut all security": [rk(1), rk(2)],
  "Rival crew, all six": [oza, sab, cask, nin, gre, ash], "  cut Ash": [oza, sab, cask, nin, gre], "  cut Ash and Sable": [oza, cask, nin, gre], "  Ninefold walks away": [oza, sab, cask, gre, ash],
  "Bite Zoo: Marigold, 2 panthers, 4 snakes": [mar, pan(1), pan(2), ...N(4, sn)], "  cut Snakes 3-4": [mar, pan(1), pan(2), ...N(2, sn)],
  "Mugging: Jix, 4 punks, 3 chimps": [jix, ...N(4, pk), ...N(3, ch)],
};
const isOut = (f) => f.t[6] || (!f.mook && !f.body && f.t[5]) || f.gone, pen = (f) => !f.mook && !f.body && (f.t[4] || f.t[5]) ? -1 : 0;
const open = (f) => { let n = 0; for (let i = 0; i < (f.mook ? 7 : 6); i++) if (!f.t[i]) n++; return n; };
export function fight(party, foes, o) {
  const mk = (f, side) => ({ ...f, side, adr: f.pc && f.arm > 0 ? Math.max(1, f.adr) : f.adr, /* armor floor on defense */ t: f.t ? [...f.t] : f.mook ? [0, 0, 0, 1, 1, 1, 0] : [0, 0, 0, 0, 0, 0, 0], ini: d4() + f.adr + rng() / 2 + f.adr / 100 });
  const all = [...party.map(f => mk(f, 0)), ...foes.map(f => mk(f, 1))].sort((a, b) => b.ini - a.ini), pw = o.powers;
  const L = (s) => all.filter(f => f.side === s && !isOut(f));
  if (pw) for (const f of all) if (f.bs) { f.arm += 2; f.bs = 0; }
  const mark = (x, w) => { if (x.light) { x.t[6] = 1; return; } if (w <= 0) return; let i = BOX_START[w]; while (i < 7 && x.t[i]) i++; if (i < 7) x.t[i] = 1;
    if (x.body && x.t[6]) { x.body = 0; x.t = x.save; x.arm = x.a0; const e = L(1 - x.side)[0]; if (e) mark(e, woundFor(3 + d4() - e.arm)); }
    if (x.fade && x.t[4]) x.fade = 0; if (x.flee && x.t[3]) x.gone = 1; };
  const hit = (a, x, m, d, k) => { // one attack; returns the damage (null = missed)
    const one = () => { const A = k ? 4 : d4(), D = d4(); let am = m + pen(a) + (pw && a.fade ? 1 : 0) - (a.hung || 0), dm = x.adr + pen(x) - (x.hung || 0);
      if (pw && x.fade) am -= 2; if (pw && x.line && all.some(y => y !== x && y.line && !isOut(y))) dm++; if (pw && a.line && x.brace2) am++;
      if (pw && a.mind && a.ang) { am++; a.ang = 0; }
      const c = (A === 4 && D === 4) || (A === -4 && D === -4), nh = !c && (A === 4 || D === -4), nm = !c && A === -4, dl = c ? am - dm : A + am - D - dm;
      return nh || (!nm && dl >= 0) ? Math.max(nh ? 1 : 0, dl + d - x.arm) : null; };
    let r = one();
    if (pw && r == null && a.side) { const s = all.find(y => y.re && y.side === a.side && !isOut(y)); if (s && !k) { s.re--; r = one(); } }
    if (r != null) { mark(x, woundFor(r)); if (pw && x.mind) for (const y of all) if (y.mind && y !== x) y.ang = 1; }
    return r; };
  const pick = (a, l) => a.side || o.tac === 2 ? l[Math.floor(rng() * l.length)] : o.tac === 1 ? l.reduce((b, x) => x.m + x.d > b.m + b.d ? x : b) : l.reduce((b, x) => open(x) < open(b) ? x : b);
  let rd = 0;
  while (rd++ < 20 && L(0).length && L(1).length) for (const a of all) {
    if (isOut(a)) continue; let es = L(1 - a.side); if (!es.length) break;
    if (!pw) { hit(a, pick(a, es), a.m, a.d); continue; }
    if (a.pinned) { a.pinned = 0; if (d4() + (a.pc ? -1 : 0) < 2) mark(a, 1); if (isOut(a)) continue; }
    if (a.hung && rng() < .5) { a.hung = 0; continue; } // spends the action pulling the snake off
    if (a.brace) { a.brace = 0; pick(a, es).brace2 = 1; }
    if (a.hf) { a.hf = 0; a.fade = 1; }
    let m = a.m;
    if (a.cw) { const c = all.find(y => y.side !== a.side && y.t[6] || (y.side !== a.side && !y.mook && y.t[5])); if (c) { a.cw = 0; a.body = 1; a.save = a.t; a.a0 = a.arm; a.arm = c.arm; a.t = c.mook ? [0, 0, 0, 1, 1, 1, 0] : [0, 0, 0, 0, 0, 0, 0]; m += 2; } }
    if (a.pr || a.fsm) { const fr = all.filter(y => y.side === a.side && !y.t[6] && !y.mook && !y.body), h = fr.find(y => y.t[5]) || fr.find(y => y.t[4]);
      if (a.inv > 0 && h) { a.inv--; h.t = [...h.t.slice(1, 6), 0, 0]; continue; }
      const pm = a.pr || 2; if (a.com) { a.com = 0; hit(a, pick(a, es), pm, 4); continue; } if (a.inv >= (a.pc ? 4 : 3)) { a.inv -= 2; hit(a, pick(a, es), pm, 4); continue; } }
    if (a.sp > 0) { a.sp--; const x = pick(a, es); if (d4() + m >= 2) hit(a, x, m, a.d); continue; } // a Small attack spell: beat +2 or it fizzles
    if (a.sp === 0) { m = a.adr - 2; a.d = 4; } // out of spell points: the pistol
    if (a.wave && es.length >= 3) { const [wm, wd, n] = a.wave; a.wave = 0; es.sort(() => rng() - .5).slice(0, n).forEach(x => hit(a, x, wm, wd)); continue; }
    const n = a.grab ? (a.grab = 0, 2) : a.tg || 1, k = a.ks; if (k) a.ks = 0; if (a.hid) { a.hid = 0; m++; }
    if (n > 1) { es.sort(() => rng() - .5).slice(0, n).forEach(x => { if (hit(a, x, m, a.d) != null && a.fall) x.pinned = 1; }); continue; }
    const x = k && !a.side ? es.reduce((b, y) => y.mook ? b : b.mook || y.m + y.d > b.m + b.d ? y : b) : pick(a, es), dm = hit(a, x, m, a.d, k);
    if (dm != null && a.hang) x.hung = 1;
    if (!k && a.two && a.cop > 0) { a.cop--; es = L(1 - a.side); if (es.length) hit(a, isOut(x) ? pick(a, es) : x, a.m - 1, a.d); }
    if (dm != null && a.ex && a.cop > 0) { a.cop--; const y = L(1 - a.side).find(z => z !== x); if (y) mark(y, woundFor(dm - 1 + x.arm - y.arm)); }
  }
  return all.filter(f => !f.side).map(f => f.body ? { ...f, t: f.save } : f);
}
export function run(party, foes, o) { const R = o.runs, c = { w: 0, tpk: 0, die: 0, two: 0, down: 0, by: {} };
  for (let i = 0; i < R; i++) { const p = fight(party, foes, { ...o, tac: i % 3 }), dead = p.filter(f => f.t[6]).length, out = p.filter(f => f.t[6] || f.t[5]).length;
    if (out === p.length) c.tpk++; else c.w++; if (dead) c.die++; if (dead > 1) c.two++; if (out) c.down++; p.forEach(f => { if (f.t[6]) c.by[f.n] = (c.by[f.n] || 0) + 1; }); }
  const q = (x) => Math.round(1000 * x / R) / 10; return { tpk: q(c.tpk), die: q(c.die), two: q(c.two), down: q(c.down), by: Object.fromEntries(Object.entries(c.by).map(([k, v]) => [k, q(v)]).sort((a, b) => b[1] - a[1])) }; }
export const HURT = (p) => p.map((f, i) => i < 3 ? { ...f, t: [0, 0, 0, 1, 0, 0, 0] } : i < 5 ? { ...f, t: [1, 0, 0, 0, 0, 0, 0] } : f);
export const reseed = (s) => { rng = seeded(s); };
if (process.argv[1]?.endsWith("deep.js")) { const runs = +process.argv[2] || 9000;
  console.log("encounter".padEnd(44), "PLAIN tpk/die/down | POWERS tpk/die/2+/down | HURT+POWERS tpk/die/down | who dies");
  for (const [n, f] of Object.entries(ENC)) { const a = run(PARTY(), f, { runs, powers: 0 }), b = run(PARTY(), f, { runs, powers: 1 }), h = run(HURT(PARTY()), f, { runs, powers: 1 });
    console.log(n.padEnd(44), `${a.tpk}/${a.die}/${a.down} | ${b.tpk}/${b.die}/${b.two}/${b.down} | ${h.tpk}/${h.die}/${h.down} |`, Object.entries(b.by).slice(0, 3).map(x => x.join(" ")).join(", ")); } }
