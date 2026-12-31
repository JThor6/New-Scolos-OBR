// Who on the map is a bad guy (Jake, Dec 30): the "Turn hostiles red" button and TARGETS: Fight only, both at the top of FIGHT. His rules:
//   1. on the encounter that's SELECTED right now (only that one): a bad guy, whatever ring or sheet they have;
//   2. otherwise, anyone given a red ring by hand. A red ring left by the button for an earlier encounter (hr) doesn't count.
//   An `auto` ring (logic/ringlook.js: a printed ring redrawn in the room's look) is nobody's pick, so it counts as no ring.
//   Friends: anyone with a character sheet, and tokens with the Party ring. A player who likes red stays a friend; an NPC in red doesn't.
import { sameName } from "./name.js";
const RING = "com.newscolos.pogring", low = (x) => String(x || "").toLowerCase().replace(/\s+/g, " ").trim();
// A token is an encounter card when the names match, when it's the short form ("Mercenary" for "Mercenary 1") or one more of a numbered
// group ("Runner 21" for "Runner"). A longer name is somebody else: "Elias Rook Casino Staff" isn't "Elias Rook".
export function isCard(token, card) { const t = low(token), c = low(card); if (!t || !c) return false;
  return t === c || c.startsWith(t + " ") || (t.startsWith(c + " ") && !/\d$/.test(c) && /^#?\d+$/.test(t.slice(c.length + 1))); }
const isTok = (i) => i?.type === "IMAGE" && (i.layer === "CHARACTER" || i.layer === "MOUNT");
export const hostileToks = (items, cards) => (items || []).filter(i => isTok(i) && (cards || []).some(c => isCard(i.name, c)));
const wearing = (items, ok) => { const ids = new Set((items || []).filter(i => i.metadata?.[RING] && ok(i.metadata[RING])).map(i => i.attachedTo));
  return [...new Set((items || []).filter(i => isTok(i) && ids.has(i.id)).map(i => String(i.name || "").trim()).filter(Boolean))].sort(); };
export const ringFriends = (items) => wearing(items, r => r.key === "party" && !r.auto);
export const ringFoes = (items) => wearing(items, r => r.key === "red" && !r.hr && !r.auto);
// The friendly names after the rules. sheets: names with a character sheet; npcs: those that are NPCs; cards: the selected encounter
export const friendsOf = ({ sheets, npcs, pals, reds, cards }) => [...new Set([...(sheets || []), ...(pals || [])])].filter(n => n && !(cards || []).some(c => isCard(n, c))
  && !((reds || []).some(x => sameName(x, n)) && ((npcs || []).some(x => sameName(x, n)) || !(sheets || []).some(x => sameName(x, n)))));
// todo: hostile tokens not red yet. mine: every ring the button put on (hr), to take back. stale: those on tokens that aren't in this
// encounter (left from the last one). on: nothing left to turn red, and the button did some of it
export function redState(items, toks) {
  const rings = (items || []).filter(i => i.metadata?.[RING] && i.attachedTo), red = new Set(rings.filter(r => r.metadata[RING].key === "red" && !r.metadata[RING].auto).map(r => r.attachedTo)), here = new Set(toks.map(t => t.id));
  const todo = toks.filter(t => !red.has(t.id)).map(t => t.id), hr = rings.filter(r => r.metadata[RING].hr), mine = hr.map(r => r.id);
  return { todo, mine, stale: hr.filter(r => !here.has(r.attachedTo)).map(r => r.id), on: !todo.length && mine.length > 0 };
}
