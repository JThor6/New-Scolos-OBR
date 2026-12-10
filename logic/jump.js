// Jump chips for long REFERENCE lists (Jake, Dec 9): a row of little buttons across the top, like the Rules Work in
// Progress. Tap one to show just that part; ALL shows everything.
// chips: [[key, label], ...]. blocks: [{ keys: [key, ...] | "*", html }]. "*" = always shown (intro text).
// esc: the page's HTML escaper. Fewer than `min` chips: no chip row, just the blocks.
export function jumpHtml(chips, blocks, esc, min = 2) {
  const all = chips.map(c => c[0]), body = blocks.map(b => {
    const k = b.keys === "*" ? all : b.keys;
    return `<div class="wipsec" data-s="${esc(k.join(" "))}">${b.html}</div>`;
  }).join("");
  if (chips.length < min) return body;
  const row = [`<button class="wipchip on" data-s="all">ALL</button>`, ...chips.map(([k, l]) => `<button class="wipchip" data-s="${esc(k)}">${esc(l)}</button>`)];
  return `<div class="jmp"><div class="wiptabs">${row.join("")}</div>${body}</div>`;
}
// A chip key from a name: lowercase letters and digits joined by dashes ("Zulfizer III" -> "zulfizer-iii")
export const jumpKey = (s) => "j-" + String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
// Which attributes a Skill List description names before its colon ("Intellect or Charm: ..." -> both)
export const ATTRS = ["Adroitness", "Raw Strength", "Intellect", "Charm"];
export function skillAttrs(desc) {
  const d = String(desc || ""), head = d.split(":")[0], can = (d.match(/can use ([^.]*?) with this skill/i) || [, ""])[1];
  return ATTRS.filter(a => new RegExp("\\b" + a + "\\b", "i").test(head + " " + can));
}
