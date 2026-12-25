// HIRELINGS and CONVERT TO NPC (Jake, Dec 15 2026). Pure.
// A hireling is a real (small) character sheet the player who hired it runs: they flip their sheet over to it and back.
// The days it's hired for count down on New Day (or the −1 DAY button); at 0 the contract is up. Kept in room metadata.
// Convert to NPC: a monster card becomes a character sheet tagged NPC (same art), as close as the card allows.
import { nm } from "./util.js";
import { parseLoot } from "./gear.js";

export const HIRE = "com.newscolos/hire";

// The hireling tiers from Standard Example Prices ("Hirelings (Westglobe Price)"): cost per day (an 8-hour shift) and stats.
// Tech is a skill name with its total. A shop row picks its tier by name; stats written in its notes win over these.
export const HIRE_TIERS = {
  novice: { label: "Novice", day: 200, adr: -3, str: -1, int: -2, cha: -2, fight: -3, tech: "Computer Skills", techT: -3, loyal: -4 },
  amateur: { label: "Amateur", day: 500, adr: 0, str: 0, int: 1, cha: 0, fight: 0, tech: "Use Technology", techT: 0, loyal: 0 },
  pro: { label: "Professional", day: 2000, adr: 1, str: 1, int: 1, cha: 1, fight: 2, tech: "Rudimentary Hacking", techT: 0, loyal: 2 },
};
// "Hireling: Kid", "Novice / Street Urchin", "Hireling (Professional)" -> its tier key
export function hireTier(name) {
  const t = String(name || "").toLowerCase();
  if (/\b(pro|professional|veteran|expert)\b/.test(t)) return "pro";
  if (/\b(amateur|regular|hand)\b/.test(t)) return "amateur";
  if (/\b(novice|kid|urchin|street|child|rookie)\b/.test(t)) return "novice";
  return "";
}
// A hireling's sheet (by the room's list, or a sheet typed Hireling)
export const isHireSheet = (list, id, type) => !!hireOf(list, id) || /^hireling$/i.test(String(type || "").trim());
// Is this shop item a hireling? Its name starts "Hireling" or its section is about hirelings.
export const isHireItem = (it) => !!it && (/^hirelings?\b/i.test(String(it.n || "").trim()) || /hireling/i.test(String(it.sec || "")));
const sg = (x) => { const n = Number(String(x).replace("−", "-").replace(/^\+/, "")); return Number.isFinite(n) ? n : null; };
// Stats from a shop row's notes ("Adr -3 · Str -1 · Int -2 · Cha -2 · Fight -3 · Tech: Computer Skills -3 · Loyalty -4"),
// on top of the tier's. Anything left out comes from the tier (Amateur if the name says nothing).
export function hireStats(it) {
  const base = { ...(HIRE_TIERS[hireTier(it?.n) || hireTier(it?.note) || "amateur"]) }, t = String(it?.note || "");
  const grab = (re) => { const m = t.match(re); return m ? sg(m[1]) : null; };
  const set = (k, re) => { const v = grab(re); if (v != null) base[k] = v; };
  set("adr", /\badr(?:oitness)?\s*:?\s*([+\-−]?\d+)/i); set("str", /\b(?:raw\s*)?str(?:ength)?\s*:?\s*([+\-−]?\d+)/i);
  set("int", /\bint(?:ellect)?\s*:?\s*([+\-−]?\d+)/i); set("cha", /\bcha(?:rm)?\s*:?\s*([+\-−]?\d+)/i);
  set("fight", /\bfight[^:\d+\-−]*:?\s*([+\-−]?\d+)/i); set("loyal", /\bloyal(?:ty)?\s*:?\s*([+\-−]?\d+)/i);
  set("ranged", /\branged[^:\d+\-−]*:?\s*([+\-−]?\d+)/i); set("melee", /\bmelee[^:\d+\-−]*:?\s*([+\-−]?\d+)/i);
  const tm = t.match(/\btech(?:\s*skill)?\s*:\s*([A-Za-z][A-Za-z ]*?)\s*([+\-−]?\d+)/i); if (tm) { base.tech = tm[1].trim(); base.techT = sg(tm[2]); }
  return base;
}
const clampA = (n) => Math.max(-4, Math.min(4, Math.round(Number(n) || 0)));
// What the bridge makes for a hireling (Dec 15, Jake): attributes; a ranged and a melee skill (both at the tier's Fight
// unless the notes say "Ranged +N" / "Melee +N"), the tech skill and Loyalty; standard gear for everyone: Standard
// Armor (+2), a Laser Pistol (+4) and a Laser Knife (+2), the blanket gear rule. No Extraordinary Power.
export const HIRE_GEAR = [
  { n: "Standard Armor", where: "Armor", size: "Worn", qty: 1, note: "Hireling's kit (+2 Armor Bonus)" },
  { n: "Laser Pistol", where: "Right hand", size: "M", qty: 1, note: "Hireling's kit (+4 Damage Bonus)" },
  { n: "Laser Knife", where: "Left hand", size: "M", qty: 1, note: "Hireling's kit (+2 Damage Bonus)" },
];
export function hireSheet(st, name, owner) {
  const attrs = { Adroitness: clampA(st.adr), "Raw Strength": clampA(st.str), Intellect: clampA(st.int), Charm: clampA(st.cha) };
  const rng = st.ranged ?? st.fight, mel = st.melee ?? st.fight;
  const skills = [
    { name: "Ranged Weapon: Laser Pistol", attr: "Adroitness", level: rng - attrs.Adroitness },
    { name: "Melee Weapon: Laser Knife", attr: "Adroitness", level: mel - attrs.Adroitness },
    { name: st.tech || "Use Technology", attr: "Intellect", level: (st.techT ?? 0) - attrs.Intellect },
    { name: "Loyalty", attr: "Charm", level: st.loyal - attrs.Charm },
  ];
  return { name, type: "Hireling", attrs, skills, melee: 2, ranged: 4, armor: 2, gear: HIRE_GEAR.map(g => ({ ...g })),
    notes: [`Hireling (${st.label}) working for ${owner || "the crew"}.`, `Loyalty ${st.loyal >= 0 ? "+" : ""}${st.loyal}: the GM rolls it when things get dangerous.`] };
}
export const hireName = (owner, st) => `${String(owner || "Crew").split(/\s+/)[0]}'s ${st.label}`.slice(0, 40);

// The room's hirelings: [{ id, name, owner (sheet id), ownerName, days, tier, at }]
export const hireList = (md) => (Array.isArray(md?.[HIRE]) ? md[HIRE] : []).filter(h => h && typeof h.id === "string" && h.id);
export const hireAdd = (list, h) => [...(list || []).filter(x => x.id !== h.id), { ...h, days: Math.max(0, Math.round(h.days || 0)) }].slice(-30);
export const hireOf = (list, id) => (list || []).find(h => h.id === id) || null;
export const hiresFor = (list, owner) => (list || []).filter(h => h.owner === owner);
export const hireDrop = (list, id) => (list || []).filter(h => h.id !== id);
// −1 / +1 day (never under 0). Returns the new list.
export const hireDays = (list, id, d) => (list || []).map(h => h.id === id ? { ...h, days: Math.max(0, (h.days || 0) + d) } : h);
// New Day: every hireling with days left loses one. ended: the ones whose contract just ran out.
// opt.ids (Dec 15): the sheet ids in the campaign now. A hireling whose sheet isn't there any more (let go, archived,
// a test) is dropped from the list instead of counting down and being announced.
export function hireNewDay(list, opt = {}) {
  const ended = [], ids = Array.isArray(opt.ids) && opt.ids.length ? new Set(opt.ids) : null;
  const out = (list || []).filter(h => !ids || ids.has(h.id)).map(h => { if (!(h.days > 0)) return h; const days = h.days - 1; if (days === 0) ended.push(h); return { ...h, days }; });
  return { list: out, ended };
}
// Players don't pick hirelings from the character list (they flip to their own from their sheet). The GM sees everyone.
export const hideHires = (chars, list, gm) => gm ? chars : (chars || []).filter(c => !(list || []).some(h => h.id === c?.id));
// A hireling's day rate: what was paid when hired, else its tier's standard price
export const hireRate = (h) => Math.max(0, Math.round(Number(h?.rate) || Object.values(HIRE_TIERS).find(t => t.label === h?.tier)?.day || 0));
// Starting-gear shopping (the Zero Level Shop reminder) is for brand-new player characters only (Dec 15, Jake): never a
// hireling, an NPC (tagged, or a converted monster typed NPC), or a character who already carries more than the free kit.
// orb: an Orb Psalm character starts with up to four things and buys after they're made, so only DONE SHOPPING ends it
export const starterShopFor = ({ type, npc, hire, gear, orb }) => !hire && !npc && !/^(npc|hireling)$/i.test(String(type || "").trim()) && (!!orb || !(Array.isArray(gear) && gear.length > 3));
export const hireCost = (price, days) => Math.max(0, Math.round(Number(price) || 0)) * Math.max(1, Math.round(Number(days) || 1));

// ---------------- CONVERT TO NPC ----------------
// A monster row on an encounter sheet -> what the bridge makes. Columns found by header: Name, Kind, Raw Str, Adroitness,
// Intellect, Charm, Attack (the attack total), Offense (attack name, "+3 Tentacle Grapple"), Defense, Armor, Special,
// Loot / Notes, Attack 2-4, Daily 1-2, Catchphrase. Attacks become weapon skills at the card's attack total; their
// damage bonuses go in the melee / ranged Damage Bonus; Armor is the Armor Bonus. The rest goes in the notes for the GM.
const RANGED = /\b(gun|pistol|rifle|blaster|bow|shot|shoot|harpoon|launcher|missile|cannon|sling|throw|thrown|beam|ray|\d+\s*ft)\b/i;
export function npcFromMonster(hdrRow, row) {
  const hd = (hdrRow || []).map(h => String(h || "").trim().toLowerCase()), cell = (re) => { const i = hd.findIndex(h => re.test(h)); return i >= 0 ? String(row?.[i] ?? "").trim() : ""; };
  const num = (re, d = 0) => { const v = sg(cell(re)); return v == null ? d : v; };
  const name = cell(/^name$/) || "NPC";
  const attrs = { Adroitness: clampA(num(/^adroitness$/)), "Raw Strength": clampA(num(/^raw\s*str/)), Intellect: clampA(num(/^intellect$/)), Charm: clampA(num(/^charm$/)) };
  // Dec 15 layout: Attack 1 | Attack 2 | Attack 3, each "Weapon +5 (+3 dmg)": the total is Attack 1's number
  const a1 = cell(/^attack\s*1$/), a1n = a1.match(/([+\-−]\d+)\s*(?:\([^)]*\))?\s*$/);
  const total = a1n ? sg(a1n[1]) : num(/^attack$/, attrs.Adroitness);
  // attack texts: Offense (the first attack's name) and Attack 2-4. "+3 Tentacle Grapple" / "Cutlass +3"
  const texts = [a1 ? "" : cell(/^offense$/), a1, ...[2, 3, 4].map(n => cell(new RegExp("^attack\\s*" + n + "$")))].flatMap(t => t.split(/\s+\/\s+/)).map(t => t.trim()).filter(Boolean);
  const skills = [], seen = new Set(); let melee = 0, ranged = 0;
  for (const t of texts) {
    const d = t.match(/([+\-−]\d+)\s*(?:dmg|damage)\b/i), b = d || t.match(/([+\-−]\d+)/), bonus = b ? sg(b[1]) : 0;
    const wn = t.replace(/[+\-−]\d+\s*(dmg|damage)?/i, "").replace(/\([^)]*\)/g, "").replace(/\s+/g, " ").trim() || "Weapon";
    const isR = RANGED.test(t), label = `${isR ? "Ranged Weapon" : "Melee Weapon"}: ${wn}`;
    if (isR) ranged = Math.max(ranged, bonus); else melee = Math.max(melee, bonus);
    if (seen.has(nm(label))) continue; seen.add(nm(label));
    skills.push({ name: label.slice(0, 60), attr: "Adroitness", level: total - attrs.Adroitness });
  }
  const notes = [`Converted from the monster card "${name}"${cell(/^kind$/) ? ` (${cell(/^kind$/)})` : ""}. The GM fixes anything that doesn't fit.`];
  for (const [re, lb] of [[/^special$/, "Special"], [/^daily\s*1$/, "Daily"], [/^daily\s*2$/, "Daily"], [/^catchphrase$/, "Catchphrase"]]) { const v = cell(re); if (v) notes.push(`${lb}: ${v}`); }
  const gear = parseLoot(cell(/^loot/).replace(/\s+·\s+/g, "; ")).filter(it => it.cr == null).slice(0, 20)
    .map(it => ({ n: it.n, where: "Stash House", size: it.size, qty: it.qty || 1, note: "Was carrying it as a monster" }));
  return { name, type: "NPC", attrs, skills: skills.slice(0, 10), melee, ranged, armor: Math.max(0, num(/^armor$/)), notes, gear };
}

// ---- HOW MANY ARE FOR HIRE (Jake, Dec 15: Bellum Domino was hiring a pile of them as pack mules) ----
// Per room, per shop and hireling row. Not set yet: the two lower tiers (Novice / Kid, Amateur) start at 0, the higher
// ones (Professional and anything above it) at 1. The GM sets the number with − / + on the GM tab; each hire takes one off.
export const HIRE_AVAIL = "com.newscolos/hireAvail";
export const hireAvailKey = (shop, name) => `${String(shop || "").trim()}|${String(name || "").trim()}`.toLowerCase();
export const hireAvailDefault = (it) => { const t = hireTier(it?.n) || hireTier(it?.note); return t === "pro" || /\b(elite|master|legend)/i.test(String(it?.n || "")) ? 1 : 0; };
export function hireAvailOf(map, shop, it) {
  const v = (map || {})[hireAvailKey(shop, it?.n)];
  return Number.isInteger(v) && v >= 0 ? v : hireAvailDefault(it);
}
// a new map with that row set to n (never below 0, at most 99)
export const hireAvailSet = (map, shop, it, n) => ({ ...(map || {}), [hireAvailKey(shop, it?.n)]: Math.max(0, Math.min(99, Math.round(Number(n) || 0))) });
