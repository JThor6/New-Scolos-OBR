// Moving the initiative turn (NEXT TURN, END TURN, START TURNS, picking a name on the bar). Pure.
import { INIT, initEntries, initMove, turnNames, memOf } from "../shared.js";
import { sameName } from "../shared.js";
import { nm } from "./util.js";

// Everything that says whose turn it is, as one string: two screens that show the same key show the same turn
export const turnKey = (st) => st?.open ? `${st.sid}|${st.round || 1}|${st.cur || ""}|${st.sub || 0}` : "";

// One step forward (d = 1) or back (d = -1), skipping dead monsters (isDead(name)).
// seenKey: the turn the button was showing when it was tapped. If the turn has moved since, nothing happens.
export function stepTurn(md, d, seenKey, isDead = () => false) {
  const st = md?.[INIT]; if (!st?.open) return null;
  if (seenKey !== undefined && seenKey !== null && seenKey !== turnKey(st)) return null; // a late or double tap: leave the turn alone
  let x = md, nx = null;
  for (let k = 0; k < 60; k++) { nx = initMove(x, d); if (!nx) break; x = { ...x, [INIT]: nx }; if (!isDead(turnNames(x).cur)) break; }
  return nx;
}
// The GM picks a name on the initiative bar
export function pickTurn(md, id) { const st = md?.[INIT]; return st ? { ...st, cur: id, sub: 0, auto: 0 } : null; }
// A fight starts on the first person's turn by itself. Until someone moves the turn, it follows whoever is on top.
export function autoFirstTurn(md) {
  const st = md?.[INIT]; if (!st?.open || (st.cur && !st.auto)) return null;
  const list = initEntries(md); if (!list.length) return null;
  const top = list[0].id; if (st.cur === top && !(st.sub || 0)) return null;
  return { ...st, cur: top, sub: 0, round: st.round || 1, auto: 1 };
}

// What a PLAYER's initiative bar shows (Jake, Nov 28 #41): monsters the GM has hidden are left out, and while a hidden
// monster takes its turn the players' bar stays on the last visible turn (it doesn't move until the hidden turns are past).
// hidden: the GM's hidden monster names (room metadata). Returns { list, cur }.
export function visibleBar(md, hidden) {
  const st = md?.[INIT] || {}, list = initEntries(md), H = new Set((hidden || []).map(nm));
  const members = (e) => memOf(e).length ? memOf(e) : [String(e.name || "").replace(/\s*×\d+$/, "")];
  const shown = (e) => e.pc || !members(e).every(n => H.has(nm(n)));
  const turnShown = (s) => { const e = list.find(x => x.id === s?.cur); if (!e || !shown(e)) return false; if (e.pc) return true;
    const m = members(e); return !H.has(nm(m[Math.min(s.sub || 0, m.length - 1)])); };
  let s = st; for (let k = 0; k < 60 && s?.cur && !turnShown(s); k++) s = initMove({ ...md, [INIT]: s }, -1);
  return { list: list.filter(shown), cur: s && turnShown(s) ? s.cur : "" };
}
// ⏮ back a round (Jake, Nov 27 #28): the same person's turn, one round earlier. null at round 1 or with no fight.
export function roundBack(md) {
  const st = md?.[INIT]; if (!st?.open || (st.round || 1) <= 1) return null;
  return { ...st, round: (st.round || 1) - 1, auto: 0 };
}
// Who at the table hasn't rolled initiative yet (Jake, Nov 29): party names (on table) not in the list as players.
export function stillToRoll(names, entries) {
  const key = (s) => String(s || "").trim().toLowerCase(), first = (s) => key(s).split(/\s+/)[0];
  const rolled = (entries || []).filter(e => e.pc).map(e => key(e.name));
  return [...new Set((names || []).filter(Boolean))].filter(n => !rolled.some(r => r === key(n) || r === first(n) || first(r) === first(n)));
}
// Test mode (Jake, Dec 6): the GM's NEXT TURN on the character sheet shows after he rolls for the character whose turn
// it is, on the Character Sheet tab, until the turn moves. rolledK = the turn he last rolled in, key = the turn now.
export const gmNextShow = ({ test, rolledK, key, onSheet }) => !!(test && onSheet && key && rolledK === key);
// The GM moves someone one spot up (d = -1) or down (d = 1) in the initiative order (Jake, Dec 14: Hive Link, or anyone
// he needs to shuffle). list: initEntries(md), already in order. Returns { id: k } for every entry whose sort key changes:
// keys go strictly down the new order and never drop below an entry's own key, so someone who rolls later still lands
// about where their total puts them. Returns null when there's nowhere to move.
export function initReorder(list, id, d) {
  const i = (list || []).findIndex(e => e.id === id), j = i + (d < 0 ? -1 : 1);
  if (i < 0 || j < 0 || j >= list.length) return null;
  const L = list.slice(); [L[i], L[j]] = [L[j], L[i]];
  const key = (e) => typeof e.k === "number" ? e.k : e.total, out = {};
  let below = null;
  for (let x = L.length - 1; x >= 0; x--) {
    let k = key(L[x]); if (below !== null && k <= below) k = Math.round((below + 0.01) * 100) / 100;
    if (k !== key(L[x]) || (x === i || x === j)) out[L[x].id] = k;
    below = k;
  }
  return out;
}

// Is it this character's turn right now? (Jake, Dec 25: the combat skills glow only on your own turn)
export const isTurnOf = (md, name) => { const c = turnNames(md).cur; return !!c && !!name && sameName(c, name); };

// Is the bar the right one (full or minimized)? Not how many names are on it: that used to reopen the whole bar for every initiative roll.
export const barKey = (n, small) => !n ? "0" : small ? "small" : "full";
// NEXT shows on the GM's own bar the moment it's tapped, before the room has answered (Jake, Dec 28). Until the room's copy moves on from the
// turn that was tapped (seen), the bar keeps showing the new one. hold: { seen, st, until }.
export function holdTurn(md, hold, now) {
  const st = md?.[INIT]; if (!hold || now > hold.until || !st || turnKey(st) !== hold.seen) return md;
  const { cur, sub, round, auto } = hold.st; return { ...md, [INIT]: { ...st, cur, sub, round, auto } };
}
