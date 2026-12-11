// GM tab views (Jake, Dec 10 2026): the GM tab is split into views picked with long buttons across the top, so the
// monsters aren't buried under party and prep buttons. RUN is the fight and the monsters (what gets used mid-fight),
// PARTY is table management (XP, New Day, COP, who's at the table), PREP is maps, shops, settings and clean-up.
export const GM_VIEWS = [
  { k: "run", label: "⚔ RUN", tip: "The fight and the monsters" },
  { k: "party", label: "🧑 PARTY", tip: "XP, New Day, COP, who's at the table" },
  { k: "prep", label: "🗺 PREP", tip: "Maps, shops, settings and clean-up" },
];
// The view saved in this browser, or RUN when nothing (or something old) is saved
export const gmViewOf = (saved) => GM_VIEWS.some(v => v.k === saved) ? saved : "run";
// The view each GM control lives in, by element id. Anything not listed stays in RUN (monster cards and the rest).
export const GM_PLACE = {
  // PARTY: table management
  offChips: "party", gmDay: "party", gmCop: "party", gmCop0: "party", gmReset: "party", gmXp: "party", xpBox: "party",
  pcAll: "party", gmRespec: "party", gmMsg: "party",
  // PREP: maps, shops, settings, clean-up
  gShopBar: "prep", campWrap: "prep", gmTgt: "prep", gmSkipKo: "prep", gmCam: "prep", adWrap: "prep",
  flipGo: "prep", flipKoGo: "prep", flipMsg: "prep", cwResetGo: "prep", cwResetMsg: "prep",
  gmRoom: "prep", nukeSet: "prep", stBox: "prep",
};
export const gmPlace = (id) => GM_PLACE[id] || "run";
// A file dragged over a view's button opens that view (so a map can be dropped from anywhere on the GM tab)
export const gmViewForDrag = (k, hasFiles) => hasFiles && GM_VIEWS.some(v => v.k === k) ? k : null;
