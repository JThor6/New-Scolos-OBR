// Jake, Dec 31: "I don't see a way to move characters back out of the crypt. All the buttons look like they delete them."
import { test } from "node:test"; import assert from "node:assert/strict"; import { readFileSync } from "node:fs";
import * as TH from "../logic/thaw.js"; const { thawTo, badSay } = TH, thawAnswer = (r) => TH.thawAnswer(r);
test("bringing back: where they came from, a campaign you pick, and asking when nobody knows", () => {
  const a = { id: "a", name: "Low T", from: "New Scolos Origins" }, b = { id: "b", name: "J?", from: null }, c = { id: "c", name: "Sara", from: "" };
  const r = thawTo([a, b, c], ""); assert.deepEqual(r.go.map(x => [x.item.id, x.to]), [["a", "New Scolos Origins"], ["c", ""]]); assert.deepEqual(r.need, [b]);
  assert.deepEqual(thawTo([a, b], "Crooked House").go.map(x => x.to), ["Crooked House", "Crooked House"]); assert.equal(thawTo([a, b], "Crooked House").need.length, 0);
});
test("sheets the players own: said once, with a way around it", () => {
  const o = (n) => ({ item: { name: n }, error: `That sheet is owned by ${n}@x.com, so only they can move it. Ask them.` });
  const t = badSay([o("Mort"), o("Raxx"), { item: { name: "Sara" }, error: "no answer" }]);
  assert.match(t, /^Mort, Raxx are sheets their players own/); assert.match(t, /CAMPAIGN/); assert.match(t, /Sara didn't go: no answer\./); assert.equal(t.match(/own/g).length, 1); assert.equal(badSay([]), ""); assert.equal(badSay([{ item: { name: "Sara" }, error: "No way." }]), "Sara didn't go: No way.");
});
// A small fake Drive, to run the bridge's own code
const src = readFileSync(new URL("../sheet-bridge/SheetBridge.gs", import.meta.url), "utf8");
function drive(over = {}) {
  const id = (n) => src.match(new RegExp(`const ${n} = '([^']+)'`))[1], none = { hasNext: () => false }, iter = (l) => { let i = 0; return { hasNext: () => i < l.length, next: () => l[i++] }; };
  const F = (i, name, files = []) => { const f = { i, name, files, getId: () => i, getName: () => name, isTrashed: () => false, getParents: () => iter(f.up ? [f.up] : []), getFoldersByName: (n) => iter((f.kids || []).filter(k => k.name === n)), getFilesByName: (n) => iter(f.files.filter(x => x.name === n)), getFilesByType: () => iter(f.files) }; return f; };
  const chars = F(id("CHARACTER_FOLDER_ID"), "Characters"), orig = F("orig", "New Scolos Origins"), st = F(id("STASIS_ID"), "New Scolos Stasis"); chars.kids = [orig]; orig.up = chars;
  const file = (i, name, at, desc = "", eds = []) => { const f = { i, name, at, desc, eds: [...eds], getId: () => i, getName: () => f.name, setName: (n) => { f.name = n; }, getParents: () => iter([f.at]), moveTo: (d) => { f.at.files = f.at.files.filter(x => x !== f); f.at = d; d.files.push(f); },
    getDescription: () => f.desc, setDescription: (d) => { f.desc = d; }, getOwner: () => ({ getEmail: () => "jake@x.com" }), getEditors: () => f.eds.map(e => ({ getEmail: () => e })), getViewers: () => [], removeEditor: (u) => { f.eds = f.eds.filter(e => e !== u.getEmail()); }, addEditor: (e) => f.eds.push(e), addViewer: () => {}, setSharing: () => {} }; at.files.push(f); return f; };
  const all = {}; const mk = (...a) => (all[a[0]] = file(...a));
  const env = { DriveApp: { Access: {}, Permission: {}, getFolderById: (i) => ({ [chars.i]: chars, [st.i]: st, orig })[i], getFileById: (i) => all[i], getRootFolder: () => ({ getOwner: () => ({ getEmail: () => "jake@x.com" }) }) },
    SpreadsheetApp: { openById: () => { throw new Error("no sheet here"); } }, CacheService: { getScriptCache: () => ({ get: () => null, put() {}, remove() {} }) }, MimeType: { GOOGLE_SHEETS: "s" }, ...over };
  const run = new Function(...Object.keys(env), src + "\n;return { moveToStasis, moveFromStasis: typeof moveFromStasis === 'function' ? moveFromStasis : null, stasisList: typeof stasisList === 'function' ? stasisList : null };")(...Object.values(env));
  return { ...run, mk, orig, st, chars };
}
test("bridge: into Stasis and back, to the same campaign, shared with the same people", () => {
  const d = drive(); assert.ok(d.moveFromStasis, "the bridge can't bring anyone back");
  const f = d.mk("j", "J?", d.orig, "", ["mike@x.com"]);
  assert.ok(d.moveToStasis("j").ok); assert.equal(f.at, d.st); assert.deepEqual(f.eds, []);
  assert.deepEqual(d.stasisList().map(x => [x.id, x.from]), [["j", "New Scolos Origins"]]);
  const r = d.moveFromStasis("j", "New Scolos Origins"); assert.equal(r.thawed, 1); assert.equal(f.at, d.orig); assert.deepEqual(f.eds, ["mike@x.com"]); assert.equal(f.desc, "");
});
test("bridge: someone put away before today (no campaign noted) goes where you say; nothing outside Stasis moves", () => {
  const d = drive(), f = d.mk("j", "J?", d.st, "In Stasis since Thu Dec 31 2026. Was shared with: mike@x.com (editor)"); assert.equal(d.stasisList()[0].from, null);
  assert.throws(() => d.moveFromStasis("j", "Nowhere"), /No campaign/); assert.throws(() => d.moveFromStasis("j", null), /campaign/); assert.equal(f.at, d.st);
  d.moveFromStasis("j", "New Scolos Origins"); assert.equal(f.at, d.orig); assert.deepEqual(f.eds, ["mike@x.com"]);
  assert.throws(() => d.moveFromStasis("j", "New Scolos Origins"), /isn't in/);
});
test("an older Sheet Bridge: it says to update the bridge, not \"Nothing to change\" (Jake, Dec 31)", () => {
  const no = { ok: false, error: "the Sheet Bridge needs its latest update first. Your GM redeploys it, then try again" };
  assert.deepEqual(thawAnswer({ ok: false, error: "Nothing to change." }), no); assert.deepEqual(thawAnswer({ ok: true }), no);
  assert.equal(thawAnswer({ ok: true, thawed: 1 }).ok, true); assert.equal(thawAnswer({ ok: false, error: "No campaign folder named X" }).error, "No campaign folder named X");
});
