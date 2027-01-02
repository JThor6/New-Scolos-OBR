// Two rooms, two games, week about (Jake, Jan 1 2027)
import { test } from "node:test"; import assert from "node:assert/strict"; import { readFileSync, readdirSync } from "node:fs";
import * as gc from "../logic/gamecamp.js";
const root = new URL("../", import.meta.url), src = (f) => readFileSync(new URL(f, root), "utf8"), pages = readdirSync(root).filter(f => f.endsWith(".html") && f !== "go.html");
const load = (search) => { const db = new Map(); class Storage { getItem(k) { return db.has(k) ? db.get(k) : null; } setItem(k, v) { db.set(k, String(v)); } removeItem(k) { db.delete(k); } }
  class StorageEvent { constructor(k) { this.k = k; } get key() { return this.k; } }
  const w = { Storage, StorageEvent, localStorage: new Storage(), sessionStorage: new Storage(), location: { search } }; new Function("window", src("roomkeys.js"))(w); return { w, db }; };
const ref = (r) => "?p=index&obrref=" + encodeURIComponent(btoa("https://www.owlbear.rodeo " + r));
test("a roll, an open window and the hidden list stay in their own room; settings are shared", () => {
  const { w, db } = load(ref("R47")); w.localStorage.setItem("ns.toastReq", "x"); w.localStorage.setItem("ns.code", "c"); w.localStorage.setItem("ns.spotAt.party", "5");
  assert.deepEqual([...db.keys()], ["nsr.R47.toastReq", "ns.code", "nsr.R47.spotAt.party"]); assert.equal(w.localStorage.getItem("ns.toastReq"), "x");
  assert.equal(new w.StorageEvent("nsr.R47.toastReq").key, "ns.toastReq"); assert.equal(new w.StorageEvent("nsr.ORB.toastReq").key, "nsr.ORB.toastReq"); assert.equal(new w.StorageEvent(null).key, null);
  w.localStorage.removeItem("ns.toastReq"); assert.equal(db.has("nsr.R47.toastReq"), false);
});
test("opened outside Owlbear nothing changes", () => { const { w, db } = load("?game=orb"); w.localStorage.setItem("ns.toastReq", "x"); assert.ok(db.has("ns.toastReq")); });
test("every page loads roomkeys.js before any other script", () => { for (const f of pages) assert.match(src(f).match(/<script[^>]*>/)[0], /src="\.\/roomkeys\.js/, f); });
test("every request between pages is kept per room", () => { const { LIVE } = load("").w.nsRoomKeys;
  for (const f of [...pages, "shared.js"]) for (const m of src(f).matchAll(/["'](ns\.\w*(?:Req|ReqDone|Live|View))["']/g)) if (m[1] !== "ns.gmView") assert.ok(LIVE.test(m[1]), `${f}: ${m[1]}`);
  for (const k of ["ns.code", "ns.gmView", "ns.cache.campList", "ns.lastTab", "ns.size", "ns.msgTheme", "ns.sheetId@47th Precinct", "ns.screen"]) assert.ok(!LIVE.test(k), k); });
const C = "com.newscolos.campaign", G = "com.newscolos/game";
test("picking a campaign of the other game remembers the one you left, so the Game button goes back to it", () => {
  const p = gc.pickCamp({ [C]: "47th Precinct" }, "Crooked House", "scolos"); assert.equal(p[C], "Crooked House"); assert.equal(p[G], "orb");
  assert.equal(gc.flipCamp(p, "orb", "scolos")[C], "47th Precinct"); assert.equal(G in gc.pickCamp({ [C]: "47th Precinct" }, "New Scolos Origins", "scolos"), false);
});
test("another campaign: the last one's fight, open shop and target switch don't come along", () => {
  const md = { "com.newscolos.init": { sid: "a", open: true, cur: "x" }, "com.newscolos/shops": { on: true, sid: "s", tab: "t" }, "com.newscolos/fightonly": { p: ["Noel"] } };
  const p = gc.campLeft(md, 9); assert.equal(p["com.newscolos.init"].open, false); assert.equal(p["com.newscolos/shops"].on, false); assert.equal(p["com.newscolos/fightonly"], null); assert.deepEqual(gc.campLeft({}), {});
});
