// THE MESSAGES SCREEN (Jake, Jan 1 2027: "the UI for messages sucks", then "popped it out and it looks awful"): one screen, like texting,
// drawn by the main panel (the envelope) AND by the pop-out beside the map, so the two can never look different again. The rules are in
// logic/msgchat.js and logic/msgs.js. ctx: what the page around it knows (see msgPane).
import { msgImgHtml, msgImgOk, msgImgUrl, msgLabel, msgReadAdd, msgText, msgAdd, msgsFor, msgPinned, msgTargetOk, msgReady } from "./logic/msgs.js";
import { chatTabs, chatOf, chatThread, chatStart, chatPick, chatKey, chatEnter } from "./logic/msgchat.js";
import { pnoteSplit } from "./logic/pnotes.js";
import { myNotesGet, msgSaveBind, msgDing, msgTyping, copyText } from "./shared.js";
const MSGS = "com.newscolos/msgs", MSGDOWN = "com.newscolos/msgdown", DRAFT = "ns.msgDraft"; // DRAFT: half-written texts, so popping out (or F5) never loses one
const MSG_THEMES = [["gray", "#3a3f52"], ["purple", "#6b5aa0"], ["blue", "#3f6ea8"], ["green", "#3f8a66"], ["amber", "#a07a3a"], ["black", "#0b0b10"]];
const $ = (id) => document.getElementById(id), esc2 = (s) => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const store = { get: (k) => { try { return localStorage.getItem(k) || ""; } catch { return ""; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };
const POP_ICON = `<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M14 4h6v6M20 4l-8 8M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" fill="none" stroke="currentColor" stroke-width="2"/></svg>`;
async function encode(bmp, max, q) { // shrink a picture to fit max x max, as a JPG
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height)), cv = document.createElement("canvas"); cv.width = Math.max(1, Math.round(bmp.width * k)); cv.height = Math.max(1, Math.round(bmp.height * k));
  const g = cv.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(bmp, 0, 0, cv.width, cv.height); return { mime: "image/jpeg", data: cv.toDataURL("image/jpeg", q).split(",")[1] }; }
export const MSGPANE_CSS = `
  /* MESSAGES like texting (Jan 1 2027): the whole panel; names, the conversation, a big box to write in. Nothing under 13 px, nothing to tap under 36 px */
  .msgpane { position:fixed; left:0; right:0; top:var(--hdrH, 64px); bottom:0; z-index:40; box-sizing:border-box; display:flex; flex-direction:column; background:#100e18; color:#ececf4; font:16px/1.4 system-ui; } .msgpane[hidden], .mthread[hidden] { display:none; }
  .msgpane button { cursor:pointer; } .msgpane button:disabled { opacity:.55; cursor:default; } .msgpane button:focus-visible, .msgpane textarea:focus-visible { outline:2px solid #bb99ff; outline-offset:1px; }
  .msgpane .mhd { flex:none; display:flex; align-items:center; gap:8px; padding:10px 14px; } .msgpane .mhd b { flex:1; font:400 24px 'Bangers', system-ui; letter-spacing:1px; color:#bb99ff; } body.orb .msgpane .mhd b { font:600 26px 'Grenze Gotisch', 'Grenze', serif; letter-spacing:.5px; color:#c23a4e; }
  .mib { flex:none; width:42px; height:42px; display:inline-flex; align-items:center; justify-content:center; padding:0; border-radius:10px; border:1px solid #3d3858; background:#1a1727; color:#dcdae8; font:700 16px system-ui; } .mib.lg { width:52px; height:52px; }
  .mbtn { flex:none; min-height:36px; padding:0 12px; border-radius:9px; border:1px solid #3d3858; background:#1a1727; color:#e4e2ee; font:600 14px system-ui; } .mbtn.lg { min-height:52px; font-size:15px; border-radius:12px; }
  .mib:hover, .mbtn:hover, .mname:hover { border-color:#8a78c8; } .mib.on, .mbtn.on, .mname.on { background:#3b2f66; border-color:#8a78c8; color:#fff; } .mbtn.arm { border-color:#d9a24a; color:#ffc46b; }
  .mset { flex:none; display:flex; flex-direction:column; gap:10px; padding:12px 14px; border-top:1px solid #2b2740; background:#161321; font-size:15px; } .mset > div { display:flex; align-items:center; justify-content:space-between; gap:12px; }
  .mdots { display:flex; gap:8px; } .mdot { width:30px; height:30px; padding:0; border-radius:50%; border:2px solid rgba(255,255,255,.25); } .mdot.on { border-color:#fff; }
  .mtabs { flex:none; display:grid; grid-template-columns:repeat(auto-fill, minmax(104px, 1fr)); gap:8px; padding:4px 14px 12px; max-height:176px; overflow-y:auto; }
  .mname { position:relative; min-height:46px; min-width:0; padding:4px 8px; border-radius:10px; border:1px solid #3d3858; background:#1a1727; color:#dcdae8; font:700 15px system-ui; overflow-wrap:anywhere; } .mname.away { border-style:dashed; color:#aaa7bd; } .mname.sev { font-weight:600; color:#b9b5cc; } .mname.on { color:#fff; }
  .mname i { position:absolute; top:3px; right:3px; min-width:20px; box-sizing:border-box; padding:0 5px; border-radius:10px; background:#c9b8ff; color:#15112a; font:800 13px/20px system-ui; text-align:center; }
  .mthread { flex:1; min-height:0; overflow-y:auto; padding:14px; border-top:1px solid #2b2740; display:flex; flex-direction:column; gap:14px; } .mthread::before { content:""; flex:1 1 0; } .mnone { margin:auto; padding:0 20px; color:#aaa7bd; text-align:center; }
  .mb { flex:none; display:flex; flex-direction:column; align-items:flex-start; gap:4px; } .mb.out { align-items:flex-end; }
  .mbt { max-width:min(84%, 560px); box-sizing:border-box; padding:10px 14px; border-radius:14px; border:1px solid #5b4f9a; background:#2b2350; } .mb.out .mbt { background:#232130; border-color:#413d58; } .mbt b { display:block; font:700 13px system-ui; color:#c9b8ff; margin-bottom:2px; } .mbt span { white-space:pre-wrap; overflow-wrap:anywhere; }
  .mb small { display:flex; align-items:center; gap:8px; font:13px system-ui; color:#aaa7bd; } .mb small button { padding:4px 0; border:0; background:none; color:#c9c5de; font:13px system-ui; text-decoration:underline; }
  .mbup { display:flex; align-items:center; gap:10px; } .mbup i { font:600 14px system-ui; color:#c9b8ff; } .mbup button { min-height:36px; padding:0 14px; border-radius:9px; border:1px solid #8a78c8; background:#1a1727; color:#fff; font:600 14px system-ui; }
  .mcomp { flex:none; display:flex; flex-direction:column; gap:8px; padding:10px 14px 14px; border-top:1px solid #2b2740; background:#161321; } .mcomp.big { flex:1; min-height:0; } .mcomp.drag { outline:2px dashed #8a78c8; outline-offset:-4px; }
  .mhint { display:flex; align-items:center; gap:8px; } .mhint label { flex:1; font:600 14px system-ui; color:#c9c5de; text-transform:none; letter-spacing:0; }
  .mcomp textarea { width:100%; box-sizing:border-box; height:96px; resize:none; padding:11px 13px; border-radius:12px; border:1px solid #4d4770; background:#0a0910; color:#f4f3fa; font:17px/1.45 system-ui; } .mcomp textarea::placeholder { color:#9a97ad; } .mcomp.big textarea { flex:1; min-height:0; font-size:19px; line-height:1.5; }
  .mgorow { display:flex; gap:8px; } .mgo { flex:1; min-width:0; min-height:52px; padding:4px 10px; border-radius:12px; border:1px solid #8a78c8; background:#4a3d80; color:#fff; font:800 17px system-ui; overflow-wrap:anywhere; } .mgo:hover { background:#58499a; } body.orb .mgo { background:#c9c9c9; border-color:#c9c9c9; color:#0a0a0a; } body.orb .mgo:hover { background:#dedede; }
  .mpicrow { display:flex; align-items:center; gap:10px; font-size:14px; } .mpicrow img { width:72px; height:54px; object-fit:cover; border-radius:8px; border:1px solid #3d3858; } .mpst { flex:1; } .mpst.err { color:#ff9aa8; }
  .msay { font:600 14px system-ui; color:#b9e8c9; } .msay.err { color:#ff9aa8; } .mcount { text-align:right; font:13px system-ui; color:#aaa7bd; } .mcount:empty { display:none; }
  .mkeep { display:flex; gap:8px; }
  .msgpane.pop { position:static; height:100%; background:transparent; } .msgpane.pop .mtabs { padding-top:12px; grid-template-columns:repeat(auto-fill, minmax(70px, 1fr)); gap:6px; } .msgpane.pop .mname { padding:4px 3px; font-size:14px; }`;
// ctx: OBR, gm() and me() (known once Owlbear is ready), el() the element to draw in, room(), who() the character's name, post(body) to the Sheet Bridge,
// noteSave(title, text, img) -> ok, onSaved(), onClose(), onPop(), pop: it's the pop-out
export function msgPane(ctx) {
  const { OBR, gm, me } = ctx, msgSeenKey = () => "ns.msgSeen:" + ctx.room();
  // Dec 14 (Jake): a picture with the message. Saved to Drive as soon as it's picked (so SEND is quick); the message keeps
  // only its file id. msgBox().pic: { prev: small preview, id: Drive file id once saved, busy, err }
  const msgBoxes = {}, msgBox = () => msgBoxes[chatKey(msgTo)] ||= { text: "", pic: null }; // what's half-written, per conversation (logic/msgchat.js)
  let msgSeveral = false, msgBig = false, msgSet = false, msgNew = new Set(), msgShown = ""; // writing to several · the big page · settings open · ids not looked at yet · the conversation last drawn
  let msgPn = false; // Dec 14: the GM's message to everyone is also saved to the players' Session Notes (off after each send)
  const dingOff = () => { try { return localStorage.getItem("ns.msgDingOff") === "1"; } catch { return false; } };
  let msgMd = {}, msgOpen = false, msgTo = new Set(["all"]), msgStay = store.get("ns.msgFade") !== "1", msgSay = "", msgErr = false, msgBusy = false, msgPlayers = [];
  try { for (const [k, text] of Object.entries(JSON.parse(store.get(DRAFT) || "{}"))) msgBoxes[k] = { text: String(text), pic: null }; } catch {}
  const draftSave = () => store.set(DRAFT, JSON.stringify(Object.fromEntries(Object.entries(msgBoxes).filter(([, b]) => b.text).map(([k, b]) => [k, b.text]))));
  // Messages from someone else not looked at yet. was: the list before this change (only what came in since counts)
  const msgReadIds = () => { try { return JSON.parse(localStorage.getItem("ns.msgRead") || "[]"); } catch { return []; } };
  function msgFresh(was) { const mine = gm() ? "gm" : me(), old = new Set((was || []).map(m => m.id)), rd = new Set(msgReadIds()), seen = +store.get(msgSeenKey()) || 0;
    for (const m of msgsFor(msgMd[MSGS], me(), gm())) if (m.from !== mine && !rd.has(m.id) && (was ? !old.has(m.id) : m.ts > seen)) msgNew.add(m.id); }
  const msgTime = (ts) => { const d = new Date(ts), t = d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }); return d.toDateString() === new Date().toDateString() ? t : d.toLocaleDateString([], { weekday: "short" }) + " " + t; };
  function msgDraw() {
    const p = ctx.el(); if (!p) return;
    const room = ctx.room(), list = msgsFor(msgMd[MSGS], me(), gm()), pin = msgPinned(msgMd[MSGS], msgMd[MSGDOWN] || ""), hid = store.get("ns.msgHide"), mine = gm() ? "gm" : me();
    const tabs = gm() ? chatTabs(list, msgPlayers) : [], all = gm() && msgTo.has("all"), max = gm() ? 1000 : 300, box = msgBox(), pic = box.pic, big = msgBig && all, th = store.get("ns.msgTheme") || "gray";
    const thread = chatThread(list, [...msgTo], gm(), tabs), names = tabs.filter(t => msgTo.has(t.id)).map(t => t.name), to = all ? "everyone" : !gm() ? "the GM" : names.length > 2 ? `${names.length} players` : names.join(" and ") || "a player";
    // everything on screen now counts as read
    const saw = thread.filter(m => m.from !== mine && !big).map(m => m.id), rd = msgReadIds(), add = saw.filter(x => !rd.includes(x)); saw.forEach(x => msgNew.delete(x));
    if (add.length) try { localStorage.setItem("ns.msgRead", JSON.stringify(msgReadAdd(rd, add))); } catch {} if (!msgNew.size) store.set(msgSeenKey(), String(Date.now()));
    const nNew = (id) => list.filter(m => msgNew.has(m.id) && chatOf(m) === id).length;
    // a message coming in must not take the keyboard, the cursor or the place in the list away
    const was = $("msgTx"), cur = was && document.activeElement === was ? [was.selectionStart, was.selectionEnd, was.scrollTop] : null, key = chatKey(msgTo), th0 = $("msgThread"), fromEnd = th0 && msgShown === key ? th0.scrollHeight - th0.scrollTop - th0.clientHeight : 0, top0 = th0?.scrollTop || 0;
    const saved = new Set(myNotesGet(room).map(n => n?.mid).filter(Boolean));
    const bubble = (m) => { const out = m.from === mine, up = pin?.id === m.id, meta = [msgTime(m.ts), m.to === "all" ? (gm() ? "" : "To everyone") : out ? (gm() ? `only ${esc2(m.toName)} sees this` : "only the GM sees this") : "only you see this", m.pn ? "in Session Notes" : ""].filter(Boolean);
      return `<div class="mb ${out ? "out" : ""} ${m.to === "all" ? "" : "priv"}"><div class="mbt">${!out && gm() ? `<b>${esc2(m.fromName)}</b>` : ""}${m.text ? `<span>${esc2(m.text)}</span>` : ""}${msgImgHtml(m.img)}</div>
        ${up ? `<div class="mbup"><i>${!gm() && hid === m.id ? "Hidden on your screen" : gm() ? "On everyone's screen now" : "On your screen now"}</i>${gm() ? `<button id="msgDown" title="Take this message off everyone's screen. It stays here">Take it down</button>` : hid === m.id ? `<button id="msgShow">Show it again</button>` : ""}</div>` : ""}
        <small>${meta.join(" · ")}${out ? "" : `<button data-msave="${esc2(m.id)}" ${saved.has(m.id) ? "disabled" : ""}>${saved.has(m.id) ? "✓ In my notes" : "Save to my notes"}</button>`}</small></div>`; };
    p.innerHTML = `${ctx.pop ? "" : `<div class="mhd"><b>Messages</b><button class="mib ${msgSet ? "on" : ""}" id="msgSetB" title="Color, sound and clearing the list" aria-label="Message settings"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/></svg></button><button class="mib" id="msgPop" title="Pop the messages out beside the map" aria-label="Pop out">${POP_ICON}</button><button class="mib" id="msgX" title="Close" aria-label="Close messages">✕</button></div>`}
      ${msgSet ? `<div class="mset"><div><span>Message color on your screen</span><span class="mdots">${MSG_THEMES.map(([t, col]) => `<button class="mdot ${th === t ? "on" : ""}" data-mth="${t}" title="${t[0].toUpperCase() + t.slice(1)}" aria-label="${t}" style="background:${col}"></button>`).join("")}</span></div>
        <div><span>Ding when a message comes in</span><button class="mbtn ${dingOff() ? "" : "on"}" id="msgDingB">${dingOff() ? "Off" : "On"}</button></div>${gm() && list.length ? `<div><span>Empty the list for everyone. Session Notes stay</span><button class="mbtn" id="msgClrAll">Clear all</button></div>` : ""}${ctx.pop && list.length ? `<div><span>Keep a copy of the whole list</span><span class="mkeep"><button class="mbtn" id="msgCopy">Copy</button><button class="mbtn" id="msgFile">Save file</button></span></div>` : ""}</div>` : ""}
      ${gm() ? `<div class="mtabs">${tabs.map(t => { const n = nNew(t.id); return `<button class="mname ${msgTo.has(t.id) ? "on" : ""} ${t.away ? "away" : ""}" data-mto="${esc2(t.id)}" aria-pressed="${msgTo.has(t.id)}" ${t.away ? `title="Not in the room right now. They see it when they're back"` : ""}>${esc2(t.name)}${n ? `<i>${n}</i>` : ""}</button>`; }).join("")}${tabs.length > 2 ? `<button class="mname sev ${msgSeveral ? "on" : ""}" id="msgSev" aria-pressed="${msgSeveral}" title="Write one private message to more than one player">Several…</button>` : ""}</div>` : ""}
      <div class="mthread" id="msgThread" ${big ? "hidden" : ""}>${thread.length ? thread.map(bubble).join("") : `<div class="mnone">${all ? "Nothing sent to the table yet." : gm() ? tabs.length < 2 ? "No players in the room right now." : `Nothing between you and ${esc2(to)} yet.` : "No messages yet. What you write here goes only to the GM."}</div>`}</div>
      <div class="mcomp ${big ? "big" : ""}" id="msgComp">${msgSay ? `<div class="msay ${msgErr ? "err" : ""}" role="status">${esc2(msgSay)}</div>` : ""}
        <div class="mhint"><label for="msgTx">${all ? "Shows to everyone" : gm() ? `Private. Only ${esc2(to)} ${names.length > 1 ? "see" : "sees"} it` : "Private. Only the GM sees it"}</label>${all ? `<button class="mbtn ${msgPn ? "on" : ""}" data-mpn="1" title="Also keep it in the players' Session Notes, so they can read it again">${msgPn ? "✓ " : ""}Save to notes</button><button class="mbtn" id="msgBigB" title="${big ? "Back to the conversation" : "A full page to write on, for read-aloud text"}">${big ? "⤡ Smaller" : "⤢ Big page"}</button>` : ""}</div>
        ${pic ? `<div class="mpicrow">${pic.prev ? `<img src="${pic.prev}" alt="">` : ""}<span class="mpst ${pic.err ? "err" : ""}">${pic.err ? esc2(pic.err) : pic.busy ? "Saving the picture…" : "✓ Picture goes with this message"}</span><button class="mbtn" id="msgPicX">Remove</button></div>` : ""}
        <textarea id="msgTx" maxlength="${max}" placeholder="${all ? "Read-aloud text, or drop a picture" : gm() ? "Write here, or drop a picture. Enter sends it" : "Write here. Enter sends it"}">${esc2(box.text)}</textarea>
        <div class="mgorow">${gm() ? `<button class="mib lg" id="msgPicB" title="Add a picture (or drop or paste one)" aria-label="Add a picture"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 16l5-5 4 4 3-3 6 5"/><circle cx="16" cy="9.5" r="1.4"/></svg></button><input type="file" id="msgPicF" accept="image/*" hidden>` : ""}<button class="mbtn lg" id="msgStayB" title="Tap to switch: it stays on their screen until it's closed, or fades by itself">${msgStay ? "Stays up" : "Fades"}</button><button class="mgo" id="msgGo" ${msgBusy || pic?.busy ? "disabled" : ""}>${msgBusy ? "Sending…" : `Send to ${esc2(to)}`}</button></div><div class="mcount" id="msgN"></div></div>`;
    const tx = $("msgTx"), tr = $("msgThread");
    const fit = () => { if (!big) { tx.style.height = "auto"; tx.style.height = Math.min(Math.max(96, tx.scrollHeight + 2), Math.round(p.clientHeight * .4)) + "px"; } $("msgN").textContent = box.text.length > max * .7 ? `${box.text.length} / ${max}` : ""; };
    fit(); if (cur) { tx.focus({ preventScroll: true }); try { tx.setSelectionRange(cur[0], cur[1]); } catch {} tx.scrollTop = cur[2]; }
    if (!big) { const end = () => { tr.scrollTop = msgShown === key && fromEnd > 60 ? top0 : tr.scrollHeight; }; end(); if (!(msgShown === key && fromEnd > 60)) tr.querySelectorAll("img").forEach(im => ["load", "error"].forEach(ev => im.addEventListener(ev, end, { once: true }))); msgShown = key; }
    tx.oninput = () => { box.text = tx.value; draftSave(); if (msgSay) { msgSay = ""; p.querySelector(".msay")?.remove(); } fit(); };
    tx.onkeydown = (e) => { if (chatEnter(e, all)) { e.preventDefault(); msgSend(); } };
    msgTyping(tx); // Dec 15: new cards wait while you type (they'd take the keyboard)
    const on = (id, f) => { if ($(id)) $(id).onclick = f; };
    on("msgX", ctx.onClose); on("msgSetB", () => { msgSet = !msgSet; msgDraw(); }); on("msgPop", () => { draftSave(); ctx.onPop(); });
    p.querySelectorAll("[data-mth]").forEach(b => b.onclick = () => { store.set("ns.msgTheme", b.dataset.mth); p.querySelectorAll("[data-mth]").forEach(x => x.classList.toggle("on", x === b)); });
    on("msgDingB", () => { try { localStorage.setItem("ns.msgDingOff", dingOff() ? "" : "1"); } catch {} if (!dingOff()) msgDing(""); msgDraw(); });
    const go = (f) => { f(); msgSay = ""; msgDraw(); $("msgTx").focus({ preventScroll: true }); };
    p.querySelectorAll("[data-mto]").forEach(b => b.onclick = () => go(() => { if (b.dataset.mto === "all") msgSeveral = false; msgTo = chatPick(msgTo, b.dataset.mto, msgSeveral); }));
    on("msgSev", () => go(() => { msgSeveral = !msgSeveral; if (msgSeveral && msgTo.has("all")) msgTo = new Set([tabs[1].id]); else if (!msgSeveral && msgTo.size > 1) msgTo = new Set([[...msgTo][0]]); }));
    p.querySelectorAll("[data-mpn]").forEach(b => b.onclick = () => go(() => { msgPn = !msgPn; }));
    on("msgBigB", () => go(() => { msgBig = !msgBig; }));
    on("msgStayB", () => go(() => { msgStay = !msgStay; store.set("ns.msgFade", msgStay ? "" : "1"); }));
    on("msgGo", msgSend);
    if (gm()) { const comp = $("msgComp"), f = $("msgPicF"); on("msgPicB", () => f.click()); on("msgPicX", () => go(() => { box.pic = null; }));
      f.onchange = () => { if (f.files?.[0]) msgPicLoad(f.files[0]); };
      p.ondragover = (e) => { if ([...(e.dataTransfer?.items || [])].some(i => i.kind === "file")) { e.preventDefault(); comp.classList.add("drag"); } };
      p.ondragleave = () => comp.classList.remove("drag");
      p.ondrop = (e) => { const fl = [...(e.dataTransfer?.files || [])].find(x => /^image\//.test(x.type)); if (!fl) return; e.preventDefault(); comp.classList.remove("drag"); msgPicLoad(fl); }; }
    msgSaveBind(tr, room, () => list, () => { msgDraw(); ctx.onSaved?.(); });
    // Dec 16 (Jake): the GM empties the message history for everyone (a clean start each game). The GM's Session Notes
    // and each player's MY NOTES are kept.
    on("msgClrAll", async () => { const b = $("msgClrAll");
      if (!b.classList.contains("arm")) { b.classList.add("arm"); b.textContent = "Tap again"; setTimeout(() => { if (b.isConnected && !b.disabled) { b.classList.remove("arm"); b.textContent = "Clear all"; } }, 4000); return; }
      b.disabled = true; b.textContent = "Clearing…";
      try { await OBR.room.setMetadata({ [MSGS]: [], [MSGDOWN]: null }); msgMd = { ...msgMd, [MSGS]: [], [MSGDOWN]: null }; msgSay = "✓ Messages cleared for everyone."; msgErr = false; }
      catch (e) { msgSay = "Couldn't clear it: " + (e?.message || e); msgErr = true; }
      msgDraw(); });
    if (ctx.pop) { const text = () => `${document.title.includes("Orb") ? "Orb Psalm" : "New Scolos"} · Messages · saved ${new Date().toLocaleString()}\n\n` + list.slice().reverse().map(m => `${new Date(m.ts).toLocaleString([], { weekday: "short", hour: "numeric", minute: "2-digit" })} · ${msgLabel(m, me(), gm())}\n${m.text || ""}${m.img ? `\n[picture] ${msgImgUrl(m.img)}` : ""}`).join("\n\n") + "\n";
      on("msgCopy", async () => { const b = $("msgCopy"); b.textContent = await copyText(text()) ? "✓ Copied" : "✕ Blocked"; });
      on("msgFile", () => { const a = document.createElement("a"), t = new Date(); a.href = URL.createObjectURL(new Blob([text()], { type: "text/plain" })); a.download = `Messages ${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}.txt`;
        document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); $("msgFile").textContent = "✓ Saved"; }); }
    on("msgShow", () => { store.set("ns.msgHide", ""); try { localStorage.setItem("ns.msgShow", String(Date.now())); } catch {} msgDraw(); });
    on("msgDown", async () => { await OBR.room.setMetadata({ [MSGDOWN]: pin.id }).catch(() => {}); });
  }
  async function msgSend() {
    const box = msgBox(), raw = box.text, pic = box.pic, text = msgText(raw, gm()), img = gm() && msgImgOk(pic?.id) ? pic.id : "";
    if (!msgReady(text, img) || msgBusy || pic?.busy) return;
    const targets = gm() ? [...msgTo] : ["gm"]; if (!targets.every(t => msgTargetOk(t, gm()))) return;
    msgBusy = true; msgSay = ""; msgDraw();
    try { const who = gm() ? "GM" : [ctx.who(), await OBR.player.getName().catch(() => "")].filter(Boolean).join(" · ") || "A player";
      const md = await OBR.room.getMetadata(), tabs = gm() ? chatTabs(md[MSGS], msgPlayers) : []; let l = md[MSGS];
      for (const to of targets) { const toName = to === "all" ? "everyone" : to === "gm" ? "GM" : tabs.find(x => x.id === to)?.name || "a player";
        l = msgAdd(l, { id: crypto.randomUUID().slice(0, 8), ts: Date.now(), from: gm() ? "gm" : me(), fromName: who, to, toName, text, ...(img ? { img } : {}), stay: msgStay, /* Dec 15: private ones fade or stay too */ ...(gm() && to === "all" && msgPn ? { pn: 1 } : {}) }); }
      await OBR.room.setMetadata({ [MSGS]: l, ...(gm() && targets[0] === "all" && msgStay ? { [MSGDOWN]: "" } : {}) });
      if (box.text === raw) { box.text = ""; draftSave(); } if (box.pic === pic) box.pic = null; msgErr = false; msgBig = false; // typed on while it was sending: that stays
      msgSay = targets[0] === "all" ? (msgStay ? "" : "✓ Sent. It fades by itself.") : "✓ Sent."; // staying up: the message itself says so
      // Dec 14: saved to the players' Session Notes too (the message itself is already out)
      if (gm() && targets[0] === "all" && msgPn) { const sp = pnoteSplit(text), ok = await ctx.noteSave(sp.title, sp.text, img); // Dec 15: the picture goes along
        msgPn = false; // one message at a time (Jan 1: this sat inside the comment, so every later message was saved too)
        msgSay = ok ? "✓ Saved to Session Notes too." : "Sent, but not saved to Session Notes: the Sheet Bridge didn't take it."; if (!ok) msgErr = true; }
    } catch (x) { msgErr = true; msgSay = "Didn't send: " + (x?.message || x); }
    msgBusy = false; msgMd = await OBR.room.getMetadata().catch(() => msgMd); msgDraw();
    try { $("msgTx")?.focus(); } catch {} // Dec 15 (Panda): straight back to typing after SEND
  }
  // Pick, drop or paste a picture: shrink it (1600 px, JPG) and save it to Drive right away through the Sheet Bridge
  async function msgPicLoad(file) {
    if (!gm() || !file || !/^image\//.test(file.type)) return;
    const box = msgBox(); let bmp; try { bmp = await createImageBitmap(file); } catch { box.pic = { prev: "", err: "Chrome can't open that picture. Save it as a JPG or PNG and try again." }; return msgDraw(); }
    const pv = await encode(bmp, 160, 0.8), mine = { prev: `data:${pv.mime};base64,${pv.data}`, busy: true };
    box.pic = mine; msgDraw();
    try { const big = await encode(bmp, 1600, 0.86);
      const r = await ctx.post({ msgPic: { mime: big.mime, data: big.data, name: file.name || "Picture" } });
      if (box.pic !== mine) return; // taken off (or another picked) while it saved
      if (!r?.ok || !msgImgOk(r.picId)) throw new Error(/nothing to change|main sheet|could not find|unknown/i.test(r?.error || "") ? "the Sheet Bridge needs its new version (Dec 14d)" : r?.error || "no answer");
      box.pic = { prev: mine.prev, id: r.picId };
    } catch (e) { if (box.pic === mine) box.pic = { prev: mine.prev, err: "Couldn't save the picture: " + (e?.message || e) }; }
    if (msgOpen) msgDraw();
  }
  // paste a picture (Ctrl+V) while the GM's Messages panel is open
  document.addEventListener("paste", (e) => { if (!gm() || !msgOpen) return;
    const f = [...(e.clipboardData?.files || [])].find(x => /^image\//.test(x.type)); if (!f) return;
    e.preventDefault(); msgPicLoad(new File([f], f.name && f.name !== "image.png" ? f.name : "Pasted picture.png", { type: f.type })); });
  const players = async (ps) => { if (gm()) msgPlayers = (ps || await OBR.party.getPlayers().catch(() => [])).filter(x => x.role !== "GM"); };
  return {
    async open(md) { msgOpen = true; msgMd = md || {}; msgNew = new Set(); msgFresh(); msgSay = ""; msgSet = false; msgShown = ""; if (gm()) { try { await players(); } catch {} msgTo = new Set(chatStart(msgMd[MSGS], msgNew, [...msgTo])); } msgDraw(); },
    close() { msgOpen = false; },
    sync(md) { const was = msgMd; msgMd = md || {}; if (!msgOpen || JSON.stringify([was[MSGS], was[MSGDOWN]]) === JSON.stringify([msgMd[MSGS], msgMd[MSGDOWN]])) return; msgFresh(was[MSGS] || []); msgDraw(); },
    async party(ps) { await players(ps); if (msgOpen) msgDraw(); },
    redraw() { if (msgOpen) msgDraw(); }, settings() { msgSet = !msgSet; msgDraw(); return msgSet; },
  };
}
