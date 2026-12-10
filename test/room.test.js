import { test } from "node:test";
import assert from "node:assert/strict";
import { roomFit, bytesOf, ROOM_LIMIT } from "../logic/room.js";

const roll = (i, pad = 300) => ({ id: "r" + i, ts: i, label: "x".repeat(pad) });
const R = (p) => "com.newscolos.dice/rolls/" + p;
// Jake, Dec 1: room storage was full (every player's 10 saved rolls with long labels), so the turn write was dropped
test("roomFit: a write that would overflow trims saved rolls first and keeps what was asked for", () => {
  const md = {}; for (const p of ["gm", "a", "b", "c", "d", "e"]) md[R(p)] = Array.from({ length: 10 }, (_, i) => roll(i));
  assert.ok(bytesOf(md) > ROOM_LIMIT);
  const turn = { "com.newscolos.init": { open: true, cur: "x", round: 2 } };
  const r = roomFit(md, turn);
  assert.equal(r.full, false); assert.equal(r.trimmed, true);
  assert.deepEqual(r.patch["com.newscolos.init"], turn["com.newscolos.init"]);
  assert.ok(r.patch[R("a")].length < 10 && r.patch[R("a")][0].id === "r0"); // newest first kept
  assert.ok(r.size <= ROOM_LIMIT);
});
test("roomFit: a small write passes untouched", () => {
  const md = { [R("a")]: [roll(1)] }, p = { k: 1 };
  assert.deepEqual(roomFit(md, p), { patch: p, size: bytesOf({ ...md, ...p }), trimmed: false, full: false });
});
test("roomFit: null deletes count as freeing room; still too big says full", () => {
  const md = { big: "x".repeat(20000) };
  assert.equal(roomFit(md, { big: null }).full, false);
  assert.equal(roomFit(md, { k: 1 }).full, true);
});
import { startHiddenNames } from "../logic/tokens.js";
// Jake, Dec 1: Reset for Battle showed every hidden monster; it should go back to the sheet's Start Hidden marks
test("startHiddenNames: living monsters marked Start Hidden on the encounter", () => {
  const v = [["Title"], [], ["Name", "Group", "Kind", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "Dead", "", "", "", "", "", "", "Start Hidden"]];
  const row = (n, h, dead = "") => { const r = Array(27).fill(""); r[0] = n; r[19] = dead; r[26] = h; return r; };
  v.push(row("Hand 1", "x"), row("Hand 2", ""), row("Arm 1", "Yes", "TRUE"), row("Mouth", "yes"));
  assert.deepEqual(startHiddenNames(v), ["Hand 1", "Arm 1", "Mouth"]);
  assert.deepEqual(startHiddenNames(null), []);
});
import { fitFont } from "../logic/util.js";
// Jake, Dec 1: the Mouth's daily power didn't fit its box; long text gets smaller instead of hiding
test("fitFont: shorter text bigger, long text smaller, never below 8 px", () => {
  assert.equal(fitFont(40), 11); assert.equal(fitFont(110), 10); assert.equal(fitFont(170), 9); assert.equal(fitFont(900), 8);
});

// Dec 9 (Jake): ⭐ AWARD XP said the room storage was full. Rolls were already trimmed; the XP log (30 awards with every
// name), old saved live entries and the effects list were never trimmed. They give way too now, and the warning names
// what's taking the room.
test("roomFit: the XP log, old saved live entries and stale effects give way when rolls aren't enough", () => {
  const md = { "com.newscolos.dice/rolls/gm": [roll(1, 50)] }, now = Date.now();
  md["com.newscolos/xplog"] = Array.from({ length: 30 }, (_, i) => ({ who: "Raxx Veldt, Bellum Domino, Mort, Jeremy Moonsglow, Null Clone 2, Null Clone 3".repeat(3), n: 1, why: "Attendance", ts: i }));
  for (let i = 0; i < 40; i++) md["com.newscolos.live/" + "x".repeat(40) + i] = { name: "Someone " + i, w: "0000000", c: false, u: false, p: "", s: "", t: now - 9e5, saved: 1, st: now - 9e5 };
  md["com.newscolos.live/fresh"] = { name: "Busy", w: "1000000", t: now, saved: 0 };
  assert.ok(bytesOf(md) > ROOM_LIMIT);
  const r = roomFit(md, { "com.newscolos.sheetping": { id: "a", ts: now } }, ROOM_LIMIT, now);
  assert.equal(r.full, false);
  assert.ok(!("com.newscolos.live/fresh" in r.patch));                 // an unsaved live entry is never dropped
  assert.ok((r.patch["com.newscolos/xplog"] || []).length <= 10);
  const full = roomFit({ big: "x".repeat(20000) }, { k: 1 });
  assert.ok(full.full && full.big[0][0] === "big");                    // what's taking the room, for the warning
});

// Dec 9: "already dropped" loot markers (up to 200 of them) give way, newest kept
test("roomFit: old loot-dropped markers give way", () => {
  const md = { "com.newscolos/lootDone": Array.from({ length: 200 }, (_, i) => `Riot Robot ${i}|Encounter: Test|Power Cell, Scrap Metal, Targeting Chip`) };
  const r = roomFit(md, { k: 1 });
  assert.equal(r.full, false);
  const d = r.patch["com.newscolos/lootDone"]; assert.ok(d.length <= 30 && d[d.length - 1].startsWith("Riot Robot 199"));
});

// Dec 9 (Jake's warning: 15 kB full, but the 5 biggest keys only add up to 4 kB): lots of small keys. Roll lists nobody
// has added to for 10 minutes go (every screen keeps its own Roll History), and the warning groups keys by kind.
import { roomGroups } from "../logic/room.js";
test("roomFit: quiet players' roll lists go; the warning groups many small keys", () => {
  const now = Date.now(), md = {};
  for (let i = 0; i < 60; i++) md["com.newscolos.dice/rolls/p" + i] = [{ id: "r" + i, ts: now - 3600e3, label: "x".repeat(200) }];
  md["com.newscolos.dice/rolls/me"] = [{ id: "new", ts: now, label: "fresh" }];
  const r = roomFit(md, { k: 1 }, 14000, now);
  assert.equal(r.full, false);
  assert.ok(!("com.newscolos.dice/rolls/me" in r.patch) || r.patch["com.newscolos.dice/rolls/me"]?.length);
  const g = roomGroups(md); assert.equal(g[0][0], "dice/rolls"); assert.equal(g[0][2], 61);
});

// Dec 9 (Jake): a GM button that clears what the room only needs for a moment, keeping the fight and the settings
import { roomClean } from "../logic/room.js";
test("roomClean: clears passing-through stuff, keeps the fight, settings and unsaved wounds", () => {
  const now = Date.now(), md = {
    "com.newscolos.dice/rolls/a": [{ ts: now }], "com.newscolos.dice/rolls/b~sd": [{ ts: now }],
    "com.newscolos/xplog": Array.from({ length: 10 }, (_, i) => ({ ts: i })), "com.newscolos/lootDone": ["x"],
    "com.newscolos.dice/applied": [1], "com.newscolos.kill": { id: 1 }, "com.newscolos.sheetping": { id: 1 },
    "com.newscolos.cond/p1": { ts: 1 }, "com.newscolos.live/saved": { saved: 1, st: now - 9e5 }, "com.newscolos.live/busy": { saved: 0, t: now },
    "com.newscolos.init": { open: true }, "com.newscolos.campaign": "Origins", "com.newscolos.offtable": ["z"], "other.ext/key": 1 };
  const p = roomClean(md, now);
  for (const k of ["com.newscolos.dice/rolls/a", "com.newscolos.dice/rolls/b~sd", "com.newscolos/lootDone", "com.newscolos.dice/applied", "com.newscolos.kill", "com.newscolos.sheetping", "com.newscolos.cond/p1", "com.newscolos.live/saved"]) assert.equal(p[k], null, k);
  assert.equal(p["com.newscolos/xplog"].length, 3);
  for (const k of ["com.newscolos.live/busy", "com.newscolos.init", "com.newscolos.campaign", "com.newscolos.offtable", "other.ext/key"]) assert.ok(!(k in p), k);
});
