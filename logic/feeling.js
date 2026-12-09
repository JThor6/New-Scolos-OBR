// Mentalist: Mind Touch → Plant a Feeling (Jake, Dec 8-9 2026)
// Plant a feeling: the player types what they plant (one word is fine: trust, doubt, fear, hunger...). Roll Insight
//   against the target's Intellect (opposed: the target rolls Intellect).
//   Fits the moment (+1): something that goes with what's happening, like trust from a friend.
//   Against the moment (-2): goes against the scene, more like an attack on their mind.
//   It's announced to the table. The target acts on it like a real feeling, not an order.
// Pushing it: one feeling in everyone in a small room. One Insight roll at -2 against the highest Intellect in the room.
//   The GM picks who resists (the highest Intellect on the table is suggested; ties are offered) or types an Intellect for
//   someone who isn't on the table. Win: the whole room feels it. Lose: no one does.

export const FITS = {
  fits: { m: 1, t: "Fits the moment", k: "fits", s: "+1", h: "Goes with what's happening, like trust from a friend" },
  against: { m: -2, t: "Against the moment", k: "against", s: "-2", h: "Goes against the scene, more like an attack on their mind" },
};
export const PUSH_MOD = -2;
export const FEEL_MAX = 18;

// What the player typed, made safe for a roll label: one line, no "·", short, first letter capital. "" if nothing.
export function cleanFeel(text) {
  const t = String(text || "").replace(/[·|]/g, " ").replace(/\s+/g, " ").trim().slice(0, FEEL_MAX).trim();
  return t ? t[0].toUpperCase() + t.slice(1) : "";
}
// What the choice adds to the roll. A push is a flat -2 (no fit asked).
export const feelMod = (fit, room) => room ? PUSH_MOD : (FITS[fit]?.m ?? 0);

// The roll's label (kept short: roll labels are cut at 60 characters)
export function feelLabel(feel, fit, room) {
  return room ? `⚡ Mind Touch · ${feel} · whole room ${PUSH_MOD}` : `⚡ Mind Touch · ${feel} · ${(FITS[fit] || FITS.fits).k} ${(FITS[fit] || FITS.fits).s}`;
}
// The table banner's line
export function feelBanner(feel, fit, room) {
  return room ? `${feel} · the whole room, Insight ${PUSH_MOD}` : `${feel} · ${(FITS[fit] || FITS.fits).t.toLowerCase()} ${(FITS[fit] || FITS.fits).s}`;
}
// Reads a roll label back: { feel, room } or null
export function parseFeel(label) {
  const m = String(label || "").match(/^⚡\s*mind touch\s*·\s*([^·]+?)\s*·\s*(whole room|fits|against)\b/i);
  if (!m) return null;
  return { feel: m[1], room: /whole room/i.test(m[2]) };
}

// The Success Delta card for a feeling (no damage). hit: the Insight roll won (ties go to the roller, like attacks).
export function feelResult(e, hit) {
  const f = e.fl || "it", low = String(f).toLowerCase();
  if (e.flr) return hit
    ? { headline: `The room feels ${low}`, sub: `Everyone in the room feels ${low}. They act on it like a real feeling, not an order` }
    : { headline: "No one feels it", sub: `${e.def} holds out, so the whole room shrugs it off` };
  return hit
    ? { headline: `${f} takes hold`, sub: `${e.def} feels ${low}. They act on it like a real feeling, not an order` }
    : { headline: "Resisted", sub: `${e.def} shrugs it off` };
}

// Who resists a push: everyone with a known Intellect, highest first. "top" marks the suggestion (every tie is marked).
// list: [{ n, i }] with i a number, or null / "" when unknown (listed last, never suggested)
export function roomPick(list) {
  const known = (x) => Number.isFinite(Number(x?.i)) && String(x?.i ?? "").trim() !== "";
  const seen = new Set(), all = (list || []).filter(x => x?.n && !seen.has(String(x.n).toLowerCase()) && seen.add(String(x.n).toLowerCase()));
  const k = all.filter(known).map(x => ({ n: x.n, i: Number(x.i) })).sort((a, b) => b.i - a.i);
  const best = k.length ? k[0].i : null;
  return [...k.map(x => ({ ...x, top: x.i === best })), ...all.filter(x => !known(x)).map(x => ({ n: x.n, i: null, top: false }))];
}
