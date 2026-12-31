/**
 * New Scolos Sheet Bridge - lets the Owlbear add-on read a character's Main Sheet
 * and update three live-play things: vitality track, Extraordinary Power used today, COP spent.
 *
 * Owned and deployed by Jake as a web app ("Execute as: Me", "Who has access: Anyone").
 * Only works on sheets inside the New Scolos character folder, and only with the table code.
 * Also saves character portraits into Jake's private Character Portraits folder (see PORTRAITS below).
 */

const TABLE_CODE = 'CHANGE-ME';                          // pick a code; players type it once in Owlbear
const BRIDGE_VER = '2026-12-31a';                       // bumped with each bridge change; the extension checks it
const CHARACTER_FOLDER_ID = '1AGoMytVf6xI8DWzMewiEtZF65M9kie88';
// Folders the bridge may open: characters, plus the GM's encounter sheets
const ENCOUNTER_FOLDER_ID = '1UQ_Zq4skyRzjUcaly95g98C2figf6tQs'; // Game Master > <campaign> > session sheets (Jake's layout, Dec 6)
const GAME_ASSETS_ID = '1YIQF_sLWOl0NAdRNTLktwXlB-RRgZ2Hv';      // New Scolos > Game Assets (art, maps, Misc Encounters, music)
const MISC_ENCOUNTERS = 'Misc Encounters';                        // Game Assets > Misc Encounters: listed in every campaign
const NEW_SCOLOS_ID = '1d5KkXIM31hFIHWNt7ca4OnVO8AN3xIwm';       // the top New Scolos folder (Dec 6: campaign folders sit right in it)
const ALLOWED_FOLDER_IDS = [CHARACTER_FOLDER_ID, ENCOUNTER_FOLDER_ID, GAME_ASSETS_ID, NEW_SCOLOS_ID]; // anything inside New Scolos
const TRACKER_TAB = 'Extension Tracker';
const CO_SLOTS = 10; // Combat Options boxes on the Main Sheet (G column under the heading)
// Campaigns: each campaign is a subfolder (same name) inside the character folder and the encounter folder.
// Rooms with no campaign set use the sheets sitting directly in those folders (the main campaign).
function campaignFolder(rootId, name) {
  name = String(name || '').trim();
  if (!name) return DriveApp.getFolderById(rootId);
  // Dec 6 (Jake's layout): a campaign's session sheets live in New Scolos > <campaign name> (e.g. New Scolos > New Scolos
  // Origins > 12/02/2026 On Silori Part 2). That folder wins; Game Master > <campaign> is only the old fallback.
  if (rootId === ENCOUNTER_FOLDER_ID) { const top = DriveApp.getFolderById(NEW_SCOLOS_ID).getFoldersByName(name); if (top.hasNext()) return top.next(); }
  const it = DriveApp.getFolderById(rootId).getFoldersByName(name);
  if (it.hasNext()) return it.next();
  return null;
}
// Encounters (Dec 1): every Google Sheet anywhere under the campaign's Game Master folder (up to 5 folders deep), whatever
// it's called ("Copy of 12/02/2026 ..." counts too). A sheet's "Extension Tracker" tab is the sheet itself (id "<sheet id>");
// each tab named "Encounter: ..." is an encounter too (id "<sheet id>#<tab name>"). Sheets with neither aren't listed.
// Sheets sitting right in the campaign folder are always checked; deeper ones only if edited in the last 120 days.
// The list is remembered for 2 minutes.
function encTabs(id, name, tabs, t) {
  const out = [];
  if (tabs.indexOf(TRACKER_TAB) >= 0) out.push({ id: id, name: name, t: t });
  tabs.forEach(function (tn) {
    if (/^encounter\b/i.test(tn)) out.push({ id: id + '#' + tn, name: name + ' \u203a ' + tn.replace(/^encounter\s*[:\-\u2013]?\s*/i, ''), t: t });
  });
  return out;
}
function campaignEncounters(campaign) {
  const cache = CacheService.getScriptCache(), key = 'enc3:' + (campaign || '');
  const hit = cache.get(key); if (hit) return JSON.parse(hit);
  const out = [], root = campaignFolder(ENCOUNTER_FOLDER_ID, campaign), since = Date.now() - 120 * 864e5;
  function scan(folder, depth) {
    if (!folder) return;
    const files = folder.getFilesByType(MimeType.GOOGLE_SHEETS);
    while (files.hasNext()) {
      const f = files.next(), t = f.getLastUpdated().getTime();
      if (depth > 0 && t < since) continue;
      try {
        const tabs = SpreadsheetApp.openById(f.getId()).getSheets().map(function (sh) { return sh.getName(); });
        encTabs(f.getId(), f.getName(), tabs, t).forEach(function (e) { out.push(e); });
      } catch (e) {}
    }
    // Dec 6 (Jake's layout: Game Master > campaign > session sheets, old stuff in an Archive folder): archive folders are skipped
    if (depth < 5) { const subs = folder.getFolders(); while (subs.hasNext()) { const sf = subs.next(); if (!/^(archive|archived|old\b)/i.test(sf.getName().trim())) scan(sf, depth + 1); } }
  }
  scan(root, 0);
  // Dec 6: Game Assets > Misc Encounters shows up in every campaign's list, marked "Misc"
  try {
    const mi = DriveApp.getFolderById(GAME_ASSETS_ID).getFoldersByName(MISC_ENCOUNTERS);
    if (mi.hasNext()) { const n0 = out.length; scan(mi.next(), 0); out.slice(n0).forEach(function (e) { e.name = 'Misc \u203a ' + e.name; e.misc = true; }); }
  } catch (e) {}
  try { cache.put(key, JSON.stringify(out), 120); } catch (e) {}
  return out;
}
// Dec 10 (Session Notes picker): every Google Sheet in the campaign's folder and its sub-folders (not Archive), whether
// or not it has encounter tabs yet, edited in the last 120 days below the top folder
function campaignSessions(campaign) {
  const cache = CacheService.getScriptCache(), key = 'ses2:' + (campaign || '');
  const hit = cache.get(key); if (hit) return JSON.parse(hit);
  const out = [], root = campaignFolder(ENCOUNTER_FOLDER_ID, campaign), since = Date.now() - 120 * 864e5;
  function scan(folder, depth) {
    if (!folder) return;
    const files = folder.getFilesByType(MimeType.GOOGLE_SHEETS);
    while (files.hasNext()) { const f = files.next(), t = f.getLastUpdated().getTime(); if (depth > 0 && t < since) continue;
      if (/^player notes$/i.test(f.getName().trim())) continue; // Dec 14: the players' notes sheet isn't a session sheet
      // Dec 10 (Jake: "only the tab that is the session notes... detect which one is the notes"): only sheets with a notes
      // tab are listed, with that tab's name ("Adventure Notes" first, else any tab with "Notes" in its name)
      let tab = '';
      try { const names = SpreadsheetApp.openById(f.getId()).getSheets().map(function (sh) { return sh.getName(); });
        tab = names.filter(function (n) { return /^adventure notes$/i.test(n.trim()); })[0] || names.filter(function (n) { return /\bnotes\b/i.test(n) && !/^cliff notes$/i.test(n.trim()); })[0] || names.filter(function (n) { return /\bnotes\b/i.test(n); })[0] || ''; } catch (e) {}
      if (tab) out.push({ id: f.getId(), name: f.getName(), t: t, tab: tab }); }
    if (depth < 5) { const subs = folder.getFolders(); while (subs.hasNext()) { const sf = subs.next(); if (!/^(archive|archived|old\b)/i.test(sf.getName().trim())) scan(sf, depth + 1); } }
  }
  scan(root, 0);
  try { cache.put(key, JSON.stringify(out), 120); } catch (e) {}
  return out;
}
// PLAYER SESSION NOTES (Dec 14, Jake): the GM's notes for the players live in a "Player Notes" sheet in the campaign's
// folder (first tab: ID | Title | Note | Date; new notes go at the bottom; Jake can edit it by hand). Made on first use.
const PNOTES_NAME = 'Player Notes';
function pnotesSheet(campaign, make) {
  const folder = campaignFolder(ENCOUNTER_FOLDER_ID, campaign); if (!folder) throw new Error('No folder for this campaign.');
  const it = folder.getFilesByName(PNOTES_NAME);
  if (it.hasNext()) return SpreadsheetApp.openById(it.next().getId()).getSheets()[0];
  if (!make) return null;
  const ss = SpreadsheetApp.create(PNOTES_NAME); DriveApp.getFileById(ss.getId()).moveTo(folder);
  const t = ss.getSheets()[0]; t.setName(PNOTES_NAME); t.getRange(1, 1, 1, 4).setValues([['ID', 'Title', 'Note', 'Date']]).setFontWeight('bold'); t.setFrozenRows(1);
  return t;
}
function sheetsIn(folder) {
  const out = [];
  if (!folder) return out;
  const it = folder.getFilesByType(MimeType.GOOGLE_SHEETS);
  while (it.hasNext()) { const f = it.next(); if (f.getId() === TEMPLATE_ID || f.getId() === MASTER_ID) continue; out.push({ id: f.getId(), name: f.getName(), t: f.getLastUpdated().getTime() }); }
  return out;
}
const MASTER_ID = '1_cnTDLNHIsaVMAOkOKSKK0YawUHt38ZewW1o5-yWbhU'; // the rules file (Dec 6: "Character Types Skills and Combat Options"): type tabs, Skill List, Combat Options, Spell Book, Combat Rules
const TEMPLATE_ID = '1P3Rmo9LyXRi1ShfibqIIIysLk_VFpz88RzDaKGYoKF0';
const SHOP_ID = '1206T6V5v0h5dKR2qsRkn8swqCeIowQF0S60nmblY5T4'; // Flicker Surplus & Salvage (Dec 6): Item | Section | Price | Size | What it does
const SHOPS_FOLDER_ID = '1RdliDE0YCvtJLEnNquvhJh8AaskYQRbe'; // Game Master > Shops & Loot (Dec 6): every tab whose header row starts "Item" is a shop
const GEAR_TAB = 'Gear'; // Loadout / Stash House (Dec 6): Item | Where | Size | Qty | Notes on each character sheet // the blank character sheet new characters copy (Dec 6: "New Scolos Character Sheet", one tab)
// a character's sheet tab: "Main Sheet" on older sheets, "Character Sheet" on ones made from the Dec 6 template
function mainTab(ss) { return ss.getSheetByName('Main Sheet') || ss.getSheetByName('Character Sheet') || ss.getSheets()[0]; }
const TYPE_TABS = ['Priest', 'Mage', 'Mentalist', 'Mercenary', 'Wraith', 'Revenant', 'Hacker', 'Subject Zero',
  'Hex Hunter', 'Pit Fighter', 'Fallen Noble', 'Half Vampire', 'Changeling']; // Dec 13: Orb Psalm types too (rules in the Orb Psalm sheet)
const ATTR_COST = { '-3': 0, '-2': 1, '-1': 3, '0': 7, '1': 14, '2': 25, '3': 41 }; // Starting Attribute Calculator, 42 points
const START_LEVELS = [1, 0, 0, 0, -2, -2, -3, -3];                              // Skill List: starting skill levels

// Character Generator: copy the Master into the characters folder and fill it in
// Dec 15 (Jake): two characters never share a name in the same folder. The second "Raxx" becomes "Raxx 2", then
// "Raxx 3"... like the Danger Room clones. selfId: the sheet being renamed or moved (its own name doesn't count).
function freeName(folder, name, selfId) {
  const taken = function (n) { const it = folder.getFilesByName(n); while (it.hasNext()) if (it.next().getId() !== selfId) return true; return false; };
  let out = name, n = 1; while (taken(out)) { n++; out = String(name).slice(0, 36) + ' ' + n; }
  return out;
}
function createCharacter(c, campaign) {
  let name = String(c.name || '').trim().slice(0, 60);
  if (!name) throw new Error('Give the character a name.');
  const type = String(c.type || '').trim();
  if (TYPE_TABS.indexOf(type) < 0) throw new Error('Pick a character type.');
  const A = ['Adroitness', 'Raw Strength', 'Intellect', 'Charm'];
  let cost = 0;
  A.forEach(function (a) { const r = Math.round(Number(c.attrs && c.attrs[a])); if (!(r >= -3 && r <= 3)) throw new Error('Attributes go from -3 to +3.'); cost += ATTR_COST[String(r)]; });
  if (cost > 42) throw new Error('Attributes cost ' + cost + ' points; you only have 42.');
  const skills = (c.skills || []).map(function (s) { return { name: String(s.name || '').trim().slice(0, 60), attr: String(s.attr || ''), level: Math.round(Number(s.level)) }; });
  if (skills.length !== 8 || skills.some(function (s) { return !s.name || A.indexOf(s.attr) < 0; })) throw new Error('Pick 8 skills, each with an attribute.');
  const lv = skills.map(function (s) { return s.level; }).sort().join(), want = START_LEVELS.slice().sort().join();
  if (lv !== want) throw new Error('Starting skill levels must be one +1, three 0, two -2 and two -3.');
  // type-only skills (Nov 26: Hacking). The player can still take one when their GM says yes: the Creator sends it in gmOk.
  const ONLY = { prayer: 'Priest', spellcasting: 'Mage', hacking: 'Hacker', telekinesis: 'Subject Zero', 'spirit tether': 'Revenant' };
  // required skill per type (Nov 29: Hacker, Subject Zero and Revenant join Priest and Mage)
  const NEED = { Priest: 'prayer', Mage: 'spellcasting', Hacker: 'hacking', 'Subject Zero': 'telekinesis', Revenant: 'spirit tether' }[type];
  if (NEED && !skills.some(function (s) { return String(s.name).replace(/\s*\(.*$/, '').trim().toLowerCase() === NEED; })) throw new Error(type + 's must take ' + NEED.replace(/\b\w/g, function (x) { return x.toUpperCase(); }) + '.');
  const gmOk = (c.gmOk || []).map(function (x) { return String(x).replace(/\s*\(.*$/, '').trim().toLowerCase(); });
  skills.forEach(function (s) { const k = String(s.name).replace(/\s*\(.*$/, '').trim().toLowerCase();
    if (ONLY[k] && ONLY[k] !== type && gmOk.indexOf(k) < 0) throw new Error(s.name.replace(/\s*\(.*$/, '') + ' is for ' + ONLY[k] + 's only (ask your GM).'); });
  const xp = Math.max(0, Math.min(1000, Math.round(Number(c.xp) || 0)));
  const email = String(c.email || '').trim();
  if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new Error('That email does not look right.');

  const sg = starterGearRows(c.equip || {}, c.buy || [], c.gear || []); // Dec 6: Gear tab + Flicker Surplus purchases (checked before the sheet is made)
  const folder = campaignFolder(CHARACTER_FOLDER_ID, campaign);
  if (!folder) throw new Error('No campaign folder named ' + campaign + ' in the characters folder.');
  name = freeName(folder, name); // Dec 15: a second Raxx is Raxx 2
  const file = DriveApp.getFileById(TEMPLATE_ID).makeCopy(name, folder);
  const ss = SpreadsheetApp.openById(file.getId());
  const sh = mainTab(ss);
  const text = function (v) { v = String(v == null ? '' : v); return /^[=@+\-]/.test(v) && isNaN(Number(v)) ? "'" + v : v; };
  sh.getRange('C3').setValue(text(name)); sh.getRange('C4').setValue(type); sh.getRange('C5').setValue(text(c.power || ''));
  A.forEach(function (a, i) { sh.getRange('C' + (7 + i)).setValue(Math.round(Number(c.attrs[a]))); });
  sh.getRange('F3').setValue(xp); sh.getRange('F4').setValue(0); sh.getRange('F6').setValue(false); sh.getRange('F8').setValue(false);
  sh.getRange('F7').setValue(1000 - Math.max(0, Math.min(1000, Math.round(Number(sg.spent != null ? sg.spent : c.spent) || 0)))); sh.getRange('F10').setValue(0);
  // skills, best first, into the Trained Skills rows
  const col = sh.getRange('B1:B60').getDisplayValues().map(function (r) { return String(r[0]).trim().toLowerCase(); });
  const tr = col.indexOf('trained skills') + 1;
  if (!tr) throw new Error('The character sheet template has no Trained Skills section.');
  skills.sort(function (a, b) { return b.level - a.level; }).forEach(function (s, i) {
    sh.getRange('B' + (tr + 1 + i)).setValue(text(s.name)); sh.getRange('C' + (tr + 1 + i)).setValue(s.attr); sh.getRange('E' + (tr + 1 + i)).setValue(s.level); sh.getRange('I' + (tr + 1 + i)).setValue(s.level); // the free slot it started in (Nov 29)
  });
  // equipment: armor +2 Defense, melee +2 Offense (+ Raw Str), ranged +4 Offense; formulas follow Raw Strength later
  const eq = c.equip || {}, inv = col.indexOf('inventory') + 1 || 45;
  sh.getRange('H23').setFormula(eq.melee ? '=MAX(0,2+C8)' : '=MAX(0,C8)');
  sh.getRange('H24').setValue(eq.ranged ? 4 : 0);
  sh.getRange('H25').setFormula(eq.armor ? '=MAX(1,2+C8)' : '=MAX(0,C8)');
  const equipped = [];
  if (eq.armor) equipped.push(text(eq.armor) + ' (+2 Defense Rating)');
  if (eq.melee) equipped.push(text(eq.melee) + ' (+2 Offense Rating)');
  if (eq.ranged) equipped.push(text(eq.ranged) + ' (+4 Offense Rating)');
  equipped.forEach(function (e, i) { sh.getRange('E' + (inv + 1 + i)).setValue(e); });
  (c.gear || []).slice(0, 100).forEach(function (g, i) { sh.getRange('B' + (inv + 1 + i)).setValue(text(String(g).slice(0, 200))); });
  (c.notes || []).slice(0, 100).forEach(function (n, i) { sh.getRange('G' + (inv + 1 + i)).setValue(text(String(n).slice(0, 300))); });
  // Priest invocations / Mage spell points (max follows level)
  if (type === 'Priest') sh.getRange('E13:H13').setValues([['Invocations', 2, 'Max Invocations', '=2+ROUNDDOWN(F5/2)']]);
  else if (type === 'Mage') sh.getRange('E13:H13').setValues([['Spell Points', 6, 'Max Spell Points', '=6+ROUNDDOWN(F5/2)']]); // Jake, Nov 25: 6 + half level
  else sh.getRange('E13:H13').clearContent();
  writeGearTab(ss, sg.rows);
  // keep only this character's type tab
  ss.getSheets().forEach(function (s) { const t = s.getName().trim(); if (TYPE_TABS.indexOf(t) >= 0 && t !== type) ss.deleteSheet(s); });
  // view only (Jake, Nov 24 2026): new characters are changed only through the extension, never straight in Drive
  if (email) { try { file.addViewer(email); } catch (e) { return { ok: true, id: file.getId(), name: name, warn: 'Sheet made, but sharing with ' + email + ' failed: ' + e.message }; } }
  return { ok: true, id: file.getId(), name: name };
}
// ---------------- HIRELINGS and CONVERT TO NPC (Dec 15) ----------------
// A quick character sheet with none of the Character Creator's rules (a hireling's -3s, a monster's +3s): name, type
// (any text: "Hireling", "NPC"), four attributes (-4..+4), up to 12 skills at any level, damage / armor bonuses, notes and
// gear. Optional art: a monster's art key, borrowed as the portrait (the monster keeps its own files). In the room's
// campaign folder, like the Character Creator. The extension tags it (NPC) or lists it (hireling) in the room.
function quickCharacter(c, campaign) {
  const name = String(c.name || '').replace(/\s+/g, ' ').trim().slice(0, 40);
  if (!name) throw new Error('Give the character a name.');
  const A = ['Adroitness', 'Raw Strength', 'Intellect', 'Charm'];
  const attrs = A.map(function (a) { const r = Math.round(Number(c.attrs && c.attrs[a])); if (!(r >= -4 && r <= 4)) throw new Error('Attributes go from -4 to +4.'); return r; });
  const skills = (c.skills || []).slice(0, 12).map(function (s) { return { name: String(s.name || '').trim().slice(0, 60), attr: A.indexOf(s.attr) >= 0 ? s.attr : 'Adroitness', level: Math.max(-6, Math.min(8, Math.round(Number(s.level) || 0))) }; }).filter(function (s) { return s.name; });
  const folder = campaignFolder(CHARACTER_FOLDER_ID, campaign);
  if (!folder) throw new Error('No campaign folder named ' + campaign + ' in the characters folder.');
  const fname = freeName(folder, name);
  const file = DriveApp.getFileById(TEMPLATE_ID).makeCopy(fname, folder);
  const ss = SpreadsheetApp.openById(file.getId()), sh = mainTab(ss);
  const text = function (v) { v = String(v == null ? '' : v); return /^[=@+\-]/.test(v) && isNaN(Number(v)) ? "'" + v : v; };
  const type = String(c.type || 'NPC').trim().slice(0, 30);
  sh.getRange('C3').setValue(text(fname)); sh.getRange('C4').setValue(text(type)); sh.getRange('C5').setValue('');
  attrs.forEach(function (r, i) { sh.getRange('C' + (7 + i)).setValue(r); });
  sh.getRange('F3').setValue(0); sh.getRange('F4').setValue(0); sh.getRange('F6').setValue(false); sh.getRange('F8').setValue(false);
  sh.getRange('F7').setValue(Math.max(0, Math.round(Number(c.credits) || 0))); sh.getRange('F10').setValue(0);
  const col = sh.getRange('B1:B60').getDisplayValues().map(function (r) { return String(r[0]).trim().toLowerCase(); });
  const tr = col.indexOf('trained skills') + 1;
  if (!tr) throw new Error('The character sheet template has no Trained Skills section.');
  skills.forEach(function (s, i) {
    sh.getRange('B' + (tr + 1 + i)).setValue(text(s.name)); sh.getRange('C' + (tr + 1 + i)).setValue(s.attr); sh.getRange('E' + (tr + 1 + i)).setValue(s.level); sh.getRange('I' + (tr + 1 + i)).setValue(s.level);
  });
  const mel = Math.max(0, Math.min(8, Math.round(Number(c.melee) || 0))), rng = Math.max(0, Math.min(8, Math.round(Number(c.ranged) || 0))), arm = Math.max(0, Math.min(8, Math.round(Number(c.armor) || 0)));
  sh.getRange('H23').setFormula('=MAX(0,' + mel + '+C8)'); sh.getRange('H24').setValue(rng); sh.getRange('H25').setFormula('=MAX(' + (arm ? 1 : 0) + ',' + arm + '+C8)');
  const inv = col.indexOf('inventory') + 1 || 45;
  (c.notes || []).slice(0, 20).forEach(function (t, i) { sh.getRange('G' + (inv + 1 + i)).setValue(text(String(t).slice(0, 300))); });
  sh.getRange('E13:H13').clearContent();
  const rows = [['Item', 'Where', 'Size', 'Qty', 'Notes']];
  (c.gear || []).slice(0, 40).forEach(function (g) { if (g && g.n) rows.push([String(g.n).slice(0, 200), String(g.where || 'Stash House'), String(g.size || 'S'), Math.max(1, Math.round(Number(g.qty) || 1)), String(g.note || '').slice(0, 300)]); });
  writeGearTab(ss, rows);
  // only the type's own tab (none for a Hireling / NPC)
  ss.getSheets().forEach(function (s) { const t = s.getName().trim(); if (TYPE_TABS.indexOf(t) >= 0 && t !== type && ss.getSheets().length > 1) ss.deleteSheet(s); });
  // the monster's art as the portrait (borrowed: changing pictures on the NPC never trashes the monster's files)
  let art = false, pog = '';
  if (c.art) { try { const mi = monInfo(monKey(c.art)); if (mi && liveFile(mi.full) && liveFile(mi.small)) { const t = Date.now();
    // Dec 15 (Jake): the same framing and the same pog as the monster, so nothing needs adjusting again
    const pic = { full: mi.full, small: mi.small, t: t }; if (mi.f) pic.f = mi.f;
    const pi = { pics: [pic], cur: mi.full, t: t, n: 1, borrowed: true }; if (mi.pog && liveFile(mi.pog)) { pi.pog = mi.pog; pog = mi.pog; }
    portraitSaveInfo(file.getId(), pi); art = true; } } catch (e) {} }
  return { ok: true, id: file.getId(), name: fname, art: art, pog: pog };
}
// ---------------- GEAR (Dec 6): Loadout, Stash House, Flicker Surplus & Salvage ----------------
// Each character sheet gets a "Gear" tab: Item | Where (Armor, Right hand, Left hand, Loadout, Stash House) |
// Size (S, M, L, Worn, Free) | Qty | Notes. The extension does the rules (8 Loadout points); the bridge reads and writes.
function readGearTab(id) {
  try { const t = SpreadsheetApp.openById(id).getSheetByName(GEAR_TAB); if (!t) return null;
    const last = Math.min(t.getLastRow(), 300); return last ? t.getRange(1, 1, last, 5).getDisplayValues() : [['Item', 'Where', 'Size', 'Qty', 'Notes']]; } catch (e) { return null; }
}
// A shop's rows. No sid: the starting shop (Flicker Surplus, the first tab of SHOP_ID). Only sheets in Shops & Loot.
function shopRows(sid, tab) {
  sid = sid || SHOP_ID;
  const c = CacheService.getScriptCache(), k = 'shop2:' + sid + ':' + (tab || ''), hit = c.get(k); if (hit) return JSON.parse(hit);
  if (sid !== SHOP_ID && !inShopsFolder(sid)) throw new Error('That shop is not in the Shops & Loot folder.');
  const ss = SpreadsheetApp.openById(sid), sh = tab ? ss.getSheetByName(tab) : (ss.getSheetByName('Flicker Surplus & Salvage') || ss.getSheets()[0]); // the starting shop, wherever its tab sits
  if (!sh) throw new Error('No shop tab named ' + tab + '.');
  const v = sh.getDataRange().getDisplayValues().slice(0, 300).map(function (r) { return r.slice(0, 12); });
  try { c.put(k, JSON.stringify(v), 120); } catch (e) {}
  return v;
}
function inShopsFolder(id) { const it = DriveApp.getFileById(id).getParents(); while (it.hasNext()) if (it.next().getId() === SHOPS_FOLDER_ID) return true; return false; }
// Every shop: each Google Sheet in Shops & Loot, each tab whose header row (in the first 10 rows) starts "Item".
// A tab whose name starts with "_" is left out (GM-only copies). Cached 5 minutes.
function shopsList() {
  const c = CacheService.getScriptCache(), hit = c.get('shops2'); if (hit) return JSON.parse(hit);
  const out = [], it = DriveApp.getFolderById(SHOPS_FOLDER_ID).getFilesByType(MimeType.GOOGLE_SHEETS);
  while (it.hasNext()) { const f = it.next();
    try { SpreadsheetApp.openById(f.getId()).getSheets().forEach(function (sh) { const t = sh.getName(); if (/^_/.test(t)) return;
      const top = sh.getRange(1, 1, 10, 1).getDisplayValues(); if (top.some(function (r) { return /^item$/i.test(String(r[0]).trim()); })) out.push({ sid: f.getId(), tab: t, file: f.getName() }); }); } catch (e) {} }
  out.sort(function (a, b) { return (a.file + a.tab).localeCompare(b.file + b.tab); });
  try { c.put('shops2', JSON.stringify(out), 300); } catch (e) {}
  return out;
}
function gearText(v) { v = String(v == null ? '' : v).slice(0, 300); return /^[=@+\-]/.test(v) && isNaN(Number(v)) ? "'" + v : v; }
function writeGearTab(ss, rows) {
  if (!Array.isArray(rows) || rows.length > 301) throw new Error('Bad gear list.');
  let t = ss.getSheetByName(GEAR_TAB);
  if (!t) { t = ss.insertSheet(GEAR_TAB); t.setColumnWidth(1, 260); t.setColumnWidth(5, 380); }
  const out = rows.map(function (r) { const a = (Array.isArray(r) ? r : []).slice(0, 5); while (a.length < 5) a.push(''); return a.map(gearText); });
  out[0] = ['Item', 'Where', 'Size', 'Qty', 'Notes'];
  t.clearContents();
  t.getRange(1, 1, out.length, 5).setValues(out);
  t.getRange(1, 1, 1, 5).setFontWeight('bold');
}
// Dec 25 (Jake: the Google Sheet and Owlbear must never drift apart): what's worn and held is also written under "Equipped" on
// the front page every time gear is saved. Lines a player typed there themselves stay, below. hands = "melee/ranged/armor"
// (Orb Psalm, where the gear in hand sets the numbers): written only if the boxes are really at H23:H25.
function frontGear(sh, rows, hands) {
  const grid = sh.getRange('B1:G80').getDisplayValues(), low = function (v) { return String(v == null ? '' : v).trim().toLowerCase(); };
  let inv = 0; grid.forEach(function (r, i) { if (!inv && low(r[0]) === 'inventory' && low(r[3]) === 'equipped') inv = i + 1; });
  if (inv) {
    const list = [], names = {};
    ['armor', 'right hand', 'left hand'].forEach(function (w) { rows.slice(1).forEach(function (r) { const n = String(r[0] || '').trim(); if (!n || low(r[1]) !== w || /(^|\.\s*)ammo\./i.test(String(r[4] || ''))) return;
      list.push(n + ' (' + (w !== 'armor' && /two-handed/i.test(String(r[4] || '')) ? 'both hands' : w) + ')'); }); });
    rows.slice(1).forEach(function (r) { names[low(r[0])] = 1; });
    const SPAN = 15, at = 'E' + (inv + 1) + ':E' + (inv + SPAN), was = sh.getRange(at).getDisplayValues().map(function (r) { return String(r[0]).trim(); });
    const ours = /\s*\((armor|right hand|left hand|both hands|\+\d+ (armor|defense rating|offense rating)|(one|two)-handed, [^)]*)\)$/i;
    const mine = was.filter(function (t) { return t && !ours.test(t) && !names[low(t)]; });
    const out = list.concat(mine).slice(0, SPAN); while (out.length < SPAN) out.push('');
    if (out.join('\n') !== was.join('\n')) sh.getRange(at).setValues(out.map(function (t) { return [gearText(t)]; }));
  }
  const p = String(hands || '').split('/');
  if (p.length === 3 && p.every(function (n) { return /^-?\d{1,2}$/.test(n); }) && low(grid[22][5]) === 'melee damage bonus')
    [23, 24, 25].forEach(function (r, i) { sh.getRange('H' + r).setValue(Number(p[i])); });
}
// New characters: free armor worn, ranged weapon in the right hand, melee in the left, then what they bought at Flicker
// Surplus (prices and sizes from the shop sheet, never from the browser): into the Loadout while it fits (8 points:
// S 1, M 2, L 4), the rest to the Stash House. Returns { rows, spent }.
function starterGearRows(eq, bought, other) {
  const rows = [['Item', 'Where', 'Size', 'Qty', 'Notes']], pts = { S: 1, M: 2, L: 4, Worn: 0, Free: 0 };
  const big = function () { return 'M'; }; // Dec 7 (Jake): every weapon is Medium
  if (eq.armor) rows.push([String(eq.armor), 'Armor', 'Worn', 1, 'Starting armor']);
  if (eq.ranged) rows.push([String(eq.ranged), 'Right hand', big(eq.ranged), 1, 'Starting ranged weapon']);
  if (eq.melee) rows.push([String(eq.melee), 'Left hand', big(eq.melee), 1, 'Starting melee weapon']);
  (other || []).slice(0, 40).forEach(function (g) { g = String(g || '').trim(); if (g) rows.push([g.slice(0, 200), 'Stash House', 'S', 1, 'Brought from home (the GM checks the size)']); });
  if (!bought || !bought.length) return { rows: rows, spent: null };
  const shop = shopRows(), h = shop.findIndex(function (r) { return /^item$/i.test(String(r[0]).trim()); });
  const list = h < 0 ? [] : shop.slice(h + 1), find = function (n) { n = String(n).trim().toLowerCase(); return list.find(function (r) { return String(r[0]).trim().toLowerCase() === n; }); };
  let spent = 0, load = 0, armor = !!eq.armor;
  bought.slice(0, 40).forEach(function (b) {
    const r = find(b.n); if (!r) throw new Error(String(b.n) + ' is not sold at Flicker Surplus.');
    const price = Number(String(r[2]).replace(/[^\d.]/g, '')); if (!/\d/.test(String(r[2]))) throw new Error(r[0] + ' is priced by the GM.');
    const qty = Math.max(1, Math.min(20, Math.round(Number(b.qty) || 1))), size = ['S', 'M', 'L', 'Worn', 'Free'].indexOf(String(r[3]).trim()) >= 0 ? String(r[3]).trim() : 'S';
    spent += price * qty;
    let where;
    if (size === 'Worn' && !armor) { where = 'Armor'; armor = true; }
    else if (size !== 'Worn' && load + pts[size] * qty <= 8) { where = 'Loadout'; load += pts[size] * qty; }
    else where = 'Stash House';
    rows.push([r[0], where, size, qty, r[4] || '']);
  });
  if (spent > 1000) throw new Error('That costs ' + spent + ' credits: you only have 1,000.');
  return { rows: rows, spent: spent };
}
// GM clean-up: move a character sheet (and its PDF export) into the "Stasis" folder in New Scolos Characters.
// Nothing is deleted. The GM empties Stasis by hand in Drive, or drags a sheet back out to restore it.
// Stasis is PRIVATE (Jake, Nov 24 2026): a folder called "New Scolos Stasis" at the top of Jake's own My Drive, outside
// the shared New Scolos Characters folder, so players can't see or open what's in it, and the extension can't write
// to it (the bridge only works inside the character folders). Anything moved there also loses any sharing it had
// (the old list is kept in the file's description). Nothing is deleted. To bring a character back, Jake drags it
// back into New Scolos Characters (or its campaign folder) in Drive.
const STASIS_NAME = 'Stasis';                       // the old shared folder name (inside New Scolos Characters)
const STASIS_PRIVATE = 'New Scolos Stasis';
// Nov 29: found by its ID first, so Jake can move it anywhere (inside New Scolos) and it's still the same folder
const STASIS_ID = '1mHjVyX5J9W5HRAv00kyuatDNvggil3_-';
function stasisFolder() {
  try { const f = DriveApp.getFolderById(STASIS_ID); if (!f.isTrashed()) return f; } catch (e) {}
  const top = DriveApp.getRootFolder(), it = top.getFoldersByName(STASIS_PRIVATE);
  if (it.hasNext()) return it.next();
  // first time: move the old shared Stasis folder out of New Scolos Characters (keeps what's already in it)
  const old = DriveApp.getFolderById(CHARACTER_FOLDER_ID).getFoldersByName(STASIS_NAME);
  if (old.hasNext()) { const f = old.next(); f.moveTo(top); f.setName(STASIS_PRIVATE); unshare(f); return f; }
  return top.createFolder(STASIS_PRIVATE);
}
// take away every editor and viewer except the owner (Jake); returns who had access
function unshare(item) {
  const gone = [];
  try { item.getEditors().forEach(function (u) { try { item.removeEditor(u); gone.push(u.getEmail() + ' (editor)'); } catch (e) {} }); } catch (e) {}
  try { item.getViewers().forEach(function (u) { try { item.removeViewer(u); gone.push(u.getEmail() + ' (viewer)'); } catch (e) {} }); } catch (e) {}
  try { item.setSharing(DriveApp.Access.PRIVATE, DriveApp.Permission.NONE); } catch (e) {}
  return gone;
}
// Who the bridge runs as (Jake). Read from his own My Drive's owner, with the Drive permission the bridge already has.
// (Session.getEffectiveUser() needs an extra "see your email" permission, and failed with "not sufficient" on Nov 26.)
function bridgeEmail() { try { return DriveApp.getRootFolder().getOwner().getEmail(); } catch (e) { return ''; } }
function moveToStasis(id) {
  id = String(id || '');
  if (!id) throw new Error('Pick a character first.');
  if (id === MASTER_ID || id === TEMPLATE_ID) throw new Error('That is the template or the rules file. It stays where it is.');
  const file = DriveApp.getFileById(id);
  // only sheets directly in New Scolos Characters or in one of its campaign folders
  let from = null;
  const ps = file.getParents();
  while (ps.hasNext()) {
    const f = ps.next();
    if (f.getId() === CHARACTER_FOLDER_ID) { from = f; continue; }
    if (f.getName() === STASIS_NAME) continue;
    const up = f.getParents();
    while (up.hasNext()) if (up.next().getId() === CHARACTER_FOLDER_ID) from = f;
  }
  if (!from) throw new Error('That sheet is not in the New Scolos Characters folder (or it is already in Stasis).');
  let owner = ''; try { owner = file.getOwner().getEmail(); } catch (x) {}
  const me = bridgeEmail();
  if (owner && me && owner !== me) throw new Error('That sheet is owned by ' + owner + ', so only they can move it. Ask them to move it, or to make you the owner first.');
  const stasis = stasisFolder();
  let name = '';
  try { name = String(mainTab(SpreadsheetApp.openById(id)).getRange('C3').getDisplayValue()).trim(); } catch (e) {}
  // Dec 15: a character of the same name already in Stasis: this one goes in numbered ("Raxx 2"), sheet name too
  const sn = freeName(stasis, file.getName(), id);
  if (sn !== file.getName()) { try { file.setName(sn); if (name) mainTab(SpreadsheetApp.openById(id)).getRange('C3').setValue(sn); } catch (e) {} }
  try { file.moveTo(stasis); } catch (e) { throw new Error('Google Drive would not move it. Drag it into "' + STASIS_PRIVATE + '" (in your My Drive) by hand.'); }
  // Dec 31: which campaign it came from is noted too, so BRING BACK knows where it goes ([] = the main folder)
  const camp = from.getId() === CHARACTER_FOLDER_ID ? '' : from.getName();
  const keep = function (f) { const gone = unshare(f); try { f.setDescription(('In Stasis since ' + new Date().toDateString() + '. From campaign: [' + camp + ']. Was shared with: ' + gone.join(', ')).slice(0, 4000)); } catch (e) {} };
  keep(file);
  let pdfs = 0; // the character's exported PDF goes along with it
  if (name) { const old = from.getFilesByName(name + ' - New Scolos Sheet.pdf'); while (old.hasNext()) { try { const pdf = old.next(); pdf.moveTo(stasis); keep(pdf); pdfs++; } catch (e) {} } }
  return { ok: true, name: sn !== name && sn ? sn : name || file.getName(), pdfs: pdfs };
}

// Dec 31 (Jake: "I don't see a way to move characters back out"): BRING BACK. Out of Stasis into a campaign's folder ('' = the main
// one), with its PDF, shared again with the people it was shared with (the folder's own sharing comes back by itself).
function stasisFrom(f) { const m = /From campaign: \[([^\]]*)\]/.exec(String(f.getDescription() || '')); return m ? m[1] : null; } // null: put away before Dec 31, nobody noted it
function stasisList() {
  const out = [], it = stasisFolder().getFilesByType(MimeType.GOOGLE_SHEETS);
  while (it.hasNext()) { const f = it.next(); let from = null; try { from = stasisFrom(f); } catch (e) {} out.push({ id: f.getId(), name: f.getName(), from: from }); }
  return out.sort(function (a, b) { return a.name.localeCompare(b.name); });
}
function moveFromStasis(id, to) {
  id = String(id || ''); if (!id) throw new Error('Pick a character first.');
  if (typeof to !== 'string') throw new Error('Pick which campaign to bring them back to.');
  const file = DriveApp.getFileById(id), stasis = stasisFolder();
  let inStasis = false; const ps = file.getParents(); while (ps.hasNext()) if (ps.next().getId() === stasis.getId()) inStasis = true;
  if (!inStasis) throw new Error("That sheet isn't in the Stasis Chamber any more.");
  const dest = campaignFolder(CHARACTER_FOLDER_ID, to); if (!dest) throw new Error('No campaign folder named ' + to + ' in the characters folder.');
  let name = ''; try { name = String(mainTab(SpreadsheetApp.openById(id)).getRange('C3').getDisplayValue()).trim(); } catch (e) {}
  const sn = freeName(dest, file.getName(), id); // somebody there has that name now: this one is numbered
  if (sn !== file.getName()) { try { file.setName(sn); if (name) mainTab(SpreadsheetApp.openById(id)).getRange('C3').setValue(sn); } catch (e) {} }
  const back = function (f) {
    const desc = String(f.getDescription() || ''), list = (/Was shared with: (.*)$/.exec(desc) || [])[1] || '';
    f.moveTo(dest); const has = {}; try { f.getEditors().concat(f.getViewers()).forEach(function (u) { has[u.getEmail()] = 1; }); } catch (e) {}
    list.split(', ').forEach(function (s) { const m = /^(\S+@\S+) \((editor|viewer)\)$/.exec(s); if (!m || has[m[1]]) return; try { if (m[2] === 'editor') f.addEditor(m[1]); else f.addViewer(m[1]); } catch (e) {} });
    if (/^In Stasis since/.test(desc)) { try { f.setDescription(''); } catch (e) {} } };
  back(file);
  if (name) { const it = stasis.getFilesByName(name + ' - New Scolos Sheet.pdf'), pdfs = []; while (it.hasNext()) pdfs.push(it.next()); pdfs.forEach(function (p) { try { back(p); } catch (e) {} }); }
  return { ok: true, thawed: 1, name: sn, to: to };
}

// Dec 6 (Jake): delete a character for good, from the Stasis Chamber only. The sheet, its exported PDF, its portraits
// and its pogs go to Google Drive's trash (Drive keeps them there 30 days, then they're gone). A Danger Room clone's
// pictures belong to its original, so deleting a clone never touches them.
function deleteCharacter(id) {
  id = String(id || '');
  if (!id) throw new Error('Pick a character first.');
  if (id === MASTER_ID || id === TEMPLATE_ID) throw new Error('That is the template or the rules file.');
  const file = DriveApp.getFileById(id), stasis = stasisFolder();
  let inStasis = false; const ps = file.getParents(); while (ps.hasNext()) if (ps.next().getId() === stasis.getId()) inStasis = true;
  if (!inStasis) throw new Error('Only characters in the Stasis Chamber can be deleted. Move it to Stasis first.');
  let name = ''; try { name = String(mainTab(SpreadsheetApp.openById(id)).getRange('C3').getDisplayValue()).trim(); } catch (e) {}
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  let pics = 0, pogs = 0, pdfs = 0;
  try {
    const props = PropertiesService.getScriptProperties(), info = portraitInfo(id);
    if (info && !info.borrowed) {
      info.pics.forEach(function (pic) { trashPortraitFiles(pic); pics++; });
      [info.pog].concat(info.oldPogs || []).forEach(function (fid) { if (!fid) return; try { const f = DriveApp.getFileById(fid); if (!f.isTrashed()) { f.setTrashed(true); pogs++; } } catch (e) {} });
      // pogs retired before Dec 6 weren't remembered: clear "<Name> - Pog.png" from the Old pogs folder too
      const pn = (name || '').replace(/[\\/:*?"<>|]/g, '').slice(0, 60);
      if (pn) { try { const pf = DriveApp.getFolderById(PORTRAIT_FOLDER_ID).getFoldersByName(POG_FOLDER);
        if (pf.hasNext()) { const of = pf.next().getFoldersByName('Old pogs');
          if (of.hasNext()) { const it2 = of.next().getFilesByName(pn + ' - Pog.png'); while (it2.hasNext()) { try { it2.next().setTrashed(true); pogs++; } catch (e) {} } } } } catch (e) {} }
    }
    props.deleteProperty('pt:' + id); props.deleteProperty('rs:' + id);
    if (name) { const it = stasis.getFilesByName(name + ' - New Scolos Sheet.pdf'); while (it.hasNext()) { try { it.next().setTrashed(true); pdfs++; } catch (e) {} } }
    file.setTrashed(true);
  } finally { lock.releaseLock(); }
  return { ok: true, name: name || file.getName(), pics: pics, pogs: pogs, pdfs: pdfs };
}

const WOUND_CELLS = ['B16', 'C16', 'D16', 'E16', 'F16', 'G16', 'H16'];
const POWER_CELL = 'F6'; // combat use
const UTILITY_CELL = 'F8'; // utility use
const COP_SPENT_CELL = 'H29';
const POINTS_LABEL_CELL = 'E13'; // says "Invocations" or "Spell Points" when the character has them
const POINTS_CELL = 'F13';
// Sheet Manager: the only Main Sheet cells it may write (never formulas).
// Sections are found by their headings in column B, so sheets with extra rows still work.
function manageCells(sh) {
  const grid = sh.getRange('B1:G300').getDisplayValues();
  const b = grid.map(function (r) { return String(r[0]).trim().toLowerCase(); });
  const at = function (label, from) { for (let i = from || 0; i < b.length; i++) if (b[i] === label) return i + 1; return 0; };
  const tr = at('trained skills'), ut = at('untrained skills', tr), inv = at('inventory', ut);
  // Combat Options: the cells under the "Combat Options" heading in column G, down to the Untrained Skills heading
  let co = 0; for (let i = 0; i < grid.length; i++) if (String(grid[i][5]).trim().toLowerCase() === 'combat options') { co = i + 1; break; }
  // 10 boxes under the heading (they run past the Untrained Skills heading row), never into Inventory/Notes
  const coCells = co && inv && co < inv - 1 ? [['G', 'G', co + 1, Math.min(co + CO_SLOTS, inv - 1)]] : [];
  if (tr && ut && inv && b[6] === 'adroitness' && b[9] === 'charm' && String(grid[inv - 1][5]).trim().toLowerCase() === 'notes') {
    // current layout: Inventory (B-D) | Equipped (E) | Notes (G) side by side, as many rows as needed
    return [['F', 'F', 3, 4], ['F', 'F', 7, 7], ['F', 'F', 10, 10], ['C', 'C', 7, 10],
      ['B', 'C', tr + 1, ut - 1], ['E', 'E', tr + 1, ut - 1], ['B', 'C', ut + 1, inv - 1], ['E', 'E', ut + 1, inv - 1],
      ['I', 'I', tr + 1, inv - 1], // free starting slot of each skill (Nov 29)
      ['B', 'E', inv + 1, 300], ['G', 'G', inv + 1, 300]].concat(coCells);
  }
  const cr = at('combat rules', inv), notes = at('notes', cr); // older layout
  if (!tr || !ut || !inv || !cr || !notes || b[6] !== 'adroitness' || b[9] !== 'charm') throw new Error('Could not find the sheet sections (Trained Skills, Untrained Skills, Inventory, Combat Rules, Notes), so the manager will not write to it.');
  return [ // [first col, last col, first row, last row]
    ['F', 'F', 3, 4], ['F', 'F', 7, 7], ['F', 'F', 10, 10], // XP, credits, spent attribute points
    ['C', 'C', 7, 10],                                      // attributes
    ['B', 'C', tr + 1, ut - 1], ['E', 'E', tr + 1, ut - 1], // trained skills
    ['B', 'C', ut + 1, inv - 1], ['E', 'E', ut + 1, inv - 1], // untrained skills
    ['I', 'I', tr + 1, inv - 1],                              // free starting slot of each skill (Nov 29)
    ['B', 'D', inv + 1, cr - 1], ['E', 'E', inv + 1, cr - 1], // inventory, equipped
    ['B', 'B', notes + 1, notes + 30],                       // notes
  ].concat(coCells);
}
function manageAllowed(list, a1) {
  const m = /^([A-L])(\d+)$/.exec(a1); if (!m) return false;
  const c = m[1], n = Number(m[2]);
  return list.some(function (x) { return c >= x[0] && c <= x[1] && n >= x[2] && n <= x[3]; });
}

// Write manager cells (already checked against manageCells). Numbers stay numbers; text that starts with = or @ stays text.
// Dec 6 (respec "didn't answer"): one read of the formulas up front instead of one per cell, so 150 cells save in a
// couple of seconds (each getFormula() made Google stop and write everything so far).
function writeCells(sh, cells) {
  const keys = Object.keys(cells), f = keys.length > 3 ? sh.getRange('A1:L300').getFormulas() : null;
  keys.forEach(function (k) {
    let v = cells[k];
    if (typeof v === 'number') { if (!isFinite(v)) throw new Error('Bad number for ' + k); }
    else { v = String(v == null ? '' : v).slice(0, 300); if (/^[=@]/.test(v)) v = "'" + v; }
    const cell = sh.getRange(k), m = /^([A-L])(\d+)$/.exec(k);
    const hasF = f && m && +m[2] <= 300 ? !!f[+m[2] - 1][m[1].charCodeAt(0) - 65] : !!cell.getFormula();
    if (hasF) cell.setFormula('');
    cell.setValue(v);
  });
}

// ---------------- RESPEC (Dec 6) ----------------
// A player rebuilds attributes and skills (the add-on keeps it inside the rules). Before each respec the bridge keeps
// the cells it may change: "last" (undo the latest respec) and "original" (the sheet before the FIRST respec, so a
// player can always get their original character back; it stays until the GM clears it). Script properties, per sheet.
function respecArea(sh) {
  const b = sh.getRange('B1:B300').getDisplayValues().map(function (r) { return String(r[0]).trim().toLowerCase(); });
  const tr = b.indexOf('trained skills') + 1, ut = b.indexOf('untrained skills') + 1, inv = b.indexOf('inventory') + 1;
  if (!tr || !ut || !inv || ut < tr || inv < ut) throw new Error('Could not find the skill sections on this sheet.');
  const keys = ['C7', 'C8', 'C9', 'C10', 'F3', 'F4', 'F10'];
  for (let r = tr + 1; r < inv; r++) if (r !== ut) ['B', 'C', 'E', 'I'].forEach(function (c) { keys.push(c + r); });
  return keys;
}
function respecSnap(sh) { // one read of the whole area (Dec 6: one read per cell took ~15 s)
  const out = {}, all = sh.getRange('A1:L300').getValues();
  respecArea(sh).forEach(function (k) { const m = /^([A-L])(\d+)$/.exec(k), v = all[+m[2] - 1][m[1].charCodeAt(0) - 65]; out[k] = v instanceof Date ? String(v) : v; });
  return out;
}
function respecState(id) {
  try { const raw = PropertiesService.getScriptProperties().getProperty('rs:' + id); const s = raw ? JSON.parse(raw) : null;
    return { last: !!(s && s.last), orig: !!(s && s.orig) }; } catch (e) { return { last: false, orig: false }; }
}
function doRespec(id, sh, cells) {
  const keys = Object.keys(cells || {}), area = respecArea(sh);
  if (!keys.length) throw new Error('Nothing to change.');
  keys.forEach(function (k) { if (area.indexOf(k) < 0) throw new Error('A respec cannot change ' + k + '.'); });
  const lock = LockService.getScriptLock(); lock.waitLock(15000);
  try {
    const P = PropertiesService.getScriptProperties(), raw = P.getProperty('rs:' + id), old = raw ? JSON.parse(raw) : {};
    const snap = respecSnap(sh);
    P.setProperty('rs:' + id, JSON.stringify({ last: snap, orig: old.orig || snap, t: Date.now() }));
    writeCells(sh, cells);
  } finally { lock.releaseLock(); }
  return { ok: true, respec: respecState(id) };
}
function undoRespec(id, sh, which) {
  const P = PropertiesService.getScriptProperties(), raw = P.getProperty('rs:' + id), s = raw ? JSON.parse(raw) : null;
  if (which === 'clear') { P.deleteProperty('rs:' + id); return { ok: true, respec: respecState(id) }; }
  const snap = s && (which === 'original' ? s.orig : s.last);
  if (!snap) throw new Error(which === 'original' ? 'There is no saved original for this character.' : 'There is no respec to undo.');
  const area = respecArea(sh), cells = {};
  Object.keys(snap).forEach(function (k) { if (area.indexOf(k) < 0) return; let v = snap[k];
    if (typeof v === 'string' && /^[+\-]/.test(v) && isNaN(Number(v))) v = "'" + v; cells[k] = v; });
  const lock = LockService.getScriptLock(); lock.waitLock(15000);
  try { writeCells(sh, cells);
    if (which === 'original') P.deleteProperty('rs:' + id); else P.setProperty('rs:' + id, JSON.stringify({ last: null, orig: s.orig, t: Date.now() }));
  } finally { lock.releaseLock(); }
  return { ok: true, respec: respecState(id) };
}

// Run this once from the Apps Script editor (pick it in the function dropdown, press Run, then Allow)
// so the bridge may copy the Master and share new character sheets.
function setupPermissions() {
  // makes a real copy of the Master and trashes it, so Google asks for (and confirms) full Drive access
  const copy = DriveApp.getFileById(TEMPLATE_ID).makeCopy('Permission test (safe to delete)', DriveApp.getFolderById(CHARACTER_FOLDER_ID));
  copy.setTrashed(true);
  Logger.log('Drive access OK: copied and removed a test sheet. Now deploy a new version.');
}

// ---------------- PDF EXPORT ----------------
// Fills Jake's fillable template (New_Scolos_Character_Sheet.pdf) from a character's Main Sheet,
// saves it in the character folder (replacing that character's previous export) and returns a link.
const PDF_TEMPLATE_ID = '1nJhcRYr7xSSEk89Oi0ELtabyUgHUMGVF';
const PDF_TEMPLATE_URL = 'https://raw.githubusercontent.com/JThor6/New-Scolos-OBR/main/sheet-bridge/pdf/New_Scolos_Character_Sheet.pdf';
// Run once from the editor (function dropdown -> authorizePdf -> Run -> Allow) so the bridge may download pdf-lib.
function authorizePdf() { UrlFetchApp.fetch('https://unpkg.com/pdf-lib@1.17.1/package.json'); Logger.log('PDF export allowed. Now deploy a new version.'); }
// pdf-lib needs setTimeout, which Apps Script doesn't have
var setTimeout = function (f, t) { Utilities.sleep(t || 0); return f(); };

async function exportPdf(id) {
  const sh = openMain(id), ss = sh.getParent();
  const grid = sh.getRange('A1:L300').getDisplayValues();
  const v = function (a1) { const m = /^([A-L])(\d+)$/.exec(a1); return String(((grid[Number(m[2]) - 1] || [])[m[1].charCodeAt(0) - 65]) || '').trim(); };
  const colB = grid.map(function (r) { return String(r[1]).trim().toLowerCase(); });
  const at = function (label, from) { for (let i = from || 0; i < colB.length; i++) if (colB[i] === label) return i + 1; return 0; };
  const tr = at('trained skills') || 19, ut = at('untrained skills', tr) || 37, inv = at('inventory', ut) || 46;
  let co = 0; for (let i = 0; i < ut; i++) if (String((grid[i] || [])[6]).trim().toLowerCase() === 'combat options') { co = i + 1; break; }
  let end = grid.length; while (end > inv && !grid[end - 1].slice(1, 7).join('').trim()) end--;

  eval(UrlFetchApp.fetch('https://unpkg.com/pdf-lib@1.17.1/dist/pdf-lib.min.js').getContentText());
  // Dec 6: the template comes from the extension's GitHub (always the newest sheet, nothing to upload to Drive);
  // the Drive copy (PDF_TEMPLATE_ID) is only the fallback if GitHub doesn't answer
  let tpl = null;
  try { const res = UrlFetchApp.fetch(PDF_TEMPLATE_URL, { muteHttpExceptions: true }); if (res.getResponseCode() === 200) tpl = res.getContent(); } catch (e) {}
  if (!tpl) tpl = DriveApp.getFileById(PDF_TEMPLATE_ID).getBlob().getBytes();
  const pdf = await PDFLib.PDFDocument.load(new Uint8Array(tpl));
  const form = pdf.getForm();
  const set = function (f, val) { try { form.getTextField(f).setText(val || ''); } catch (e) {} };
  const check = function (f, on) { try { const c = form.getCheckBox(f); on ? c.check() : c.uncheck(); } catch (e) {} };

  // Top. Dec 6 sheet (2 pages): page 2 has Spell Points / Invocations (current, max), god, schools and the spell list.
  const type = v('C4'), notes = []; for (let r = inv + 1; r <= end; r++) if (v('G' + r)) notes.push(v('G' + r));
  const note = function (re) { for (let i = 0; i < notes.length; i++) { const m = re.exec(notes[i]); if (m) return m[1].trim(); } return ''; };
  const ptsName = /priest/i.test(type) ? 'Invocations' : /mage/i.test(type) ? 'Spell Points' : (v('E13') && !/\//.test(v('E13')) ? v('E13') : '');
  const ptsMax = /^\d+$/.test(v('H13')) ? v('H13') : /^\d+$/.test(v('G13')) ? v('G13') : '';
  if (ptsName) {
    set('PointsName', ptsName); set('PointsCurrent', v('F13') || '0'); set('PointsMax', ptsMax);
  }
  const god = note(/^god:\s*(.+)$/i), major = note(/^major school:\s*(.+)$/i), minor = note(/^minor school:\s*(.+)$/i);
  set('God', god); set('MajorSchool', major); set('MinorSchool', minor);
  set('Name', v('C3')); set('Name2', v('C3')); set('Type', type); set('Type2', type); set('Level', v('F5')); set('Credits', v('F7'));
  set('ExtPower', v('C5'));
  check('ExtPowerUsed', v('F6').toUpperCase() === 'TRUE');
  check('UtilityPowerUsed', v('F8').toUpperCase() === 'TRUE');
  set('Notes', notes.join('\n'));
  // Mages: every spell they can cast, from the rules file's Spell Book (major school: every size; minor: Tricks to Medium)
  if (/mage/i.test(type) && major) {
    try {
      const SZ = { trick: 0, small: 2, medium: 4, large: 6, huge: 8 }, ORDER = ['trick', 'small', 'medium', 'large', 'huge'];
      const book = SpreadsheetApp.openById(MASTER_ID).getSheetByName('Spell Book').getDataRange().getDisplayValues().slice(1);
      const list = [];
      [[major, 5], [minor, 3]].forEach(function (sc) {
        if (!sc[0]) return;
        book.filter(function (r) { const z = String(r[1]).trim().toLowerCase();
          return String(r[0]).trim().toLowerCase() === sc[0].toLowerCase() && String(r[2]).trim() && ORDER.indexOf(z) >= 0 && ORDER.indexOf(z) < sc[1]; })
          .sort(function (x, y) { return ORDER.indexOf(String(x[1]).trim().toLowerCase()) - ORDER.indexOf(String(y[1]).trim().toLowerCase()); })
          .forEach(function (r) { list.push(r); });
      });
      list.slice(0, 68).forEach(function (r, i) { const z = String(r[1]).trim();
        set('Spell' + (i + 1) + '_Name', String(r[2]).trim()); set('Spell' + (i + 1) + '_School', String(r[0]).trim());
        set('Spell' + (i + 1) + '_Size', z); set('Spell' + (i + 1) + '_SP', String(SZ[z.toLowerCase()])); });
    } catch (e) {}
  }
  set('CurrentXP', v('F3')); set('SpentXP', v('F4')); set('AttrSpent', v('F10')); set('AttrRemaining', v('F12'));
  set('Adroitness', v('C7')); set('RawStrength', v('C8')); set('Intellect', v('C9')); set('Charm', v('C10')); set('DamagePenalty', v('C12'));
  ['B', 'C', 'D', 'E', 'F', 'G', 'H'].forEach(function (c, i) { const m = v(c + '16'); check('Wound' + (i + 1), m !== '' && m.toUpperCase() !== 'FALSE' && m !== '0'); });

  // Skills: found by their headings, packed into the template's 16 trained / 8 untrained rows
  const skills = function (prefix, from, to, max) { let n = 0; for (let r = from; r <= to && n < max; r++) { if (!v('B' + r)) continue; n++;
    set(prefix + n + '_Skill', v('B' + r)); set(prefix + n + '_Attribute', v('C' + r)); set(prefix + n + '_Rank', v('D' + r)); set(prefix + n + '_Level', v('E' + r)); set(prefix + n + '_Total', v('F' + r)); } };
  skills('Trained', tr + 1, ut - 1, 16); skills('Untrained', ut + 1, inv - 1, 8);

  // Combat, options, gear
  set('MeleeDmg', v('H23')); set('RangedDmg', v('H24')); set('ArmorBonus', v('H25')); set('COPPerCombat', v('H28')); set('COPSpent', v('H29'));
  const opts = []; if (co) for (let r = co + 1; r <= Math.min(co + CO_SLOTS, inv - 1); r++) if (v('G' + r)) opts.push(v('G' + r));
  set('CombatOptions', opts.join('\n'));
  const invList = [], eq = [];
  for (let r = inv + 1; r <= end; r++) { const t = ['B', 'C', 'D'].map(function (c) { return v(c + r); }).filter(String).join(' - '); if (t) invList.push(t); if (v('E' + r)) eq.push(v('E' + r)); }
  set('Inventory', invList.join('\n')); set('Equipped', eq.join('\n'));

  // Portrait (Dec 6): the character's current portrait in the circle at the top left, framed the way the extension
  // frames it (zoom and position), with the same thin accent ring. No portrait: the circle stays empty for a pen.
  try {
    const btn = form.getButton('Portrait'), rect = btn.acroField.getWidgets()[0].getRectangle();
    const info = portraitInfo(id), pic = info && info.pics.length ? curPic(info) : null;
    let bytes = null;
    if (pic) [pic.small, pic.full].some(function (fid) { const f = fid && liveFile(fid); if (!f) return false;
      const b = f.getBlob().getBytes(); const png = (b[0] & 255) === 0x89, jpg = (b[0] & 255) === 0xFF && (b[1] & 255) === 0xD8;
      if (png || jpg) { bytes = { b: new Uint8Array(b.map(function (x) { return x & 255; })), png: png }; return true; } return false; });
    if (bytes) {
      const P = PDFLib, img = bytes.png ? await pdf.embedPng(bytes.b) : await pdf.embedJpg(bytes.b), page = pdf.getPage(0);
      const r = rect.width / Math.SQRT2 + 3, cx = rect.x + rect.width / 2, cy = rect.y + rect.height / 2, d = 2 * r, k = 0.5523 * r;
      const fr = pic.f || {}, z = Number(fr.z) || 1, fx = fr.x == null ? 50 : Number(fr.x), fy = fr.y == null ? 50 : Number(fr.y);
      const a = img.width / img.height || 1, iw = (a >= 1 ? a : 1) * d * z, ih = (a >= 1 ? 1 : 1 / a) * d * z; // ptPlace in index.html
      page.pushOperators(P.pushGraphicsState(), P.moveTo(cx + r, cy),
        P.appendBezierCurve(cx + r, cy + k, cx + k, cy + r, cx, cy + r), P.appendBezierCurve(cx - k, cy + r, cx - r, cy + k, cx - r, cy),
        P.appendBezierCurve(cx - r, cy - k, cx - k, cy - r, cx, cy - r), P.appendBezierCurve(cx + k, cy - r, cx + r, cy - k, cx + r, cy),
        P.closePath(), P.clip(), P.endPath());
      page.drawImage(img, { x: cx - r + (d - iw) * fx / 100, y: cy + r - (d - ih) * fy / 100 - ih, width: iw, height: ih });
      page.pushOperators(P.popGraphicsState());
      page.drawCircle({ x: cx, y: cy, size: r, borderColor: P.rgb(0.55, 0.47, 0.77), borderWidth: 2 });
      form.removeField(btn);
    }
  } catch (e) {}

  // Page 2 (spells and invocations) is for Priests and Mages only: everyone else gets a one-page sheet
  if (!/priest|mage/i.test(type) && pdf.getPageCount() > 1) {
    form.getFields().forEach(function (f) { const n = f.getName();
      if (/^(Name2|Type2|PointsName|PointsCurrent|PointsMax|God|MajorSchool|MinorSchool|Pip\d+|Spell\d+_)/.test(n) ) form.removeField(f); });
    pdf.removePage(1);
  }

  // Save next to the character sheet, replacing this character's previous export, viewable by anyone with the link
  const name = (v('C3') || 'Character') + ' - New Scolos Sheet.pdf';
  const parents = DriveApp.getFileById(id).getParents(), folder = parents.hasNext() ? parents.next() : DriveApp.getRootFolder();
  const old = folder.getFilesByName(name); while (old.hasNext()) old.next().setTrashed(true);
  const file = folder.createFile(Utilities.newBlob(Array.from(await pdf.save()), 'application/pdf', name));
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  return { ok: true, url: file.getUrl(), name: name };
}

// ---------- Rules Work in Progress: Jake's rules draft (Google Doc), read live for the REFERENCE tab ----------
const RULES_DOC_ID = '1A8ioFtPR16XFjo6pBZ6B8-wZwiVGDWLwGYshLY-SerM'; // New Scolos 2026 Main Rules Draft
// Exports the doc as Markdown through Drive (the permission the script already has; DocumentApp would need a new one).
// The add-on turns the Markdown into headings, little tabs, bullets and tables.
function rulesDoc() {
  const r = UrlFetchApp.fetch('https://docs.google.com/document/d/' + RULES_DOC_ID + '/export?format=md',
    { headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }, muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) throw new Error('Could not read the rules draft (error ' + r.getResponseCode() + ').');
  const md = r.getContentText().replace(/^\[image\d+\]:.*$/gm, '').replace(/!\[[^\]]*\]\[image\d+\]/g, ''); // pictures don't come through
  return { ok: true, title: DriveApp.getFileById(RULES_DOC_ID).getName(), md: md };
}

// ---------------- PORTRAITS ----------------
// Each character keeps its own set of pictures (up to PORTRAIT_MAX); one of them is the current portrait.
// The add-on resizes each picture and sends two copies: the full picture (saved as "<Name> - Portrait" in the
// Character Portraits folder, Jake's art source for tokens) and a small one the add-on shows at the table
// (kept in a subfolder). Which pictures belong to which sheet is kept in Script Properties ("pt:<sheet id>"),
// so nothing is written on the character sheet and the folder stays private: the bridge hands the pictures out.
// A picture is known by the Drive id of its full file.
const PORTRAIT_FOLDER_ID = '15BY1xqDO4VCLbG8-vGO8uiobgunsAa9W';
const PORTRAIT_SMALL_FOLDER = 'Small copies (used by the extension)';
const PORTRAIT_EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif' };
const PORTRAIT_MAX = 12;
function portraitInfo(id) { // { pics: [{full, small, t, f}], cur: full id, t: when the current portrait last changed, n: pictures ever added }
  const s = PropertiesService.getScriptProperties().getProperty('pt:' + id);
  if (!s) return null;
  const i = JSON.parse(s);
  if (!i.pics) return { pics: [{ full: i.full, small: i.small, t: i.t }], cur: i.full, t: i.t, n: 1 }; // saved before picture sets
  return i;
}
function portraitSaveInfo(id, info) {
  const props = PropertiesService.getScriptProperties();
  if (!info.pics.length) props.deleteProperty('pt:' + id);
  else props.setProperty('pt:' + id, JSON.stringify(info));
}
function curPic(info) { return info.pics.filter(function (p) { return p.full === info.cur; })[0] || info.pics[info.pics.length - 1]; }
function portraitStamp(id) { const i = portraitInfo(id); return i && i.pics.length ? i.t : 0; }
function trashPortraitFiles(pic) {
  [pic.full, pic.small].forEach(function (fid) { try { DriveApp.getFileById(fid).setTrashed(true); } catch (e) {} });
}
function liveFile(fid) { try { const f = DriveApp.getFileById(fid); return f.isTrashed() ? null : f; } catch (e) { return null; } }
// drop pictures someone removed in Drive by hand
function prunePortraits(id, info) {
  const keep = info.pics.filter(function (p) { return liveFile(p.full) && liveFile(p.small); });
  if (keep.length === info.pics.length) return info;
  info.pics = keep;
  if (!keep.some(function (p) { return p.full === info.cur; })) { info.cur = keep.length ? keep[keep.length - 1].full : ''; info.t = Date.now(); }
  portraitSaveInfo(id, info);
  return info;
}
// one picture: the current one, or ?pic=<full id>; small copy unless full
function getPortrait(id, full, fid) {
  let info = portraitInfo(id);
  if (!info || !info.pics.length) return { ok: true, none: true };
  let pic = fid ? info.pics.filter(function (p) { return p.full === fid; })[0] : curPic(info);
  let f = pic && liveFile(full ? pic.full : pic.small);
  if (!f) {
    info = prunePortraits(id, info);
    if (fid || !info.pics.length) return { ok: true, none: true };
    pic = curPic(info); f = liveFile(full ? pic.full : pic.small);
    if (!f) return { ok: true, none: true };
  }
  const b = f.getBlob();
  return { ok: true, t: info.t, pic: pic.full, cur: pic.full === info.cur, frame: pic.f || null, mime: b.getContentType(), name: f.getName(), data: Utilities.base64Encode(b.getBytes()) };
}
// every picture of this character (small copies) for the picker
function getGallery(id) {
  let info = portraitInfo(id);
  if (!info) return { ok: true, cur: '', t: 0, pics: [] };
  info = prunePortraits(id, info);
  const pics = info.pics.map(function (p) {
    const b = DriveApp.getFileById(p.small).getBlob();
    return { id: p.full, t: p.t, f: p.f || null, mime: b.getContentType(), data: Utilities.base64Encode(b.getBytes()) };
  });
  const pog = info.pog && liveFile(info.pog) ? info.pog : '';
  return { ok: true, cur: info.cur, t: info.pics.length ? info.t : 0, max: PORTRAIT_MAX, pics: pics, pog: pog };
}
// add a picture to the character's set and make it the portrait
function savePortrait(id, pic) {
  const sh = openMain(id); // folder check
  const full = pic && pic.full, small = pic && pic.small;
  if (!full || !small || !PORTRAIT_EXT[full.mime] || !PORTRAIT_EXT[small.mime]) throw new Error('That picture type will not work. Use a JPG, PNG, WebP or GIF.');
  const fb = Utilities.base64Decode(String(full.data || '')), sb = Utilities.base64Decode(String(small.data || ''));
  if (!fb.length || fb.length > 10 * 1024 * 1024) throw new Error('That picture is too big (10 MB max).');
  if (!sb.length || sb.length > 400 * 1024) throw new Error('The small copy of the picture did not come through. Try again.');
  const name = (String(sh.getRange('C3').getDisplayValue()).trim() || 'Character').replace(/[\\/:*?"<>|]/g, '').slice(0, 60);
  let pre = portraitInfo(id);
  if (pre && pre.pics.length >= PORTRAIT_MAX) pre = prunePortraits(id, pre);
  if (pre && pre.pics.length >= PORTRAIT_MAX) throw new Error('This character already has ' + PORTRAIT_MAX + ' pictures. Remove one first.');
  const root = DriveApp.getFolderById(PORTRAIT_FOLDER_ID), smallFolder = subFolder(root, PORTRAIT_SMALL_FOLDER);
  const n0 = pre ? (pre.n || pre.pics.length) + 1 : 1, label = name + ' - Portrait' + (n0 > 1 ? ' ' + n0 : '');
  const ff = root.createFile(Utilities.newBlob(fb, full.mime, label + '.' + PORTRAIT_EXT[full.mime]));
  const sf = smallFolder.createFile(Utilities.newBlob(sb, small.mime, label + ' (small).' + PORTRAIT_EXT[small.mime]));
  try { ff.setDescription('Uploaded from the New Scolos Manager for character sheet ' + id); } catch (e) {}
  const lock = LockService.getScriptLock(); lock.waitLock(15000);
  try {
    const info = portraitInfo(id) || { pics: [], cur: '', t: 0, n: 0 };
    if (info.pics.length >= PORTRAIT_MAX) { ff.setTrashed(true); sf.setTrashed(true); throw new Error('This character already has ' + PORTRAIT_MAX + ' pictures. Remove one first.'); }
    const n = Math.max(n0, (info.n || info.pics.length) + 1);
    const t = Date.now();
    info.pics.push({ full: ff.getId(), small: sf.getId(), t: t });
    info.cur = ff.getId(); info.t = t; info.n = n;
    portraitSaveInfo(id, info);
    return { ok: true, t: t, pic: ff.getId() };
  } finally { lock.releaseLock(); }
}
// make one of the character's pictures the portrait
function pickPortrait(id, fid) {
  openMain(id); // folder check
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    const info = portraitInfo(id);
    if (!info || !info.pics.some(function (p) { return p.full === fid; })) throw new Error('That picture is gone. Reload and try again.');
    if (info.cur !== fid) { info.cur = fid; info.t = Date.now(); portraitSaveInfo(id, info); }
    return { ok: true, t: info.t };
  } finally { lock.releaseLock(); }
}
// how a picture sits in the round portrait: f = {z: zoom 1-5, x, y: 0-100, which part of the picture shows}
function framePortrait(id, fid, f) {
  openMain(id); // folder check
  const z = Number(f && f.z), x = Number(f && f.x), y = Number(f && f.y);
  if (!(z >= 1 && z <= 5 && x >= 0 && x <= 100 && y >= 0 && y <= 100)) throw new Error('Bad picture framing.');
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    const info = portraitInfo(id);
    const pic = info && info.pics.filter(function (p) { return p.full === fid; })[0];
    if (!pic) throw new Error('That picture is gone. Reload and try again.');
    pic.f = { z: Math.round(z * 100) / 100, x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 };
    if (info.cur === fid) info.t = Date.now(); // the portrait everyone sees changed
    portraitSaveInfo(id, info);
    return { ok: true, t: info.t, f: pic.f };
  } finally { lock.releaseLock(); }
}
// POGS: the add-on draws the pog (picture + the table's ring) and sends a PNG. One pog per character, saved as
// "<Name> - Pog.png" in Character Portraits -> Pogs (a new one replaces the old one, which goes to Drive's trash).
// Pog files (only those) are "anyone with the link can view", so Owlbear can load them straight onto the map from
// https://lh3.googleusercontent.com/d/<file id> (tested Nov 24 2026: that address works in Owlbear).
function sharePog(f) { try { f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); } catch (e) {} }
// A replaced pog is NEVER trashed: tokens already on a map still load it from its address. It moves to
// Character Portraits -> Pogs -> Old pogs (same file, same address, still shared). Jake can empty that folder by
// hand when he's sure no map still uses those tokens.
function retirePog(id) {
  if (!id) return;
  try {
    const f = DriveApp.getFileById(id);
    if (f.isTrashed()) return;
    f.moveTo(subFolder(subFolder(DriveApp.getFolderById(PORTRAIT_FOLDER_ID), POG_FOLDER), 'Old pogs'));
  } catch (e) {}
}
const POG_FOLDER = 'Pogs';
function savePog(id, data) {
  const sh = openMain(id); // folder check
  const bytes = Utilities.base64Decode(String(data || ''));
  if (!bytes.length || bytes.length > 5 * 1024 * 1024) throw new Error('The pog did not come through. Try again.');
  const name = (String(sh.getRange('C3').getDisplayValue()).trim() || 'Character').replace(/[\\/:*?"<>|]/g, '').slice(0, 60);
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    const info = portraitInfo(id);
    if (!info || !info.pics.length) throw new Error('Add a portrait first.');
    const root = DriveApp.getFolderById(PORTRAIT_FOLDER_ID);
    const it = root.getFoldersByName(POG_FOLDER);
    const folder = it.hasNext() ? it.next() : root.createFolder(POG_FOLDER);
    const f = folder.createFile(Utilities.newBlob(bytes, 'image/png', name + ' - Pog.png'));
    sharePog(f);
    if (info.pog && !info.borrowed) { retirePog(info.pog); info.oldPogs = (info.oldPogs || []).concat([info.pog]).slice(-20); } // a clone's pog belongs to its original; old ones are remembered so DELETE can clear them
    info.pog = f.getId();
    portraitSaveInfo(id, info);
    return { ok: true, name: f.getName(), pogId: f.getId() };
  } finally { lock.releaseLock(); }
}
// GM: PUT PARTY ON THE TABLE (Nov 26): the pog file of each character, so the GM's Owlbear can drop them on the map
function getPogIds(ids) {
  const out = {};
  ids.slice(0, 30).forEach(function (id) { id = String(id || '').trim(); if (!id) return;
    const info = portraitInfo(id), f = info && info.pog && liveFile(info.pog);
    if (f) out[id] = info.pog; }); // pogs are shared view-only by link when they're saved
  return { ok: true, pogs: out };
}
function getPog(id) {
  const info = portraitInfo(id), f = info && info.pog && liveFile(info.pog);
  if (!f) return { ok: true, none: true };
  return { ok: true, name: f.getName(), mime: 'image/png', data: Utilities.base64Encode(f.getBlob().getBytes()) };
}
// ---------------- MAPS (GM, Dec 10 2026) ----------------
// GM tab -> MAPS -> PUT ON THE TABLE: the map picture saved in Game Assets -> Maps as "<name>.<ext>", shared
// "anyone with the link can view" like pogs, so Owlbear can load it from https://lh3.googleusercontent.com/d/<id>.
// A map with the same name is not replaced (it may be on a scene already); Drive keeps both.
const MAP_FOLDER = 'Maps';
const MAP_EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
function saveMap(m) {
  const mime = String(m && m.mime || '');
  if (!MAP_EXT[mime]) throw new Error('That picture type will not work for a map. Use a JPG, PNG or WebP.');
  const bytes = Utilities.base64Decode(String(m.data || ''));
  if (!bytes.length) throw new Error('The map did not come through. Try again.');
  if (bytes.length > 25 * 1024 * 1024) throw new Error('That map is too big (25 MB max).');
  const name = (String(m.name || '').replace(/[\\/:*?"<>|]/g, '').replace(/\s+/g, ' ').trim() || 'Map').slice(0, 60);
  const f = subFolder(DriveApp.getFolderById(GAME_ASSETS_ID), MAP_FOLDER).createFile(Utilities.newBlob(bytes, mime, name + '.' + MAP_EXT[mime]));
  sharePog(f);
  return { ok: true, mapId: f.getId(), name: f.getName() };
}
// ---------------- MESSAGE PICTURES (GM, Dec 14 2026) ----------------
// Messages -> PICTURE: the picture the GM sends with a message, saved in Game Assets -> Message Pictures and shared
// "anyone with the link can view" like maps, so every player's screen loads it from https://lh3.googleusercontent.com/d/<id>
// and can download it. Pictures are never replaced or trashed here: old messages still point at them.
const MSG_PIC_FOLDER = 'Message Pictures';
function saveMsgPic(m) {
  const mime = String(m && m.mime || '');
  if (!MAP_EXT[mime]) throw new Error('That picture type will not work. Use a JPG, PNG or WebP.');
  const bytes = Utilities.base64Decode(String(m.data || ''));
  if (!bytes.length) throw new Error('The picture did not come through. Try again.');
  if (bytes.length > 10 * 1024 * 1024) throw new Error('That picture is too big (10 MB max).');
  const stamp = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd HHmm');
  const name = (String(m.name || '').replace(/\.[a-z0-9]+$/i, '').replace(/[\\/:*?"<>|]/g, '').replace(/\s+/g, ' ').trim() || 'Picture').slice(0, 60);
  const f = subFolder(DriveApp.getFolderById(GAME_ASSETS_ID), MSG_PIC_FOLDER).createFile(Utilities.newBlob(bytes, mime, stamp + ' ' + name + '.' + MAP_EXT[mime]));
  sharePog(f);
  return { ok: true, picId: f.getId(), name: f.getName() };
}
// ---------------- TOKEN MAKER (GM, Dec 14 2026) ----------------
// TOOLS -> TOKEN MAKER: a pog made from any art, no character or stat block needed. Saved in Game Assets -> Tokens as
// "<name> - Pog.png", shared by link like the other pogs so Owlbear can put it on the map. Never replaced or trashed:
// tokens already on a map keep loading from their address.
const TOKEN_FOLDER = 'Tokens';
function saveToken(t) {
  const bytes = Utilities.base64Decode(String(t && t.data || ''));
  if (!bytes.length || bytes.length > 5 * 1024 * 1024) throw new Error('The token did not come through. Try again.');
  const name = (String(t.name || '').replace(/[\\/:*?"<>|]/g, '').replace(/\s+/g, ' ').trim() || 'Token').slice(0, 60);
  const f = subFolder(DriveApp.getFolderById(GAME_ASSETS_ID), TOKEN_FOLDER).createFile(Utilities.newBlob(bytes, 'image/png', name + ' - Pog.png'));
  sharePog(f);
  return { ok: true, pogId: f.getId(), name: f.getName() };
}
// ---------------- MONSTER ART (GM) ----------------
// One picture per monster NAME (the add-on drops trailing numbers, so "Hive Runner 1" and "Hive Runner 3" share it,
// in every encounter). Saved in Character Portraits -> Monster Art: "<Name> - Art", a small copy, and "<Name> - Pog.png"
// (the add-on draws the red enemy ring). Which files belong to which name: Script Properties "ma:<name key>".
const MONSTER_ART_FOLDER = 'Monster Art';
function monKey(k) {
  k = String(k || '').trim().toLowerCase();
  if (!k || k.length > 60) throw new Error('Bad monster name.');
  return k;
}
function monInfo(k) { const s = PropertiesService.getScriptProperties().getProperty('ma:' + k); return s ? JSON.parse(s) : null; }
function subFolder(parent, name) { const it = parent.getFoldersByName(name); return it.hasNext() ? it.next() : parent.createFolder(name); }
// files still used by any monster name (art can be shared between names)
function monFilesInUse() {
  const all = PropertiesService.getScriptProperties().getProperties(), used = {};
  Object.keys(all).forEach(function (key) { if (key.indexOf('ma:') !== 0) return; try { const i = JSON.parse(all[key]); [i.full, i.small, i.pog].forEach(function (id) { used[id] = 1; }); } catch (e) {} });
  return used;
}
function trashUnused(ids, pogs) { // pogs: ids that are pogs (moved to Old pogs, never trashed)
  const used = monFilesInUse(), isPog = {};
  (pogs || []).forEach(function (id) { isPog[id] = 1; });
  ids.forEach(function (id) { if (!id || used[id]) return; if (isPog[id]) retirePog(id); else { try { DriveApp.getFileById(id).setTrashed(true); } catch (e) {} } });
}
function monSet(k, info) { PropertiesService.getScriptProperties().setProperty('ma:' + k, JSON.stringify(info)); }
function monOut(info, withData) {
  const o = { t: info.t, name: info.name, pogId: info.shared ? info.pog : '', f: info.f || null };
  if (withData) { const f = liveFile(info.small); if (!f) return null; const b = f.getBlob(); o.mime = b.getContentType(); o.data = Utilities.base64Encode(b.getBytes()); }
  return o;
}
function saveMonArt(a) {
  const k = monKey(a && a.key);
  const label = (String(a.name || k).replace(/[\\/:*?"<>|]/g, '').trim() || 'Monster').slice(0, 60);
  const full = a.full, small = a.small, pog = a.pog;
  if (!full || !small || !pog || !PORTRAIT_EXT[full.mime] || !PORTRAIT_EXT[small.mime] || pog.mime !== 'image/png') throw new Error('That picture type will not work. Use a JPG, PNG, WebP or GIF.');
  const fb = Utilities.base64Decode(String(full.data || '')), sb = Utilities.base64Decode(String(small.data || '')), pb = Utilities.base64Decode(String(pog.data || ''));
  if (!fb.length || fb.length > 10 * 1024 * 1024) throw new Error('That picture is too big (10 MB max).');
  if (!sb.length || sb.length > 400 * 1024 || !pb.length || pb.length > 5 * 1024 * 1024) throw new Error('The picture did not come through. Try again.');
  // big files first, outside the lock, so other saves at the table never wait on an upload
  const root = subFolder(DriveApp.getFolderById(PORTRAIT_FOLDER_ID), MONSTER_ART_FOLDER);
  const ff = root.createFile(Utilities.newBlob(fb, full.mime, label + ' - Art.' + PORTRAIT_EXT[full.mime]));
  const sf = subFolder(root, PORTRAIT_SMALL_FOLDER).createFile(Utilities.newBlob(sb, small.mime, label + ' (small).' + PORTRAIT_EXT[small.mime]));
  const pf = subFolder(root, POG_FOLDER).createFile(Utilities.newBlob(pb, 'image/png', label + ' - Pog.png'));
  sharePog(pf);
  const lock = LockService.getScriptLock(); lock.waitLock(15000);
  try {
    const old = monInfo(k);
    const info = { full: ff.getId(), small: sf.getId(), pog: pf.getId(), t: Date.now(), name: label, shared: true, f: null };
    monSet(k, info);
    if (old) trashUnused([old.full, old.small, old.pog], [old.pog]);
    return { ok: true, t: info.t, name: label, pogId: info.pog };
  } finally { lock.releaseLock(); }
}
// a new pog for one monster name: the art placed differently in the red ring (f = zoom/position)
function saveMonPog(a) {
  const k = monKey(a && a.key), f = a.f || {};
  const z = Number(f.z), x = Number(f.x), y = Number(f.y);
  if (!(z >= 1 && z <= 5 && x >= 0 && x <= 100 && y >= 0 && y <= 100)) throw new Error('Bad pog framing.');
  const pb = Utilities.base64Decode(String(a.data || ''));
  if (!pb.length || pb.length > 5 * 1024 * 1024) throw new Error('The pog did not come through. Try again.');
  const pre = monInfo(k);
  if (!pre) throw new Error('That monster has no art any more. Reload monsters.');
  const pf = subFolder(subFolder(DriveApp.getFolderById(PORTRAIT_FOLDER_ID), MONSTER_ART_FOLDER), POG_FOLDER).createFile(Utilities.newBlob(pb, 'image/png', pre.name + ' - Pog.png'));
  sharePog(pf);
  const lock = LockService.getScriptLock(); lock.waitLock(15000);
  try {
    const info = monInfo(k);
    if (!info) { pf.setTrashed(true); throw new Error('That monster has no art any more. Reload monsters.'); }
    const old = [info.pog], fr = { z: Math.round(z * 100) / 100, x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 }, t = Date.now();
    info.pog = pf.getId(); info.shared = true; info.t = t; info.f = fr;
    monSet(k, info);
    // other names sharing this art ("Hive Runner Boss") can take the same new pog
    const also = (a.also || []).slice(0, 30).map(monKey).filter(function (x) { return x !== k; }), done = [];
    also.forEach(function (x) { const o = monInfo(x); if (!o) return; old.push(o.pog); o.pog = info.pog; o.shared = true; o.t = t; o.f = fr; monSet(x, o); done.push(x); });
    trashUnused(old, old);
    return { ok: true, t: t, pogId: info.pog, f: fr, also: done };
  } finally { lock.releaseLock(); }
}
// use one monster's art for other names too ("Hive Runner Boss" gets the Hive Runner art)
function copyMonArt(a) {
  const from = monKey(a && a.from), info = monInfo(from);
  if (!info) throw new Error('That monster has no art any more. Reload monsters.');
  const to = (a.to || []).slice(0, 30).map(monKey).filter(function (k) { return k !== from; });
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    const old = [], oldPogs = [];
    to.forEach(function (k) { const o = monInfo(k); if (o) { old.push(o.full, o.small, o.pog); oldPogs.push(o.pog); } monSet(k, info); });
    trashUnused(old, oldPogs);
    return { ok: true, art: monOut(info, false), to: to };
  } finally { lock.releaseLock(); }
}
// small copies for many monsters at once; "have" = the times the add-on already has (unchanged ones are skipped)
function getMonArt(keys, have) {
  keys = String(keys || '').split('|').slice(0, 40); have = String(have || '').split('|');
  const out = {};
  keys.forEach(function (raw, i) {
    let k; try { k = monKey(raw); } catch (e) { return; }
    let info = monInfo(k);
    if (!info) { out[k] = null; return; }
    if (!info.shared) { const pf = liveFile(info.pog); if (pf) { sharePog(pf); info.shared = true; monSet(k, info); } } // art made before pogs were shared
    if (String(info.t) === have[i]) { const o = monOut(info, false); o.same = true; out[k] = o; return; }
    const o = monOut(info, true);
    if (!o) { PropertiesService.getScriptProperties().deleteProperty('ma:' + k); out[k] = null; return; }
    out[k] = o;
  });
  return { ok: true, art: out };
}
function getMonFull(k) {
  const info = monInfo(monKey(k)), f = info && liveFile(info.full);
  if (!f) return { ok: true, none: true };
  const b = f.getBlob();
  return { ok: true, mime: b.getContentType(), data: Utilities.base64Encode(b.getBytes()) };
}
function getMonPog(k) {
  const info = monInfo(monKey(k)), f = info && liveFile(info.pog);
  if (!f) return { ok: true, none: true };
  return { ok: true, t: info.t, name: info.name, mime: 'image/png', data: Utilities.base64Encode(f.getBlob().getBytes()) };
}
function removeMonArt(k) {
  k = monKey(k);
  const info = monInfo(k);
  if (info) { PropertiesService.getScriptProperties().deleteProperty('ma:' + k); trashUnused([info.full, info.small, info.pog], [info.pog]); }
  return { ok: true };
}

// ---------------- THE DANGER ROOM (Dec 6) ----------------
// Import any character, as they are right now, into Characters > The Danger Room as "<Name> Clone": a copy of the sheet
// that shares the original's portrait and pog (marked borrowed, so changing pictures on the clone never trashes the
// original's files). Importing the same character again makes another clone ("Null Clone 2", "Null Clone 3"...). The
// original is never changed.
function cloneCharacter(id, campaign) {
  const sh = openMain(id); // folder check
  if (!/danger room/i.test(String(campaign || ''))) throw new Error('Clones only go into The Danger Room.');
  const dest = campaignFolder(CHARACTER_FOLDER_ID, campaign);
  if (!dest) throw new Error('No "' + campaign + '" folder in Characters.');
  const src = DriveApp.getFileById(id), up = src.getParents();
  while (up.hasNext()) if (up.next().getId() === dest.getId()) throw new Error('That character already lives in The Danger Room.');
  const base = (String(sh.getRange('C3').getDisplayValue()).trim() || src.getName()).replace(/\s+clone$/i, '').replace(/[\\/:*?"<>|]/g, '');
  const stem = base.slice(0, 50) + ' Clone';
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    // Dec 6 (Jake): every import is a new clone, so several players can run the same character:
    // "Null Clone", then "Null Clone 2", "Null Clone 3"... (the first free number)
    let name = stem, n = 1;
    while (dest.getFilesByName(name).hasNext()) { n++; name = stem + ' ' + n; }
    const replaced = false;
    const copy = src.makeCopy(name, dest);
    mainTab(SpreadsheetApp.openById(copy.getId())).getRange('C3').setValue(name);
    const info = portraitInfo(id);
    if (info && info.pics.length) { info.borrowed = true; portraitSaveInfo(copy.getId(), info); }
    return { ok: true, id: copy.getId(), name: name, replaced: replaced };
  } finally { lock.releaseLock(); }
}

// remove one picture (Drive trash, restorable for 30 days). If it was the portrait, the newest one left takes over.
function removePortrait(id, fid) {
  openMain(id); // folder check
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    const info = portraitInfo(id);
    if (!info) return { ok: true, t: 0 };
    const pic = typeof fid === 'string' ? info.pics.filter(function (p) { return p.full === fid; })[0] : curPic(info);
    if (!pic) return { ok: true, t: portraitStamp(id) };
    if (!info.borrowed) trashPortraitFiles(pic); // a Danger Room clone shares its original's picture files: leave them
    info.pics = info.pics.filter(function (p) { return p !== pic; });
    if (info.cur === pic.full) { info.cur = info.pics.length ? info.pics[info.pics.length - 1].full : ''; info.t = Date.now(); }
    portraitSaveInfo(id, info);
    return { ok: true, t: info.pics.length ? info.t : 0 };
  } finally { lock.releaseLock(); }
}

function json(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function openMain(id) {
  // Nov 30 (Google slow): the folder check walks Drive (about a second). Remember a sheet that passed for 6 hours.
  const fc = CacheService.getScriptCache(), fk = 'okfolder:' + id;
  if (fc.get(fk)) { return mainTab(SpreadsheetApp.openById(id)); }
  const file = DriveApp.getFileById(id);
  const parents = file.getParents();
  let ok = id === MASTER_ID; // the template is always readable, wherever it's kept (the REFERENCE tab reads its type tabs)
  // in a New Scolos folder, or up to 6 folders below one (session sheets live in
  // Game Master / <campaign> / Sessions / <session folder> / ...)
  const seen = {};
  function walk(folders, depth) {
    while (!ok && folders.hasNext()) {
      const f = folders.next(), fid = f.getId();
      if (seen[fid]) continue; seen[fid] = 1;
      if (ALLOWED_FOLDER_IDS.indexOf(fid) >= 0) { ok = true; return; }
      if (depth < 6) walk(f.getParents(), depth + 1);
    }
  }
  walk(parents, 0);
  if (!ok) throw new Error('That sheet is not in a New Scolos folder the bridge can use.');
  fc.put(fk, '1', 21600);
  const ss = SpreadsheetApp.openById(id);
  return mainTab(ss);
}

// GET ?code=...&id=SHEET_ID        -> the Main Sheet (display values, A1:L60)
// GET ?code=...&id=SHEET_ID&tab=Priest -> that whole tab
// GET ?code=...&list=1             -> every character sheet in the folder (for the GM)
// GET ?code=...&portrait=SHEET_ID  -> that character's small portrait (&full=1 for the full picture, &pic=FILE_ID for another of their pictures)
// GET ?code=...&portraits=SHEET_ID -> all that character's pictures (small copies), for picking a new portrait
// GET ?code=...&pog=SHEET_ID       -> that character's pog (PNG)
// GET ?code=...&monart=k1|k2&have=t1|t2 -> monster art (small copies) by monster name; &monpog=key -> that monster's pog;
//     &monfull=key -> the full art (for re-making the pog)
function doGet(e) {
  try {
    const p = e.parameter;
    if (p.ver) return json({ ok: true, ver: BRIDGE_VER }); // no code needed: says which version is deployed
    if (p.code !== TABLE_CODE) return json({ ok: false, error: 'Wrong table code.' });
    if (p.diag) {
      let copy = 'ok';
      try { DriveApp.getFileById(TEMPLATE_ID).makeCopy('Permission test (safe to delete)', DriveApp.getFolderById(CHARACTER_FOLDER_ID)).setTrashed(true); }
      catch (e) { copy = String(e.message || e); }
      return json({ ok: true, runsAs: bridgeEmail(), copy: copy });
    }
    if (p.pdfjob) { // result of an Export to PDF started by POST {exportPdf}
      const r = CacheService.getScriptCache().get('pdf:' + p.pdfjob);
      return ContentService.createTextOutput(r || JSON.stringify({ ok: false, error: 'That export expired. Try again.' })).setMimeType(ContentService.MimeType.JSON);
    }
    if (p.list === 'campaigns') { // campaign subfolders of the character folder
      const out = [], it = DriveApp.getFolderById(CHARACTER_FOLDER_ID).getFolders();
      while (it.hasNext()) { const n = it.next().getName(); if (!/^(archive|stasis|old\b)/i.test(n)) out.push(n); } // not campaigns: Archive(d), Stasis, Old Characters
      out.sort();
      return json({ ok: true, campaigns: out });
    }
    if (p.list === 'stasis') { // Dec 6: character sheets in the Stasis Chamber (only these can be deleted for good)
      return json({ ok: true, sheets: stasisList() });
    }
    if (p.list === 'sessions') { // Dec 10: session sheets for the notes picker, newest edited first. all=1: every campaign's
      // (Jake: "how do I find my sheets?" from the Test room), each marked with its campaign
      let out = [];
      if (p.all) { const it = DriveApp.getFolderById(CHARACTER_FOLDER_ID).getFolders(), names = [];
        while (it.hasNext()) { const n = it.next().getName(); if (!/^(archive|stasis|old\b)/i.test(n)) names.push(n); }
        names.forEach(function (n) { try { campaignSessions(n).forEach(function (x) { out.push({ id: x.id, name: x.name, t: x.t, tab: x.tab, camp: n }); }); } catch (e) {} }); }
      else out = campaignSessions(p.campaign);
      out.sort(function (a, b) { return b.t - a.t; });
      return json({ ok: true, sheets: out });
    }
    if (p.list === 'encounters') { // every encounter in this campaign's Game Master folder (see campaignEncounters), newest edited first
      if (p.fresh) CacheService.getScriptCache().remove('enc3:' + (p.campaign || '')); // Dec 11: a renamed tab shows right away
      const out = campaignEncounters(p.campaign);
      out.sort(function (a, b) { return b.t - a.t; });
      return json({ ok: true, sheets: out });
    }
    if (p.list) { // character sheets in this campaign's folder
      const out = sheetsIn(campaignFolder(CHARACTER_FOLDER_ID, p.campaign)).map(function (f) { return { id: f.id, name: f.name }; });
      return json({ ok: true, sheets: out });
    }
    if (p.doc === 'rules') return json(rulesDoc()); // REFERENCE -> New Scolos Rules Work in Progress
    if (p.portrait) return json(getPortrait(p.portrait, !!p.full, p.pic || ''));
    if (p.portraits) return json(getGallery(p.portraits));
    if (p.pog) return json(getPog(p.pog));
    if (p.pogids) return json(getPogIds(String(p.pogids).split(',')));
    if (p.monart) return json(getMonArt(p.monart, p.have));
    if (p.monpog) return json(getMonPog(p.monpog));
    if (p.monfull) return json(getMonFull(p.monfull));
    // shops first: a shop request carries tab= too, and the Rules-tab branch below would take it
    if (p.shops) { if (p.fresh) CacheService.getScriptCache().remove('shops2'); return json({ ok: true, shops: shopsList() }); } // Dec 6: every shop the GM can open
    // Dec 7: the sheet id comes as shopid (Google refuses any request with a parameter called sid: 400 Page Not Found)
    if (p.shop) return json({ ok: true, values: shopRows(p.shopid || '', p.tab || '') }); // one shop (default: Flicker Surplus)
    if (p.pnotes) { // Dec 14: the GM's notes for the players (empty until the first one)
      const t = pnotesSheet(p.campaign, false), last = t ? Math.min(t.getLastRow(), 500) : 0;
      return json({ ok: true, values: last ? t.getRange(1, 1, last, 4).getDisplayValues() : [], sheet: t ? t.getParent().getUrl() : '' }); // sheet: Dec 14c, the GM's "Open the sheet" link
    }
    if (p.tab) { // a whole tab, e.g. Combat Options or Priest (used by the Rules tab)
      openMain(p.id); // folder check
      const t = SpreadsheetApp.openById(p.id).getSheetByName(p.tab);
      if (!t) throw new Error('No tab named ' + p.tab);
      // up to 40 columns (A-AN): Attack 2 / 3 / 4 (Nov 29, #42) plus Critical Line and Death Line past AD (Dec 1)
      const last = Math.min(t.getLastRow(), 200), cols = Math.min(t.getLastColumn(), 40);
      return json({ ok: true, values: last ? t.getRange(1, 1, last, cols).getDisplayValues() : [] });
    }
    const sh = openMain(p.id);
    return json({ ok: true, values: sh.getRange('A1:L300').getDisplayValues(), portrait: portraitStamp(p.id), respec: respecState(p.id), gear: readGearTab(p.id) });
  } catch (err) {
    return json({ ok: false, error: String(err.message || err) });
  }
}

// POST body (text/plain JSON): {code, id, wound: 0-6, on: true/false} or {code, id, power: true/false} or {code, id, utility: true/false} or {code, id, copSpent: n} or {code, id, points: n}
function doPost(e) {
  try {
    const b = JSON.parse(e.postData.contents);
    if (b.code !== TABLE_CODE) return json({ ok: false, error: 'Wrong table code.' });
    if (b.create) return json(createCharacter(b.create, b.campaign));
    if (b.quickChar) return json(quickCharacter(b.quickChar, b.campaign)); // Dec 15: hirelings, Convert to NPC
    if (b.stasis) return json(moveToStasis(b.id));
    if (b.thaw) return json(moveFromStasis(b.id, b.to)); // Dec 31
    if (b.cloneTo) return json(cloneCharacter(b.id, b.cloneTo));
    if (b.deleteChar) return json(deleteCharacter(b.id));
    if (b.portrait) return json(savePortrait(b.id, b.portrait));
    if (b.pog) return json(savePog(b.id, b.pog));
    if (b.map) return json(saveMap(b.map));
    if (b.msgPic) return json(saveMsgPic(b.msgPic));
    if (b.token) return json(saveToken(b.token));
    if (b.monArt) return json(saveMonArt(b.monArt));
    if (b.monArtRemove) return json(removeMonArt(b.monArtRemove));
    if (b.monPog) return json(saveMonPog(b.monPog));
    if (b.monArtCopy) return json(copyMonArt(b.monArtCopy));
    if (b.portraitPick) return json(pickPortrait(b.id, String(b.portraitPick)));
    if (b.portraitFrame) return json(framePortrait(b.id, String(b.portraitFrame), b.frame));
    if (b.portraitRemove) return json(removePortrait(b.id, b.portraitRemove));
    if (b.exportPdf) { // start building in the background (a web app can't wait on it), the add-on then asks ?pdfjob= for the result
      openMain(b.id); // folder check up front
      const job = Utilities.getUuid(), cache = CacheService.getScriptCache();
      cache.put('pdf:' + job, JSON.stringify({ ok: true, pending: true }), 600);
      exportPdf(b.id).then(function (r) { cache.put('pdf:' + job, JSON.stringify(r), 600); },
        function (err) { cache.put('pdf:' + job, JSON.stringify({ ok: false, error: String(err && err.message || err) }), 600); });
      return json({ ok: true, job: job });
    }
    if (b.rename !== undefined) { // Manage Character -> Change name: the name on the sheet (C3) and the Google file's name
      const rs = openMain(b.id); // folder check
      let name = String(b.rename || '').replace(/\s+/g, ' ').trim().slice(0, 40);
      if (!name) throw new Error('Type a name.');
      { const ps = DriveApp.getFileById(b.id).getParents(); if (ps.hasNext()) name = freeName(ps.next(), name, b.id); } // Dec 15: no two the same
      const old = String(rs.getRange('C3').getDisplayValue()).trim().replace(/[\\/:*?"<>|]/g, '').slice(0, 60);
      rs.getRange('C3').setValue(/^[=@+\-]/.test(name) ? "'" + name : name);
      DriveApp.getFileById(b.id).setName(name);
      // the pog and portrait files carry the name too ("<Name> - Pog.png", "<Name> - Portrait 2.jpg"). Whatever name is in
      // front of " - Pog" / " - Portrait" gets replaced, so files left with an older name (an earlier rename) are fixed too.
      const safe = name.replace(/[\\/:*?"<>|]/g, '').slice(0, 60), info = portraitInfo(b.id);
      if (info) [info.pog].concat(info.pics.map(function (p) { return p.full; }), info.pics.map(function (p) { return p.small; })).forEach(function (fid) {
        try { const f = fid && DriveApp.getFileById(fid); if (!f) return; const n = f.getName(), k = n.search(/ - (Pog|Portrait)\b/);
          if (k > 0 && n.slice(0, k) !== safe) f.setName(safe + n.slice(k)); } catch (e) {}
      });
      return json({ ok: true, name: name, old: old });
    }
    if (b.pnote) { // Dec 14: the GM adds a note for the players
      const title = String(b.pnote.title || '').trim().slice(0, 80) || 'From the GM', text = String(b.pnote.text || '').trim().slice(0, 2000);
      if (!text && !b.pnote.title) throw new Error('Nothing to save.');
      const safe = function (x) { return /^[=+\-@]/.test(x) ? "'" + x : x; }; // never read as a formula
      const lock = LockService.getScriptLock(); lock.waitLock(10000);
      try { const t = pnotesSheet(b.campaign, true), id = Utilities.getUuid().slice(0, 8);
        t.appendRow([id, safe(title), safe(text), Utilities.formatDate(new Date(), 'America/Los_Angeles', 'MMM d yyyy')]);
        return json({ ok: true, id: id }); } finally { lock.releaseLock(); }
    }
    if (b.pnoteEdit) { // Dec 14c (Jake): the GM changes a note the players see (title / note; the date stays)
      const t = pnotesSheet(b.campaign, false); if (!t) throw new Error('That note is gone. Reload the notes.');
      const e = b.pnoteEdit, title = String(e.title || '').trim().slice(0, 80) || 'From the GM', text = String(e.text || '').trim().slice(0, 2000);
      const safe = function (x) { return /^[=+\-@]/.test(x) ? "'" + x : x; }; // never read as a formula
      const lock = LockService.getScriptLock(); lock.waitLock(10000);
      try { const ids = t.getRange(1, 1, Math.max(1, t.getLastRow()), 1).getDisplayValues(), want = String(e.id || ''), m = /^row(\d+)$/.exec(want);
        for (let r = ids.length; r >= 2; r--) if (want && (String(ids[r - 1][0]).trim() === want || (m && !String(ids[r - 1][0]).trim() && r === +m[1]))) {
          t.getRange(r, 2, 1, 2).setValues([[safe(title), safe(text)]]); return json({ ok: true }); }
        throw new Error('That note is gone. Reload the notes.'); } finally { lock.releaseLock(); }
    }
    if (b.pnoteDel) { // Dec 14: the GM removes one (by its ID, or "row<n>" for a row typed by hand with no ID)
      const t = pnotesSheet(b.campaign, false); if (!t) return json({ ok: true });
      const lock = LockService.getScriptLock(); lock.waitLock(10000);
      try { const ids = t.getRange(1, 1, Math.max(1, t.getLastRow()), 1).getDisplayValues(), want = String(b.pnoteDel), m = /^row(\d+)$/.exec(want);
        for (let r = ids.length; r >= 2; r--) if (String(ids[r - 1][0]).trim() === want || (m && !String(ids[r - 1][0]).trim() && r === +m[1])) { t.deleteRow(r); break; }
        return json({ ok: true }); } finally { lock.releaseLock(); }
    }
    if (b.clock) { // Dec 14 (Jake): a clock on a session sheet's notes tab. Writes only to cells that are checkboxes.
      openMain(b.id); // folder check
      const tabName = String(b.tab || '');
      if (!/notes/i.test(tabName)) throw new Error('Clocks only live on the notes tab.');
      const t = SpreadsheetApp.openById(b.id).getSheetByName(tabName);
      if (!t) throw new Error('No tab named ' + tabName);
      const row = Math.round(Number(b.row)), col = Math.round(Number(b.col)), boxes = Array.isArray(b.boxes) ? b.boxes : [];
      if (!(row >= 1 && row <= 300 && col >= 1 && col <= 40 && boxes.length >= 1 && boxes.length <= 20)) throw new Error('That is not a clock.');
      const rg = t.getRange(row, col, 1, boxes.length), dv = rg.getDataValidations()[0];
      dv.forEach(function (v) { if (!v || v.getCriteriaType() !== SpreadsheetApp.DataValidationCriteria.CHECKBOX) throw new Error('Those cells are not checkboxes any more. Reload the notes.'); });
      rg.setValues([boxes.map(function (x) { return !!x; })]);
      return json({ ok: true });
    }
    const sh = openMain(b.id);
    if (b.tracker) { // GM monster tracker: wound boxes (columns M-S) and Dead (column T) on the Extension Tracker tab
      const tabName = b.tab && /^encounter\b/i.test(String(b.tab)) ? String(b.tab) : TRACKER_TAB; // a session sheet's "Encounter: ..." tab
      const t = SpreadsheetApp.openById(b.id).getSheetByName(tabName);
      if (!t) throw new Error('No tab named ' + tabName);
      const row = Math.round(Number(b.row)), col = Math.round(Number(b.col));
      if (!(row >= 4 && row <= 200 && col >= 13 && col <= 20)) throw new Error('That cell is not a wound or Dead box.');
      t.getRange(row, col).setValue(b.on ? (col === 20 ? true : 'X') : '');
      return json({ ok: true });
    }
    if (b.respec) return json(doRespec(b.id, sh, b.respec));
    if (b.respecUndo) return json(undoRespec(b.id, sh, String(b.respecUndo)));
    if (b.gear) { // Dec 6: the Gear tab (Loadout / Stash House), and credits (F7) when something was bought
      const lock = LockService.getScriptLock(); lock.waitLock(10000);
      try {
        if (b.credits !== undefined) { const cr = Math.round(Number(b.credits)); if (!(cr >= 0 && cr <= 999999999999)) throw new Error('Bad credits.'); sh.getRange('F7').setValue(cr); }
        writeGearTab(SpreadsheetApp.openById(b.id), b.gear);
        try { frontGear(sh, b.gear, b.hands); } catch (e) {} // the front page is a copy: a problem there never loses the gear
      } finally { lock.releaseLock(); }
      return json({ ok: true });
    }
    if (b.cells) { // Sheet Manager: several input cells at once
      const keys = Object.keys(b.cells);
      if (!keys.length || keys.length > 250) throw new Error('Nothing to change.');
      const allowed = manageCells(sh);
      keys.forEach(function (k) { if (!manageAllowed(allowed, k)) throw new Error('The manager cannot change ' + k + '.'); });
      const lock = LockService.getScriptLock(); lock.waitLock(10000);
      try {
        writeCells(sh, b.cells);
      } finally { lock.releaseLock(); }
      return json({ ok: true });
    }
    if (Array.isArray(b.track)) { // Heal / Undo: the whole vitality track in one write
      if (b.track.length !== 7) throw new Error('Bad vitality track.');
      sh.getRange('B16:H16').setValues([b.track.map(function (on) { return on ? 'X' : ''; })]);
    } else if (b.wound !== undefined) {
      const cell = WOUND_CELLS[Number(b.wound)];
      if (!cell) throw new Error('Bad wound box.');
      sh.getRange(cell).setValue(b.on ? 'X' : '');
    } else if (b.power !== undefined) {
      sh.getRange(POWER_CELL).setValue(!!b.power);
    } else if (b.utility !== undefined) { // Jake, Nov 25: second daily, the utility use (F8). Older sheets get the label and checkbox here
      const u = sh.getRange(UTILITY_CELL);
      if (!String(sh.getRange('E8').getDisplayValue()).trim()) sh.getRange('E8').setValue('Utility Power Used Today');
      if (!u.getDataValidation()) u.insertCheckboxes();
      u.setValue(!!b.utility);
    } else if (b.points !== undefined) { // Invocations (Priest) or Spell Points (Mage), F13
      if (!String(sh.getRange(POINTS_LABEL_CELL).getDisplayValue()).trim()) throw new Error('This character has no invocations or spell points.');
      const n = Math.max(0, Math.min(50, Math.round(Number(b.points) || 0)));
      sh.getRange(POINTS_CELL).setValue(n);
    } else if (b.copSpent !== undefined) {
      const n = Math.max(0, Math.min(20, Math.round(Number(b.copSpent) || 0)));
      sh.getRange(COP_SPENT_CELL).setValue(n);
    } else {
      throw new Error('Nothing to change.');
    }
    // send back the new Damage Penalty (a formula on C12) so the add-on shows it without a second read
    SpreadsheetApp.flush();
    return json({ ok: true, dp: sh.getRange('C12').getDisplayValue() });
  } catch (err) {
    return json({ ok: false, error: String(err.message || err) });
  }
}
