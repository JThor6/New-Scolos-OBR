// Corpse Walk, part 2 (Jake, Nov 30). The room keeps one entry per Revenant who is inside a corpse:
//   { [revenant name]: { corpse, sid (their sheet), box: 7 true/false (the corpse's own track), mook, armor, img } }
// Hits on the Revenant mark the corpse's track (with the corpse's Armor); the Dead box means the corpse is destroyed. Pure.
import { pickWoundBox } from "./wounds.js";
import { sameName } from "../shared.js";

// a fresh track, the way the corpse started: a minion keeps Medium, Critical and KO pre-marked (3 Light boxes open)
export const cwFreshBox = (mook) => [false, false, false, !!mook, !!mook, !!mook, false];
export function cwFor(state, name) { const k = Object.keys(state || {}).find(n => sameName(n, name)); return k ? state[k] : null; }
export function cwBySid(state, sid) { return sid ? Object.values(state || {}).find(e => e?.sid === sid) || null : null; }
export const cwIsCorpse = (state, name) => Object.values(state || {}).some(e => sameName(e?.corpse, name));
// a wound of size w on the corpse: { box (the new track), i (box marked, -1 none), dead }
export function cwHit(entry, w) {
  const box = [...(entry?.box || cwFreshBox(false))], i = pickWoundBox(box, w);
  if (i >= 0) box[i] = true;
  return { box, i, dead: i === 6 };
}
// The Revenant taps a box on the corpse's track (Jake, Nov 30): wound boxes mark and clear (fixing mistakes); Dead can be
// marked (that destroys the corpse) but never cleared, and once it's dead nothing changes. null = not allowed.
export function cwToggle(box, i) {
  const b = [...(box || cwFreshBox(false))]; if (b[6] || i < 0 || i > 6) return null;
  b[i] = !b[i]; return b;
}
// Was this Revenant in a corpse before the room's list changed, and isn't now? (Reset for Battle clears the list.)
export const cwEnded = (before, after, name) => !!cwFor(before, name) && !cwFor(after, name);
// the Revenant inside this corpse (attacks aim at the corpse's token): { who, entry } or null
export function cwByCorpse(state, corpse) {
  const k = Object.keys(state || {}).find(n => sameName(state[n]?.corpse, corpse)); return k ? { who: k, entry: state[k] } : null;
}
// An attack aimed at a corpse someone is walking (Jake, Nov 30): the Revenant inside defends (their skills, the corpse's
// body), so the target becomes the Revenant. Their wound then lands on the corpse's track. No doubles.
export function cwRedirect(state, targets) {
  if (!Array.isArray(targets)) return targets;
  const out = [];
  for (const n of targets) { const by = cwByCorpse(state, n), t = by ? by.who : n; if (!out.some(x => sameName(x, t))) out.push(t); }
  return out;
}
// Whose token shows the turn (Jake, Dec 1): a Revenant inside a corpse plays through the corpse, so the ring and the
// camera go there; everyone else is themselves.
export const cwTurnName = (state, name) => (name && cwFor(state, name)?.corpse) || name || "";
// Dec 3 (Jake: "when the corpse died it didn't explode automatically and ask the player to pick targets"): a hit from auto
// damage destroys the corpse in the GM's window. The Revenant's own player picks the death burst targets; the GM's window
// does it only when no player at the table has that Corpse Walk on (the GM playing the Revenant, or the player gone).
export const cwNewlyDead = (before, after, name) => !!cwFor(after, name)?.dead && !cwFor(before, name)?.dead;
export const cwBurstHere = ({ isGM, me, who, partyAct }) => isGM
  ? !(partyAct || []).some(p => p?.n === "corpse walk" && sameName(p.name, who))
  : !!me && sameName(me, who);
// The Corpse Walk bar follows the room (Jake, Dec 3: Rexx was in a corpse, but a window that hadn't started it, or had
// reloaded, showed no bar and no 💥 death burst button). local: this window's own power, state: the room's list.
export function cwActive(local, state, me) {
  const e = cwFor(state, me);
  if (local && local.n !== "corpse walk") return local;
  if (!e) return local || null;
  return { ...(local || { n: "corpse walk", who: me }), corpse: e.corpse };
}
