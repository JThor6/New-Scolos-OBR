// Which pogs light up when a target is picked by name (Dec 31, Plecebo: six pogs called "Elias Rook Casino Staff" all lit up for one pick).
// One pog per name: one you've selected on the map, else the nearest to your own pog. Pure.
import { nm } from "./util.js";
import { sameName } from "../shared.js";
// lit: the ones lit now (they stay lit while pogs move around).
// toks: the pogs this player can see. me: my character. sel: ids selected on the map. Returns pogs.
export function glowPicks(toks, names, { me = "", sel = [], lit = [] } = {}) {
  const T = toks || [], mine = T.find(t => me && sameName(t.name, me))?.position, out = [];
  const d = (t) => mine && t.position ? Math.hypot(t.position.x - mine.x, t.position.y - mine.y) : 0;
  for (const n of names || []) {
    const exact = T.filter(t => nm(t.name) === nm(n)), all = exact.length ? exact : T.filter(t => sameName(n, t.name));
    const t = all.find(x => sel.includes(x.id)) || all.find(x => lit.includes(x.id)) || [...all].sort((a, b) => d(a) - d(b))[0];
    if (t && !out.includes(t)) out.push(t);
  }
  return out;
}
