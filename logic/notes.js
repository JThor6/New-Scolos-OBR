import { jumpHtml } from "./jump.js";
// SESSION NOTES (Jake, Dec 10 2026): read the session sheet's notes tab in the GM tab (SHOPS & MAPS) and pop it out
// beside the map while playing. His notes tab is a heading in one column and the text in the next (B and C on
// "Adventure Notes"); a row with only a heading is a sub-heading, the first row is the session's title.

// The tab names to try, in order (Dec 2: one notes tab per session sheet, "Adventure Notes")
export const NOTES_TABS = ["Adventure Notes", "Notes", "Session Notes"];

// rows (the tab's values) -> [{ h, t, title }]. Empty rows are dropped; each row's first filled cell is its heading,
// the rest (joined with line breaks) its text.
export function notesFrom(rows) {
  const out = [];
  for (const r of Array.isArray(rows) ? rows : []) {
    const cells = (r || []).map(c => String(c ?? "").trim()).filter(Boolean);
    if (!cells.length) continue;
    out.push({ h: cells[0], t: cells.slice(1).join("\n"), title: !out.length });
  }
  return out;
}

// Safe HTML for one block of text: escaped, **bold** kept, line breaks kept, ☐ boxes left as they are
export function notesText(s) {
  const esc = String(s ?? "").replace(/[&<>"]/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]));
  return esc.replace(/\*\*([^*\n]+)\*\*/g, "<b>$1</b>");
}

// The whole notes page as HTML (the same in the GM tab and the pop-out). Dec 10 (Jake: "headers like the reference to
// skip to the section"): a jump chip per heading across the top, like REFERENCE (tap one to show just that part, ALL
// shows everything); the title and its lead line always show. Dec 11 (Jake): a heading with nothing under it is
// left out (no chip, no block), so erasing a section's text in the sheet takes its button away too.
export const notesChip = (h) => String(h || "").replace(/\s*\([^)]*\)\s*/g, " ").replace(/\s+/g, " ").trim() || String(h || "");
export function notesHtml(blocks) {
  if (!blocks || !blocks.length) return `<div class="nempty">This session sheet's notes tab is empty.</div>`;
  const esc = (x) => String(x ?? "").replace(/[&<>"]/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]));
  const body = blocks.filter(b => !b.title && b.t), chips = body.map((b, i) => ["n" + i, notesChip(b.h)]);
  const top = blocks.filter(b => b.title).map(b => `<div class="ntitle">${notesText(b.h)}</div>${b.t ? `<div class="ntx nlead">${notesText(b.t)}</div>` : ""}`).join("");
  return jumpHtml(chips, [...(top ? [{ keys: "*", html: top }] : []), ...body.map((b, i) => ({ keys: ["n" + i],
    html: `<div class="nblk"><div class="nh">${notesText(b.h)}</div>${b.t ? `<div class="ntx">${notesText(b.t)}</div>` : ""}</div>` }))], esc);
}
export const NOTES_CSS = `.ntitle { font:800 14px system-ui; letter-spacing:1px; color:#e4dcff; margin:2px 0 4px; }
  .nlead { color:#c9c3e0; margin-bottom:8px; }
  .nblk { margin:0 0 9px; padding:7px 9px; border-radius:8px; background:rgba(26,23,41,.85); border:1px solid #34304d; }
  .nh { font:800 11px system-ui; letter-spacing:.8px; color:#b8aef0; margin-bottom:3px; text-transform:uppercase; }
  .ntx { white-space:pre-wrap; overflow-wrap:anywhere; font-size:12.5px; line-height:1.38; color:#e8eaf5; }
  .ntx b { color:#fff; } .nempty { font-size:12px; color:#9aa0b8; }`;

// The session sheets the encounter list already knows (used until the Sheet Bridge can list every sheet): one per
// sheet, named by the part before " › ", newest first as the list has them. "Misc" encounter sheets are left out.
export function sessionsFromEnc(encList) {
  const seen = new Map();
  for (const e of Array.isArray(encList) ? encList : []) {
    if (!e?.id || e.misc || /^misc\s›/i.test(e.name || "")) continue;
    const id = String(e.id).split("#")[0]; if (seen.has(id)) continue;
    seen.set(id, { id, name: String(e.name || "").split(" › ")[0] || "Session sheet" });
  }
  return [...seen.values()];
}
// Which sheet the notes come from: the one picked in the notes box, else the FIGHT encounter's session sheet
export const notesSheet = (picked, encSheet) => picked || encSheet || "";

// The picker's groups (Dec 10, Jake: find any sheet from any room): [{ camp, items }], this room's campaign first, the
// rest by name; sheets with no campaign (an older bridge) go in one group named after this room's campaign.
export function sessionGroups(list, campaign) {
  const g = new Map();
  for (const x of Array.isArray(list) ? list : []) { const c = x.camp || campaign || "This campaign"; if (!g.has(c)) g.set(c, []); g.get(c).push(x); }
  return [...g.entries()].map(([camp, items]) => ({ camp, items }))
    .sort((a, b) => (b.camp === campaign) - (a.camp === campaign) || a.camp.localeCompare(b.camp));
}
