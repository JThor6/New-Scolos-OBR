// GEAR: Loadout, Stash House and the Flicker Surplus & Salvage shop (Jake, Dec 6 2026).
// Rules (Jake's calls): hands (Right, Left) and the Armor slot are their own slots and cost nothing. Everything else you
// have ON you is your Loadout: 8 points, Small 1, Medium 2, Large 4 (Raw Strength doesn't change it; the backpack is part
// of it). Over 8 isn't allowed. Tiny things are Free. The rest sits in the Stash House (the ship, a locker, a safehouse).
// Consumables (grenades) count one Small each and get crossed off as they're used; ammo is tracked in Orb Psalm only (logic/ammo.js). In a fight: one
// free swap per turn between hand and Loadout. New characters start with their armor worn and a weapon in each hand.
// The sheet keeps it all on a "Gear" tab: Item | Where | Size | Qty | Notes (row 1 is the header).
import { nm } from "./util.js";
import { isAmmo, asAmmo, countOf, ammoKind } from "./ammo.js";
import { inTheWay, twoHanded } from "./hands.js";

export const LOAD_MAX = 8;
export const SIZES = ["S", "M", "L", "Worn", "Free"];
export const SIZE_PTS = { S: 1, M: 2, L: 4, Worn: 0, Free: 0 };
export const SIZE_NAME = { S: "Small", M: "Medium", L: "Large", Worn: "Worn", Free: "Tiny" };
// The GM's size buttons under a picked-up item, smallest first (Jake, Dec 26: "Free" read oddly, it's Tiny everywhere else).
// The sheet still stores "Free". Worn only shows for armor.
export const sizePicks = (it) => ["Free", "S", "M", "L", "Worn"].filter(z => z !== "Worn" || it.where === "Armor" || it.size === "Worn")
  .map(z => ({ z, label: z === "Free" || z === "Worn" ? SIZE_NAME[z] : z, on: it.size === z }));
// Dec 7 (Jake): no two-handed rule. Each hand holds one weapon; a rifle is held with both hands when it's used, so
// a rifle and a knife can both be "in hand". Old "Both hands" rows read as the right hand (left if taken).
export const HANDS = ["Right hand", "Left hand"];
export const WHERE = ["Armor", ...HANDS, "Loadout", "Stash House"];

export const sizeOf = (s) => { const t = String(s || "").trim().toLowerCase();
  return { s: "S", small: "S", m: "M", medium: "M", l: "L", large: "L", worn: "Worn", free: "Free", tiny: "Free" }[t] || "S"; };
export const whereOf = (w) => { const t = String(w || "").trim().toLowerCase();
  return WHERE.find(x => x.toLowerCase() === t) || (/stash/.test(t) ? "Stash House" : /load|carr|on you/.test(t) ? "Loadout" : /armou?r/.test(t) ? "Armor"
    : /both|right/.test(t) ? "Right hand" : /left/.test(t) ? "Left hand" : "Stash House"); };
export const qtyOf = (q) => { const n = Math.round(Number(String(q ?? "").replace(/[^\d.]/g, ""))); return n > 0 ? Math.min(n, 99) : 1; };
export const consumable = (it) => !isAmmo(it) && /\b(grenade|bomb|flashbang|charge|flare|stim|ration|one use|1 use|single use|consumable)s?\b/i.test(`${it?.n || ""} ${it?.note || ""}`) && !isTaser(it); // Dec 7 (tasers have TASE instead): "1 use." and bombs too
// Dec 7 (Jake): every weapon is Medium (2 Loadout points when carried, nothing in a hand). A weapon = anything in a hand,
// a shop item that says Melee / Ranged, a starting weapon, "Offense Rating", or a Taser. Hands hold S or M only (Dec 7). Grenades and other one-use things keep their size.
export const WEAPON_SIZE = "M";
export const isWeapon = (it) => !isAmmo(it) && !consumable(it) && (isTaser(it) || /^(melee|ranged)\b|starting (melee|ranged) weapon|offense rating/i.test(String(it?.note || "")));

// ammo's count as it's written (0 = empty, up to 999); New Scolos keeps the old way of reading it
const ammoRow = (it, q) => { if (isAmmo(it)) return { ...it, qty: Math.min(999, Math.max(0, Math.round(Number(String(q ?? "").replace(/[^\d.]/g, ""))) || 0)) };
  const x = asAmmo({ ...it, qty: q }); return isAmmo(x) ? x : it; };
// the Gear tab's rows -> items (header row skipped, empty rows dropped)
export function readGear(rows) {
  if (!Array.isArray(rows)) return null;
  const out = rows.filter((r, i) => !(i === 0 && /^item$/i.test(String(r?.[0] || "").trim())) && String(r?.[0] ?? "").trim())
    .map(r => { const it = { n: String(r[0]).trim(), where: whereOf(r[1]), size: sizeOf(r[2]), qty: qtyOf(r[3]), note: String(r[4] ?? "").trim(), both: /both/i.test(String(r[1] ?? "")) };
      return isAmmo(it) || ammoKind(it.n) ? ammoRow(it, r[3]) : it; });
  for (const it of out) { if (!it.both) continue; // an old two-handed row: a free hand, else the Stash House
    const taken = (h) => out.some(x => x !== it && x.where === h);
    it.where = !taken("Right hand") ? "Right hand" : !taken("Left hand") ? "Left hand" : "Stash House"; }
  return splitStacks(out.map(({ both, ...it }) => isWeapon(it) ? { ...it, size: WEAPON_SIZE } : it));
}
export const gearRows = (items) => [["Item", "Where", "Size", "Qty", "Notes"], ...(items || []).map(it => [it.n, it.where, it.size, countOf(it), it.note || ""])];

// Bags (Jake, Dec 8): "Gravity Reverse Rocks (bag of 5)" is ONE item of its size however many are inside; USE takes one
// out (x5 -> x4). A bag: "bag", "pouch" or "sack" in the name, or "Bag." in the notes (the GM's BAG button).
export const isBag = (it) => isAmmo(it) || /\b(bag|pouch|sack)s?\b/i.test(String(it?.n || "")) || /(^|\.\s*)bag\.?(\s|$)/i.test(String(it?.note || ""));
// Dec 8 (Jake: dragging one Frag Grenade moved both): "x2" is two separate things, each moved on its own. Bags stay one
// item; a pile over 20 stays a pile (the Gear tab has a row limit). A hand / Armor keeps one, the rest go to the Stash House.
export const splitStacks = (items) => (items || []).flatMap(it => { const n = it.qty || 1; if (n < 2 || n > 20 || isBag(it)) return [it];
  return Array.from({ length: n }, (_, k) => ({ ...it, qty: 1, where: k && it.where !== "Loadout" ? "Stash House" : it.where })); });
// Credits: the most a character can hold (Jake, Dec 8: over a billion can happen)
export const CREDITS_MAX = 999999999999;
const units = (it) => isBag(it) ? 1 : (it.qty || 1);
export const itemPts = (it) => (it.size === "Worn" && it.where === "Loadout" ? 4 : SIZE_PTS[it.size] ?? 1) * units(it); // Dec 7: armor carried, not worn, is Large
export const loadPts = (items) => (items || []).filter(it => it.where === "Loadout").reduce((a, it) => a + itemPts(it), 0);
export const fitsLoadout = (items, it, skip = -1) => loadPts((items || []).filter((_, i) => i !== skip)) + itemPts({ ...it, where: "Loadout" }) <= LOAD_MAX;

// Move item i somewhere. Returns { items } or { err }. Each hand holds one thing; Armor holds one.
export function moveItem(items, i, where) {
  const list = (items || []).map(x => ({ ...x })), it = list[i]; if (!it) return { err: "That item is gone." };
  where = whereOf(where);
  if (where === "Loadout" && it.size === "Free" && it.where !== "Loadout" && tinyCount(list) + units(it) > TINY_MAX) return { err: `No room for more tiny things: you can carry ${TINY_MAX}. Stash one first.` };
  if (where === "Loadout" && !fitsLoadout(list, it, i)) return { err: `No room: your Loadout would be ${loadPts(list.filter((_, k) => k !== i)) + itemPts({ ...it, where: "Loadout" })} / ${LOAD_MAX}. Stash something first.` };
  if (where === "Armor" && !canWear(it)) return { err: `${it.n} isn't armor or clothes, so it can't go in the Armor slot.` };
  if (HANDS.includes(where) && !isWeapon(it) && it.size === "L") return { err: `${it.n} is Large: hands hold Small or Medium things only.` };
  if (HANDS.includes(where) || where === "Armor") {
    const busy = inTheWay(list, i, where); // Orb Psalm: a two-hander needs both hands (logic/hands.js)
    if (busy.length && (twoHanded(it) || busy.some(twoHanded))) return { err: `${(twoHanded(it) ? it : busy.find(twoHanded)).n} needs both hands. Put ${twoHanded(it) ? busy.map(x => x.n).join(" and ") : "it"} away first.` };
    if (busy.length) return { err: `${busy.map(x => x.n).join(" and ")} ${busy.length > 1 ? "are" : "is"} there. Move ${busy.length > 1 ? "them" : "it"} first.` };
  }
  it.where = where; if (isWeapon(it)) it.size = WEAPON_SIZE; if (where !== "Loadout") it.note = unhide(it.note); return { items: list };
}
// Orb Psalm: before item i goes into a hand, everything in the way goes to the Loadout. Something doesn't fit: { err }, nothing moves.
export function clearHands(items, i, where) {
  const mine = (items || [])[i]; let g = (items || []).map((x, k) => k === i ? { ...x, where: "Stash House" } : { ...x }); // what I'm picking up frees its own room
  for (const k of (items || []).map((x, n) => n).filter(n => inTheWay(items, i, where).includes(items[n]))) {
    const r = moveItem(g, k, "Loadout"); if (r.err) return { err: `No room in your Loadout for ${g[k].n}. Drop or stash something first.` }; g = r.items; }
  g[i] = { ...mine }; return { items: g };
}
// Use one of a consumable (a grenade): the count goes down, the last one is gone
export function useOne(items, i) {
  const list = (items || []).map(x => ({ ...x })), it = list[i]; if (!it) return list;
  if (!isAmmo(it) && (it.qty || 1) > 1) it.qty -= 1; else list.splice(i, 1);
  return list;
}

// A shop tab -> items. Any tab whose header row starts "Item" is a shop (Dec 6: one Google Sheet in Game Master ›
// Shops & Loot, each tab its own shop). Columns are found by their header: Item, Section, Price, Per, Size, and
// "What it does" / Notes; missing ones are fine (no Size = Small). A row with only a name in it (no price, size or
// notes) is a heading: the items under it go in that section (the Tallow Reach list works that way).
export function readShop(rows) {
  const v = rows || [], h = v.findIndex(r => /^item$/i.test(String(r?.[0] || "").trim())); if (h < 0) return [];
  const hd = v[h].map(x => String(x || "").trim().toLowerCase()), col = (re) => hd.findIndex(x => re.test(x));
  const cSt = col(/^(stock|qty|quantity|how many)$/), cP = col(/^price$/), cS = col(/^size$/), cSec = col(/^section$/), cPer = col(/^per$/), cN = col(/what it does|^notes?$|^description$/);
  const out = []; let sec = "Other";
  for (const r of v.slice(h + 1)) {
    const n = String(r?.[0] ?? "").trim(); if (!n) continue;
    const cell = (c) => c >= 0 ? String(r[c] ?? "").trim() : "";
    if (!cell(cP) && !cell(cS) && !cell(cN) && !cell(cSec)) { sec = n.replace(/^\[merged\]\s*/i, "").split("|")[0].trim() || sec; continue; }
    const p = Number(cell(cP).replace(/[^\d.]/g, "")), per = cell(cPer);
    out.push({ n, sec: cell(cSec) || sec, price: /\d/.test(cell(cP)) && Number.isFinite(p) ? p : null,
      stock: /\d/.test(cell(cSt)) ? Math.max(0, Math.round(Number(cell(cSt).replace(/[^\d.]/g, "")) || 0)) : null,
      size: sizeOf(cell(cS) || "S"), note: [cell(cN), per && !/^each$/i.test(per) ? `Price per ${per}.` : ""].filter(Boolean).join(" ") });
  }
  return out;
}
export const shopFind = (shop, name) => { const k = nm(String(name || "").replace(/\s*\(.*$/, ""));
  return (shop || []).find(s => nm(s.n) === nm(name)) || (shop || []).find(s => nm(s.n.replace(/\s*\(.*$/, "")) === k) || null; };

// "Ration Bag (7 rations)" (Dec 28): how many are inside a new one. 0 = not a ration bag.
export const rationBag = (n) => { const m = String(n || "").match(/\bbag\b.*\((\d+) rations?\)/i); return m ? Number(m[1]) : 0; };
// Buy one: credits come off; it goes into the Loadout if it fits (armor: worn if the slot is free), otherwise the Stash
// House. qty: how many (grenades). Returns { items, credits, where } or { err }.
export function buy(items, credits, s, qty = 1) {
  if (!s || s.price == null) return { err: "That one's priced by the GM. Ask them." };
  const cost = s.price * qty; if (cost > (Number(credits) || 0)) return { err: `Not enough credits: ${cost.toLocaleString()} needed, ${(Number(credits) || 0).toLocaleString()} left.` };
  const list = (items || []).map(x => ({ ...x }));
  const it = asAmmo({ n: s.n, where: "Loadout", size: s.size, qty: rationBag(s.n) || qty, note: s.note }); // a quiver comes full, and so does a Ration Bag
  let where; const tinyOk = s.size !== "Free" || tinyCount(list) + qty <= TINY_MAX; // Dec 7: 8 tiny things at most
  if (s.size === "Worn" && !list.some(x => x.where === "Armor")) where = "Armor";
  else where = s.size !== "Worn" && tinyOk && fitsLoadout(list, it) ? "Loadout" : "Stash House";
  list.push({ ...it, where }); return { items: splitStacks(list), credits: credits - cost, where };
}

// UPGRADE (old characters): the Main Sheet's Equipped and Inventory columns -> a first Gear list. Sizes come from the
// shop when the name matches (Small otherwise; Jake fixes any). Equipped: armor-looking things go on as Armor, the
// first weapon in the right hand, the second in the left; anything else to the Stash House. Inventory starts in the Stash
// House: the player then moves what they carry into the Loadout.
export function upgradeFrom(equipped, inventory, shop) {
  const out = [], armorish = (t) => /armou?r|suit|vest|defen[cs]e|plate|coat|jacket/i.test(t);
  const clean = (t) => String(t || "").replace(/\s*\([^)]*(rating|bonus)[^)]*\)\s*$/i, "").trim();
  for (const raw of equipped || []) { const t = String(raw || "").trim(); if (!t) continue;
    // the Creator's own words say what it is (Dec 25): +2 Defense = armor, +2 Offense = melee, +4 Offense = ranged
    const rate = /\(\+(\d+) (offense|defense) rating\)\s*$/i.exec(t), kind = !rate ? "" : /def/i.test(rate[2]) ? "Armor" : +rate[1] >= 4 ? "Ranged" : "Melee";
    if (kind) { const want = { Armor: "Armor", Ranged: "Right hand", Melee: "Left hand" }[kind], free = !out.some(x => x.where === want);
      out.push({ n: clean(t), size: kind === "Armor" ? "Worn" : WEAPON_SIZE, qty: 1, note: kind + ".", where: free ? want : "Stash House" }); continue; }
    const s = shopFind(shop, clean(t)), it = { n: clean(t) || t, size: s?.size || (armorish(t) ? "Worn" : "S"), qty: 1, note: s?.note || (t !== clean(t) ? t.slice(clean(t).length).trim().replace(/^\(|\)$/g, "") : "") };
    const where = armorish(t) && !out.some(x => x.where === "Armor") ? "Armor" : !out.some(x => x.where === "Right hand") ? "Right hand" : !out.some(x => x.where === "Left hand") ? "Left hand" : "Stash House";
    out.push({ ...it, where }); }
  for (const raw of inventory || []) { const t = String(raw || "").trim(); if (!t) continue;
    const m = t.match(/^(.*?)\s*[x×]\s*(\d+)$/i), name = m ? m[1].trim() : t, s = shopFind(shop, name);
    out.push({ n: name, where: "Stash House", size: s?.size || "S", qty: m ? qtyOf(m[2]) : 1, note: s?.note || "" }); }
  return out;
}

// New character: free armor worn, ranged in the right hand, melee in the left, then what they bought (Loadout while it fits)
export function starterGear(equip, bought, shop) {
  let items = [];
  if (equip?.armor) items.push({ n: String(equip.armor).trim(), where: "Armor", size: "Worn", qty: 1, note: "Starting armor" });
  const guess = () => WEAPON_SIZE; // Dec 7: every weapon is Medium
  if (equip?.ranged) items.push({ n: String(equip.ranged).trim(), where: "Right hand", size: guess(equip.ranged, "S"), qty: 1, note: "Starting ranged weapon" });
  if (equip?.melee) items.push({ n: String(equip.melee).trim(), where: "Left hand", size: guess(equip.melee, "S"), qty: 1, note: "Starting melee weapon" });
  let credits = 1000;
  for (const b of bought || []) { const s = shopFind(shop, b.n); if (!s) continue;
    const r = buy(items, credits, s, qtyOf(b.qty)); if (r.err) return { err: `${s.n}: ${r.err}` }; items = r.items; credits = r.credits; }
  return { items, credits };
}
// What's wrong with a whole gear list (the Upgrade walkthrough checks before saving). [] = fine.
export function gearProblems(items) {
  const out = [], list = items || [], at = (w) => list.filter(x => x.where === w);
  if (loadPts(list) > LOAD_MAX) out.push(`Loadout is ${loadPts(list)} / ${LOAD_MAX}: move something to the Stash House.`);
  if (at("Armor").length > 1) out.push(`Only one thing can be worn as Armor (${at("Armor").map(x => x.n).join(", ")}).`);
  for (const h of HANDS) if (at(h).length > 1) out.push(`The ${h.toLowerCase()} can hold one thing.`);
  const two = list.find(x => HANDS.includes(x.where) && twoHanded(x)); if (two && list.some(x => x !== two && HANDS.includes(x.where))) out.push(`${two.n} needs both hands.`);
  return [...new Set(out)];
}
// Character Creator, Orb Psalm (Dec 24): the bag on top of the gear already picked (hands, armor, quiver). Bought one at a time,
// like the shop on the sheet, so two bundles of arrows are 40. { items, credits, spent } or { err }; `base` isn't changed.
export function startBuys(base, cart, shop, money) {
  let items = (base || []).map(x => ({ ...x })), credits = money;
  for (const c of cart || []) { const s = shopFind(shop, c.n); if (!s) return { err: `${c.n} isn't sold here any more. Take it out of your bag.` };
    for (let i = qtyOf(c.qty); i > 0; i--) { const r = buy(items, credits, s); if (r.err) return { err: `${s.n}: ${r.err}` }; items = r.items; credits = r.credits; } }
  return { items, credits, spent: money - credits };
}
// Cart (Character Creator): what the purchases cost and where they'd land, before the character exists
export function cartTotal(cart, shop) {
  return (cart || []).reduce((a, c) => { const s = shopFind(shop, c.n); return a + (s?.price || 0) * qtyOf(c.qty); }, 0);
}

// LOOT (Jake, Dec 6): monsters' loot carries a size so players can pick it up and keep it on them. The encounter's
// "Loot" column: items split by ";" (or new lines), each "Name (S)" / "Name [M]" / "Name - L", "x2" for how many, and
// credits as "300 credits". No size = Small.
export function parseLoot(text) {
  return String(text || "").split(/\s*(?:;|\n)\s*/).map(t => t.trim()).filter(Boolean).map(t => {
    const cr = t.match(/^([\d,]+)\s*(?:credits?|cr)\b/i) || t.match(/^(?:credits?)\s*[:x]?\s*([\d,]+)$/i);
    if (cr) return { n: "Credits", cr: Number(cr[1].replace(/,/g, "")) || 0 };
    let n = t, size = "S", qty = 1, m;
    if ((m = n.match(/\s*[([]\s*(S|M|L|Small|Medium|Large|Worn|Free)\s*[)\]]\s*/i)) || (m = n.match(/\s+-\s*(S|M|L|Small|Medium|Large|Worn|Free)\s*$/i))) { size = sizeOf(m[1]); n = (n.slice(0, m.index) + " " + n.slice(m.index + m[0].length)).trim(); }
    if ((m = n.match(/\s*[x×]\s*(\d+)\s*$/i)) || (m = n.match(/^(\d+)\s*[x×]\s+/i))) { qty = ammoKind(n.replace(m[0], " ")) ? Math.min(999, Number(m[1]) || 1) : qtyOf(m[1]); n = n.replace(m[0], " ").trim(); }
    return { n, size, qty };
  });
}
// Picking it up: into the Loadout if it fits (armor: worn if the slot is free). Nothing goes to the Stash House from
// the field: no room means drop something first.
export function pickUp(items, it) {
  const list = (items || []).map(x => ({ ...x })), add = asAmmo({ n: it.n, where: "Loadout", size: it.size || "S", qty: it.qty ?? 1, note: it.note || (it.from ? `Looted from ${it.from}` : "") });
  if (add.size === "Worn" && !list.some(x => x.where === "Armor")) { list.push({ ...add, where: "Armor" }); return { items: list, where: "Armor" }; }
  if (!fitsLoadout(list, add)) return { err: `No room: your Loadout is ${loadPts(list)} / ${LOAD_MAX} and this needs ${itemPts(add)}. Stash or drop something first.` };
  list.push(add); return { items: splitStacks(list), where: "Loadout" };
}

// Charges (tasers, Dec 6): "3 uses" in the notes. Each use takes one off ("2 uses left"); the last one empties it. An
// item bought several times (2 One-Shot Tasers) loses one of the stack when its single use goes.
export function usesOf(it) { const m = String(it?.note || "").match(/(\d+)\s+uses?\b/i); return m ? Number(m[1]) : null; }
export function useCharge(items, i) {
  const list = (items || []).map(x => ({ ...x })), it = list[i]; if (!it) return list;
  const u = usesOf(it);
  if (u == null || u <= 1) return useOne(list, i);
  it.note = String(it.note).replace(/(\d+)\s+uses?(\s+left)?\b\.?/i, `${u - 1} use${u - 1 > 1 ? "s" : ""} left.`);
  return list;
}
export const isTaser = (it) => /\btaser\b/i.test(it?.n || "");
// Dec 7 (Jake): new characters start with 1,000 credits, so the starting shop (Character Creator, a level-0 character's
// first shopping) hides anything over that, and "ask the GM" services
export const START_CREDITS = 1000;
export const starterShop = (shop, cap = START_CREDITS) => (shop || []).filter(x => x.price != null && x.price <= cap);
// The shop new characters start in. sid "": the bridge's own default (Flicker Surplus). Orb Psalm (Dec 24): Ferrow's, 100 gold.
export const startShop = (orb) => orb ? { sid: "138H4LToRlT_9FWLcq_HP3ER0BZiQk2118jX04zhNQ84", tab: "Ferrow's Dockside Goods", file: "Knellbridge Shops", cap: 100 }
  : { sid: "", tab: "", title: "Flicker Surplus & Salvage", file: "47th District Shops", cap: START_CREDITS };
// The bridge GET for one shop. Never a parameter called "sid": Google refuses the whole request (400 Page Not Found)
export const shopParams = (w) => ({ shop: 1, ...(w?.sid ? { shopid: w.sid, tab: w.tab || "" } : {}) });
// The shop sets the size of anything it sells (players can't resize; Dec 7 a held straw came back Medium).
// Weapons stay Medium; things the shop doesn't sell keep the size the GM gave them.
export function shopSizes(items, shop) {
  if (!items || !(shop || []).length) return items;
  let changed = false;
  const out = items.map(it => { if (isWeapon(it)) return it; const s = shopFind(shop, it.n); if (!s || !s.size || s.size === it.size || nm(s.n) !== nm(it.n)) return it; changed = true; return { ...it, size: s.size }; });
  return changed ? out : items;
}
// Dec 7 (Jake): the Loadout drawn as a 4 x 2 grid of Small boxes. M = two boxes side by side, L = a 2 x 2 square.
// Biggest first, row by row. Returns tiles [{ i (item index), u (which one of a stack), x, y, w, h }], loose (Free / Worn
// items: no boxes), spill (what didn't fit: over 8), left (empty boxes).
export function packLoadout(items, pins = {}) {
  // pins (Dec 7): { "name|unit": [x, y] } where a player slid something; pinned things go first, the rest fill in
  const W = 4, H = 2, grid = Array.from({ length: H }, () => Array(W).fill(false)), tiles = [], loose = [], spill = [];
  const dims = { S: [1, 1], M: [2, 1], L: [2, 2] }, units = [], seen = {}; // seen: two grenades get two names ("…|0", "…|1"), so each keeps its own spot
  (items || []).forEach((it, i) => { if (it.where !== "Loadout") return; const d = dims[it.size === "Worn" ? "L" : it.size]; if (!d) { loose.push(i); return; }
    for (let u = 0; u < (isBag(it) ? 1 : it.qty || 1); u++) units.push({ i, u, w: d[0], h: d[1], k: `${it.n}|${(seen[it.n] = (seen[it.n] ?? -1) + 1)}` }); });
  const free = (x, y, w, h) => { if (x < 0 || y < 0 || x + w > W || y + h > H) return false; for (let r = y; r < y + h; r++) for (let c = x; c < x + w; c++) if (grid[r][c]) return false; return true; };
  const take = (t, x, y) => { for (let r = y; r < y + t.h; r++) for (let c = x; c < x + t.w; c++) grid[r][c] = true; tiles.push({ i: t.i, u: t.u, x, y, w: t.w, h: t.h, k: t.k }); };
  const order = Object.keys(pins || {}), pinned = units.filter(t => pins[t.k]).sort((a, b) => order.indexOf(a.k) - order.indexOf(b.k));
  const rest = units.filter(t => !pins[t.k]).sort((a, b) => b.w * b.h - a.w * a.h || a.i - b.i || a.u - b.u);
  const later = [];
  for (const t of pinned) { const [px, py] = pins[t.k]; const x = Math.min(Math.max(0, px), W - t.w), y = Math.min(Math.max(0, py), H - t.h);
    if (free(x, y, t.w, t.h)) take(t, x, y); else later.push(t); }
  for (const t of [...rest, ...later].sort((a, b) => b.w * b.h - a.w * a.h)) { let put = false;
    for (let y = 0; y < H && !put; y++) for (let x = 0; x < W && !put; x++) if (free(x, y, t.w, t.h)) { take(t, x, y); put = true; }
    if (!put && !spill.includes(t.i)) spill.push(t.i); }
  // Dec 7 bug: pins left no room for a Large one even though the points fit: drop the pins and pack it tidy instead
  if (spill.length && Object.keys(pins || {}).length && units.reduce((a, t) => a + t.w * t.h, 0) <= W * H) return packLoadout(items, {});
  return { tiles, loose, spill, left: grid.flat().filter(c => !c).length };
}
// The pins after a change (before -> after): everything stays in the box it was in, and drop = { i, u, x, y } puts that one
// thing there. Same list, one added at the end, or one taken out; anything else keeps the old pins.
export function keepPins(before, after, pins = {}, drop = null) {
  const b = before || [], a = after || [], d = a.length - b.length; if (d < -1 || d > 20) return pins;
  const gone = d === -1 ? b.findIndex((x, i) => a[i]?.n !== x.n || a[i]?.where !== x.where) : -1, from = (i) => gone >= 0 && i >= gone ? i + 1 : i;
  const was = new Map(packLoadout(b, pins).tiles.map(t => [`${t.i}|${t.u}`, [t.x, t.y]])), now = packLoadout(a, {}), out = {};
  const units = now.tiles, mine = drop && units.find(t => t.i === drop.i && t.u === (drop.u || 0)); if (mine) out[mine.k] = [drop.x, drop.y]; // first: it wins
  for (const t of units) { const at = t !== mine && was.get(`${from(t.i)}|${t.u}`); if (at) out[t.k] = at; }
  return out;
}
// Dec 7 (Jake): only armor or clothes in the Armor slot (anything marked Worn, or named / described as armor or clothing)
export const canWear = (it) => it?.size === "Worn" || /\b(armou?r|suit|vest|jacket|coat|robes?|cloak|clothes|clothing|outfit|uniform|formalwear|plate|(?:chain)?mail|duster|poncho|gown)\b/i.test(`${it?.n || ""} ${it?.note || ""}`);
// Dec 7 (Jake): tiny things don't take a Loadout box, but you carry at most 8 of them
export const TINY_MAX = 8;
export const tinyCount = (items) => (items || []).filter(it => it.where === "Loadout" && it.size === "Free").reduce((a, it) => a + (isBag(it) ? 1 : it.qty || 1), 0);
// Healing items (Jake, Dec 8: Medkit gets a USE on someone). Anything whose text says it heals. One character can be
// helped by HEAL_ITEMS_MAX healing items a day (counted on the one healed, back at New Day). Steps come from the text
// ("heals 1 step", "heals two steps"), 1 if it doesn't say. Text that says not in combat: refused while combat is on.
// Dec 9 (Jake): a healing item is gone once it's used (one off the stack). Only text saying "reusable" keeps it.
export const HEAL_ITEMS_MAX = 2;
export const healUsedUp = (it) => isHealItem(it) && !/\breusable\b/i.test(String(it?.note || ""));
export const isHealItem = (it) => !!it && !isWeapon(it) && /\bheals?\b/i.test(`${it.note || ""}`);
const WORDN = { one: 1, two: 2, three: 3, four: 4 };
export function healItemSteps(it) { const m = String(it?.note || "").match(/\bheals?\s+(\d+|one|two|three|four)\s+steps?\b/i);
  return m ? (WORDN[m[1].toLowerCase()] || parseInt(m[1], 10) || 1) : 1; }
export const healItemNoCombat = (it) => /\b(cannot|can't|can not|not)\s+(be\s+)?(applied|used)\s+in\s+combat|outside of combat|out of combat only/i.test(String(it?.note || ""));
export function healItemOk(usedToday, who, it, inCombat) {
  if (inCombat && healItemNoCombat(it)) return { ok: false, why: `${it.n} can't be used in combat. Wait until the fight is over.` };
  if ((Number(usedToday) || 0) >= HEAL_ITEMS_MAX) return { ok: false, why: `${who} has already had ${HEAL_ITEMS_MAX} healing items today. More won't help until a New Day.` };
  return { ok: true };
}
// Tapping box k (0, 1) of the count by the Vitality Track: a marked box takes one use back, an empty one adds one.
export function healItemTap(used, k) { const n = Math.max(0, Math.min(HEAL_ITEMS_MAX, Number(used) || 0)); return k < n ? n - 1 : Math.min(HEAL_ITEMS_MAX, n + 1); }
// Smuggler's Hollow Boot Heel (Jake, Dec 8): Small. While it's in your Loadout you pick ONE of your Tiny things to hide in
// it ("Hidden in boot heel." in its notes). The hidden thing still counts as one of your 8 Tiny: no extra room.
export const HEEL_NOTE = "Hidden in boot heel.";
export const isHeel = (it) => /\bboot heel\b/i.test(String(it?.n || ""));
export const heelOn = (items) => (items || []).some(x => isHeel(x) && x.where === "Loadout");
export const inHeel = (it) => String(it?.note || "").includes(HEEL_NOTE);
const unhide = (note) => String(note || "").replace(HEEL_NOTE, "").replace(/\s{2,}/g, " ").trim();
export function hideInHeel(items, i) {
  const list = (items || []).map(x => ({ ...x })), it = list[i]; if (!it) return { err: "That item is gone." };
  if (!heelOn(list)) return { err: "You need the Smuggler's Hollow Boot Heel in your Loadout." };
  if (it.size !== "Free" || it.where !== "Loadout") return { err: "Only one of your Tiny things fits in the boot heel." };
  const was = inHeel(it);
  for (const x of list) x.note = unhide(x.note);
  if (!was) it.note = `${HEEL_NOTE} ${it.note || ""}`.trim();
  return { items: list };
}
// Dec 9 (Jake): the starting shop is the "Zero Level Shop". Weapons & Armor are listed last, as spares, with a note
// in parentheses (everyone already has theirs free and they all work the same).
export const ZERO_SHOP = "Zero Level Shop";
export const isSpareSec = (sec) => /weapon|armou?r/i.test(String(sec || ""));
export const SPARE_NOTE = "(You already have armor, a melee weapon and a ranged weapon free, and any one works the same as any other. Only buy these if you want a spare.)";
export const spareNote = (orb) => orb ? "(You already have your starting weapons and armor free. Only buy these if you want something extra.)" : SPARE_NOTE;
// The shop's sections in sheet order, with Weapons & Armor moved to the end
export function shopSections(shop) {
  const secs = [...new Set((shop || []).map(x => x.sec))];
  return [...secs.filter(s => !isSpareSec(s)), ...secs.filter(isSpareSec)];
}

// Gear UNDO (Jake, Dec 11 2026): after a player uses, trashes or moves an item, a small Undo shows for a little while.
// u = { prev, after, at }. It can undo only while it's fresh and the gear is still exactly what that change left (a GM
// gift or a sheet reload in between: no undo, so nothing given is wiped out).
export const GEAR_UNDO_MS = 30e3;
export function gearUndoOk(u, cur, now) {
  if (!u || !Array.isArray(u.prev) || now - (u.at || 0) > GEAR_UNDO_MS) return false;
  return JSON.stringify(cur || []) === JSON.stringify(u.after || []);
}

// Grenades (Jake, Dec 16): USE on a grenade throws it. Rolled with Unconventional Weapons; "Damage Bonus +N" in its text
// is its damage (null: no damage, the roll just aims it). A GM-given grenade with no text: a frag/fire grenade is +2
// (the basic grenade rule), the no-damage kinds (smoke, flash, stink...) stay null. "N ft radius" makes it an area attack.
const NO_DMG_NAME = /smoke|stink|flash|noise|sleep|emp|holo|gravity|void rift/i;
export const isThrownItem = (it) => consumable(it) && (/unconventional weapons/i.test(String(it?.note || "")) || /\b(grenade|bomb|flashbang)s?\b/i.test(String(it?.n || "")));
export function grenadeInfo(it) {
  const t = String(it?.note || ""), d = t.match(/damage bonus\s*\+?\s*(\d+)/i), rad = t.match(/(\d+)\s*ft\.?\s*radius/i);
  let db = d ? Number(d[1]) : null;
  if (db == null && !/unconventional weapons|no damage/i.test(t) && /\b(grenade|bomb)s?\b/i.test(String(it?.n || "")) && !NO_DMG_NAME.test(String(it?.n || ""))) db = 2;
  return { db, radius: rad ? Number(rad[1]) : null, noArmor: /ignores armou?r/i.test(t) };
}

// Shop stock (Jake, Dec 16: the Coiled Mercy has one of each). A "Stock" column on a shop tab: blank = never runs out.
// What's been sold is kept in room metadata, per shop, item and stock number, so changing the number in the sheet restocks.
export const SHOP_SOLD = "com.newscolos/shopSold";
const soldKey = (shop, it) => `${nm(shop)}|${nm(it?.n)}|${it?.stock}`;
export const stockLeft = (sold, shop, it) => it?.stock == null ? null : Math.max(0, it.stock - (Number((sold || {})[soldKey(shop, it)]) || 0));
export const stockSell = (sold, shop, it) => ({ ...(sold || {}), [soldKey(shop, it)]: (Number((sold || {})[soldKey(shop, it)]) || 0) + 1 });
