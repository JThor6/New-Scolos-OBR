// Mentalist: Mind Touch → Plant a Feeling (Jake, Dec 8-9 2026)
// Plant a feeling: Trust, Doubt or Fear. Roll Insight against the target's Intellect (opposed: the target rolls Intellect).
//   The player picks how it sits with the moment: fits it +1, neither +0, fights it -2. It's announced to the table.
//   The target acts on it like a real feeling, not an order.
// Pushing it: one feeling in everyone in a small room. One Insight roll at -2 against the highest Intellect in the room.
//   The GM picks who resists (the highest Intellect on the table is suggested; ties are offered) or types an Intellect for
//   someone who isn't on the table. Win: the whole room feels it. Lose: no one does.

export const FEELINGS = ["Trust", "Doubt", "Fear"];
export const FITS = {
  fits: { m: 1, t: "Fits the moment", s: "+1" },
  none: { m: 0, t: "Neither", s: "+0" },
  fights: { m: -2, t: "Fights the moment", s: "-2" },
};
export const PUSH_MOD = -2;

// What the fit adds to the roll. A push is a flat -2 (the follow button's own modifier); the fit isn't asked there.
export const feelMod = (fit, room) => room ? 0 : (FITS[fit]?.m ?? 0);

// The roll's label (kept short: roll labels are cut at 60 characters)
export function feelLabel(feel, fit, room) {
  return room ? `⚡ Mind Touch · ${feel} · whole room ${PUSH_MOD}` : `⚡ Mind Touch · ${feel} · ${(FITS[fit] || FITS.none).t.toLowerCase()} ${(FITS[fit] || FITS.none).s}`;
}
// The table banner's second line
export function feelBanner(feel, fit, room) {
  return room ? `${feel} · the whole room, Insight ${PUSH_MOD}` : `${feel} · ${(FITS[fit] || FITS.none).t.toLowerCase()} ${(FITS[fit] || FITS.none).s}`;
}
// Reads a roll label back: { feel, room } or null
export function parseFeel(label) {
  const m = String(label || "").match(/^⚡\s*mind touch\s*·\s*(trust|doubt|fear)\s*·\s*(whole room)?/i);
  if (!m) return null;
  return { feel: m[1][0].toUpperCase() + m[1].slice(1).toLowerCase(), room: !!m[2] };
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
