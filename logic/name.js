// Loose name match shared by logic and shared.js: "Raxx" matches "Raxx Veldt", case and extra spaces don't matter
export function sameName(a, b) {
  const x = String(a || "").toLowerCase().replace(/\s+/g, " ").trim(), y = String(b || "").toLowerCase().replace(/\s+/g, " ").trim();
  return !!x && !!y && (x === y || x.startsWith(y + " ") || y.startsWith(x + " "));
}
