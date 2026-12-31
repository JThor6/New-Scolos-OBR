// Player Session Notes, straight from the GM's screen to the players' (Dec 31, Jake: "player notes do not update fast enough"). A change is sent
// to every open panel the moment the GM makes it; the Google sheet is still read afterwards and has the last word. Pure.
export const PN_KEEP = 90e3; // a note Google doesn't have yet stays this long
// msg: { op: "add", note } (note.pend = when it was sent), "saved" { tmp, id }, "drop" { id }, "edit" { id, title, text, pin }
export function pnApply(list, msg) {
  const l = Array.isArray(list) ? list : [];
  if (msg?.op === "add" && msg.note?.id) return [msg.note, ...l.filter(n => n.id !== msg.note.id)];
  if (msg?.op === "saved") return l.some(n => n.id === msg.id) ? l.filter(n => n.id !== msg.tmp) : l.map(n => n.id === msg.tmp ? { ...n, id: msg.id } : n);
  if (msg?.op === "drop") return l.filter(n => n.id !== msg.id);
  if (msg?.op === "edit") return l.map(n => n.id === msg.id ? { ...n, title: msg.title || "From the GM", text: msg.text ?? n.text, ...(msg.pin === undefined ? {} : { pin: !!msg.pin }) } : n);
  return l;
}
// A fresh read from Google, plus notes sent a moment ago that it doesn't have yet
export const pnMerge = (fresh, old, now) => [...(Array.isArray(old) ? old : []).filter(n => n?.pend && now - n.pend < PN_KEEP && !(fresh || []).some(f => f.id === n.id || (f.title === n.title && f.text === n.text))), ...(fresh || [])];
