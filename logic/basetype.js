// A renamed weapon or armor keeps "Basic type: Rapier." in its notes; the rules go by that (logic/kit.js, Dec 24)
export const baseName = (it) => (String(it?.note || "").match(/(?:^|\s)Basic type: ([^.]+)\./i) || [])[1] || String(it?.n || "");
// Its own small file on purpose: a browser holding yesterday's util.js would miss a new export there and the page wouldn't load
