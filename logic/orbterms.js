// ORB PSALM CONVERSION (Jake, Dec 13 2026): what an Orb Psalm room uses instead of New Scolos.
// The rules file, the type list, the power names the automation knows, and the words players see.
// The "Conversion" tab of the Orb Psalm rules sheet can add to or change the words (column A New Scolos, B Orb Psalm).

export const NS_MASTER = "1_cnTDLNHIsaVMAOkOKSKK0YawUHt38ZewW1o5-yWbhU";  // Character Types Skills and Combat Options
export const ORB_MASTER = "1mVI6A6-KtA81QAPrDJczC8HnTfuTiTwM-PpxeyWYSZY"; // Orb Psalm Character Types Skills and Combat Options

export const NS_TYPES = ["Mercenary", "Hacker", "Revenant", "Subject Zero", "Wraith", "Mentalist", "Mage", "Priest"];
// easiest to hardest, like the New Scolos list (Hex Hunter = Mercenary, Changeling = Wraith)
export const ORB_TYPES = ["Hex Hunter", "Pit Fighter", "Fallen Noble", "Revenant", "Half Vampire", "Changeling", "Mage", "Priest"];

// Orb Psalm powers that work exactly like a New Scolos power: same buttons, same automation
export const POWER_ALIAS = {
  "the killing stroke": "kill shot",
  "whispers of the hunt": "tapping the quietwire",
  "know the beast": "appraiser's eye",
  "slip between": "hit and fade",
  "wear their face": "borrowed face",
};
export const powerKey = (name) => { const k = String(name ?? "").toLowerCase().trim(); return POWER_ALIAS[k] || k; };

// Words on screen: New Scolos -> Orb Psalm. Longest first so "Stasis Chamber" wins over "Stasis".
export const DEFAULT_TERMS = [
  ["Stasis Chamber", "Crypt"], ["Stasis", "the Crypt"],
  ["Nuke Screen", "Scour the Board"],
  ["Credits", "Gold"],
  ["Stash House", "Stash"],
  ["Kill Shot", "The Killing Stroke"], ["Hit and Fade", "Slip Between"], ["Borrowed Face", "Wear Their Face"],
  ["Tapping the Quietwire", "Whispers of the Hunt"], ["Appraiser's Eye", "Know the Beast"],
  ["Mercenary", "Hex Hunter"], ["Wraith", "Changeling"],
  // Dec 24 2026 (Jake: "all messages need to be fantasy and not sci fi"): the extension's own wording
  ["Create Optical Illusion Double", "Phantom Double"], ["Optical Illusion Double", "Phantom Double"], ["Optical Double", "Phantom Double"], ["illusion double", "phantom double"],
  ["Credit", "Gold"], ["the whole crew", "the whole party"], ["Crew", "Party"],
  ["an engine", "a windlass"], ["Machine", "Construct"], ["Machines", "Constructs"],
  ["Frag Grenade", "Alchemist's Bomb"], ["Grenade", "Bomb"], ["Grenades", "Bombs"], ["Stim", "Healing Draught"], ["Medkit", "Healer's Kit"], ["Med kit", "Healer's Kit"],
  ["Analog dice uplink", "Real Dice"], ["Uplink", "Dice window"], ["Camera follow", "Map follow"], ["Camera", "View"],
  ["Transmit to the table", "Send to the table"], ["Zero Level Shop", "Ferrow's Dockside Goods"], ["47th District Shops", "Knellbridge Shops"],
];
// not "New Scolos": campaign names like "New Scolos Origins" are Jake's own names and must show as they are

// sheet rows (Conversion tab) on top of the defaults: a row with an Orb Psalm word replaces or adds that term
export function mergeTerms(rows, base = DEFAULT_TERMS) {
  const m = new Map(base.map(([a, b]) => [a.toLowerCase(), [a, b]]));
  for (const r of rows || []) { const a = String(r?.[0] ?? "").trim(), b = String(r?.[1] ?? "").trim();
    if (!a || !b || /^new scolos( term)?$/i.test(a)) continue; m.set(a.toLowerCase(), [a, b]); }
  return [...m.values()].sort((x, y) => y[0].length - x[0].length);
}

const reEsc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
// keep the look of what was there: NUKE SCREEN -> SCOUR THE BOARD, credits -> gold, Stasis -> The Crypt at a sentence start
function shape(found, to) {
  if (found === found.toUpperCase() && /[A-Z]/.test(found)) return to.toUpperCase();
  if (found === found.toLowerCase()) return to.toLowerCase();
  return to[0].toUpperCase() + to.slice(1);
}
export function termRegex(terms) {
  if (!terms?.length) return null;
  return new RegExp("\\b(" + terms.map(([a]) => reEsc(a)).join("|") + ")\\b", "gi");
}
export function swapTerms(text, terms, re = termRegex(terms)) {
  if (!text || !re) return text;
  const map = new Map(terms.map(([a, b]) => [a.toLowerCase(), b]));
  return text.replace(re, (m) => { const to = map.get(m.toLowerCase()); return to == null ? m : shape(m, to); });
}
