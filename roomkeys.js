// ROOM BY ROOM (Jan 1 2027; Jake runs 47th Precinct and Orb Psalm on alternate weeks). The add-on's pages talk to each other through browser
// storage ("this roll was made", "show this clock"), and every Owlbear room in the browser shares that storage: an attack rolled in the 47th
// Precinct room also landed in the open Orb Psalm room, and last week's leftovers (notes, hidden monsters, open windows) showed up this week.
// Loaded before anything else on every page (a plain script, not a module): the keys below are quietly kept once per room, as
// "nsr.<room>.<name>", and a page only hears about its own room's. Everything else (table code, look and feel, saved copies) stays shared.
// A NEW key that is a signal between pages, or says what this room is doing right now, goes in this list.
(function (w) {
  var LIVE = new RegExp("^ns\\.(?:" + [
    "game", "toastReq", "hurt", "testMode2?", "monHidden", "myCharName", "typing", "swapDone", "cwTaken", "rrTaken", "turnRolled", "sdShow", "hold:.+", // rolls and the fight
    "(?:def|monDef|pcDef|manDef|init|dun|shop|msgPane)(?:Req|ReqDone|Done)", "initDone", "initHide", "initPopUp", "defHide", "gmDefHide", // requests from the map's pop-ups
    "monLive", "monInt", "partyLive", "npcLive", "npcInt", "pogLive", "barArt", // who is here
    "notesView", "notesSec", "pnotesView", "hireView", "shopView", "distView", "dunView", // what a pop-out shows
    "popOpen", "partyPop", "initList", "spotAt\\..+", "spotWant\\..+", "spotW\\..+", "clkPop", "clkAlive", "msgShow", "msgHide", "msgH", "msgDraft", // windows that are open
  ].join("|") + ")$");
  var roomOf = function (search) { try { return atob(new URLSearchParams(search).get("obrref") || "").split(" ")[1] || ""; } catch (e) { return ""; } };
  var toRoom = function (k, room) { k = String(k); return room && LIVE.test(k) ? "nsr." + room + "." + k.slice(3) : k; };
  var toPage = function (k, room) { var p = "nsr." + room + "."; return room && typeof k === "string" && k.indexOf(p) === 0 ? "ns." + k.slice(p.length) : k; };
  w.nsRoomKeys = { LIVE: LIVE, roomOf: roomOf, toRoom: toRoom, toPage: toPage };
  if (!w.Storage || w.__nsRoom) return;
  var room = roomOf(w.location.search), ls; try { ls = w.localStorage; } catch (e) { return; }
  if (!room || !ls) return; w.__nsRoom = room; // opened outside Owlbear: one room, nothing to keep apart
  ["getItem", "setItem", "removeItem"].forEach(function (f) { var was = w.Storage.prototype[f];
    w.Storage.prototype[f] = function (k) { var a = Array.prototype.slice.call(arguments); if (this === ls && a.length) a[0] = toRoom(k, room); return was.apply(this, a); }; });
  var d = Object.getOwnPropertyDescriptor(w.StorageEvent.prototype, "key");
  Object.defineProperty(w.StorageEvent.prototype, "key", { configurable: true, enumerable: true, get: function () { return toPage(d.get.call(this), room); } });
})(typeof window !== "undefined" ? window : globalThis);
