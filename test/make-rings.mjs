// Makes rings/<key>.png (neon, from drawPog in index.html) and rings/orb-<key>.png (jeweled iron, logic/ironring.js): only the ring, see-through middle. Run after changing the ring's look:
//   node test/make-rings.mjs <path to a chromium> <folder with playwright in node_modules>
import { readFileSync, writeFileSync, mkdirSync } from "node:fs"; import { createRequire } from "node:module"; import { PRINTED, ringFile } from "../logic/ringlook.js";
const [exe, mods] = process.argv.slice(2), { chromium } = createRequire(mods + "/x.js")("playwright");
const src = readFileSync(new URL("../index.html", import.meta.url), "utf8"), i = src.indexOf("function drawPog("), fn = src.slice(i, src.indexOf("\n}\n", i) + 2);
const b = await chromium.launch({ executablePath: exe }), p = await b.newPage(); mkdirSync(new URL("../rings/", import.meta.url), { recursive: true });
const iron = readFileSync(new URL("../logic/ironring.js", import.meta.url), "utf8").replace(/^export /gm, "");
const save = (key, game, url) => writeFileSync(new URL("../" + ringFile(key, game), import.meta.url), Buffer.from(url.split(",")[1], "base64"));
for (const [key, , a, bb, c] of PRINTED) {
  const url = await p.evaluate(([fn, st]) => {
    const pog = new Function("POG_STYLES", fn + "; return drawPog(null, null, 'x', 512, false);")({ x: st });
    // The printed ring's own glow spills past its edge: a second glow in the new color covers it (its line hides under the band)
    const cv = document.createElement("canvas"); cv.width = cv.height = 512; const g = cv.getContext("2d");
    g.strokeStyle = st.a; g.shadowColor = st.a; g.shadowBlur = 14; g.lineWidth = 6; g.beginPath(); g.arc(256, 256, 235, 0, 7); g.stroke();
    g.drawImage(pog, 0, 0); g.globalCompositeOperation = "destination-out"; g.shadowBlur = 0; g.beginPath(); g.arc(256, 256, 190.5, 0, 7); g.fill();
    return cv.toDataURL("image/png"); }, [fn, { a, b: bb, c, glow: a }]);
  save(key, "scolos", url);
  save(key, "orb", await p.evaluate(([src, st]) => {
    const cv = document.createElement("canvas"); cv.width = cv.height = 512; const g = cv.getContext("2d");
    // a dark edge inside and outside the iron hides the glow of a neon ring printed underneath
    const shade = (r1, r2, stops) => { const q = g.createRadialGradient(256, 256, r1, 256, 256, r2); stops.forEach(([o, v]) => q.addColorStop(o, v)); g.fillStyle = q; g.beginPath(); g.arc(256, 256, r2, 0, Math.PI * 2); g.arc(256, 256, r1, 0, Math.PI * 2, true); g.fill(); };
    shade(240, 256, [[0, "rgba(6,6,8,.95)"], [.45, "rgba(6,6,8,.8)"], [1, "rgba(6,6,8,0)"]]); shade(174, 192, [[0, "rgba(6,6,8,0)"], [.6, "rgba(6,6,8,.72)"], [1, "rgba(6,6,8,.95)"]]);
    new Function(src + "; return drawIron;")()(g, 512, st); return cv.toDataURL("image/png"); }, [iron, { a, b: bb, c }]));
}
await b.close();
