// GIVE ITEMS and DROPPED ITEMS (Jake, Dec 10 2026). The GM gives one item at a time (loot included) to one or more
// characters; players can put an item down instead of deleting it, and it waits in the GM's Dropped Items bag until the
// GM gives it back to someone or deletes it.
import { SIZES, sizeOf, qtyOf, loadPts, fitsLoadout, splitStacks, LOAD_MAX, itemPts } from "./gear.js";

// What the GM typed: a name, a size (S / M / L / Worn / Free) and how many. null when there's no name.
export function giftOf(name, size, qty, note) {
  const n = String(name || "").replace(/\s+/g, " ").trim().slice(0, 80); if (!n) return null;
  return { n, size: SIZES.includes(size) ? size : sizeOf(size), qty: qtyOf(qty), note: String(note || "").trim().slice(0, 200) };
}
// Into the Loadout when it fits (armor: worn when the Armor slot is free), otherwise the Stash House. Never refused:
// a GM's gift always lands somewhere. Returns { items, where }.
export function giveItem(items, it) {
  const list = (items || []).map(x => ({ ...x })), add = { n: it.n, where: "Loadout", size: it.size || "S", qty: it.qty || 1, note: it.note || "" };
  if (add.size === "Worn" && !list.some(x => x.where === "Armor")) { list.push({ ...add, where: "Armor" }); return { items: list, where: "Armor" }; }
  const where = fitsLoadout(list, add) ? "Loadout" : "Stash House";
  list.push({ ...add, where }); return { items: splitStacks(list), where };
}
// Why it went to the Stash House, for the GM's message
export const stashWhy = (items, it) => `Loadout ${loadPts(items)} / ${LOAD_MAX}, needs ${itemPts({ ...it, where: "Loadout" })}`;

// The Dropped Items bag (room): newest first, at most 40
export const BAG_MAX = 40;
export function bagEntry(it, by, byId, id, ts) {
  return { id, n: it.n, size: it.size || "S", qty: 1, note: String(it.note || "").slice(0, 200), by: by || "Someone", byId: byId || "", ts };
}
export const bagAdd = (bag, e) => [e, ...(Array.isArray(bag) ? bag : []).filter(x => x?.id !== e.id)].slice(0, BAG_MAX);
export const bagTake = (bag, id) => (Array.isArray(bag) ? bag : []).filter(x => x?.id !== id);
// "2m ago", "3h ago", "yesterday"
export function agoText(ts, now) {
  const m = Math.max(0, Math.round((now - ts) / 60000));
  return m < 1 ? "just now" : m < 60 ? `${m}m ago` : m < 24 * 60 ? `${Math.round(m / 60)}h ago` : m < 48 * 60 ? "yesterday" : `${Math.round(m / 1440)} days ago`;
}

// Loot already on the encounter (Jake, Dec 10: "it should be listing what the items are… already preloaded"): every
// monster's Loot cell, read into items, dead monsters first. rows = the encounter values, hdr = its header row index,
// col = the Loot column, dead(row) = is that monster dead. key = "<sheet row>:<item index>" so a given item can be marked.
export function encounterLoot(rows, hdr, col, dead, parse) {
  if (!Array.isArray(rows) || col < 0) return [];
  const out = [];
  for (let r = hdr + 1; r < rows.length; r++) {
    const from = String(rows[r]?.[0] ?? "").trim(); if (!from) continue;
    const items = parse(String(rows[r]?.[col] ?? "")); const d = !!dead(rows[r]);
    items.forEach((it, i) => out.push({ key: `${r + 1}:${i}`, from, dead: d, it }));
  }
  return out.sort((a, b) => (b.dead - a.dead));
}
// A credits gift: { n: "Credits", cr } (each person picked gets the full amount)
export const creditsOf = (v) => { const n = Math.round(Number(String(v ?? "").replace(/[^\d]/g, ""))); return n > 0 ? n : 0; };
