// MESSAGES like texting (Jake picked it Jan 1 2027: the old form was "small and clunky"). Who the GM can write to, the conversation with each,
// and what's new in it. Entries are the ones in logic/msgs.js. Pure.
const arr = (x) => Array.isArray(x) ? x : [], last = (n) => String(n || "").split(" · ").pop().trim();
// The GM's name buttons: Everyone, the players in the room, then anyone from the message list who isn't here right now
export function chatTabs(list, players) {
  const out = [{ id: "all", name: "Everyone" }, ...arr(players).map(p => ({ id: p.id, name: p.name || "A player" }))], got = new Set(out.map(t => t.id));
  for (const m of arr(list)) { const id = m?.to === "gm" ? m.from : m?.from === "gm" ? m.to : ""; if (!id || id === "gm" || got.has(id)) continue; got.add(id);
    out.push({ id, name: last(m.to === "gm" ? m.fromName : m.toName) || "A player", away: true }); }
  // the same person back with a new player id (Owlbear gives one per visit when they aren't signed in): the one who's here is enough
  const here = new Set(out.filter(t => !t.away).map(t => t.name.toLowerCase())); return out.filter(t => !t.away || !here.has(t.name.toLowerCase()));
}
// Which conversation a message belongs to, on the GM's screen
export const chatOf = (m) => m.to === "all" ? "all" : m.to === "gm" ? m.from : m.to;
// The conversation to show, oldest first. to: who the GM picked. tabs: a player who came back under a new id keeps the old messages
export function chatThread(list, to, isGM, tabs = []) {
  const all = arr(list).slice().reverse(); if (!isGM) return all; const t = new Set(to), names = new Set(tabs.filter(x => t.has(x.id) && x.id !== "all").map(x => x.name.toLowerCase()));
  return all.filter(m => t.has(chatOf(m)) || (m.to !== "all" && names.has(last(m.to === "gm" ? m.fromName : m.toName).toLowerCase())));
}
// Where the GM lands on opening: the newest unread private message, else where they were
export const chatStart = (list, fresh, was) => { const m = arr(list).find(x => fresh.has(x.id) && x.to !== "all"); return m ? [chatOf(m)] : was; };
// Tapping a name. several: "write to more than one" is on, so names switch on and off; never nobody
export function chatPick(to, id, several) { if (!several || id === "all") return new Set([id]); const s = new Set(to); s.delete("all"); s.has(id) ? s.delete(id) : s.add(id); return s.size ? s : new Set([id]); }
// Each conversation keeps its own half-written text and picture, so a secret for one player is never one tap from going to the table
export const chatKey = (to) => [...to].sort().join(",");
// Enter sends a private message, like texting. To everyone it makes a new line (read-aloud text has paragraphs); Ctrl+Enter always sends
export const chatEnter = (e, toAll) => e.key === "Enter" && !e.isComposing && (e.ctrlKey || e.metaKey || (!toAll && !e.shiftKey));
