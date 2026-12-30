// Makes rings/<key>.png from drawPog in index.html (only the ring, see-through middle). Run after changing the ring's look:
//   node test/make-rings.mjs <path to a chromium> <folder with playwright in node_modules>
import { readFileSync, writeFileSync, mkdirSync } from "node:fs"; import { createRequire } from "node:module"; import { RINGS } from "../logic/pogring.js";
const [exe, mods] = process.argv.slice(2), { chromium } = createRequire(mods + "/x.js")("playwright");
const src = readFileSync(new URL("../index.html", import.meta.url), "utf8"), i = src.indexOf("function drawPog("), fn = src.slice(i, src.indexOf("\n}\n", i) + 2);
const b = await chromium.launch({ executablePath: exe }), p = await b.newPage(); mkdirSync(new URL("../rings/", import.meta.url), { recursive: true });
for (const [key, , a, bb, c] of RINGS) {
  const url = await p.evaluate(([fn, st]) => {
    const pog = new Function("POG_STYLES", fn + "; return drawPog(null, null, 'x', 512);")({ x: st });
    // The printed ring's own glow spills past its edge: a second glow in the new color covers it (its line hides under the band)
    const cv = document.createElement("canvas"); cv.width = cv.height = 512; const g = cv.getContext("2d");
    g.strokeStyle = st.a; g.shadowColor = st.a; g.shadowBlur = 14; g.lineWidth = 6; g.beginPath(); g.arc(256, 256, 235, 0, 7); g.stroke();
    g.drawImage(pog, 0, 0); g.globalCompositeOperation = "destination-out"; g.shadowBlur = 0; g.beginPath(); g.arc(256, 256, 190.5, 0, 7); g.fill();
    return cv.toDataURL("image/png"); }, [fn, { a, b: bb, c, glow: a }]);
  writeFileSync(new URL(`../rings/${key}.png`, import.meta.url), Buffer.from(url.split(",")[1], "base64"));
}
await b.close();
