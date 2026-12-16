// PLAYER SESSION NOTES (Jake, Dec 14 2026): REFERENCE → Playing → Session Notes. Two parts:
//  - FROM THE GM: notes the GM posts for the players (offers on the table, names, read-aloud text). Kept in a
//    "Player Notes" Google Sheet in the campaign's folder (ID | Title | Note | Date), read and written by the Sheet Bridge.
//    The GM posts one from the section itself, or ticks "Save to Session Notes" when sending a message to everyone.
//  - MY NOTES: each player's own notes, kept in their browser (per room). A message can be saved here from Message History.
// Pure: no page, no Owlbear, no storage.

import { jumpHtml } from "./jump.js";
import { msgImgHtml, MSG_PIC_CSS } from "./msgs.js";
const esc = (x) => String(x ?? "").replace(/[&<>"]/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]));

// The sheet's rows -> [{ id, title, text, date }], newest first (new notes are added at the bottom of the sheet).
// Row 1 is the header. Rows with no title and no note are skipped; a row typed by hand with no ID gets one from its row.
export function pnotesFromRows(rows) {
  const out = [];
  (Array.isArray(rows) ? rows : []).slice(1).forEach((r, i) => {
    const [id, title, raw, date] = (r || []).map(c => String(c ?? "").trim());
    const { text, img, pin } = pnotePic(raw);
    if (!title && !text && !img) return;
    out.push({ id: id || "row" + (i + 2), title: title || "Note", text: text || "", date: date || "", ...(img ? { img } : {}), ...(pin ? { pin: true } : {}) });
  });
  return out.reverse();
}

// Pictures in GM notes (Dec 15, Jake: a picture message saved to Session Notes came out empty). The sheet keeps the
// picture as a tag at the end of the note's text, "[pic:<Drive id>]"; reading takes it back out.
export const pnotePicTag = (img) => img ? `[pic:${img}]` : "";
// Dec 15 (Jake): a PINNED note ends with "[pin]" (after any picture tag): players can't remove it until the GM unpins it
export function pnotePic(raw) {
  let s = String(raw ?? ""); const pm = s.match(/\[pin\]\s*$/), pin = !!pm; if (pm) s = s.slice(0, pm.index);
  const m = s.match(/\[pic:([A-Za-z0-9_-]{10,})\]\s*$/);
  const P = pin ? { pin } : {};
  return m ? { text: s.slice(0, m.index).trim(), img: m[1], ...P } : { text: s.trim(), img: "", ...P };
}
export const pnoteStore = (text, img, pin) => [String(text ?? "").trim(), pnotePicTag(img), pin ? "[pin]" : ""].filter(Boolean).join("\n");
// A message to everyone saved as a note: a short first line followed by more text is the title; otherwise "From the GM"
export function pnoteSplit(msg) {
  const s = String(msg ?? "").trim(), nl = s.indexOf("\n");
  if (nl > 0 && nl <= 80 && s.slice(nl + 1).trim()) return { title: s.slice(0, nl).trim(), text: s.slice(nl + 1).trim() };
  return { title: "From the GM", text: s };
}

export const MYNOTES_MAX = 100, MYNOTE_CHARS = 2000;
// A player's own note: newest first, at most 100, each up to 2,000 characters; the same message isn't saved twice
export function myNotesAdd(list, note) {
  const l = Array.isArray(list) ? list : [], text = String(note?.text ?? "").trim().slice(0, MYNOTE_CHARS);
  if (!text && !note?.img) return l; // Dec 14: a saved picture message can have no words
  if (note.mid && l.some(n => n.mid === note.mid)) return l;
  return [{ ...note, text }, ...l].slice(0, MYNOTES_MAX);
}
export const pnHideAdd = (list, id) => [...new Set([...(Array.isArray(list) ? list : []), String(id)])].slice(-300);
export const myNotesDel = (list, id) => (Array.isArray(list) ? list : []).filter(n => n?.id !== id);

// The whole section. gm: the GM's notes (null while loading), mine: this player's notes, o: { isGM, err, add (show the
// GM's add form), live (buttons work; false in the pop-out copy) }
export function pnotesHtml(gm, mine, o = {}) {
  const live = o.live !== false;
  const day = (t) => { try { return new Date(t).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }); } catch { return ""; } };
  const card = (n, del) => `<div class="pnc ${n.pin ? "pin" : ""}"><div class="pnh"><b>${esc(n.title)}</b>${n.pin ? `<span class="pnpin" title="The GM pinned this note: it stays until the GM unpins it">PINNED</span>` : ""}${n.date ? `<small>${esc(n.date)}</small>` : ""}${del}</div>${n.text ? `<div class="pnt">${esc(n.text)}</div>` : ""}${msgImgHtml(n.img)}</div>`;
  // Dec 14 (Jake): a player can remove any of the GM's notes from their own screen (o.hidden: ids they removed; this
  // browser only, the sheet keeps them); BRING BACK shows them again
  const hid = !o.isGM && o.hidden ? new Set(o.hidden) : null, shown = gm && hid ? gm.filter(n => !hid.has(n.id)) : gm, nHid = gm && hid ? gm.length - shown.length : 0;
  const gmPart = gm == null ? `<div class="pne">${o.err ? esc(o.err) : "Reading the GM's notes…"}</div>`
    : (shown.length ? shown.map(n => card(n, !live ? "" : o.isGM ? (o.gmDel === false ? "" : `<button class="pnx" data-pgdel="${esc(n.id)}" title="Remove for everyone (tap twice)">✕</button>`) : n.pin ? "" : `<button class="pnx" data-pghide="${esc(n.id)}" title="Remove from my notes (tap twice)">✕</button>`)).join("")
    : `<div class="pne">${nHid ? "You removed all of them." : "Nothing from the GM yet."}</div>`) + (live && nHid ? `<button class="mhsave" id="pnBack">BRING BACK REMOVED (${nHid})</button>` : "");
  const gmAdd = live && o.isGM ? `<div class="pnadd"><input id="pnT" maxlength="80" placeholder="Title (e.g. Offer: Councilwoman Ix)"><textarea id="pnX" maxlength="2000" placeholder="What the players should remember"></textarea><button class="sbtn" id="pnGo">ADD FOR THE PLAYERS</button><span class="pnsay" id="pnSay"></span></div>` : "";
  const myPart = (mine || []).length ? mine.map(n => card({ title: n.title || day(n.t), date: n.title ? day(n.t) : "", text: n.text, img: n.img }, live ? `<button class="pnx" data-pmdel="${esc(n.id)}" title="Delete (tap twice)">✕</button>` : "")).join("")
    : `<div class="pne">Nothing saved yet. Write something below, or tap SAVE TO MY NOTES on a message in Message History.</div>`;
  // Dec 16 (Jake): a player can wipe their own notes in one go (only theirs; the GM's session notes stay)
  const myClear = live && (mine || []).length > 1 ? `<button class="mhsave" id="pmClear" title="Delete all of your own notes (tap twice). The GM's session notes stay">CLEAR ALL MY NOTES (${mine.length})</button>` : "";
  const myAdd = live ? `<div class="pnadd"><textarea id="pmX" maxlength="${MYNOTE_CHARS}" placeholder="A name, a clue, an offer: only you see your notes"></textarea><button class="sbtn" id="pmGo">SAVE NOTE</button></div>` : "";
  // Dec 14 (Jake): purple buttons on top switch between the two parts (ALL shows both). Same chips as REFERENCE's jump
  // buttons (rules.js handles the tap), so they look and work the same everywhere.
  return jumpHtml([["pg", "FROM THE GM"], ["pm", "MY NOTES"]], [
    { keys: ["pg"], html: `<div class="pnsh">FROM THE GM<span class="pnsub">the session notes, for everyone</span>${live ? `<button class="pnre" id="pnRe" title="Read the GM's notes again">↻</button>` : ""}</div>${gmPart}${gmAdd}` },
    { keys: ["pm"], html: `<div class="pnsh">MY NOTES<span class="pnsub">saved notes only you can see</span></div>${myAdd}${myPart}${myClear}` }], esc).replace(/^<div class="jmp">/, '<div class="jmp pns">');
}
export const PNOTES_CSS = MSG_PIC_CSS + `.pns { font-size:12.5px; }
  .pnsh { display:flex; align-items:center; gap:6px; font:800 11px system-ui; letter-spacing:.8px; color:#b8aef0; margin:8px 0 5px; }
  .pnsh:first-child { margin-top:2px; }
  .pnsub { font:400 11px system-ui; letter-spacing:0; text-transform:none; color:#9d8fd6; }
  .pnre { margin-left:auto; background:transparent; border:1px solid #444a66; color:#c9cde0; border-radius:5px; font-size:11px; padding:0 6px; cursor:pointer; }
  .pnc { padding:6px 8px; margin-bottom:6px; border-radius:7px; background:rgba(26,23,41,.85); border:1px solid #34304d; }
  .pnh { display:flex; align-items:baseline; gap:6px; } .pnh b { flex:1; color:#efeaff; font-size:12.5px; } .pnh small { color:#8d88a8; font-size:10.5px; white-space:nowrap; }
  .pnt { white-space:pre-wrap; overflow-wrap:anywhere; line-height:1.38; color:#e8eaf5; margin-top:3px; }
  .pnc.pin { border-color:#5a4f8a; } .pnpin { font:800 9.5px system-ui; letter-spacing:.6px; color:#c9bdf5; border:1px solid #5a4f8a; border-radius:4px; padding:0 4px; white-space:nowrap; }
  .pnx { background:transparent; border:none; color:#8d88a8; cursor:pointer; font-size:12px; padding:0 2px; } .pnx.sure { color:#ff8a8a; font-weight:800; }
  .pne { color:#9aa0b8; font-size:12px; margin:2px 0 6px; }
  .pnadd { display:flex; flex-direction:column; gap:5px; margin:2px 0 8px; }
  .pnadd input, .pnadd textarea { background:rgba(15,17,28,.7); color:#f1f3f9; border:1px solid #444a66; border-radius:6px; padding:5px 7px; font:12.5px system-ui; }
  .pnadd textarea { min-height:52px; resize:vertical; } .pnadd .sbtn { align-self:flex-start; }
  .pnsay { font-size:11px; color:#9aa0b8; } .pnsay.err { color:#ff8a8a; }
  .mhsave { margin-top:4px; background:transparent; border:1px solid #444a66; color:#c9cde0; border-radius:5px; font:700 10px system-ui; letter-spacing:.4px; padding:1px 7px; cursor:pointer; }
  .mhsave:disabled { opacity:.55; cursor:default; } .mhpn { color:#b8aef0; font-weight:700; }`;

// ---------------- GM TOOLS → PLAYER SESSION NOTES (Jake, Dec 14 2026) ----------------
// On the GM tab (TOOLS, under Session Notes, above Shops): the GM's notes exactly as the players see them, with EDIT
// (fix a number, a spelling, something let slip) and ✕ on each, and an add form on top. Saved to the Player Notes sheet.

// One note changed in the list (title / text); the date stays. Unknown id: the list as it was.
export function pnoteEdit(list, id, title, text) {
  return (Array.isArray(list) ? list : []).map(n => n?.id === id ? { ...n, title: String(title ?? "").trim() || "From the GM", text: String(text ?? "").trim() } : n);
}

// o: { err, busy, edit: { id, t, x } (the note open for editing), draft: { t, x } (the add form), say, sayErr, sheet (link
// to the Player Notes sheet), camp }
export function pnotesToolsHtml(gm, o = {}) {
  const ed = o.edit || null, dr = o.draft || {};
  const add = `<div class="pnadd"><input id="ptT" maxlength="80" placeholder="Title (e.g. Offer: Captain Thruun)" value="${esc(dr.t)}"><textarea id="ptX" maxlength="2000" placeholder="What the players should see">${esc(dr.x)}</textarea><button class="sbtn" id="ptGo" ${o.busy === "add" ? "disabled" : ""}>${o.busy === "add" ? "SAVING" : "ADD FOR THE PLAYERS"}</button></div>`;
  const card = (n) => ed && ed.id === n.id
    ? `<div class="pnc pned"><input class="pteT" maxlength="80" value="${esc(ed.t)}" placeholder="Title"><textarea class="pteX" maxlength="2000" placeholder="Note">${esc(ed.x)}</textarea><div class="pterow"><button class="sbtn" data-ptsave="${esc(n.id)}" ${o.busy === n.id ? "disabled" : ""}>${o.busy === n.id ? "SAVING" : "SAVE"}</button><button class="sbtn" data-ptcancel="1">CANCEL</button></div></div>`
    : `<div class="pnc"><div class="pnh"><b>${esc(n.title)}</b>${n.date ? `<small>${esc(n.date)}</small>` : ""}${n.pin ? `<span class="pnpin">PINNED</span>` : ""}<button class="pnx pted" data-ptpin="${esc(n.id)}" title="${n.pin ? "Let the players remove it again" : "Keep it on the players' screens: they can't remove it until you unpin it"}">${n.pin ? "UNPIN" : "PIN"}</button><button class="pnx pted" data-ptedit="${esc(n.id)}" title="Change what the players see">EDIT</button><button class="pnx" data-ptdel="${esc(n.id)}" title="Remove for everyone (tap twice)">✕</button></div>${n.text ? `<div class="pnt">${esc(n.text)}</div>` : ""}${msgImgHtml(n.img)}</div>`;
  const list = gm == null ? `<div class="pne">${o.err ? esc(o.err) : "Reading the notes…"}</div>`
    : gm.length ? gm.map(card).join("") : `<div class="pne">Nothing for the players yet.</div>`;
  const say = o.say ? `<div class="pnsay ${o.sayErr ? "err" : ""}">${esc(o.say)}</div>` : "";
  const top = `<div class="ptsub">What the players see in REFERENCE → Session Notes${o.camp ? ` (${esc(o.camp)})` : ""}. Changes show on their screens right away.${o.sheet ? ` <a href="${esc(o.sheet)}" target="_blank" rel="noopener">Open the sheet</a>` : ""}</div>`;
  return top + add + say + (gm && gm.length && o.err ? `<div class="pne">${esc(o.err)}</div>` : "") + `<div class="pnlist">${list}</div>`;
}
export const PNOTES_TOOLS_CSS = `.ptsub { color:#9aa0b8; font-size:11.5px; margin:0 0 6px; line-height:1.35; } .ptsub a { color:#b8aef0; }
  .pted { font:700 10px system-ui; letter-spacing:.4px; border:1px solid #444a66 !important; border-radius:5px; padding:0 6px !important; color:#c9cde0 !important; }
  .pned { display:flex; flex-direction:column; gap:5px; }
  .pned input, .pned textarea { background:rgba(15,17,28,.7); color:#f1f3f9; border:1px solid #444a66; border-radius:6px; padding:5px 7px; font:12.5px system-ui; }
  .pned textarea { min-height:70px; resize:vertical; } .pterow { display:flex; gap:6px; }
  .gpnotes .pnlist { max-height:58vh; overflow-y:auto; padding-right:2px; }`;
