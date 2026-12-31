// Bringing characters back out of the Stasis Chamber / Crypt (Jake, Dec 31: every button there only deleted them). Pure.
// Where each picked character goes: pick "" = where it came from (`from`, kept by the Sheet Bridge since 2026-12-31a; "" is the main
// folder), else the campaign picked. need: characters whose old campaign isn't known, so somebody has to pick one.
export function thawTo(items, pick) {
  const go = [], need = [];
  for (const c of items || []) { if (pick) go.push({ item: c, to: pick }); else if (typeof c.from === "string") go.push({ item: c, to: c.from }); else need.push(c); }
  return { go, need };
}
// What didn't work, short: the same reason once, with the names it's about
export function badSay(bad) {
  const theirs = [], by = new Map();
  for (const { item, error } of bad || []) { if (/owned by/i.test(error || "")) theirs.push(item.name); else by.set(error, [...(by.get(error) || []), item.name]); }
  const out = theirs.length ? [`${theirs.join(", ")} ${theirs.length === 1 ? "is a sheet its player owns, so only they" : "are sheets their players own, so only they"} can move ${theirs.length === 1 ? "it" : "them"}. To clear the table, switch CAMPAIGN on the PARTY tab instead.`] : [];
  for (const [e, n] of by) out.push(`${n.join(", ")} didn't go: ${e}.`);
  return out.join(" ");
}
