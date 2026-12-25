// What the initiative bar and the ☰ list say about each spot (Jake, Dec 25: make the bar look better). Pure.
// state: "now" (their turn), "next", "done" (already went this round) or "" (still to go).
import { memOf } from "../shared.js";

const signed = (n) => (n > 0 ? "+" : "") + n;
// list: in order (initEntries, or visibleBar's for a player). cur: whose turn. sub: which member of a monster group.
// me: this player's id. gm: the GM also sees which member of a group is up ("2 of 4"); players don't, one could be hidden.
// Returns { rows, wrap }: when the last one is up, whoever starts the next round is `wrap`, shown after a round marker,
// so "next" is never off the far end of the bar.
export function barView(list, { cur = "", sub = 0, me = "", gm = false } = {}) {
  const L = list || [], at = L.findIndex(e => e.id === cur), last = at >= 0 && at === L.length - 1 && L.length > 1;
  const tag = (e, s) => s === "now" ? (me && e.id === me ? "YOUR TURN" : "NOW") : s === "next" ? (me && e.id === me ? "YOU'RE NEXT" : "NEXT") : "";
  const row = (e, state) => { const mem = memOf(e).length;
    return { id: e.id, name: String(e.name || ""), total: signed(e.total), side: e.pc ? "party" : "foe", state, tag: tag(e, state),
      part: gm && state === "now" && mem > 1 ? `${Math.min(sub, mem - 1) + 1} of ${mem}` : "" }; };
  const rows = L.map((e, i) => row(e, at < 0 ? "" : i === at ? "now" : i === at + 1 ? "next" : i < at ? "done" : ""));
  return { rows, wrap: last ? row(L[0], "next") : null };
}

// Where the bar scrolls to: the current turn near the left with a sliver of the one before, so what's coming has the room.
export function barScroll({ left, view, full, peek = 26 }) { return Math.max(0, Math.min(left - peek, full - view)); }
