// Small text and number helpers used everywhere. Pure: no page, no Owlbear, no storage.
export const num = (s) => { const n = parseInt(String(s ?? "").replace(/[,\s+]/g, "").replace("−", "-"), 10); return isNaN(n) ? null : n; };
export const sgn = (n) => (n > 0 ? "+" : "") + n;
export const nm = (x) => String(x || "").toLowerCase().replace(/\s+/g, " ").trim();
// Title case that leaves small joining words alone ("Knowledge of the Void")
const SMALL_WORDS = new Set(["of", "and", "the", "a", "an", "to", "in", "on", "for", "with", "or", "at", "by"]);
export const tc = (s) => String(s ?? "").replace(/[A-Za-z][A-Za-z']*/g, (w, i) => (i > 0 && SMALL_WORDS.has(w.toLowerCase()) && w === w.toLowerCase()) ? w : w[0].toUpperCase() + w.slice(1));
// One cell of a sheet's values (rows of columns) by its A1 name: pCell(v, "C3")
export const pCell = (v, a1) => { const m = a1.match(/^([A-L])(\d+)$/); return String(v?.[+m[2] - 1]?.[m[1].charCodeAt(0) - 65] ?? "").trim(); };
// An encounter is a sheet's "Extension Tracker" tab, or (Jake, Nov 30) any "Encounter: …" tab of a session sheet.
// Its id in the extension: "<sheet id>" or "<sheet id>#<tab name>".
export const encSplit = (id) => { const s = String(id || ""), k = s.indexOf("#");
  return k < 0 ? { id: s, tab: "Extension Tracker" } : { id: s.slice(0, k), tab: s.slice(k + 1) }; };
// Jake, Dec 1: an encounter picked as a whole sheet ("<id>") that the bridge now lists as its Encounter tabs
// ("<id>#Encounter: ...") moves to the first of them, instead of failing with "No tab named Extension Tracker".
export const encFix = (cur, list) => { const c = String(cur || "");
  if (!c || c.includes("#") || (list || []).some(e => e.id === c)) return c;
  return (list || []).find(e => String(e.id).startsWith(c + "#"))?.id || c; };
// Font size (px) for text that has to fit a small box: long text gets smaller (Jake, Dec 1: monster daily powers)
export const fitFont = (len) => len <= 70 ? 11 : len <= 130 ? 10 : len <= 200 ? 9 : 8;
// A readable reason from anything a promise rejected with (Jake, Dec 1: "Couldn't put them on the table: undefined").
export const errText = (e) => {
  if (e == null) return "no reason given";
  if (typeof e === "string") return e || "no reason given";
  const m = e.message ?? e.error?.message ?? (typeof e.error === "string" ? e.error : null);
  if (m) return String(m);
  try { const j = JSON.stringify(e); return j && j !== "{}" ? j : "no reason given"; } catch { return String(e); }
};
