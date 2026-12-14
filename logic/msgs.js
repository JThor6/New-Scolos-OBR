// MESSAGES (Jake, Dec 10 2026). Kept in the room, newest first.
// - GM -> everyone: a banner at the top for the whole table. Stays up by default (read-aloud text, standing offers);
//   the GM can make one fade instead. One message on the banner at a time: the newest replaces it.
// - GM -> one player, player -> GM: private, shown on its own card that says PRIVATE. No player-to-player messages.
// - History: everyone sees the messages to everyone plus their own private ones; the GM sees all of them.
// Entry: { id, ts, from: "gm" | playerId, fromName, to: "all" | "gm" | playerId, toName, text, stay }

export const MSG_MAX = { gm: 1000, player: 300 }; // characters
export const MSG_ROOM_CHARS = 3500; // the room's storage is small (about 16 kB for everything): old messages drop off (Dec 10 bug pass: was 5000)

export function msgText(text, isGM) {
  return String(text || "").replace(/\r/g, "").replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim().slice(0, isGM ? MSG_MAX.gm : MSG_MAX.player);
}
// Add one (newest first), keeping the whole list under the room budget; never fewer than the new one
export function msgAdd(list, m, maxChars = MSG_ROOM_CHARS) {
  const out = [m, ...(Array.isArray(list) ? list : []).filter(x => x?.id !== m.id)].slice(0, 40);
  while (out.length > 1 && JSON.stringify(out).length > maxChars) out.pop();
  return out;
}
// Who can see it
export const msgSees = (m, me, isGM) => !!m && (isGM || m.to === "all" || m.to === me || m.from === me);
export const msgsFor = (list, me, isGM) => (Array.isArray(list) ? list : []).filter(m => msgSees(m, me, isGM));
// Should this screen pop it up (new, meant for me, not my own)?
export const msgPopsFor = (m, me, isGM) => !!m && m.from !== (isGM ? "gm" : me) && (m.to === "all" || m.to === me || (isGM && m.to === "gm"));
// The table banner: the newest message to everyone, if it stays up and the GM hasn't taken it down. A newer message to
// everyone always replaces it (Dec 10, Jake), even one that fades: then nothing stays up after the fading one goes.
export function msgPinned(list, downId) {
  const m = (Array.isArray(list) ? list : []).find(x => x?.to === "all");
  return m && m.stay && m.id !== downId ? m : null;
}
// A player's "message everyone" doesn't exist (Jake: GM-only for the table); a player can only write to the GM
export const msgTargetOk = (to, isGM) => isGM ? !!to && to !== "gm" : to === "gm";
// "2:05 PM"-style time for the history, from a timestamp and a locale clock (passed in, no clock here)
export const msgLabel = (m, me, isGM) => m.to === "all" ? "To everyone" : m.to === "gm" ? (isGM ? `Private from ${m.fromName}` : "Private to the GM") : (isGM ? `Private to ${m.toName}` : "Private from the GM");
// How many messages are unread (Dec 14, the orange badge on the envelope): from someone else, after the last look
// Dec 14 fix: read = the envelope was opened after it came in (seen), or its own card was closed / faded out (readIds)
export const msgUnread = (list, mine, seen, readIds) => { const rd = new Set(Array.isArray(readIds) ? readIds : []);
  return (Array.isArray(list) ? list : []).filter(m => m && m.from !== mine && m.ts > (+seen || 0) && !rd.has(m.id)).length; };
// The ids of messages read on their cards, newest first, at most 300 (kept per browser)
export const msgReadAdd = (ids, add) => [...new Set([...(add || []), ...(Array.isArray(ids) ? ids : [])])].slice(0, 300);
