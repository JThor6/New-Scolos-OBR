// Which way the panel shows itself (Jake, Dec 24 2026): the Fight View of the character sheet, and the computer / tablet /
// phone screen modes. Pure: the page passes in what it knows.

// FIGHT VIEW. auto = the player's "AUTO FIGHT VIEW" switch (on unless they turned it off, Dec 25), open = a fight is running now,
// was = it was running last time we looked (null = just loaded), on = the Fight View is showing, byAuto = the switch opened it (not a
// tap), left = they tapped Full Sheet during this fight. Combat ending closes what it opened; a Fight View opened by hand stays.
export const fightAuto = (saved) => saved !== "0";
export function fightNext({ auto = false, open = false, was = null, on = false, byAuto = false, left = false } = {}) {
  if (!auto) return { on, byAuto };
  if (!open) return on && byAuto ? { on: false, byAuto: false } : { on, byAuto: false }; // also when the fight ended while this page was closed
  if (was || left || on) return { on, byAuto };
  return { on: true, byAuto: true };
}
// Tapping the switch. Off = the normal sheet, now, however the Fight View was opened. On = the Fight View now if there's a fight.
export const fightSwitch = ({ auto = false, open = false, on = false } = {}) => auto ? { auto: false, on: false, byAuto: false } : open && !on ? { auto: true, on: true, byAuto: true } : { auto: true, on, byAuto: false };

// SCREEN MODES
export const SCREENS = ["computer", "tablet", "phone"];
// pick = the player's own choice ("" = work it out), vw / vh = the Owlbear window (0 = it hasn't answered), touch = fingers,
// not a mouse, sw / sh = the device's own screen: a phone is a phone whatever Owlbear says, or before it says anything (Dec 25)
export function screenMode({ pick = "", vw = 0, vh = 0, touch = false, sw = 0, sh = 0 } = {}) {
  if (SCREENS.includes(pick)) return pick;
  if (touch && sw > 0 && Math.min(sw, sh || sw) < 500) return "phone";
  if (!(vw > 0) && touch) { vw = sw; vh = sh; }
  if (!(vw > 0)) return "computer";
  if (vw < 600 || (touch && Math.min(vw, vh || vw) < 500)) return "phone";
  if ((touch && vw <= 1400) || vw < 1100 || (vh > 0 && vh < 640)) return "tablet"; // a cramped laptop counts as a tablet
  return "computer";
}
// tapping the little "screen" line: auto -> computer -> tablet -> phone -> auto
export const screenStep = (pick) => { const l = ["", ...SCREENS]; return l[(l.indexOf(SCREENS.includes(pick) ? pick : "") + 1) % l.length]; };
// How wide and tall the panel asks to be. size: "S" narrow / "L" wide (the arrows button). null height = the page's own rule
export function panelSize(mode, size, vw, vh) {
  if (mode === "phone") return [Math.max(280, Math.min(520, (vw || 390) - 16)), Math.max(360, (vh || 700) - 84)];
  if (mode === "tablet") return size === "S" ? [300, Math.max(360, (vh || 760) - 70)] : [Math.max(340, Math.min(470, Math.round((vw || 900) * .55))), Math.max(360, (vh || 760) - 70)];
  return null;
}
// Text sizes on small screens: nothing under the floor, small print grows a little, big headings stay put
export const GROW = { computer: null, tablet: { k: 1.1, min: 12 }, phone: { k: 1.12, min: 12.5 } };
export function fontFor(px, mode) { const g = GROW[mode]; if (!g || !(px > 0) || px >= 18) return px; return Math.min(18, Math.max(g.min, Math.round(px * g.k * 2) / 2)); }
