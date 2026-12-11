// GM tab views (Jake, Dec 10 2026): the GM tab is split into views picked with long buttons across the top, so the
// monsters aren't buried under party and prep buttons. FIGHT (key "run"): initiative, monsters, Test mode, Reset for
// Battle. PARTY: who's here, New Day, COP, XP, then settings and clean-up folded away. SHOPS & MAPS (key "prep").
export const GM_VIEWS = [
  { k: "run", label: "FIGHT", tip: "Initiative, the monsters, Test mode and Reset for Battle" },
  { k: "party", label: "PARTY", tip: "Who's here, New Day, COP, XP, then settings and clean-up" },
  { k: "prep", label: "SHOPS & MAPS", tip: "Open a shop for the players, put a map on the table" },
];
// The view saved in this browser, or RUN when nothing (or something old) is saved
export const gmViewOf = (saved) => GM_VIEWS.some(v => v.k === saved) ? saved : "run";
// The view each GM control lives in, by element id. Anything not listed stays in RUN (monster cards and the rest).
export const GM_PLACE = {
  // PARTY: table management
  offChips: "party", gmDay: "party", gmCop: "party", gmCop0: "party", gmXp: "party", xpBox: "party",
  pcAll: "party", gmRespec: "party", gmMsg: "party", gmGive: "party", giveBox: "party", dropBox: "party",
  // PARTY, folded at the bottom: settings and clean-up
  campWrap: "party", gmTgt: "party", gmSkipKo: "party", gmCam: "party", adWrap: "party",
  flipGo: "party", flipKoGo: "party", flipMsg: "party", cwResetGo: "party", cwResetMsg: "party",
  gmRoom: "party", nukeSet: "party", stBox: "party", msgLogBox: "party",
  // SHOPS & MAPS
  gShopBar: "prep",
};
export const gmPlace = (id) => GM_PLACE[id] || "run";
// A file dragged over a view's button opens that view (so a map can be dropped from anywhere on the GM tab)
export const gmViewForDrag = (k, hasFiles) => hasFiles && GM_VIEWS.some(v => v.k === k) ? k : null;
