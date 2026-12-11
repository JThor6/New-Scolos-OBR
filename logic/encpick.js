// FIGHT encounter picker in steps (Jake, Dec 11 2026): pick the CAMPAIGN, then the SHEET (all of a session's fights sit
// on one sheet), then the ENCOUNTER on that sheet. The bridge's encounter list is flat: { id: "<sheet>" or
// "<sheet>#<tab>", name: "<sheet name> › <fight>" (Misc ones "Misc › <sheet name> › <fight>") }, newest sheet first.

const sheetOf = (id) => String(id || "").split("#")[0];

// list -> [{ id, name, misc, encs: [{ id, name }] }], sheets in the order the list has them (newest first)
export function encSheets(list) {
  const m = new Map();
  for (const e of Array.isArray(list) ? list : []) {
    if (!e?.id) continue;
    const sid = sheetOf(e.id), parts = String(e.name || "").split(" › "), tab = String(e.id).includes("#");
    const name = (tab ? parts.slice(0, -1).join(" › ") : parts.join(" › ")) || "Session sheet";
    if (!m.has(sid)) m.set(sid, { id: sid, name, misc: !!e.misc, encs: [] });
    m.get(sid).encs.push({ id: e.id, name: tab ? parts[parts.length - 1] || "Encounter" : "Extension Tracker" });
  }
  return [...m.values()];
}
// The sheet the current encounter is on ("" when it isn't in this list)
export const encSheetOf = (sheets, cur) => (sheets.find(s => s.id === sheetOf(cur))?.id) || "";
// Picking a sheet: start on its first encounter
export const encFirstOn = (sheets, sid) => sheets.find(s => s.id === sid)?.encs[0]?.id || "";
// Jake, Dec 11: renaming an "Encounter: …" tab in the sheet changes the encounter's id, so the picked one is gone
// ("No tab named Encounter: Test"). Follow it: the encounter at the same spot on the same sheet in the new list, else
// that sheet's first, else "" (the sheet itself isn't listed).
export function encRenamed(cur, oldList, newList) {
  const c = String(cur || ""), nl = Array.isArray(newList) ? newList : [];
  if (nl.some(e => e.id === c)) return c;
  const sid = sheetOf(c), on = (l) => (Array.isArray(l) ? l : []).filter(e => sheetOf(e.id) === sid);
  const now = on(nl); if (!now.length) return "";
  const k = on(oldList).findIndex(e => e.id === c);
  return (now[k] || now[0]).id;
}
