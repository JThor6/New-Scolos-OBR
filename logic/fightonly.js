// TARGETS: Fight only (Jake, Dec 30): the GM's switch at the very top of FIGHT. On: a character can only aim at the party (themselves
// included) and the monsters in initiative, so bystanders on the map stay off the target lists. Off: anyone. Monsters' attacks and
// death bursts are never limited. Before initiative is rolled there's no fight yet, so nothing is limited.
import { sameName } from "./name.js";
export const FIGHTONLY = "com.newscolos/fightonly"; // room: 1 = on
export const MEM_MAX = 20; // a group's member list on the bar is cut at this many
// Names of the monsters in the fight. entries: initEntries(md). A group gives its living members; a lone one its own name
export function fightFoes(entries) {
  return (entries || []).filter(e => e && !e.pc).flatMap(e => { const base = String(e.name || "").replace(/\s*×\d+$/, ""), mem = Array.isArray(e.mem) ? e.mem : [];
    return mem.length && mem.length < MEM_MAX ? mem : [...mem, base]; }).filter(Boolean);
}
export function fightOnly(names, { on, open, entries, party } = {}) {
  const foes = on && open ? fightFoes(entries) : []; if (!foes.length) return names || [];
  const ok = [...foes, ...(party || []), ...entries.filter(e => e?.pc).map(e => e.name)].filter(Boolean);
  return (names || []).filter(n => ok.some(o => sameName(o, n)));
}
