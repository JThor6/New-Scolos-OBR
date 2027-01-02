// GAME THEME (Jake, Dec 11 2026): the GM flips a room between New Scolos and Orb Psalm (the fantasy prequel).
// Same add-on, same rules for now; Orb Psalm swaps the look: black header, crimson title "Orb Psalm Manager",
// Castlevania (Rondo of Blood / Symphony of the Night) colours and a gothic font that stays readable.
// The choice is a room setting (everyone in the room sees it) and is copied to this browser so every pop-up
// (rolls, messages, initiative bar...) matches straight away.
import { orbSwap } from "./logic/orbcolor.js?v=20261225a";
import { DEAL_CSS, DICE_KEY, dealtDice } from "./logic/deal.js?v=20261226a";
import { DEFAULT_TERMS, mergeTerms, termRegex, swapTerms } from "./logic/orbterms.js?v=20261225a";
export const GAME_KEY = "com.newscolos/game"; // room metadata: "orb" or "" (New Scolos)
const LOCAL = "ns.game";
// Jan 1 2027: each browser TAB keeps its own game (sessionStorage; the browser-wide copy is only the first guess for a new tab). It was one
// setting for the whole browser, so an Orb Psalm room and a New Scolos room open side by side flipped each other and reloaded twice a second,
// forever: no initiative bar, wrong characters.
export const gameKeep = (orb) => { const v = orb ? "orb" : ""; try { sessionStorage.setItem(LOCAL, v); } catch {} try { localStorage.setItem(LOCAL, v); } catch {} };
export const GAMES = { scolos: { name: "New Scolos", title: "NEW SCOLOS" }, orb: { name: "Orb Psalm", title: "Orb Psalm Manager" } };

// New Scolos purple -> Orb Psalm (Dec 13 2026): every purple / blue becomes charcoal grey, silver or crimson by rule
// (logic/orbcolor.js), so nothing purple slips through. No browns. The comic fonts become Grenze.
const FONT_MAP = [["'Bangers'", "'Grenze'"], ["'Luckiest Guy'", "'Grenze'"]];
const swap = (s) => { s = orbSwap(s); for (const [a, b] of FONT_MAP) s = s.split(a).join(b); return s; };

// extra rules only Orb Psalm has: the black header and the crimson gothic title
const ORB_CSS = `
  body.orb > header, body.orb header { background:#000 !important; box-shadow:inset 0 -1px 0 #7a1420; }
  body.orb header h1 { font-family:'Grenze Gotisch', 'Grenze', serif !important; color:#a82a3c !important; letter-spacing:.5px !important;
    font-weight:600 !important; line-height:1.2 !important; text-shadow:0 0 6px rgba(168,42,60,.25), 0 1px 0 #000; }
  body.orb { --accent:#b8b8b8; --ink:#e8e8e8; --dim:#8a8a8a; --paper:rgba(8,8,8,.66); }
  body.orb.solid, body.orb .solid { background-color:#0a0a0a; }
  /* Dec 24: Orb Psalm cards have no gold, brown or neon (Jake: too fantasy): silver on charcoal, a line of dull red */
  body.orb.ap.dp, body.orb .hl.ap.dp { background:#141414 !important; border-color:#7d7d7d !important; box-shadow:none !important; } body.orb.ap.dp *, body.orb .hl.ap.dp .hlbl { color:#dcdcdc !important; text-shadow:none !important; }
  body.orb.ap.ff, body.orb .hl.ap.ff { background:#120a0b !important; border-color:#8e2130 !important; box-shadow:none !important; } body.orb.ap.ff *, body.orb .hl.ap.ff .hlbl { color:#ececec !important; text-shadow:none !important; }
  body.orb.ap.wr .lbl, body.orb.ap.wr .left { color:#cfcfcf !important; }
  body.orb.ap.dp .pn, body.orb.ap.ff .pn { color:#9a9a9a !important; }
  body.orb ::selection { background:#7a1420; color:#f2f2f2; }`;
const FONTS = "https://fonts.googleapis.com/css2?family=Grenze:wght@500;600;700&family=Grenze+Gotisch:wght@500;600;700&display=block";

// WORDS (Dec 13 2026): in Orb Psalm, sci-fi words on screen become Orb Psalm words (Stasis Chamber -> Crypt...).
// The list is DEFAULT_TERMS plus the Orb Psalm rules sheet's "Conversion" tab, saved in this browser by the main panel.
// Names people typed (campaigns, characters: text in boxes and dropdowns) are never touched; nor is anything inside
// an element marked data-noterms.
const TERMS_KEY = "ns.orbTerms";
let terms = DEFAULT_TERMS, termRe = termRegex(DEFAULT_TERMS);
function loadTerms() { try { const s = JSON.parse(localStorage.getItem(TERMS_KEY) || "null"); terms = Array.isArray(s) && s.length ? s : mergeTerms([]); } catch { terms = mergeTerms([]); } termRe = termRegex(terms); }
const SKIP = new Set(["SCRIPT", "STYLE", "TEXTAREA", "INPUT", "SELECT", "OPTION", "CODE"]);
function wordsIn(root) {
  if (!root) return;
  const ok = (el) => el && !SKIP.has(el.tagName) && !el.closest?.("[data-noterms],[contenteditable=true]");
  if (root.nodeType === 3) { if (ok(root.parentElement)) { const t = swapTerms(root.data, terms, termRe); if (t !== root.data) root.data = t; } return; }
  if (root.nodeType !== 1 || !ok(root)) return;
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n;
  while ((n = w.nextNode())) { if (!ok(n.parentElement)) continue; const t = swapTerms(n.data, terms, termRe); if (t !== n.data) n.data = t; }
  [root, ...root.querySelectorAll("[title],[placeholder]")].forEach(e => { if (!ok(e)) return; for (const a of ["title", "placeholder"]) { const v = e.getAttribute?.(a); if (v) { const t = swapTerms(v, terms, termRe); if (t !== v) e.setAttribute(a, t); } } });
}
// the main panel calls this with the Conversion tab's rows; every page picks the new list up
export function saveTerms(rows) { const m = mergeTerms(rows); try { localStorage.setItem(TERMS_KEY, JSON.stringify(m)); } catch {} terms = m; termRe = termRegex(m); if (cur === "orb") wordsIn(document.body); }

// Owlbear's own notices are drawn by Owlbear, not by our pages, so the word swap never reached them (Dec 24): every page
// that shows one in an Orb Psalm room swaps the words first
export const orbWords = (t) => { if (gameNow() !== "orb") return t; loadTerms(); return swapTerms(String(t), terms, termRe); };
export function patchNotices(OBR) { try { const n = OBR?.notification; if (!n?.show || n.__orb) return; const show = n.show.bind(n); n.show = (m, k) => show(orbWords(m), k); n.__orb = 1; } catch {} }
export const gameNow = () => { try { return (sessionStorage.getItem(LOCAL) ?? localStorage.getItem(LOCAL)) === "orb" ? "orb" : "scolos"; } catch { return "scolos"; } };
let cur = "", mo = null;
// Orb Psalm dice as dealt cards, unless this player picked the classic ones (logic/deal.js)
export const dicePick = () => { try { return localStorage.getItem(DICE_KEY) || ""; } catch { return ""; } };
export const dealtNow = () => dealtDice(gameNow(), dicePick());
export function diceLook() { document.body?.classList.toggle("dealt", dealtNow()); }
export function diceSet(p) { try { p ? localStorage.setItem(DICE_KEY, p) : localStorage.removeItem(DICE_KEY); } catch {} diceLook(); }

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
  g = g === "orb" ? "orb" : "scolos"; if (g === cur) return;
  // the game flipped while this page was open: start it fresh, so the rules sheet, types and words all match (Dec 13)
  if (cur) { cur = g; location.reload(); return; }
  cur = g; const on = g === "orb";
  if (on && !document.getElementById("nsOrbFonts")) { const l = document.createElement("link"); l.id = "nsOrbFonts"; l.rel = "stylesheet"; l.href = FONTS; document.head.appendChild(l); }
  let x = document.getElementById("nsOrbCss"); if (!x) { x = document.createElement("style"); x.id = "nsOrbCss"; x.textContent = ORB_CSS + DEAL_CSS; document.head.appendChild(x); }
  styles(on); document.querySelectorAll("[style]").forEach(e => inline(e, on));
  document.body?.classList.toggle("orb", on); diceLook();
  if (on) { loadTerms(); wordsIn(document.body); }
  // show the page once the look is on and the gothic fonts are in (never more than a moment)
  const w = document.getElementById("nsOrbWait");
  if (w) { if (!on) w.remove(); else Promise.race([document.fonts?.ready || Promise.resolve(), new Promise(r => setTimeout(r, 700))]).then(() => requestAnimationFrame(() => w.remove())); }
  const h = titleSel && document.querySelector(titleSel);
  if (h && (h.dataset.nsTitle != null || /^\s*NEW SCOLOS\s*$/i.test(h.textContent))) { if (h.dataset.nsTitle == null) h.dataset.nsTitle = h.textContent; h.textContent = on ? GAMES.orb.title : h.dataset.nsTitle; }
  if (document.title) document.title = document.title.replace(on ? /New Scolos/g : /Orb Psalm/g, on ? "Orb Psalm" : "New Scolos");
  // things drawn later (cards, rolls) get the same colours
  if (on && !mo && document.body) { mo = new MutationObserver(ms => { if (cur !== "orb") return; for (const m of ms) {
      if (m.type === "characterData") { wordsIn(m.target); continue; }
      if (m.type === "attributes") { if (m.attributeName === "style") { if (!m.target.hasAttribute("data-ns-style")) inline(m.target, true); } else wordsIn(m.target); continue; }
      m.addedNodes.forEach(n => { if (n.nodeType === 3) { wordsIn(n); return; } if (n.nodeType !== 1) return; if (n.tagName === "STYLE") styles(true); if (n.hasAttribute("style")) inline(n, true); n.querySelectorAll?.("[style]").forEach(e => inline(e, true)); wordsIn(n); }); } });
    mo.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["style", "title", "placeholder"] }); document.head && mo.observe(document.head, { childList: true }); }
}
// keep this page in step: the browser's copy right away, then the room's setting (Owlbear) as it changes
export function themeWatch(OBR, titleSel) {
  patchNotices(OBR);
  const go = () => applyGame(gameNow(), titleSel);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", go, { once: true }); else go();
  addEventListener("storage", (e) => { if (e.key === LOCAL && (e.storageArea === sessionStorage || !OBR?.isAvailable)) go(); /* this tab only: another tab can be another room */ if (e.key === DICE_KEY) diceLook(); });
  const fromRoom = (md) => { const g = md?.[GAME_KEY] === "orb" ? "orb" : "scolos"; gameKeep(g === "orb"); applyGame(g, titleSel); };
  if (OBR?.isAvailable) OBR.onReady(async () => { try { fromRoom(await OBR.room.getMetadata()); OBR.room.onMetadataChange(fromRoom); } catch {} });
  else { try { const q = new URLSearchParams(location.search).get("game"); if (q) { gameKeep(q === "orb"); go(); } } catch {} }
}
// the GM's switch: the whole room changes
export async function setGame(OBR, g) {
  // the room first (everyone else follows), then this page, which reloads into the new game
  if (OBR?.isAvailable && OBR.isReady) await OBR.room.setMetadata({ [GAME_KEY]: g === "orb" ? "orb" : "" });
  gameKeep(g === "orb");
  applyGame(g);
}
