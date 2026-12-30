// GIVE ITEMS and DROPPED ITEMS (Jake, Dec 10 2026). The GM gives one item at a time (loot included) to one or more
// characters; players can put an item down instead of deleting it, and it waits in the GM's Dropped Items bag until the
// GM gives it back to someone or deletes it.
import { SIZES, sizeOf, qtyOf, loadPts, fitsLoadout, splitStacks, LOAD_MAX, itemPts } from "./gear.js";
import { asAmmo, isAmmo, countOf, ammoKind } from "./ammo.js";

// What the GM typed: a name, a size (S / M / L / Worn / Free) and how many. null when there's no name.
export function giftOf(name, size, qty, note) {
  const n = String(name || "").replace(/\s+/g, " ").trim().slice(0, 80); if (!n) return null;
  return { n, size: SIZES.includes(size) ? size : sizeOf(size), qty: ammoKind(n) ? Math.min(999, Math.max(1, Math.round(Number(qty)) || 1)) : qtyOf(qty), note: String(note || "").trim().slice(0, 200) };
}
// Into the Loadout when it fits (armor: worn when the Armor slot is free), otherwise the Stash House. Never refused:
// a GM's gift always lands somewhere. Returns { items, where }.
export function giveItem(items, it) {
  const list = (items || []).map(x => ({ ...x })), add = asAmmo({ n: it.n, where: "Loadout", size: it.size || "S", qty: it.qty ?? 1, note: it.note || "" });
  if (add.size === "Worn" && !list.some(x => x.where === "Armor")) { list.push({ ...add, where: "Armor" }); return { items: list, where: "Armor" }; }
  const where = fitsLoadout(list, add) ? "Loadout" : "Stash House";
  list.push({ ...add, where }); return { items: splitStacks(list), where };
}
// Why it went to the Stash House, for the GM's message
export const stashWhy = (items, it) => `Loadout ${loadPts(items)} / ${LOAD_MAX}, needs ${itemPts({ ...it, where: "Loadout" })}`;

// The Dropped Items bag (room): newest first, at most 40
export const BAG_MAX = 20, BAG_CHARS = 2500; // Dec 10 bug pass: the room's storage is tiny (about 16 kB for everything)
export function bagEntry(it, by, byId, id, ts) {
  return { id, n: String(it.n || "").slice(0, 80), size: it.size || "S", qty: isAmmo(it) ? countOf(it) : 1, note: String(it.note || "").slice(0, 120), by: String(by || "Someone").slice(0, 40), byId: byId || "", ts };
}
export function bagAdd(bag, e) {
  const out = [e, ...(Array.isArray(bag) ? bag : []).filter(x => x?.id !== e.id)].slice(0, BAG_MAX);
  while (out.length > 1 && JSON.stringify(out).length > BAG_CHARS) out.pop(); // the oldest go first
  return out;
}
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

// Jake's encounter sheets write loot as sentences in the "Loot / Notes" column (Dec 10): "LOOT: Shock Hook (+3 melee; a
// hit also costs the target their next move). The Mercy's full fuel tanks. A star chart with a meeting point: her
// buyer (your call who)." or "200-credit chit and a bag of dried something." Read it into items: split on ; . and
// newlines (never inside brackets), and on "and a/an/some"; a bracket becomes the item's note; "200 credits" or a
// "200-credit chit" becomes credits; a weapon is Medium, the rest Small unless the text gives a size.
const WEAPONISH = /\b(gun|pistol|rifle|blaster|hook|blade|knife|sword|axe|prod|baton|bow|launcher|shotgun|carbine|cannon|hammer|club|spear)\b/i;
function splitTop(t) { const out = []; let d = 0, cur = "";
  for (let i = 0; i < t.length; i++) { const ch = t[i];
    if (ch === "(" || ch === "[") d++; else if ((ch === ")" || ch === "]") && d) d--;
    const end = d === 0 && (ch === ";" || ch === "·" || ch === "\n" || (ch === "." && (i === t.length - 1 || /\s/.test(t[i + 1])) && !/\d$/.test(cur)));
    if (end) { out.push(cur); cur = ""; } else cur += ch; }
  out.push(cur); return out.map(x => x.trim()).filter(Boolean); }
export function parseNotesLoot(text) {
  let t = String(text || "").trim(); if (!t) return [];
  const m = t.match(/\bloot\s*:\s*/i); if (m) t = t.slice(m.index + m[0].length);
  const pieces = splitTop(t).flatMap(p => p.split(/\s+and\s+(?=(?:a|an|some)\s)/i));
  const out = [];
  for (let p of pieces) {
    p = p.trim(); if (!p) continue;
    const cr = p.match(/^(?:an?\s+)?([\d,]+)\s*-?\s*credits?\b(?:\s+chits?)?\s*$/i) || p.match(/^(?:an?\s+)?([\d,]+)\s*-\s*credit\s+\w+\s*$/i);
    if (cr) { out.push({ n: "Credits", cr: Number(cr[1].replace(/,/g, "")) || 0 }); continue; }
    let note = ""; const b = p.match(/\s*\(([^()]*(?:\([^()]*\)[^()]*)*)\)\s*$/);
    if (b) { note = b[1].trim(); p = p.slice(0, b.index).trim(); }
    let size = "";
    const sz = note.match(/^(S|M|L|Tiny|Small|Medium|Large|Worn)$/i); if (sz) { size = sz[1]; note = ""; }
    else { const s1 = note.match(/^(S|M|L|Tiny|Small|Medium|Large|Worn)\s*,\s*/i); if (s1) { size = s1[1]; note = note.slice(s1[0].length).trim(); } } // "(Tiny, holds the codes)"
    p = p.split(":")[0].trim().replace(/^(?:a|an|the|some)\s+/i, "");
    if (!p || p.length > 60) continue;
    const n = p[0].toUpperCase() + p.slice(1);
    const sizeOut = size ? ({ s: "S", small: "S", m: "M", medium: "M", l: "L", large: "L", tiny: "Free", worn: "Worn" })[size.toLowerCase()]
      : (/\b(melee|ranged)\b/i.test(note) || WEAPONISH.test(n)) ? "M" : "S";
    out.push({ n, size: sizeOut, qty: 1, ...(note ? { note } : {}) });
  }
  return out;
}
