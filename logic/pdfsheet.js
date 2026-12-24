// Draws the printed character sheet (Jake, Dec 24 2026), for New Scolos and Orb Psalm. Letter size, white page, little ink.
// PL = pdf-lib, fk = fontkit, fonts = { head, sub } (TTF bytes), d = pdfData() from pdfdata.js, pic = { bytes, png, f } the
// portrait and its framing. Values are fill-in fields, so it also works on screen; boxes left empty are for a pencil.
// One page for everybody. Mages and Priests get their spells / prayers on a page of their own.
import { plain } from "./pdfdata.js";
const W = 612, H = 792, M = 24, IW = W - 2 * M;

export async function drawSheet(PL, fk, fonts, d, pic = null) {
  const pdf = await PL.PDFDocument.create(); pdf.registerFontkit(fk);
  const hex = (h) => PL.rgb(...[1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255));
  const T = Object.fromEntries(Object.entries(d.orb ? { ink: "#141414", line: "#5c5c5c", faint: "#c6c6c6", tint: "#f0f0f0", soft: "#555555", acc: "#8e2130" }
    : { ink: "#33225f", line: "#8c79c4", faint: "#cfc4ec", tint: "#f4f0fb", soft: "#64549a", acc: "#3d2a6e" }).map(([k, v]) => [k, hex(v)]));
  const rad = d.orb ? 0 : 4, white = PL.rgb(1, 1, 1);
  const head = await pdf.embedFont(fonts.head, { subset: true }), reg = await pdf.embedFont("Helvetica"), bold = await pdf.embedFont("Helvetica-Bold");
  const form = pdf.getForm(); let page, n = 0;
  pdf.setTitle(`${d.name || "Blank"} - ${d.orb ? "Orb Psalm" : "New Scolos"} character sheet`);
  // ---- pens: y counts DOWN from the top of the page
  const Y = (y) => H - y;
  const text = (t, x, y, size = 8, { f = reg, c = T.ink, align = "l", w = 0 } = {}) => { t = plain(t); if (!t) return; const tw = f.widthOfTextAtSize(t, size);
    page.drawText(t, { x: align === "c" ? x + (w - tw) / 2 : align === "r" ? x + w - tw : x, y: Y(y), size, font: f, color: c }); };
  const fit = (t, f, size, w, min = 5) => { t = plain(t); while (size > min && f.widthOfTextAtSize(t, size) > w) size -= .25; return size; };
  const box = (x, y, w, h, { fill, lw = 1, c = T.line, r = rad } = {}) => { r = Math.min(r, w / 2, h / 2);
    page.drawSvgPath(`M${r} 0H${w - r}Q${w} 0 ${w} ${r}V${h - r}Q${w} ${h} ${w - r} ${h}H${r}Q0 ${h} 0 ${h - r}V${r}Q0 0 ${r} 0Z`, { x, y: Y(y), color: fill, borderColor: lw ? c : undefined, borderWidth: lw }); };
  const line = (x1, y1, x2, y2, c = T.faint, th = .6) => page.drawLine({ start: { x: x1, y: Y(y1) }, end: { x: x2, y: Y(y2) }, thickness: th, color: c });
  const label = (t, x, y, o = {}) => text(t.toUpperCase(), x, y, o.size || 5.8, { f: bold, c: T.soft, ...o });
  const heading = (t, x, y, w, note = "") => { box(x, y, w, 14, { fill: T.tint, r: d.orb ? 0 : 3 }); if (d.orb) page.drawRectangle({ x, y: Y(y + 14), width: 3, height: 14, color: T.acc });
    text(d.orb ? t : t.toUpperCase(), x + 7, y + (d.orb ? 10.6 : 10.9), d.orb ? 12 : 11, { f: head, c: T.acc }); if (note) text(note, x, y + 9.4, 6, { c: T.soft, align: "r", w: w - 6 }); return y + 14; };
  const clear = (f) => { for (const w of f.acroField.getWidgets()) for (const k of ["BG", "BC"]) w.getAppearanceCharacteristics()?.dict.delete(PL.PDFName.of(k)); }; // no white box or border over the lines
  // a value you can also type over; empty ones stay blank for a pencil
  const val = (key, t, x, y, w, h, size = 10, { align = "l", b = false } = {}) => { t = plain(t); const f = form.createTextField(`${key}#${++n}`), fo = b ? bold : reg;
    f.addToPage(page, { x, y: Y(y + h), width: w, height: h, borderWidth: 0, textColor: T.ink, font: fo }); clear(f); f.acroField.setDefaultAppearance(`/${fo.name} ${size} Tf 0 g`);
    f.setAlignment(align === "c" ? PL.TextAlignment.Center : PL.TextAlignment.Left); f.setFontSize(fit(t, fo, size, w - 5)); if (t) f.setText(t); f.updateAppearances(fo); };
  const tick = (key, on, x, y, s = 9) => { box(x, y, s, s, { fill: white, r: d.orb ? 0 : 1.5, lw: .9 }); const c = form.createCheckBox(`${key}#${++n}`);
    c.addToPage(page, { x: x + .5, y: Y(y + s - .5), width: s - 1, height: s - 1, borderWidth: 0, textColor: T.ink }); if (on) c.check(); };
  const fbox = (lab, key, t, x, y, w, h, size, o = {}) => { box(x, y, w, h); label(lab, x + (o.align === "c" ? 0 : 5), y + 8, { align: o.align || "l", w }); val(key, t, x + 2, y + 9, w - 4, h - 10, size, o); };
  // words wrapped to a width
  const wrap = (t, f, size, w) => { const out = []; let cur = ""; for (const p of plain(t).split(/\s+/)) { const nx = cur ? cur + " " + p : p; if (cur && f.widthOfTextAtSize(nx, size) > w) { out.push(cur); cur = p; } else cur = nx; } if (cur) out.push(cur); return out; };
  // "Name: rule" paragraphs; the size drops until everything fits the height. Returns the bottom of the last line.
  const paras = (list, x, y, w, h, { size = 8, min = 5.6, gap = 2.5, dots = false } = {}) => {
    const lay = (z) => list.map(p => { const nm = plain(p.n) + (p.t && p.n ? (/[.:!?]$/.test(plain(p.n)) ? "" : ".") : ""), nw = bold.widthOfTextAtSize(nm, z) + z * .32 + (p.tag ? bold.widthOfTextAtSize(p.tag, z * .72) + 4 : 0), ws = plain(p.t || "").split(/\s+/).filter(Boolean), ls = []; let cur = "", room = w - nw;
      for (const q of ws) { const nx = cur ? cur + " " + q : q; if (reg.widthOfTextAtSize(nx, z) > room) { ls.push(cur); cur = q; room = w; } else cur = nx; } ls.push(cur); return { nm, nw, ls, tag: p.tag }; });
    const tall = (L, z) => L.reduce((a, p) => a + p.ls.length * z * 1.2 + gap, 0); let z = size, L = lay(z); while (z > min && tall(L, z) > h) { z -= .2; L = lay(z); }
    for (const p of L) { p.ls.forEach((ln, i) => { y += z * 1.2; if (i === 0) { let tx = x; if (p.tag) { text(p.tag, tx, y, z * .72, { f: bold, c: T.acc }); tx += bold.widthOfTextAtSize(p.tag, z * .72) + 4; } text(p.nm, tx, y, z, { f: bold }); if (ln) page.drawText(ln, { x: x + p.nw, y: Y(y), size: z, font: reg, color: T.ink }); } else if (ln) text(ln, x, y, z); }); y += gap; }
    return y; };
  const title = (sub) => { page = pdf.addPage([W, H]); if (d.orb) text("Orb Psalm", M, 52, 34, { f: head, c: T.acc }); else text("NEW SCOLOS", M, 53, 32, { f: head, c: T.acc });
    text(sub.toUpperCase(), M + 1, 64, 6.4, { f: bold, c: T.soft }); line(M, 69, W - M, 69, T.acc, 1.4); };
  const sign = (n2) => n2 > 0 ? "+" + n2 : String(n2);

  // =============================================================== PAGE 1
  title("Character sheet"); const money = d.orb ? "Gold" : "Credits";
  fbox("Name", "Name", d.name, 196, 26, 170, 37, 13, { b: true }); fbox("Type", "Type", d.type, 370, 26, 92, 37, 10.5); fbox("Level", "Level", d.level, 466, 26, 42, 37, 14, { align: "c", b: true });
  fbox(money, "Money", d.money, 512, 26, 76, 37, 11, { align: "c" });
  // ---- portrait + Vitality Track
  let y = 76; const PR = 38, pcx = M + PR + 2, pcy = y + PR + 1;
  page.drawCircle({ x: pcx, y: Y(pcy), size: PR, borderColor: T.line, borderWidth: 1.6 });
  if (pic) try { const im = pic.png ? await pdf.embedPng(pic.bytes) : await pdf.embedJpg(pic.bytes), r = PR - 1, dd = 2 * r, k = .5523 * r, a = im.width / im.height || 1, z = pic.f?.z || 1, fx = pic.f?.x ?? 50, fy = pic.f?.y ?? 50, iw = (a >= 1 ? a : 1) * dd * z, ih = (a >= 1 ? 1 : 1 / a) * dd * z, cx = pcx, cy = Y(pcy);
    page.pushOperators(PL.pushGraphicsState(), PL.moveTo(cx + r, cy), PL.appendBezierCurve(cx + r, cy + k, cx + k, cy + r, cx, cy + r), PL.appendBezierCurve(cx - k, cy + r, cx - r, cy + k, cx - r, cy), PL.appendBezierCurve(cx - r, cy - k, cx - k, cy - r, cx, cy - r), PL.appendBezierCurve(cx + k, cy - r, cx + r, cy - k, cx + r, cy), PL.closePath(), PL.clip(), PL.endPath());
    page.drawImage(im, { x: cx - r + (dd - iw) * fx / 100, y: cy + r - (dd - ih) * fy / 100 - ih, width: iw, height: ih }); page.pushOperators(PL.popGraphicsState()); } catch {}
  else label("Portrait", pcx - PR, pcy + 2, { align: "c", w: 2 * PR, c: T.faint });
  const vx = M + 2 * PR + 12, vw = W - M - vx; heading("Vitality Track", vx, y, vw, "Mark the damage you take. Box full? Mark the next one to the right. Healing slides every mark left.");
  box(vx, y + 17, vw, 60); const cw = vw / 7;
  [["1-2", "Light Wound"], ["1-2", "Light Wound"], ["1-2", "Light Wound"], ["3-4", "Medium Wound"], ["5-6", "Critical Wound", "-1 to all rolls"], ["7-8", "Down & KO'ed", "-1 to all rolls"], ["9+", "Dead"]].forEach(([rg, nm, pen], i) => { const x = vx + i * cw;
    if (i) line(x, y + 18, x, y + 76); text(rg, x, y + 28, 11, { f: bold, align: "c", w: cw }); text(nm, x, y + 37, 6.6, { align: "c", w: cw }); if (pen) text(pen, x, y + 44, 5.6, { f: bold, align: "c", w: cw, c: T.acc }); tick("Wound" + (i + 1), d.wounds[i], x + cw / 2 - 9, y + 51, 18); });
  y += 84;
  // ---- attributes, combat numbers
  const aw = 72, ah = 41; d.attrs = d.attrs.length ? d.attrs : [["Adroitness", ""], ["Raw Strength", ""], ["Intellect", ""], ["Charm", ""]];
  d.attrs.forEach(([nm, vv], i) => { const x = M + i * (aw + 4); box(x, y, aw, ah, { lw: 1.4 }); label(nm, x, y + 9, { align: "c", w: aw, size: 6.6, c: T.ink }); val(nm, vv, x + 4, y + 11, aw - 8, ah - 13, 21, { align: "c", b: true }); });
  const cx0 = M + 4 * (aw + 4) + 4, cn = [["Melee damage", "Melee", d.combat.melee], ["Ranged damage", "Ranged", d.combat.ranged], ["Armor bonus", "Armor", d.combat.armor], ["Wound penalty", "Penalty", d.pen === "0" ? "" : d.pen]], cwd = (W - M - cx0 - 12) / 4;
  cn.forEach(([lab, k, vv], i) => { const x = cx0 + i * (cwd + 4); box(x, y, cwd, ah, { fill: i === 3 ? T.tint : undefined }); label(lab, x, y + 9, { align: "c", w: cwd, size: 5.4 }); val(k, vv, x + 3, y + 11, cwd - 6, ah - 13, 17, { align: "c", b: true }); });
  y += ah + 7;
  // ---- bottom band first (its height is fixed), so the middle can use what's left
  const gearH = 176, gy = H - 22 - gearH, midH = gy - 7 - y, lw2 = 262, rx = M + lw2 + 8, rw = W - M - rx;
  // ---- LEFT: skills
  const extraT = 2, tr = [...d.trained], un = [...d.untrained], RH0 = 13.6; let nT = Math.min(16, Math.max(tr.length + extraT, 9)), nU = Math.min(8, un.length ? un.length + 1 : 3);
  const need = () => 14 + 9 + nT * RH + 5 + 14 + 9 + nU * RH + 5 + 24; let RH = RH0; while (need() > midH && RH > 10.2) RH -= .1; while (need() > midH && nU > un.length && nU > 1) nU--; while (need() > midH && nT > tr.length) nT--;
  while (need() + RH <= midH && nT < 16) nT++;
  if (need() < midH) RH = Math.min(16, RH + (midH - need()) / (nT + nU));
  const cols = [["Skill", 0, 142], ["Attribute", 142, 50], ["Level", 192, 32], ["Total", 224, 38]];
  const table = (ttl, list, rows, y0, note) => { let q = heading(ttl, M, y0, lw2, note); cols.forEach(([t, o, w]) => label(t, M + o + (t === "Skill" ? 5 : 0), q + 7, { size: 5.4, align: t === "Skill" ? "l" : "c", w })); q += 9;
    for (let i = 0; i < rows; i++) if (i % 2) page.drawRectangle({ x: M + .5, y: Y(q + (i + 1) * RH), width: lw2 - 1, height: RH, color: T.tint }); box(M, q, lw2, rows * RH, { r: d.orb ? 0 : 2 });
    for (let i = 1; i < rows; i++) line(M, q + i * RH, M + lw2, q + i * RH, T.faint, .5); cols.slice(1).forEach(([, o], i) => line(M + o, q, M + o, q + rows * RH, i === 2 ? T.line : T.faint, i === 2 ? 1 : .5));
    for (let i = 0; i < rows; i++) { const s = list[i] || {}, yy = q + i * RH; val(ttl + i, s.n || "", M + 2, yy + .5, 138, RH - 1, 8.4); val("a", s.attr || "", M + 143, yy + .5, 48, RH - 1, 7.4, { align: "c" }); val("l", s.level || "", M + 193, yy + .5, 30, RH - 1, 8.4, { align: "c" }); val("t", s.total || "", M + 225, yy + .5, 36, RH - 1, 10, { align: "c", b: true }); }
    return q + rows * RH; };
  let ly = table("Skills", tr, nT, y, "Roll 4 Fudge dice + Total") + 5; ly = table("Untrained Skills", un, nU, ly, "Anything not listed: attribute - 4") + 5;
  // XP strip: what the next step costs
  const xb = [["XP to spend", "XP", d.xp, 54], ["XP spent", "XPSpent", d.xpSpent, 48], ["Attr. points left", "AttrLeft", d.attrLeft, 56]]; let xx = M; for (const [lab, k, vv, w] of xb) { box(xx, ly, w, 24); label(lab, xx, ly + 7, { size: 4.9, align: "c", w }); val(k, vv, xx + 2, ly + 8, w - 4, 15, 10, { align: "c", b: true }); xx += w + 3; }
  { const w = M + lw2 - xx, ch = d.chart; box(xx, ly, w, 24, { fill: T.tint }); label("XP to raise a skill to", xx + 4, ly + 7, { size: 4.9 }); if (ch.length) { const c1 = (w - 6) / ch.length; ch.forEach(([a, b], i) => { const to = String(a).split(/\s*to\s*/).pop(); text(sign(parseInt(to)) === "NaN" ? to : sign(parseInt(to)), xx + 3 + i * c1, ly + 14, 5.4, { align: "c", w: c1, c: T.soft }); text(b, xx + 3 + i * c1, ly + 21.5, 6.6, { f: bold, align: "c", w: c1 }); }); } }
  // ---- RIGHT: powers, Combat Options
  let ry = heading("Extraordinary Powers", rx, y, rw); const coN = Math.max(1, d.copMax || 1), optList = d.options.map(o => ({ n: o.n, t: o.t })), blankOpt = Math.max(1, coN - optList.length);
  const optH = Math.min(midH * .42, 34 + optList.length * 22 + (optList.length ? 12 : blankOpt * 14)), powH = midH - 14 - optH - 7;
  box(rx, ry, rw, powH); label("Used today", rx + 6, ry + 11, { c: T.ink, size: 6 });
  if (d.caster) { tick("UsedDaily", d.used.combat, rx + 48, ry + 4); text("Daily power", rx + 60, ry + 11, 7); } else { tick("UsedCombat", d.used.combat, rx + 48, ry + 4); text("Combat", rx + 60, ry + 11, 7); tick("UsedUtility", d.used.utility, rx + 94, ry + 4); text("Utility", rx + 106, ry + 11, 7); }
  text("A new day clears these", rx, ry + 11, 6, { align: "r", w: rw - 6, c: T.soft }); line(rx + 5, ry + 17, rx + rw - 5, ry + 17);
  const pw = [...d.always.map(p => ({ ...p, tag: "ALWAYS ON" })), ...d.powers.map(p => ({ ...p, tag: p.kind.toUpperCase() }))]; const py = pw.length ? paras(pw, rx + 6, ry + 18, rw - 12, powH - 22, { size: 8.4 }) : ry + 18;
  for (let q = py + 12; q < ry + powH - 3; q += 13) line(rx + 6, q, rx + rw - 6, q);
  ry += powH + 7; let oy = heading("Combat Options", rx, ry, rw); box(rx, oy, rw, optH - 14); label("Points", rx + 6, oy + 11, { c: T.ink, size: 6 }); for (let i = 0; i < Math.max(4, coN); i++) { page.drawCircle({ x: rx + 38 + i * 13, y: Y(oy + 8.6), size: 4.4, borderColor: i < coN ? T.line : T.faint, borderWidth: i < coN ? 1.1 : .6 }); }
  text(d.copMax ? `You have ${d.copMax}. Cross one off as you use it. Full again when a fight starts.` : "Level 1: 1, level 4: 2, level 10: 3, level 20: 4", rx, oy + 11, 5.8, { align: "r", w: rw - 6, c: T.soft }); line(rx + 5, oy + 17, rx + rw - 5, oy + 17);
  const qy = optList.length ? paras(optList, rx + 6, oy + 18, rw - 12, optH - 36, { size: 7.8 }) : oy + 18; for (let q = qy + 11; q < oy + optH - 17; q += 13) line(rx + 6, q, rx + rw - 6, q);
  // ---- GEAR: what you wear and hold, the Loadout, Tiny things, the Stash
  const g = d.gear, hw = (IW - 8) / 3, stashN = d.orb ? "Stash" : "Stash House"; let q = heading("Gear", M, gy, IW, "Worn and held things are free. Everything else you carry is your Loadout: Small 1, Medium 2, Large 4, up to 8 points.") + 3;
  [["Armor", "Armor", g.armor], ["Left hand", "Left", g.left], ["Right hand", "Right", g.right]].forEach(([lab, k, vv], i) => fbox(lab, k + "Slot", vv, M + i * (hw + 4), q, hw, 26, 9.5)); q += 30;
  const lwd = 262, rows = 8, gh = H - 22 - q - 10, rh = gh / rows; label("Loadout", M + 1, q + 7, { size: 6.4, c: T.ink }); text("tick = used up", M + 38, q + 7, 5.6, { c: T.soft }); { text("points", M, q + 7, 5.6, { c: T.soft, align: "r", w: lwd - 32 }); val("LoadUsed", g.used == null || !g.loadout.length ? "" : String(g.used), M + lwd - 30, q - 1, 18, 10, 8, { align: "c", b: true }); text(`/ ${g.max}`, M + lwd - 12, q + 7, 7, { f: bold }); }
  const ly0 = q + 10; box(M, ly0, lwd, gh, { r: d.orb ? 0 : 2 }); for (let i = 0; i < rows; i++) { const it = g.loadout[i] || {}, yy = ly0 + i * rh; if (i) line(M, yy, M + lwd, yy, T.faint, .5); tick("Gone" + i, false, M + 4, yy + (rh - 8) / 2, 8); val("Load" + i, it.n ? it.n + (it.note ? `  (${it.note})` : "") : "", M + 15, yy + .5, lwd - 63, rh - 1, 8.2); val("Size" + i, it.size || "", M + lwd - 47, yy + .5, 22, rh - 1, 8.2, { align: "c" }); val("Pts" + i, it.n ? String(it.pts) : "", M + lwd - 24, yy + .5, 22, rh - 1, 8.2, { align: "c", b: true }); }
  line(M + lwd - 48, ly0, M + lwd - 48, ly0 + gh, T.faint, .5); line(M + lwd - 25, ly0, M + lwd - 25, ly0 + gh, T.faint, .5);
  const tx = M + lwd + 8, tw = 106; label("Tiny things", tx + 1, q + 7, { size: 6.4, c: T.ink }); text(`up to ${g.tinyMax}`, tx, q + 7, 5.6, { c: T.soft, align: "r", w: tw }); box(tx, ly0, tw, gh, { r: d.orb ? 0 : 2 }); for (let i = 0; i < 8; i++) { const yy = ly0 + i * rh; if (i) line(tx, yy, tx + tw, yy, T.faint, .5); val("Tiny" + i, g.tiny[i] || "", tx + 2, yy + .5, tw - 4, rh - 1, 8); }
  const sx = tx + tw + 8, sw = W - M - sx; label(stashN, sx + 1, q + 7, { size: 6.4, c: T.ink }); text("not on you", sx, q + 7, 5.6, { c: T.soft, align: "r", w: sw }); box(sx, ly0, sw, gh, { r: d.orb ? 0 : 2 });
  { const st = g.stash.slice(), two = st.length > 8, cN = two ? 2 : 1, cW = sw / cN; for (let i = 0; i < 8; i++) { const yy = ly0 + i * rh; if (i) line(sx, yy, sx + sw, yy, T.faint, .5); for (let c = 0; c < cN; c++) { const k = c * 8 + i; let t = st[k] || ""; if (two && k === 15 && st.length > 16) t = st.slice(15).join(", "); val("Stash" + k, t, sx + c * cW + 2, yy + .5, cW - 4, rh - 1, two ? 7 : 8); } } if (two) line(sx + cW, ly0, sx + cW, ly0 + gh, T.faint, .5); }
  const heal = 14; text("Healing items used on you today (2 a day)", M, H - 11, 6, { c: T.soft }); for (let i = 0; i < 2; i++) tick("HealItem" + i, i < d.healUsed, M + 116 + i * heal, H - 18.5, 9);
  text(d.orb ? "Orb Psalm" : "New Scolos", M, H - 11, 6, { c: T.soft, align: "r", w: IW });

  // =============================================================== PAGE 2+: Mages and Priests only
  if (d.caster) {
    const top = (sub) => { title(sub); fbox("Name", "Name", d.name, 196, 26, 200, 37, 13, { b: true }); fbox("Type", "Type", d.type, 400, 26, 92, 37, 10.5); fbox("Level", "Level", d.level, 496, 26, 92, 37, 13, { align: "c", b: true }); return 76; };
    const track = (yy, lab, max) => { const n0 = parseInt(max) || (d.mage ? 12 : 8), h = 24; box(M, yy, IW, h, { fill: T.tint }); label(lab, M + 6, yy + 15, { size: 7, c: T.ink }); const x0 = M + 92; for (let i = 0; i < Math.min(24, n0); i++) tick("Pip" + i, max && d.points !== "" && i >= (parseInt(d.points) || 0) ? true : false, x0 + i * 15.5, yy + 7, 10.5); text(`${max ? max + " a day. " : ""}Tick them as you spend them. A night's sleep clears them.`, M, yy + 15, 6.4, { align: "r", w: IW - 6, c: T.soft }); return yy + h + 6; };
    let yy = top(d.mage ? "Spells" : "Prayers");
    if (d.mage) {
      yy = track(yy, "Spell points", d.pointsMax); const hw2 = (IW - 4) / 2; fbox("Major school: every size", "Major", [].concat(d.schools.major || []).join(", "), M, yy, hw2, 28, 11, { b: true }); fbox("Minor school: Tricks, Small and Medium", "Minor", [].concat(d.schools.minor || []).join(", "), M + hw2 + 4, yy, hw2, 28, 11, { b: true }); yy += 33;
      paras([{ n: "Casting", t: "Pay the points, then roll Spellcasting against the difficulty. It takes your action, even a Trick. Miss: it fizzles and the points are gone. An attack spell is also your attack: they defend with Adroitness, and you add the spell's Damage Bonus." }, { n: "On +, +, +, +", t: "one size bigger for free, or a second target." }, { n: "On -, -, -, -", t: "wild magic. It goes wrong, and you take a Light Wound." }], M + 1, yy - 2, IW - 8, 40, { size: 7.6, gap: 1 }); yy += 42;
      const cs = [["Spell", 0, 104], ["Size", 104, 40], ["SP", 144, 24], ["Diff.", 168, 28], ["What it does", 196, IW - 196]];
      const hd = (y0, t) => { let z = heading(t, M, y0, IW); cs.forEach(([t2, o, w], i) => label(t2, M + o + (i === 0 || i === 4 ? 5 : 0), z + 7, { size: 5.4, align: i === 0 || i === 4 ? "l" : "c", w })); return z + 9; };
      const list = d.spells, floor = H - 24; let size = 7.4; const hOf = (sp, z) => wrap(sp.does, reg, z, IW - 204).length * z * 1.16 + 4; const groups = [...new Set(list.map(x => x.school))];
      const total = (z) => groups.length * 26 + list.reduce((a, x) => a + hOf(x, z), 0); while (size > 6.1 && total(size) > floor - yy) size -= .1; if (total(size) > floor - yy) size = 7.4;
      for (const gr of groups) { const its = list.filter(x => x.school === gr); if (yy + 60 > floor) yy = top("Spells, continued"); yy = hd(yy, gr); let y1 = yy;
        const close = () => { box(M, y1, IW, yy - y1, { r: d.orb ? 0 : 2 }); };
        its.forEach((sp, i) => { const h = hOf(sp, size); if (yy + h > floor) { close(); yy = hd(top("Spells, continued"), gr + ", continued"); y1 = yy; } if (i % 2) page.drawRectangle({ x: M + .5, y: Y(yy + h), width: IW - 1, height: h, color: T.tint });
          const by = yy + size * 1.02 + 1.6; text(sp.n, M + 5, by, fit(sp.n, bold, size + .3, 98), { f: bold }); text(sp.size, M + 104, by, size - .4, { align: "c", w: 40 }); text(sp.sp, M + 144, by, size - .2, { align: "c", w: 24, f: bold }); text(sp.diff, M + 168, by, size - .2, { align: "c", w: 28 }); wrap(sp.does, reg, size, IW - 204).forEach((ln, k) => text(ln, M + 201, by + k * size * 1.16, size)); yy += h; if (i < its.length - 1) line(M, yy, W - M, yy, T.faint, .4); }); close(); yy += 5; }
      if (!list.length) { yy = hd(yy, "Spells"); const rhh = 17, rn = Math.floor((floor - yy) / rhh); box(M, yy, IW, rn * rhh, { r: 0 }); for (let i = 1; i < rn; i++) line(M, yy + i * rhh, W - M, yy + i * rhh); cs.slice(1).forEach(([, o]) => line(M + o, yy, M + o, yy + rn * rhh)); }
    } else {
      yy = track(yy, "Invocations", d.pointsMax); const gw = d.godText ? 150 : IW; fbox("God", "God", d.god, M, yy, gw, 38, 13, { b: true }); if (d.godText) { box(M + gw + 4, yy, IW - gw - 4, 38, { fill: T.tint }); paras([{ n: "", t: d.godText }], M + gw + 10, yy + 1, IW - gw - 16, 34, { size: 7.8 }); } yy += 44; yy = heading("Prayers", M, yy, IW);
      const y0p = yy, room = H - 24 - yy - 96; yy = paras(d.prayers.map(([a, b]) => ({ n: a, t: b })), M + 7, yy + 3, IW - 14, room - 8, { size: 10, gap: 5 }) + 3; box(M, y0p, IW, yy - y0p); let ny = heading("Notes: what my god wants, omens, debts", M, yy + 7, IW); box(M, ny, IW, H - 24 - ny); for (let k = ny + 16; k < H - 26; k += 15) line(M + 6, k, W - M - 6, k);
    }
  }
  return pdf.save();
}
