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
  const touch = !!window.matchMedia?.("(pointer: coarse)").matches;
  mode = screenMode({ pick: screenPick(), ...seen, touch });
  const c = document.documentElement.classList; c.toggle("scr-tablet", mode === "tablet"); c.toggle("scr-phone", mode === "phone"); fonts(); return mode;
}
// OBR = the Owlbear SDK (its viewport is the real screen; this page only sees its own little window)
export function screenWatch(OBR, changed = () => {}) {
  const look = async () => { try { if (OBR?.isAvailable) seen = { vw: await OBR.viewport.getWidth(), vh: await OBR.viewport.getHeight() }; else seen = { vw: innerWidth, vh: innerHeight }; } catch {}
    const was = mode; screenApply(); changed(mode, was); };
  screenApply(); if (OBR?.isAvailable) OBR.onReady(look); else look();
  setTimeout(fonts, 1200); // style sheets that arrive a moment later
  let t = 0; window.addEventListener("resize", () => { clearTimeout(t); t = setTimeout(look, 500); });
  window.addEventListener("storage", (e) => { if (e.key === KEY) { const was = mode; screenApply(); changed(mode, was); } });
}
export function screenSet(pick) { try { pick ? localStorage.setItem(KEY, pick) : localStorage.removeItem(KEY); } catch {} return screenApply(); }
