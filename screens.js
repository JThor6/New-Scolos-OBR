// Computer / tablet / phone modes (Jake, Dec 24): puts a class on the page and grows the small print. Used by the panel
// and the Reference pop-out. The choice is kept in this browser ("ns.screen": "" = by itself).
import { screenMode, fontFor } from "./logic/views.js";
const KEY = "ns.screen"; let seen = { vw: 0, vh: 0 }, mode = "computer";
export const screenPick = () => { try { return localStorage.getItem(KEY) || ""; } catch { return ""; } };
export const screenNow = () => mode;
export const screenSeen = () => seen;
const orig = new WeakMap(); // a style rule -> its own size, so switching back is exact
function walk(rules) { for (const r of rules) { if (r.cssRules && !r.style) { walk(r.cssRules); continue; } const s = r.style?.fontSize;
  if (r.cssRules?.length) walk(r.cssRules); if (!s || !/^[\d.]+px$/.test(orig.get(r) || s)) continue;
  if (!orig.has(r)) orig.set(r, s); const px = parseFloat(orig.get(r)), to = fontFor(px, mode) + "px"; if (r.style.fontSize !== to) r.style.fontSize = to; } }
function fonts() { for (const sh of document.styleSheets) { let rs = null; try { rs = sh.cssRules; } catch {} if (rs) walk(rs); } }
export function screenApply() {
  const mm = (q) => !!window.matchMedia?.(q).matches, sw = window.screen?.width || 0, sh = window.screen?.height || 0;
  const touch = mm("(pointer: coarse)") || (mm("(any-pointer: coarse)") && Math.min(sw, sh) < 500); // a phone with a pen can call itself "fine"
  mode = screenMode({ pick: screenPick(), ...seen, touch, sw, sh });
  const c = document.documentElement.classList; c.toggle("scr-tablet", mode === "tablet"); c.toggle("scr-phone", mode === "phone"); fonts(); return mode;
}
// OBR = the Owlbear SDK (its viewport is the real screen; this page only sees its own little window)
export function screenWatch(OBR, changed = () => {}) {
  // Dec 25: Owlbear can stay silent while a phone is still opening the map. Ask again a few times, and when the map is ready.
  const ask = async () => { if (!OBR?.isAvailable) return { vw: innerWidth, vh: innerHeight }; const [vw, vh] = await Promise.all([OBR.viewport.getWidth(), OBR.viewport.getHeight()]); return { vw, vh }; };
  const look = async (tries = 3) => { const old = seen, was = mode; let ok = false; try { const n = await ask(); if (n.vw > 0) { seen = n; ok = true; } } catch {}
    screenApply(); changed(mode, was, old.vw !== seen.vw || old.vh !== seen.vh); if (!ok && tries > 0) setTimeout(() => look(tries - 1), 2500); };
  screenApply(); if (OBR?.isAvailable) OBR.onReady(() => { look(); try { OBR.scene.onReadyChange((r) => { if (r) look(0); }); } catch {} }); else look();
  setTimeout(fonts, 1200); // style sheets that arrive a moment later
  let t = 0; window.addEventListener("resize", () => { clearTimeout(t); t = setTimeout(() => look(0), 500); });
  window.addEventListener("storage", (e) => { if (e.key === KEY) { const was = mode; screenApply(); changed(mode, was); } });
}
export function screenSet(pick) { try { pick ? localStorage.setItem(KEY, pick) : localStorage.removeItem(KEY); } catch {} return screenApply(); }
