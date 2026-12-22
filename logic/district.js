// CITY SHOPPING (Jake, Dec 22 2026: the Gilt Grid). Pure.
// The GM can open a whole place (a Google Sheet in Shops & Loot) instead of one shop. 🛒 Shop then slides out the place:
// its shops, where each one is, and who's there. Tapping a shop slides out a second pane with that shop's goods. Every
// player is in their own shop, so the party can split up.
import { nm } from "./util.js";

// The descriptions live in the place's own sheet, on a tab named "_District" (tabs starting "_" never show up as shops):
//   row 1: the place's name · row 2: a line about it · then a header row starting "Shop", with columns found by their
//   header: Shop (the tab's name) | Where it is | Inside | Behind the counter. A column headed "GM…" is never sent on.
export const DISTRICT_TAB = "_District";
export function readDistrict(rows) {
  const v = rows || [], h = v.findIndex(r => /^shop$/i.test(String(r?.[0] || "").trim())); if (h < 0) return null;
  const hd = v[h].map(x => String(x || "").trim().toLowerCase()), col = (re) => hd.findIndex(x => re.test(x));
  const cW = col(/^where/), cI = col(/^inside|^what you see/), cK = col(/^behind|^shopkeeper|^who/);
  const top = v.slice(0, h).map(r => String(r?.[0] || "").trim()).filter(Boolean), cell = (r, c) => c >= 0 ? String(r[c] ?? "").trim() : "";
  return { title: top[0] || "", intro: top.slice(1).join(" "),
    shops: v.slice(h + 1).filter(r => String(r?.[0] || "").trim()).map(r => ({ tab: String(r[0]).trim(), where: cell(r, cW), inside: cell(r, cI), keeper: cell(r, cK) })) };
}
// "Gilt Grid Shops" -> "Gilt Grid" (a place with no _District tab goes by its sheet's name)
export const placeName = (file) => String(file || "").replace(/\s+shops?$/i, "").trim() || "The shops";

// The place's shops, in the _District tab's order; a shop tab nobody described yet comes last with no description.
// A described shop whose tab is gone is left out (when the list of tabs is known).
export function districtShops(list, sid, dist) {
  const tabs = (list || []).filter(x => x.sid === sid).map(x => x.tab), d = dist?.shops || [];
  const known = tabs.length ? d.filter(s => tabs.some(t => nm(t) === nm(s.tab))).map(s => ({ ...s, tab: tabs.find(t => nm(t) === nm(s.tab)) })) : d;
  return [...known, ...tabs.filter(t => !d.some(s => nm(s.tab) === nm(t))).map(tab => ({ tab, where: "", inside: "", keeper: "" }))];
}

// WHO'S WHERE: each player's own Owlbear metadata says which shop their character is in ({ sid, tab, who }; tab "" = out
// on the street). Only that player writes it, and Owlbear drops it when they leave, so nothing goes stale in the room.
export const AT_MD = "com.newscolos/shopAt";
export const atOf = (metadata) => { const a = metadata?.[AT_MD]; return a && typeof a === "object" && a.sid && a.who ? { sid: String(a.sid), tab: String(a.tab || ""), who: String(a.who).slice(0, 30) } : null; };
// { "Shop tab": ["Raxx", …], "": [out on the street] } for one place. The same character twice (two windows) counts once.
export function whosWhere(ats, sid) {
  const out = {}, seen = new Set();
  for (const a of ats || []) { if (!a || a.sid !== sid || seen.has(nm(a.who))) continue; seen.add(nm(a.who)); (out[a.tab] = out[a.tab] || []).push(a.who); }
  return out;
}
// Where the two panes go beside the panel. The shop sits right of the place; on a narrow screen it slides over it instead
// of off the edge (closing the shop shows the place again).
export function paneSpots(vw, left, placeW = 330, shopW = 400, gap = 8) {
  const pw = Math.max(200, Math.min(placeW, vw - 2 * gap)), sw = Math.max(200, Math.min(shopW, vw - 2 * gap)), pl = Math.max(gap, Math.min(left, vw - pw - gap));
  return { place: { left: pl, width: pw }, shop: { left: Math.max(gap, Math.min(pl + pw + gap, vw - sw - gap)), width: sw } };
}
