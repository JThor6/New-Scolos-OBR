// TARGETS: Fight only (Jake, Dec 30): the GM's switch at the very top of FIGHT. On: a character can aim at everyone friendly (the party, NPCs
// with a sheet, tokens with the Party ring) and every enemy (the selected encounter's
// monsters, and red rings), so bystanders on the map stay off the target lists. Off: anyone.
// Monsters' attacks and death bursts are never limited. No enemies at all: nothing is limited.
import { sameName } from "./name.js"; import { isCard } from "./hostile.js";
export const FIGHTONLY = "com.newscolos/fightonly"; // room: { p: [friendly names from the GM's list of character sheets] } = on
export const foPals = (md) => Array.isArray(md?.[FIGHTONLY]?.p) ? md[FIGHTONLY].p : [];
// The friendly names to share. Only ever adds, so two GM windows with different lists can't keep overwriting each other. null = no change
export function foAdd(have, names) { const add = [...new Set((names || []).map(n => String(n || "").trim()).filter(Boolean))].filter(n => !have.includes(n)); return add.length && have.length < 60 ? [...have, ...add].slice(0, 60) : null; }
// foes: the selected encounter's monsters (the GM's panel shares them, MONTAGS), never another encounter's, even if they're still in initiative.
// reds: names with a red ring put on by hand
export function fightOnly(names, { on, party, foes, reds } = {}) {
  if (!on || !((foes || []).length + (reds || []).length)) return names || [];
  return (names || []).filter(n => (foes || []).some(b => isCard(n, b)) || (reds || []).some(b => sameName(b, n)) || (party || []).some(p => sameName(p, n)));
}
