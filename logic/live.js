// Live play state (Jake, Nov 30: "at the table, this isn't going to work"). The numbers that change every few seconds in a
// fight live in the Owlbear room, so every screen shows a change at once; Google Sheets is saved in the background as the
// permanent record. Pure: works on a sheet's values (rows of cells, A1 = values[0][0]).
//   track  B16:H16  the Vitality Track (LW LW LW MW CW KO D)
//   c / u  F6 / F8  Used Today: combat / utility
//   p      F13      invocations / spell points left
//   s      H29      COP spent
// One room entry per character: { name, w: "0001100", c, u, p, s, t (changed), saved (0/1), st (saved at) }

const cell = (v, r, c) => String(v?.[r]?.[c] ?? "").trim();
const isOn = (x) => !!String(x ?? "").trim() && !/^false$/i.test(String(x).trim());

export function liveOf(v) {
  const w = [1, 2, 3, 4, 5, 6, 7].map(c => isOn(v?.[15]?.[c]) ? "1" : "0").join("");
  return { w, c: cell(v, 5, 5).toUpperCase() === "TRUE", u: cell(v, 7, 5).toUpperCase() === "TRUE", p: cell(v, 12, 5), s: cell(v, 28, 7) };
}
// Does the room's copy still win over what Google says? Until it's saved, and for a while after (Google's own copy can
// lag behind the save). After that, Google's values (and any hand edit in the sheet) count again.
export const liveFresh = (e, now, keep = 45e3) => !!e && (!e.saved || now - (e.st || 0) < keep);

// A copy of the values with the room's live state on top. C12 (Damage Penalty) follows the track: -1 with a Critical
// Wound or Down & KO'ed marked.
export function liveApply(v, e) {
  if (!e || !Array.isArray(v)) return v;
  const out = v.map(r => Array.isArray(r) ? [...r] : r), set = (r, c, x) => { while (out.length <= r) out.push([]); out[r] = out[r] || []; while (out[r].length <= c) out[r].push(""); out[r][c] = x; };
  const w = String(e.w || "").padEnd(7, "0");
  for (let i = 0; i < 7; i++) set(15, i + 1, w[i] === "1" ? "X" : "");
  set(11, 2, w[4] === "1" || w[5] === "1" ? "-1" : "0");
  if (e.c != null) set(5, 5, e.c ? "TRUE" : "FALSE");
  if (e.u != null) set(7, 5, e.u ? "TRUE" : "FALSE");
  if (e.p != null && e.p !== "") set(12, 5, String(e.p));
  if (e.s != null && e.s !== "") set(28, 7, String(e.s));
  return out;
}
// What Google has, per character: the last read (or what was just saved). Its own copy of the rows, because the page writes
// on the rows it shows; sharing them made every change look already saved (Dec 24).
export function rawStore() {
  const m = new Map(), copy = (v) => Array.isArray(v) ? v.map(r => Array.isArray(r) ? [...r] : r) : v;
  return { get: (id) => m.get(id), has: (id) => m.has(id), delete: (id) => m.delete(id), set(id, v) { m.set(id, copy(v)); return this; } };
}
// What Google still needs to match the room: a list of Sheet Bridge saves (only the parts that differ).
export function liveDiff(e, google) {
  const g = liveOf(google || []), out = [];
  if (!e) return out;
  const w = String(e.w || "").padEnd(7, "0");
  if (w !== g.w) out.push({ track: [...w].map(x => x === "1") });
  if (e.c != null && !!e.c !== g.c) out.push({ power: !!e.c });
  if (e.u != null && !!e.u !== g.u) out.push({ utility: !!e.u });
  if (e.p != null && e.p !== "" && String(e.p) !== g.p) out.push({ points: parseInt(e.p, 10) || 0 });
  if (e.s != null && e.s !== "" && String(e.s) !== g.s) out.push({ copSpent: parseInt(e.s, 10) || 0 });
  return out;
}
// Saves that only touch live state (these go through the room instead of waiting on Google)
const LIVE_KEYS = new Set(["wound", "on", "track", "power", "utility", "points", "copSpent", "id"]);
export const isLiveBody = (b) => !!b && typeof b === "object" && !Array.isArray(b) && Object.keys(b).length > 0 &&
  Object.keys(b).every(k => LIVE_KEYS.has(k)) && Object.keys(b).some(k => k !== "id" && k !== "on");
// Values read from Google at `at` (0 = unknown age): does the room's entry go on top? Yes until it's saved (and a moment
// after), and always over a copy read before the save. A Google read well after the save wins (hand edits count again).
export const liveWins = (e, now, at = 0) => !!e && (liveFresh(e, now) || at < (e.st || e.t || 0) + 5000);
