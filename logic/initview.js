// What the initiative bar and the ☰ list say about each spot (Jake, Dec 25: make the bar look better). Pure.
// state: "now" (their turn), "next", "done" (already went this round) or "" (still to go).
import { memOf } from "../shared.js";
import { turnToken } from "./tokens.js";
import { nm } from "./util.js";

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

// The bar (Jake, Dec 26: "1 behind and a bunch ahead"): whoever just went, whose turn it is, then everyone coming up, rolling on into
// the next round, so it never runs out of road near the end of the order. Each spot has a key that stays the same as it moves along
// ("round|id"), which is what lets the bar slide. A { mark: n } item is the "ROUND n" divider. round on an item: the round of that turn.
export function barQueue(list, { cur = "", sub = 0, me = "", gm = false, round = 1 } = {}) {
  const L = list || [], n = L.length, at = L.findIndex(e => e.id === cur); if (!n) return [];
  const item = (e, r, state) => { const mem = memOf(e).length, mine = !!me && e.id === me;
    return { key: `${r}|${e.id}`, id: e.id, round: r, name: String(e.name || ""), total: signed(e.total), side: e.pc ? "party" : "foe", state,
      tag: mine && state === "now" ? "YOUR TURN" : mine && state === "next" ? "YOU'RE NEXT" : "",
      part: gm && state === "now" && mem > 1 ? `${Math.min(sub, mem - 1) + 1} of ${mem}` : "" }; };
  if (at < 0) return L.map(e => item(e, round, "")); // nobody's turn yet
  const out = [];
  if (at > 0) out.push(item(L[at - 1], round, "done")); else if (round > 1 && n > 1) out.push(item(L[n - 1], round - 1, "done"));
  out.push(item(L[at], round, "now"));
  for (let k = at + 1; k < n; k++) out.push(item(L[k], round, k === at + 1 ? "next" : ""));
  if (n > 1) { out.push({ key: `r${round + 1}`, mark: round + 1 });
    for (let k = 0; k < at; k++) out.push(item(L[k], round + 1, k === 0 && at === n - 1 ? "next" : ""));
    if (at === 0) out.push(item(L[0], round + 1, "")); }
  return out;
}
// The picture for a spot: the token on the map. A group: the member whose turn it is (GM), or the first one a player can see.
// saved: { name: address }, pictures from before (rememberArt) or the party's pogs, for when the token isn't on the map or the map isn't
// ready yet (F5, a week later). The token always wins.
export function artOf(items, e, { gm = false, sub = 0, saved = null } = {}) {
  const mem = memOf(e), names = e?.pc || !mem.length ? [String(e?.name || "").replace(/\s*×\d+$/, "")] : gm ? [mem[Math.min(sub, mem.length - 1)], ...mem] : mem;
  for (const n of names) { const u = turnToken(items, n, gm)?.image?.url; if (/^https:\/\//.test(u || "")) return u; }
  return saved?.[artKey(e)] || "";
}
const artKey = (e) => nm(String(e?.name || "").replace(/\s*×\d+$/, ""));
// Adds the pictures now on the map to the remembered ones (Jake, Dec 28). Returns the new list (newest 80), or null when nothing changed.
export function rememberArt(saved, items, list, { gm = false } = {}) {
  let out = null;
  for (const e of list || []) { const k = artKey(e), u = artOf(items, e, { gm }); if (!k || !u || (out || saved || {})[k] === u) continue;
    out = { ...(out || saved || {}) }; delete out[k]; out[k] = u; }
  return out && Object.fromEntries(Object.entries(out).slice(-80));
}
// A picture that didn't load is tried again: how long to wait after the nth failure
export const artRetryMs = (n) => n <= 1 ? 2000 : n === 2 ? 10e3 : 30e3;
// A 30 px circle doesn't need the 512 px pog: Google makes a small one
export const thumb = (u) => /^https:\/\/lh3\.googleusercontent\.com\/d\/[\w-]+$/.test(u || "") ? u + "=w96" : u;
// The tallest the ☰ list may get: the screen, less its top edge (70) and a little room under it
export const listMaxH = (vh) => Math.max(200, Math.round(vh) - 90);
export const initials = (name) => { const w = String(name || "").replace(/\s*×\d+$/, "").split(/\s+/).filter(x => /^[\p{L}\p{N}]/u.test(x)); return ((w[0]?.[0] || "?") + (w.length > 1 ? w[w.length - 1][0] : "")).toUpperCase(); };
