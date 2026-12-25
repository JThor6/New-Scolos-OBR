// GM tab views (Jake, Dec 10 2026): the GM tab is split into views picked with long buttons across the top, so the
// monsters aren't buried under party and prep buttons. FIGHT (key "run"): initiative, monsters, Test mode, Reset for
// Battle. PARTY: XP and items, New Day, COP, campaign, the party, shops. SESSION (key "prep"): notes, tokens, maps, export.
// SETTINGS (key "set", Dec 25): every switch, clean-up and the Stasis Chamber.
export const GM_VIEWS = [
  { k: "run", label: "FIGHT", tip: "Initiative, the monsters, Test mode and Reset for Battle" },
  { k: "party", label: "PARTY", tip: "XP and items, New Day, COP, who's here, shops" },
  { k: "prep", label: "SESSION", tip: "Session notes, tokens, maps, export" },
  { k: "set", label: "SETTINGS", tip: "Every switch, clean-up and the Stasis Chamber" },
];
// The view saved in this browser, or RUN when nothing (or something old) is saved
export const gmViewOf = (saved) => GM_VIEWS.some(v => v.k === saved) ? saved : "run";
// The view each GM control lives in, by element id. Anything not listed stays in RUN (monster cards and the rest).
export const GM_PLACE = {
  // PARTY: only the party
  offChips: "party", gmDay: "party", gmCop: "party", gmCop0: "party", gmXp: "party", xpBox: "party", pcAll: "party", gmMsg: "party",
  gmGive: "party", giveBox: "party", dropBox: "party", campWrap: "party", gShopBar: "party",
  // SETTINGS: switches, clean-up, Stasis
  gmGame: "set", gmGameSw: "set", adBtn: "set", adLast: "set", gmTgt: "set", gmSkipKo: "set", gmCam: "set", flipGo: "set", flipKoGo: "set", flipMsg: "set",
  gmRespec: "set", gmRoom: "set", cwResetGo: "set", cwResetMsg: "set", nukeSet: "set", stBox: "set", msgLogBox: "set",
};
export const gmPlace = (id) => GM_PLACE[id] || "run";
// A file dragged over a view's button opens that view (so a map can be dropped from anywhere on the GM tab)
export const gmViewForDrag = (k, hasFiles) => hasFiles && GM_VIEWS.some(v => v.k === k) ? k : null;
