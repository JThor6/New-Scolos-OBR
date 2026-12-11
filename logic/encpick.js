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
