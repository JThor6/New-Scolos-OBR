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
// PICTURES (Jake, Dec 14): the GM can send a picture with a message. The picture lives in Drive (Game Assets → Message
// Pictures, shared by link); the message only keeps its file id (m.img), so the room's small storage isn't used up.
export const msgImgOk = (id) => typeof id === "string" && /^[\w-]{20,80}$/.test(id);
export const msgImgUrl = (id, w = 0) => msgImgOk(id) ? `https://lh3.googleusercontent.com/d/${id}${w ? "=w" + w : ""}` : "";
export const msgImgDl = (id) => msgImgOk(id) ? `https://drive.google.com/uc?export=download&id=${id}` : "";
// A message can be a picture with no words
export const msgReady = (text, img) => !!String(text || "").trim() || msgImgOk(img);
// the picture inside a history entry or a saved note: tap for full size, DOWNLOAD saves it
export const msgImgHtml = (id) => msgImgOk(id) ? `<div class="mpic"><a href="${msgImgUrl(id)}" target="_blank" rel="noopener" title="Open full size"><img src="${msgImgUrl(id, 600)}" alt="Picture from the GM" loading="lazy"></a><a class="mpdl" href="${msgImgDl(id)}" target="_blank" rel="noopener">⬇ DOWNLOAD</a></div>` : "";
export const MSG_PIC_CSS = `.mpic { margin:4px 0 2px; } .mpic img { display:block; max-width:100%; max-height:240px; border-radius:6px; border:1px solid #3a3d58; object-fit:contain; background:#0d0e16; }
  .mpic .mpdl { display:inline-block; margin-top:3px; font:800 10px system-ui; letter-spacing:.5px; color:#c9b8ff; text-decoration:none; padding:2px 7px; border:1px solid #4a4466; border-radius:5px; }
  .mpic .mpdl:hover { color:#fff; border-color:#8a6bc9; }`;
// Dec 15 (Jake): a private message fades or stays up, the sender picks (players too). Old messages had no choice: up.
export const MSG_FADE_MS = 12000;
export const msgFadeMs = (m) => m && m.stay === false ? MSG_FADE_MS : 0;
// Dec 15 (Panda): a new card on the map takes the keyboard focus (Owlbear does that for any new window), so whoever
// was typing lost their place. While they're typing (a key in the last 2.5 s), new cards wait a moment.
export const MSG_TYPE_HOLD = 2500;
export const msgHold = (typedAt, now) => (+typedAt || 0) > 0 && now - typedAt < MSG_TYPE_HOLD;
