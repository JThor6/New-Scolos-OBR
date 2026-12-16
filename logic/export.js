// SESSION EXPORT (Jake, Dec 15 2026): after the game, one Markdown file with what happened at the table, to hand to an
// AI that builds the campaign wiki. Messages (oldest first, private ones marked), every picture as a link (they live in
// Drive: Game Assets → Message Pictures), the players' Session Notes, the big table moments (powers, Kill Shots, bosses
// down) and the pictures on the map. Pure: the page gathers the parts and saves the file.
import { msgImgUrl, msgImgOk } from "./msgs.js";

const clean = (t) => String(t ?? "").replace(/\r/g, "").trim();
const when = (ts) => { try { return new Date(ts).toLocaleString("en-US", { weekday: "short", hour: "numeric", minute: "2-digit" }); } catch { return ""; } };
// o: { title, date, since (ms; messages and events before it are left out), msgs, notes, events, maps }
export function sessionExport(o = {}) {
  const since = +o.since || 0, out = [`# ${clean(o.title) || "New Scolos"}: session of ${clean(o.date)}`, "",
    "Everything from the table: messages, pictures, the players' notes and the big moments. For building the wiki.", ""];
  const msgs = (o.msgs || []).filter(m => m && (+m.ts || 0) >= since).sort((a, b) => a.ts - b.ts);
  const pics = [];
  out.push("## Messages", "");
  if (!msgs.length) out.push("No messages this session.", "");
  for (const m of msgs) {
    const who = m.from === "gm" ? "the GM" : clean(m.fromName) || "a player";
    const head = m.to === "all" ? `**${when(m.ts)}, the GM to everyone**` : `**${when(m.ts)}, Private, ${who === "the GM" ? "the GM" : who} to ${m.to === "gm" ? "the GM" : clean(m.toName) || "a player"}**`;
    out.push(head);
    if (clean(m.text)) out.push(clean(m.text));
    if (msgImgOk(m.img)) { out.push(`Picture: ${msgImgUrl(m.img)}`); pics.push({ at: when(m.ts), url: msgImgUrl(m.img), text: clean(m.text).split("\n")[0].slice(0, 80) }); }
    out.push("");
  }
  out.push("## Pictures", "");
  const maps = (o.maps || []).filter(x => x?.url);
  if (!pics.length && !maps.length) out.push("No pictures this session.", "");
  for (const p of pics) out.push(`- ${p.at}${p.text ? `, ${p.text}` : ""}: ${p.url}`);
  for (const p of maps) out.push(`- On the map: ${clean(p.name) || "Picture"}: ${p.url}`);
  if (pics.length || maps.length) out.push("");
  out.push("## Session Notes (what the players can read)", "");
  const notes = (o.notes || []).filter(Boolean);
  if (!notes.length) out.push("No notes from the GM.", "");
  for (const n of notes) { out.push(`### ${clean(n.title) || "Note"}${n.pin ? " (pinned)" : ""}`); if (clean(n.text)) out.push(clean(n.text)); if (msgImgOk(n.img)) out.push(`Picture: ${msgImgUrl(n.img)}`); out.push(""); }
  out.push("## Big moments at the table", "");
  const ev = (o.events || []).filter(e => e && (+e.ts || 0) >= since).sort((a, b) => a.ts - b.ts);
  if (!ev.length) out.push("Nothing recorded.", "");
  for (const e of ev) out.push(`- ${when(e.ts)}: ${clean(e.who) || "Someone"}: ${clean(e.label)}${e.total != null && e.total !== "" ? ` (${e.total})` : ""}`);
  return out.join("\n").replace(/\n{3,}/g, "\n\n").trim() + "\n";
}
export const exportName = (title, d = new Date()) => `${String(title || "New Scolos").replace(/[^A-Za-z0-9 _.-]/g, "").replace(/\s+/g, " ").trim()} Session ${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}.md`;
// The table moments worth keeping from the roll history: powers switched on, Kill Shots, Combat Options, bosses down,
// coups de grâce, wins, XP. Ordinary rolls are left out.
export const bigMoment = (r) => !!r && (!!r.ap || !!r.ks || !!r.cop || /^(⚡|KILL SHOT|SMITE)/i.test(String(r.label || "")));
