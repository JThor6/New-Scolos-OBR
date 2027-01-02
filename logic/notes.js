// SESSION NOTES (Jake, Dec 10 2026): read the session sheet's notes tab in the GM tab (SHOPS & MAPS) and pop it out
// beside the map while playing. His notes tab is a heading in one column and the text in the next (B and C on
// "Adventure Notes"); a row with only a heading is a sub-heading, the first row is the session's title.

// The tab names to try, in order (Dec 2: one notes tab per session sheet, "Adventure Notes")
export const NOTES_TABS = ["Adventure Notes", "Notes", "Session Notes"];

// rows (the tab's values) -> [{ h, t, title, clk? }]. Empty rows are dropped; each row's first filled cell is its heading,
// the rest (joined with line breaks) its text.
// CLOCKS (Jake, Dec 14 2026): a row with two or more checkboxes side by side after its heading is a clock. The bridge
// sends a checkbox as "TRUE" / "FALSE". clk: { key, row, col, boxes } with the sheet row and the first box's column
// (both 1-based: the tab is read from A1), so a tick can be written back. Anything after the boxes (the sheet's
// "2 / 4" counter) is left out.
const isBox = (c) => /^(true|false)$/i.test(c);
export function notesFrom(rows) {
  const out = [];
  (Array.isArray(rows) ? rows : []).forEach((r, ri) => {
    const all = (r || []).map(c => String(c ?? "").trim());
    let run = -1; // first of 2+ checkboxes in a row, after a heading
    for (let j = 1; j < all.length - 1; j++) if (isBox(all[j]) && isBox(all[j + 1]) && all.slice(0, j).some(c => c && !isBox(c))) { run = j; break; }
    if (run >= 0) {
      let end = run; while (end < all.length && isBox(all[end])) end++;
      const words = all.slice(0, run).filter(Boolean);
      out.push({ h: words[0], t: words.slice(1).join("\n"), title: !out.length,
        clk: { key: `r${ri + 1}c${run + 1}`, row: ri + 1, col: run + 1, boxes: all.slice(run, end).map(c => /^true$/i.test(c)) } });
      return;
    }
    const cells = all.filter(Boolean);
    if (!cells.length) return;
    out.push({ h: cells[0], t: cells.slice(1).join("\n"), title: !out.length });
  });
  return out;
}
// A tap on box k (1-based): tick every box up to it; tapping the last ticked box unticks it. Ticks are counted, so boxes
// ticked out of order in the sheet line up from the left.
export function clockTick(boxes, k) {
  const n = boxes.length, on = boxes.filter(Boolean).length, to = k === on ? k - 1 : k;
  return Array.from({ length: n }, (_, i) => i < Math.max(0, Math.min(n, to)));
}
// The blocks with one clock's boxes changed (after a tick)
export const notesWithClock = (blocks, key, boxes) => (blocks || []).map(b => b.clk?.key === key ? { ...b, clk: { ...b.clk, boxes: boxes.slice() } } : b);
const SPARE = /^spare clock\b/i, CLOCKS_HEAD = /^clocks?$/i;
// The clocks worth showing (Dec 15, the clock slide-out beside the notes): every clock row except the "Spare clock" blank
export const notesClocks = (blocks) => (Array.isArray(blocks) ? blocks : []).filter(b => b.clk && b.h && !SPARE.test(b.h));
// One clock card: a dial (a pie cut into the clock's segments) and a row of big boxes, both tappable (data-k), the
// count, the reminder text, and the "Full: …" part on its own line (lit up once the clock is full)
export function clockHtml(b) {
  const bx = b.clk.boxes, n = bx.length, on = bx.filter(Boolean).length, full = on === n;
  const esc = (x) => String(x ?? "").replace(/[&<>"]/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]));
  const m = /\bfull\s*:\s*/i.exec(b.t || ""), desc = m ? b.t.slice(0, m.index).trim() : (b.t || ""), when = m ? b.t.slice(m.index + m[0].length).trim() : "";
  const pt = (a) => { const r = a * Math.PI / 180; return `${(32 + 27 * Math.cos(r)).toFixed(2)} ${(32 + 27 * Math.sin(r)).toFixed(2)}`; };
  const wedges = bx.map((v, i) => { const a0 = -90 + i * 360 / n, a1 = a0 + 360 / n;
    return `<path class="w${v ? " on" : ""}" data-k="${i + 1}" d="M32 32 L${pt(a0)} A27 27 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${pt(a1)} Z"><title>Tick ${i + 1}</title></path>`; }).join("");
  const dial = `<svg class="nclk-dial" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="30" class="rim"/>${wedges}</svg>`;
  const boxes = bx.map((v, i) => `<button class="nclk-b${v ? " on" : ""}" data-k="${i + 1}" title="${v && i + 1 === on ? "Untick" : "Tick to " + (i + 1)}" aria-label="Box ${i + 1}"></button>`).join("");
  return `<div class="nclk${full ? " full" : ""}" data-clk="${esc(b.clk.key)}" data-row="${b.clk.row}" data-col="${b.clk.col}">${dial}<div class="nclk-main">`
    + `<div class="nclk-top"><span class="nclk-name">${notesText(b.h)}</span><span class="nclk-ct">${full ? "FULL" : `${on} / ${n}`}</span></div>`
    + `<div class="nclk-row">${boxes}</div>`
    + (desc ? `<div class="nclk-desc">${notesText(desc)}</div>` : "")
    + (when ? `<div class="nclk-when"><b>WHEN FULL</b> ${notesText(when)}</div>` : "")
    + `<div class="nclk-msg"></div></div></div>`;
}

// Safe HTML for one block of text: escaped, **bold** kept, line breaks kept, ☐ boxes left as they are
export function notesText(s, labels = false) {
  const esc = String(s ?? "").replace(/[&<>"]/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]));
  // Dec 28: a label in capitals at the start of a line ("WANTS:", "PHASE 1: THE DEAL BREAKS") stands out, so a long section can be scanned mid-fight
  const out = esc.replace(/\*\*([^*\n]+)\*\*/g, "<b>$1</b>"); return !labels ? out : out.replace(/^(?=[^a-z\n]*[A-Z]{2})([A-Z0-9][^a-z\n:]{1,70}(?::[^a-z\n]*(?=\n|$)|:|(?=\n|$)))/gm, '<b class="nlab">$1</b>');
}

// The whole notes page as HTML (the same in the GM tab and the pop-out). Dec 10 (Jake: "headers like the reference to
// skip to the section"): a jump chip per heading across the top, like REFERENCE (tap one to show just that part, ALL
// shows everything); the title and its lead line always show. Dec 11 (Jake): a heading with nothing under it is
// left out (no chip, no block), so erasing a section's text in the sheet takes its button away too.
export const notesChip = (h) => String(h || "").replace(/\s*\([^)]*\)\s*/g, " ").replace(/\s+/g, " ").trim() || String(h || "");
// Dec 28 (Jake): the player glossary is written in Discord's own formatting, and this copies it as written
export const forDiscord = (h) => /glossary|discord/i.test(String(h || ""));
// Dec 30 (Jake): the clocks a section uses sit at its top and stay there while he scrolls, so he never leaves the section to tick one.
// A section uses a clock when its text has a line "CLOCK: <name>" (that line isn't shown) or the clock's name written as is or in CAPITALS.
const CLOCK_LINE = /^[ \t]*CLOCK:.*(?:\n|$)/gm;
const clocksIn = (b, clocks) => { const t = `${b.h}\n${b.t}`, own = [...b.t.matchAll(CLOCK_LINE)].map(m => m[0].toLowerCase());
  const l = clocks.filter(c => own.some(x => x.includes(c.h.toLowerCase())) || t.includes(c.h) || t.includes(c.h.toUpperCase()));
  return l.length ? `<div class="nclkin">${l.map(clockHtml).join("")}</div>` : ""; };
// A section's text, easy to read at the table (Jan 1 2027): paragraphs with room between them, numbered lines with a hanging number, lines in
// quotes (what's said out loud) set off from the GM's own notes
export function notesBody(t) {
  return String(t || "").split(/\n\s*\n/).filter(p => p.trim()).map(p => { const say = /^\s*["“]/.test(p);
    const ls = p.replace(/\s+$/, "").split("\n").map(l => { const m = /^\s*(\d+\.|[•\-–])\s+(.*)$/.exec(l); return m ? `<div class="nli"><i>${notesText(m[1])}</i><span>${notesText(m[2], true)}</span></div>` : `<div${/^[^.!?]{2,44}:\s*$/.test(l) && !/^[^a-z]*$/.test(l) ? ' class="nln"' : ""}>${notesText(l, true) || "&nbsp;"}</div>`; }).join("");
    return `<div class="npa${say ? " say" : ""}">${ls}</div>`; }).join("");
}
export function notesHtml(blocks) {
  if (!blocks || !blocks.length) return `<div class="nempty">This session sheet's notes tab is empty.</div>`;
  const esc = (x) => String(x ?? "").replace(/[&<>"]/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]));
  // Dec 14: every clock goes in one CLOCKS section (one chip), where the first clock (or a CLOCKS heading) sits. The
  // CLOCKS heading's own text is how-to for the sheet and a "Spare clock" row is a blank to copy: neither shows here.
  const clocks = blocks.filter(b => b.clk && b.h && !SPARE.test(b.h));
  const items = []; let put = false;
  for (const b of blocks) {
    if (b.title) continue;
    if (b.clk || (clocks.length && CLOCKS_HEAD.test(b.h))) { if (!put && clocks.length) { put = true; items.push({ h: "CLOCKS", html: `<div class="nblk nclks"><div class="nh">CLOCKS</div>${clocks.map(clockHtml).join("")}</div>` }); } continue; }
    if (b.t) items.push({ h: b.h, html: `${clocksIn(b, clocks)}<div class="nblk"><div class="nh">${notesText(b.h)}${forDiscord(b.h) ? `<button class="ncopy" data-ncopy="${esc(b.t)}" title="Copies it with Discord's bold and lines, ready to paste">COPY FOR DISCORD</button>` : ""}</div><div class="ntx">${notesBody(b.t.replace(CLOCK_LINE, ""))}</div></div>` });
  }
  const top = blocks.filter(b => b.title).map(b => `<div class="ntitle">${notesText(b.h)}</div>${b.t ? `<div class="ntx nlead">${notesText(b.t)}</div>` : ""}`).join("");
  const secs = items.map((b, i) => `<div class="nsec" data-n="${i}"${i ? " hidden" : ""}>${b.html}</div>`).join("");
  if (items.length < 2) return top + secs;
  // Dec 28 (Jake, with 36 sections: "totally unusable, look how small the notes are"): no more wall of buttons. One slim bar
  // (back, a list of every section, next) and ONE section at a time, so the box is all notes. The last choice shows everything.
  let main = false; const toc = []; const opts = items.map((b, i) => { const big = /^\d/.test(b.h) || (/^[^a-z]*$/.test(notesChip(b.h).split(/[:·]/)[0]) && !/:/.test(b.h)); if (big) main = true; toc.push(`<button data-ngoto="${i}" class="${main && !big ? "sub" : ""}">${esc(notesChip(b.h))}</button>`);
    return `<option value="${i}">${main && !big ? "\u00a0\u00a0\u00a0\u00a0" : ""}${esc(notesChip(b.h))}</option>`; }).join("");
  return `<div class="npage" data-noterms><div class="nnav"><button class="ngo" data-ngo="-1" title="The section before">◀</button><button class="ntoc" title="Every section: tap one to open it"><b></b><small></small></button><select class="npick" title="Jump to a section" hidden>${opts}<option value="all">Show everything</option></select><button class="ngo" data-ngo="1" title="The next section">NEXT ▶</button></div><div class="nlist" hidden>${toc.join("")}<button data-ngoto="all" class="all">Show everything</button></div><div class="ntop" hidden>${top}</div>${secs}</div>`;
}
// Which section a step lands on: from "all" it starts at the first; it stops at both ends
export const notesStep = (at, n, count) => at === "all" ? 0 : Math.max(0, Math.min(count - 1, (Number(at) || 0) + n));
export const NOTES_CSS = `.ntitle { font:800 14px system-ui; letter-spacing:1px; color:#e4dcff; margin:2px 0 4px; }
  .nlead { color:#c9c3e0; margin-bottom:8px; }
  .nblk { margin:0 0 9px; padding:7px 9px; border-radius:8px; background:rgba(26,23,41,.85); border:1px solid #34304d; }
  .nh { font:800 11px system-ui; letter-spacing:.8px; color:#b8aef0; margin-bottom:3px; text-transform:uppercase; }
  .ntx { white-space:pre-wrap; overflow-wrap:anywhere; font-size:12.5px; line-height:1.38; color:#e8eaf5; }
  .ntx b { color:#fff; } .nempty { font-size:12px; color:#9aa0b8; }
  .ncopy { float:right; font:800 10px system-ui; letter-spacing:.5px; color:#c9c0f0; background:#24223a; border:1px solid #5b4f9a; border-radius:6px; padding:3px 8px; cursor:pointer; } .ncopy:hover { background:#2a2440; }
  .nnav { position:sticky; top:0; z-index:2; display:flex; gap:5px; padding:3px 0 6px; background:#1b1830; } .nnav .npick { flex:1; min-width:0; max-width:none; padding:7px 8px; border-radius:7px; border:1px solid #5b4f9a; background:#24223a; color:#f1edff; font:700 13px system-ui; }
  .nnav .ngo { flex:none; padding:7px 12px; border-radius:7px; border:1px solid #5b4f9a; background:#24223a; color:#e4dcff; font:800 12px system-ui; cursor:pointer; } .nnav .ngo:hover { background:#2c2548; } .nnav .ngo:disabled { opacity:.35; cursor:default; }
  .npage [hidden] { display:none !important; } .npage .nblk { margin:0; } .npage .ntx { font-size:14px; line-height:1.45; } .npage .nsec + .nsec { margin-top:9px; } .ntx .nlab { color:#d3c4ff; }
  /* Jan 1 2027: one big button names the section and opens the whole list; the text has room to breathe */
  .nnav .ntoc { flex:1; min-width:0; display:flex; align-items:center; gap:8px; min-height:44px; padding:5px 12px; border-radius:8px; border:1px solid #5b4f9a; background:#24223a; color:#f1edff; cursor:pointer; text-align:left; } .nnav .ntoc:hover, .nnav .ntoc.on { background:#2c2548; }
  .nnav .ntoc b { flex:1; min-width:0; font:800 15px/1.2 system-ui; overflow-wrap:anywhere; } .nnav .ntoc small { flex:none; font:700 11px system-ui; color:#a99fd0; } .nnav .ngo { min-height:44px; }
  .nlist { display:flex; flex-direction:column; gap:3px; padding-bottom:8px; } .nlist button { text-align:left; min-height:38px; padding:6px 12px; border-radius:7px; border:1px solid #34304d; background:rgba(26,23,41,.85); color:#efeaff; font:700 14px/1.25 system-ui; cursor:pointer; overflow-wrap:anywhere; }
  .nlist button.sub { margin-left:22px; min-height:34px; font-weight:500; font-size:13.5px; color:#cfc8e6; } .nlist button:hover { background:#2c2548; } .nlist button.on { background:#3a2f66; border-color:#7d6bc0; } .nlist button.all { margin-top:6px; color:#a99fd0; text-align:center; }
  .npage .nblk { padding:12px 14px 14px; } .npage .nsec .nh { font-size:13px; margin-bottom:8px; } .npage .ntx { white-space:normal; font-size:15px; line-height:1.55; }
  .npa + .npa { margin-top:12px; } .npa > div + div:has(> .nlab:first-child) { margin-top:8px; } .npa > .nln { font-weight:700; color:#cfc8e6; } .npa > div + .nln { margin-top:8px; } .npa.say { padding:3px 0 3px 12px; border-left:3px solid #7d6bc0; color:#fff; font-size:16px; } .nli { display:flex; gap:8px; padding:2px 0; } .nli i { flex:none; min-width:18px; font-style:normal; font-weight:800; color:#a99fd0; } .nli span { min-width:0; }
  .nclks .nh { margin-bottom:6px; }
  .nclkin { position:sticky; top:42px; z-index:1; margin:0 0 7px; background:#1b1830; } .nclkin .nclk { padding:6px 9px; margin-top:4px; background:#141124; border-radius:8px; } .nclkin .nclk:first-child { margin-top:0; }
  .nclkin .nclk-dial, .nclkin .nclk-desc, .nclkin .nclk-when { display:none; } .nclkin .nclk.show .nclk-desc, .nclkin .nclk.show .nclk-when { display:block; } .nclkin .nclk.show .nclk-when { margin-bottom:2px; }
  .nclkin .nclk-main { display:grid; grid-template-columns:1fr auto; column-gap:8px; align-items:center; } .nclkin .nclk-top { grid-column:1; } .nclkin .nclk-row { grid-column:2; margin:0; gap:5px; } .nclkin .nclk-desc, .nclkin .nclk-when, .nclkin .nclk-msg { grid-column:1 / 3; margin-top:5px; }
  .nclkin .nclk-name { font-size:12.5px; cursor:pointer; } .nclkin .nclk-name::before { content:"▸ "; color:#8f86c4; } .nclkin .nclk.show .nclk-name::before { content:"▾ "; } .nclkin .nclk-ct { padding:1px 7px; font-size:11px; }
  .nclkin .nclk-b { width:26px; height:26px; } .nclkin .nclk-b.on::after { left:7px; top:2px; }
  .nclk { display:flex; gap:12px; align-items:flex-start; padding:10px; border-radius:10px; background:rgba(12,10,22,.6); border:1px solid #3b3560; margin-top:7px; transition:border-color .2s, background .2s, box-shadow .2s; }
  .nclk:first-of-type { margin-top:0; }
  .nclk-dial { width:58px; height:58px; flex:none; cursor:pointer; }
  .nclk-dial .rim { fill:#120f22; stroke:#4a4373; stroke-width:2; }
  .nclk-dial .w { fill:#211d38; stroke:#120f22; stroke-width:2.2; transition:fill .18s; }
  .nclk-dial .w:hover { fill:#3a3366; }
  .nclk-dial .w.on { fill:#a88cff; } .nclk-dial .w.on:hover { fill:#c2b0ff; }
  .nclk-main { flex:1; min-width:0; }
  .nclk-top { display:flex; align-items:baseline; gap:8px; }
  .nclk-name { flex:1; font:800 14px system-ui; color:#efeaff; letter-spacing:.2px; }
  .nclk-ct { font:800 12px system-ui; color:#b8aef0; background:#2a2547; border-radius:20px; padding:2px 9px; white-space:nowrap; }
  .nclk-row { display:flex; flex-wrap:wrap; gap:6px; margin:7px 0 6px; }
  .nclk-b { width:28px; height:28px; padding:0; border-radius:7px; border:2px solid #5b5390; background:#16132a; cursor:pointer; position:relative; transition:background .15s, border-color .15s, transform .08s; }
  .nclk-b:hover { border-color:#a88cff; } .nclk-b:active { transform:scale(.92); }
  .nclk-b.on { background:#a88cff; border-color:#a88cff; }
  .nclk-b.on::after { content:""; position:absolute; left:8px; top:3px; width:7px; height:13px; border:solid #16132a; border-width:0 3px 3px 0; transform:rotate(45deg); }
  .nclk-desc { font-size:12.5px; line-height:1.38; color:#d6d8e8; }
  .nclk-when { font-size:12px; line-height:1.38; color:#a9a3c8; margin-top:4px; }
  .nclk-when b { font-size:10px; letter-spacing:.8px; color:#8f86c4; margin-right:4px; }
  .nclk-msg { font-size:11px; color:#ff8a8a; } .nclk-msg:empty { display:none; }
  .nclk.busy .nclk-ct { opacity:.6; }
  .nclk.full { border-color:#e0566b; background:rgba(70,14,26,.55); box-shadow:0 0 0 1px rgba(224,86,107,.35), 0 0 14px rgba(224,86,107,.25); }
  .nclk.full .nclk-ct { background:#e0566b; color:#fff; }
  .nclk.full .nclk-dial .w.on, .nclk.full .nclk-b.on { fill:#ff7a8c; background:#ff7a8c; border-color:#ff7a8c; }
  .nclk.full .nclk-when { color:#ffd9de; } .nclk.full .nclk-when b { color:#ff9aa8; }`;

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
