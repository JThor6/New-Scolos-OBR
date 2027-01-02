// A room's GAME (Orb Psalm / New Scolos) and its CAMPAIGN (whose characters, sheets and shops) go together (Jake, Jan 1 2027: "I opened the
// Orb Psalm game and it was open on a New Scolos character"). They are two room settings, and the Game switch only flipped the first. Pure.
// A campaign of a NEW game world goes in one of the two lists; one in neither list may sit in either game.
export const GAMECAMPS = "com.newscolos/gamecamps"; // room: { orb: name, scolos: name }, the campaign each game was last on
const CAMP = "com.newscolos.campaign", RENAMED = { knellbridge: "Crooked House" }, HOME = { orb: "Crooked House", scolos: "New Scolos Origins" };
const ORB = /^(crooked house|knellbridge)$/i, SCOLOS = /^(new scolos origins|47th precinct)$/i, ANY = /danger room/i;
export const campGame = (c) => ORB.test(c || "") ? "orb" : SCOLOS.test(c || "") ? "scolos" : ANY.test(c || "") ? "any" : "";
const fits = (c, game) => { const g = campGame(c); return !g || g === "any" || g === game; };
const last = (md, game) => { const c = md?.[GAMECAMPS]?.[game]; return c && fits(c, game) ? c : HOME[game]; };
// The campaign this room is really on: the saved one, unless it's the other game's (or was renamed). No campaign: the main folder, New Scolos only
export function roomCamp(md, game) { const g = game === "orb" ? "orb" : "scolos", raw = String(md?.[CAMP] || ""), c = RENAMED[raw.toLowerCase()] || raw;
  return (c ? fits(c, g) : g === "scolos") ? c : last(md, g); }
// Flipping the game: the room settings to save with it. The test room (Danger Room) stays where it is
export function flipCamp(md, from, to) { const c = roomCamp(md, from), keep = { ...(md?.[GAMECAMPS] || {}), [from]: c }; return { [CAMP]: campGame(c) === "any" ? c : last({ [GAMECAMPS]: keep }, to), [GAMECAMPS]: keep }; }
// Picking a campaign by hand: the game it needs, or "" when the room's game is fine
export const gamePatch = (camp, game) => fits(camp, game) ? "" : campGame(camp);
// The character a screen has open is remembered per campaign; the test room holds characters of both games, so there it's per game too
export const sheetKey = (key, camp, game) => game === "orb" && campGame(camp) === "any" ? key + "#orb" : key;
const ONLY = { orb: /^(hex hunter|pit fighter|fallen noble|half vampire|changeling)$/i, scolos: /^(mercenary|hacker|subject zero|wraith|mentalist)$/i };
export const rightType = (type, game) => !ONLY[game === "orb" ? "scolos" : "orb"].test(String(type || "").trim());
// Picking a campaign by hand: everything to save. The campaign being left is remembered for its game, so the Game button goes back to it
// (47th Precinct -> pick Crooked House -> Game button: it used to land on New Scolos Origins)
export function pickCamp(md, camp, game) { const g = gamePatch(camp, game); return { [CAMP]: camp, ...(g ? { "com.newscolos/game": g === "orb" ? "orb" : "", [GAMECAMPS]: { ...(md?.[GAMECAMPS] || {}), [game]: roomCamp(md, game) } } : {}) }; }
// What the last campaign was in the middle of and the new one shouldn't walk into: its fight, its open shop, Targets: Fight only, the message on screen
export function campLeft(md, now = Date.now(), pinId = "") { const p = {}, I = "com.newscolos.init", S = "com.newscolos/shops", F = "com.newscolos/fightonly";
  if (md?.[I]?.open) p[I] = { ...md[I], open: false, endAt: now, endBy: "changing campaign" };
  if (md?.[S]?.on) p[S] = { ...md[S], on: false }; if (md?.[F]) p[F] = null; if (pinId) p["com.newscolos/msgdown"] = pinId; return p; }
