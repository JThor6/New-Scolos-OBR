// GAME THEME (Jake, Dec 11 2026): the GM flips a room between New Scolos and Orb Psalm (the fantasy prequel).
// Same add-on, same rules for now; Orb Psalm swaps the look: black header, crimson title "Orb Psalm Manager",
// Castlevania (Rondo of Blood / Symphony of the Night) colours and a gothic font that stays readable.
// The choice is a room setting (everyone in the room sees it) and is copied to this browser so every pop-up
// (rolls, messages, initiative bar...) matches straight away.
export const GAME_KEY = "com.newscolos/game"; // room metadata: "orb" or "" (New Scolos)
const LOCAL = "ns.game";
export const GAMES = { scolos: { name: "New Scolos", title: "NEW SCOLOS" }, orb: { name: "Orb Psalm", title: "Orb Psalm Manager" } };

// New Scolos purple -> Orb Psalm: ashen bone, wine and old parchment on near-black. Plus/minus greens and reds stay.
const MAP = [
  ["#bb99ff", "#aaa296"], ["#9d86ff", "#857e73"], ["#c9b8ff", "#cdc5b6"], ["#c7b6ff", "#cdc5b6"], ["#c9b8f5", "#cdc5b6"],
  ["#e6dcff", "#efe4cc"], ["#d9ccff", "#e8d9b8"], ["#e4dcff", "#efe4cc"], ["#ddd5f3", "#e8dcc4"], ["#f0eaff", "#f3ead6"],
  ["#e6defa", "#efe4cc"], ["#e2d8ff", "#ece0c6"], ["#444a66", "#4f2a2f"], ["#4a4466", "#52292f"], ["#6b5aa0", "#8c2a36"],
  ["#3a3d55", "#3b2226"], ["#333a55", "#352022"], ["#1e1830", "#1b0c0f"], ["#1b1e2e", "#170b0d"], ["#3d3460", "#4c1820"],
  ["#4a4170", "#5c1f28"], ["#8a82a8", "#8f8880"], ["#9aa0b8", "#8f8880"], ["#f1f3f9", "#ede3cf"], ["#e8eaf5", "#e8dcc4"],
  ["#2c2548", "#2e1216"], ["#2e2a48", "#2f1418"], ["#2e2450", "#33131a"], ["#24223a", "#241013"], ["#2a1f4a", "#2e1117"],
  ["#2f3350", "#33191c"], ["#2e1a4d", "#33121a"], ["#2c1d4f", "#311219"], ["#2a2445", "#2c1316"], ["#262a40", "#2a1215"], ["#2b2f45", "#2d1316"],
  ["rgba(15,17,28", "rgba(14,6,8"], ["rgba(187,153,255", "rgba(170,162,150"], ["rgba(91,63,158", "rgba(122,24,38"],
  ["rgba(60,38,110", "rgba(92,20,30"], ["rgba(40,36,64", "rgba(30,12,14"], ["rgba(61,52,96", "rgba(76,24,32"],
  ["rgba(60,40,130", "rgba(110,22,34"], ["rgba(10,12,20", "rgba(10,4,6"],
  ["'Bangers'", "'Grenze'"], ["'Luckiest Guy'", "'Grenze'"],
];
const swap = (s) => { for (const [a, b] of MAP) s = s.split(a).join(b).split(a.toUpperCase()).join(b); return s; };

// extra rules only Orb Psalm has: the black header and the crimson gothic title
const ORB_CSS = `
  body.orb > header, body.orb header { background:#050203 !important; border-bottom:1px solid #5a141d; }
  body.orb header h1 { font-family:'Grenze Gotisch', 'Grenze', serif !important; color:#c41e3a !important; letter-spacing:.5px !important;
    font-weight:600 !important; text-shadow:0 0 6px rgba(196,30,58,.35), 0 1px 0 #000; }
  body.orb { --accent:#aaa296; --ink:#ede3cf; --dim:#8f8880; --paper:rgba(14,6,8,.62); }
  body.orb.solid, body.orb .solid { background-color:#0b0506; }
  body.orb ::selection { background:#6e1826; color:#f3ead6; }`;
const FONTS = "https://fonts.googleapis.com/css2?family=Grenze:wght@500;600;700&family=Grenze+Gotisch:wght@500;600;700&display=swap";

export const gameNow = () => { try { return localStorage.getItem(LOCAL) === "orb" ? "orb" : "scolos"; } catch { return "scolos"; } };
let cur = "", mo = null;

function inline(el, on) {
  const o = el.getAttribute("data-ns-style");
  if (on) { const s = o ?? el.getAttribute("style") ?? ""; const t = swap(s); if (t !== s) { if (o == null) el.setAttribute("data-ns-style", s); el.setAttribute("style", t); } }
  else if (o != null) { el.setAttribute("style", o); el.removeAttribute("data-ns-style"); }
}
function styles(on) {
  document.querySelectorAll("style:not(#nsOrbCss)").forEach(st => {
    if (on) { if (st.dataset.nsOrig == null) st.dataset.nsOrig = st.textContent; const t = swap(st.dataset.nsOrig); if (st.textContent !== t) st.textContent = t; }
    else if (st.dataset.nsOrig != null) { st.textContent = st.dataset.nsOrig; delete st.dataset.nsOrig; }
  });
}
// put a game's look on this page (titleSel: the page's big title, if it has one)
export function applyGame(g, titleSel = "header h1") {
  g = g === "orb" ? "orb" : "scolos"; if (g === cur) return; cur = g; const on = g === "orb";
  if (on && !document.getElementById("nsOrbFonts")) { const l = document.createElement("link"); l.id = "nsOrbFonts"; l.rel = "stylesheet"; l.href = FONTS; document.head.appendChild(l); }
  let x = document.getElementById("nsOrbCss"); if (!x) { x = document.createElement("style"); x.id = "nsOrbCss"; x.textContent = ORB_CSS; document.head.appendChild(x); }
  styles(on); document.querySelectorAll("[style]").forEach(e => inline(e, on));
  document.body?.classList.toggle("orb", on);
  const h = titleSel && document.querySelector(titleSel);
  if (h && (h.dataset.nsTitle != null || /^\s*NEW SCOLOS\s*$/i.test(h.textContent))) { if (h.dataset.nsTitle == null) h.dataset.nsTitle = h.textContent; h.textContent = on ? GAMES.orb.title : h.dataset.nsTitle; }
  if (document.title) document.title = document.title.replace(on ? /New Scolos/g : /Orb Psalm/g, on ? "Orb Psalm" : "New Scolos");
  // things drawn later (cards, rolls) get the same colours
  if (on && !mo && document.body) { mo = new MutationObserver(ms => { if (cur !== "orb") return; for (const m of ms) {
      if (m.type === "attributes") { if (!m.target.hasAttribute("data-ns-style")) inline(m.target, true); continue; }
      m.addedNodes.forEach(n => { if (n.nodeType !== 1) return; if (n.tagName === "STYLE") styles(true); if (n.hasAttribute("style")) inline(n, true); n.querySelectorAll?.("[style]").forEach(e => inline(e, true)); }); } });
    mo.observe(document.body, { childList: true, subtree: true }); document.head && mo.observe(document.head, { childList: true }); }
}
// keep this page in step: the browser's copy right away, then the room's setting (Owlbear) as it changes
export function themeWatch(OBR, titleSel) {
  const go = () => applyGame(gameNow(), titleSel);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", go, { once: true }); else go();
  addEventListener("storage", (e) => { if (e.key === LOCAL) go(); });
  const fromRoom = (md) => { const g = md?.[GAME_KEY] === "orb" ? "orb" : "scolos"; try { localStorage.setItem(LOCAL, g === "orb" ? "orb" : ""); } catch {} applyGame(g, titleSel); };
  if (OBR?.isAvailable) OBR.onReady(async () => { try { fromRoom(await OBR.room.getMetadata()); OBR.room.onMetadataChange(fromRoom); } catch {} });
  else { try { const q = new URLSearchParams(location.search).get("game"); if (q) { localStorage.setItem(LOCAL, q === "orb" ? "orb" : ""); go(); } } catch {} }
}
// the GM's switch: the whole room changes
export async function setGame(OBR, g) {
  try { localStorage.setItem(LOCAL, g === "orb" ? "orb" : ""); } catch {}
  applyGame(g);
  if (OBR?.isAvailable && OBR.isReady) await OBR.room.setMetadata({ [GAME_KEY]: g === "orb" ? "orb" : "" });
}
