// NPC tag (Jake, Dec 1): the GM marks a party character as an NPC. Players can't pick it, open it or see it in the
// Party view; the GM runs it like anyone else. Untag it and players can pick it again. Kept in room metadata. Pure.
export const NPC = "com.newscolos.npc";
// the list of NPC sheet ids in a room's metadata (anything odd counts as no NPCs)
export const npcList = (md) => { const l = md?.[NPC]; return Array.isArray(l) ? l.filter(x => typeof x === "string" && x) : []; };
// tap the NPC tag: add or remove one sheet id (capped so room metadata stays small)
export const npcToggle = (list, id) => (list.includes(id) ? list.filter(x => x !== id) : [...list, id]).slice(-40);
// what a player may see or pick: everyone but the NPCs. The GM sees everyone.
export const forPlayer = (chars, npcs, gm) => gm ? chars : (chars || []).filter(c => !npcs.includes(c?.id));
// a player whose chosen character just became an NPC has to pick again
export const mustRepick = (sheetId, npcs, gm) => !gm && !!sheetId && sheetId !== "__party" && npcs.includes(sheetId);
// The GM's "defend with" bar (gmdef.html): which party members get a 🛡 button. In test mode the GM runs everyone;
// otherwise only an NPC who is a target of the attack (Jake, Dec 1: nobody else would roll an NPC's defense).
export const gmDefParty = (partyAll, npcNames, tg, test, same) => test ? partyAll
  : (partyAll || []).filter(n => (npcNames || []).some(x => same(x, n)) && (tg || []).some(t => same(t, n)));
