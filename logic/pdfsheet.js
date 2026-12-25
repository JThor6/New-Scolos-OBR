// Draws the printed character sheet (Jake, Dec 24 2026), for New Scolos and Orb Psalm. Letter size, white page, little ink.
// PL = pdf-lib, fk = fontkit, fonts = { head, sub } (TTF bytes), d = pdfData() from pdfdata.js, pic = { bytes, png, f } the
// portrait and its framing. Values are fill-in fields, so it also works on screen; boxes left empty are for a pencil.
// One page for everybody. Mages and Priests get their spells / prayers on a page of their own.
import { plain, noteFit } from "./pdfdata.js";
const W = 612, H = 792, M = 24, IW = W - 2 * M;

// How wide a line really is once drawn. pdf-lib's own measure closes up pairs like "AV" and "T," but its drawing doesn't, so
// lines came out longer than measured: words touched, and the ends crossed the box (Dec 25).
const CW = new WeakMap();
export function textWidth(f, t, size) { let m = CW.get(f); if (!m) CW.set(f, m = new Map()); let w = 0; for (const c of String(t)) { let k = m.get(c); if (k == null) m.set(c, k = f.widthOfTextAtSize(c, 100) / 100); w += k; } return w * size; }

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
  const text = (t, x, y, size = 8, { f = reg, c = T.ink, align = "l", w = 0 } = {}) => { t = plain(t); if (!t) return; const tw = textWidth(f, t, size);
    page.drawText(t, { x: align === "c" ? x + (w - tw) / 2 : align === "r" ? x + w - tw : x, y: Y(y), size, font: f, color: c }); };
  const fit = (t, f, size, w, min = 5) => { t = plain(t); while (size > min && textWidth(f, t, size) > w) size -= .25; return size; };
  const box = (x, y, w, h, { fill, lw = 1, c = T.line, r = rad, dash } = {}) => { r = Math.min(r, w / 2, h / 2);
    page.drawSvgPath(`M${r} 0H${w - r}Q${w} 0 ${w} ${r}V${h - r}Q${w} ${h} ${w - r} ${h}H${r}Q0 ${h} 0 ${h - r}V${r}Q0 0 ${r} 0Z`, { x, y: Y(y), color: fill, borderColor: lw ? c : undefined, borderWidth: lw, ...(dash ? { borderDashArray: dash } : {}) }); };
  const line = (x1, y1, x2, y2, c = T.faint, th = .6) => page.drawLine({ start: { x: x1, y: Y(y1) }, end: { x: x2, y: Y(y2) }, thickness: th, color: c });
  const label = (t, x, y, o = {}) => text(t.toUpperCase(), x, y, o.size || 5.8, { f: bold, c: T.soft, ...o });
  const heading = (t, x, y, w, note = "") => { box(x, y, w, 14, { fill: T.tint, r: d.orb ? 0 : 3 }); if (d.orb) page.drawRectangle({ x, y: Y(y + 14), width: 3, height: 14, color: T.acc });
    text(d.orb ? t : t.toUpperCase(), x + 7, y + (d.orb ? 10.6 : 10.9), d.orb ? 12 : 11, { f: head, c: T.acc }); if (note) text(note, x, y + 9.4, 6, { c: T.soft, align: "r", w: w - 6 }); return y + 14; };
  const clear = (f) => { for (const w of f.acroField.getWidgets()) for (const k of ["BG", "BC"]) w.getAppearanceCharacteristics()?.dict.delete(PL.PDFName.of(k)); }; // no white box or border over the lines
  // a value you can also type over; empty ones stay blank for a pencil
  const val = (key, t, x, y, w, h, size = 10, { align = "l", b = false } = {}) => { t = plain(t); const f = form.createTextField(`${key}#${++n}`), fo = b ? bold : reg;
    f.addToPage(page, { x, y: Y(y + h), width: w, height: h, borderWidth: 0, textColor: T.ink, font: fo }); clear(f); f.acroField.setDefaultAppearance(`/${fo.name} ${size} Tf 0 g`);
    f.setAlignment(align === "c" ? PL.TextAlignment.Center : PL.TextAlignment.Left); f.setFontSize(fit(t, fo, size, w - 5)); if (t) f.setText(t); f.updateAppearances(fo); };
  const tick = (key, on, x, y, s = 9, o = {}) => { box(x, y, s, s, { fill: white, r: d.orb ? 0 : 1.5, lw: .9, ...o }); const c = form.createCheckBox(`${key}#${++n}`);
    c.addToPage(page, { x: x + 1.5, y: Y(y + s - 1.5), width: s - 3, height: s - 3, borderWidth: 0, textColor: T.ink }); if (on) c.check(); }; // well inside the lines, so nothing ever covers an edge
  const fbox = (lab, key, t, x, y, w, h, size, o = {}) => { box(x, y, w, h); label(lab, x + (o.align === "c" ? 0 : 5), y + 8, { align: o.align || "l", w }); val(key, t, x + 2, y + 9, w - 4, h - 10, size, o); };
  // words wrapped to a width
  const wrap = (t, f, size, w) => { const out = []; let cur = ""; for (const p of plain(t).split(/\s+/)) { const nx = cur ? cur + " " + p : p; if (cur && textWidth(f, nx, size) > w) { out.push(cur); cur = p; } else cur = nx; } if (cur) out.push(cur); return out; };
  // "Name: rule" paragraphs; the size drops until everything fits the height. Returns the bottom of the last line.
  const paras = (list, x, y, w, h, { size = 8, min = 5.6, gap = 2.5, dots = false } = {}) => {
    const lay = (z) => list.map(p => { const nm = plain(p.n) + (p.t && p.n ? (/[.:!?]$/.test(plain(p.n)) ? "" : ".") : ""), nw = (nm ? textWidth(bold, nm, z) + z * .32 : 0) + (p.tag ? textWidth(bold, p.tag, z * .72) + 4 : 0), ws = plain(p.t || "").split(/\s+/).filter(Boolean), ls = []; let cur = "", room = w - nw;
      for (const q of ws) { const nx = cur ? cur + " " + q : q; if (textWidth(reg, nx, z) > room) { ls.push(cur); cur = q; room = w; } else cur = nx; } ls.push(cur); return { nm, nw, ls, tag: p.tag }; });
    if (dots === "measure") { const L = lay(size); return L.reduce((a, p) => a + p.ls.length * size * 1.2 + gap, 0); }
    const tall = (L, z) => L.reduce((a, p) => a + p.ls.length * z * 1.2 + gap, 0); let z = size, L = lay(z); while (z > min && tall(L, z) > h) { z -= .2; L = lay(z); }
    for (const p of L) { p.ls.forEach((ln, i) => { y += z * 1.2; if (i === 0) { let tx = x; if (p.tag) { text(p.tag, tx, y, z * .72, { f: bold, c: T.acc }); tx += textWidth(bold, p.tag, z * .72) + 4; } text(p.nm, tx, y, z, { f: bold }); if (ln) page.drawText(ln, { x: x + p.nw, y: Y(y), size: z, font: reg, color: T.ink }); } else if (ln) text(ln, x, y, z); }); y += gap; }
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
  const vx = M + 2 * PR + 12, vw = W - M - vx, vn = "Success Delta + Damage - Armor"; heading("Vitality Track", vx, y, vw, vn);
  // Dec 25 (Jake): the 2 healing items a day sit in this band, between the title and the note (they were at the bottom of the page)
  { const a = vx + 7 + textWidth(head, d.orb ? "Vitality Track" : "VITALITY TRACK", d.orb ? 12 : 11), b = vx + vw - 6 - textWidth(reg, vn, 6), ht = "Healing Items (2/Day)", hz = fit(ht, bold, 6, b - a - 40), hwd = textWidth(bold, ht, hz), hx = a + (b - a - hwd - 26) / 2;
    text(ht, hx, y + 9.4, hz, { f: bold, c: T.ink }); for (let i = 0; i < 2; i++) tick("HealItem" + i, i < d.healUsed, hx + hwd + 4 + i * 13, y + 2.5, 9); }
  box(vx, y + 17, vw, 60); const cw = vw / 7;
  [["1-2", "Light Wound"], ["1-2", "Light Wound"], ["1-2", "Light Wound"], ["3-4", "Medium Wound"], ["5-6", "Critical Wound", "-1 to all rolls"], ["7-8", "Down & KO'ed", "-1 to all rolls"], ["9+", "Dead"]].forEach(([rg, nm, pen], i) => { const x = vx + i * cw;
    if (i) line(x, y + 18, x, y + 76); text(rg, x, y + 29.5, 11, { f: bold, align: "c", w: cw }); text(nm, x, y + 38.5, 6.6, { align: "c", w: cw }); if (pen) text(pen, x, y + 45.5, 5.6, { f: bold, align: "c", w: cw, c: T.acc }); tick("Wound" + (i + 1), d.wounds[i], x + cw / 2 - 9, y + 52, 18); });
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
  let ly = table("Skills", tr, nT, y, "Roll 4 Dice + Skill Total") + 5; ly = table("Untrained Skills", un, nU, ly, "Start at Skill Level -4") + 5;
  // XP strip: what the next step costs
  const xb = [["XP to spend", "XP", d.xp, 46], ["XP spent", "XPSpent", d.xpSpent, 40], ["Attr. points left", "AttrLeft", d.attrLeft, 52]]; let xx = M; for (const [lab, k, vv, w] of xb) { box(xx, ly, w, 24); label(lab, xx, ly + 7, { size: 4.9, align: "c", w }); val(k, vv, xx + 2, ly + 8, w - 4, 15, 10, { align: "c", b: true }); xx += w + 3; }
  { const w = M + lw2 - xx, ch = d.chart; box(xx, ly, w, 24, { fill: T.tint }); label("XP to raise a skill", xx + 4, ly + 6.6, { size: 4.9 });
    // Dec 25 (Jake): a small grid, a line between every number, each one in the middle of its own cell
    if (ch.length) { const x0 = xx + 20, c1 = (w - 20) / ch.length, top = ly + 8.6, mid = ly + 16.2, z = 5.8; page.drawRectangle({ x: x0, y: Y(ly + 23.4), width: w - 20.6, height: 23.4 - 8.6, color: white });
      label("Level", xx + 3.5, ly + 14, { size: 4.2 }); label("Costs", xx + 3.5, ly + 21.7, { size: 4.2 }); line(xx + .5, top, xx + w - .5, top, T.line, .5); line(xx + .5, mid, xx + w - .5, mid, T.line, .5);
      ch.forEach(([a, b], i) => { const raw = String(a).split(/\s*to\s*/).pop(), num = parseInt(raw), x = x0 + i * c1; line(x, top, x, ly + 23.5, T.line, .5);
        text(Number.isNaN(num) ? raw : sign(num), x, ly + 14.5, z, { align: "c", w: c1 }); text(b, x, ly + 22.1, z, { f: bold, align: "c", w: c1 }); }); box(xx, ly, w, 24); } }
  // ---- RIGHT: powers, Combat Options
  let ry = heading("Extraordinary Powers", rx, y, rw); const coN = Math.max(1, d.copMax || 1), optList = d.options.map(o => ({ n: o.n, t: o.t })), isBlank = !d.type && !d.name, blankOpt = isBlank ? 6 : Math.max(2, 2 * (coN - optList.length));
  const optH = Math.min(midH * .45, 56 + optList.length * 22 + (optList.length ? 12 : blankOpt * 14)), powH = midH - 14 - optH - 7;
  box(rx, ry, rw, powH); label("Used today", rx + 6, ry + 11, { c: T.ink, size: 6 });
  if (d.caster) { tick("UsedDaily", d.used.combat, rx + 48, ry + 4); text("Daily power", rx + 60, ry + 11, 7); } else { tick("UsedCombat", d.used.combat, rx + 48, ry + 4); text("Combat", rx + 60, ry + 11, 7); tick("UsedUtility", d.used.utility, rx + 94, ry + 4); text("Utility", rx + 106, ry + 11, 7); }
  text(d.caster ? "1/Day" : "1/Day each", rx, ry + 11, 6, { align: "r", w: rw - 6, c: T.soft }); line(rx + 5, ry + 17, rx + rw - 5, ry + 17);
  // every power gets its full rules if they all still fit at a good size, one power at a time; what's left over is for notes
  const pw = [...d.always.map(p => ({ ...p, tag: "ALWAYS ON" })), ...d.powers.map(p => ({ ...p, tag: p.kind.toUpperCase() }))], room = powH - 22, PO = { size: 8.4 }, tallOf = (l) => paras(l, 0, 0, rw - 12, room, { size: 7.6, dots: "measure" });
  for (const p of [...pw].sort((a, b) => /ALWAYS/.test(a.tag) - /ALWAYS/.test(b.tag))) { const was = p.t; if (p.full && p.full.length > p.t.length) { p.t = p.full; if (tallOf(pw) > room - (d.notes.length ? 40 : 0)) p.t = was; } }
  const py = pw.length ? paras(pw, rx + 6, ry + 18, rw - 12, room, PO) : ry + 18, bot = ry + powH - 3; let q0 = isBlank ? ry + 17 + powH * .6 : py + 5;
  if (isBlank) for (let q = ry + 30; q < q0 - 3; q += 13) line(rx + 6, q, rx + rw - 6, q);
  if (bot - q0 > 34) { line(rx, q0, rx + rw, q0, T.line, .8); label("Notes", rx + 6, q0 + 9, { c: T.ink, size: 6 }); q0 += 11; let zz = 7.6; const put = d.notes.slice(); while (put.length && paras(put.map(t => ({ n: "", t })), 0, 0, rw - 12, 0, { size: zz, gap: 1.5, dots: "measure" }) > bot - q0) { if (zz > 6.4) zz -= .2; else { put.splice(-2); if (!put.length) break; put.push(`(${d.notes.length - put.length} more notes on your sheet)`); } }
    if (put.length) q0 = paras(put.map(t => ({ n: "", t })), rx + 6, q0, rw - 12, bot - q0, { size: zz, gap: 1.5 }); }
  for (let q = q0 + 12; q < bot; q += 13) line(rx + 6, q, rx + rw - 6, q);
  ry += powH + 7; let oy = heading("Combat Options", rx, ry, rw); box(rx, oy, rw, optH - 14); // Dec 25 (Jake): how many you get (no printed number: nothing to erase after a level up), then one big box per point to mark off. Used every fight, so it's big
  { const big = 13, row = 18, bx = rx + 104; label("Total Combat Points", rx + 6, oy + 13.5, { c: T.ink, size: 7 });
    const steps = [["Level 1", 1], ["Level 4", 2], ["Level 10", 3], ["Level 20", 4]], x0 = bx, tw0 = rx + rw - 6 - x0, cw2 = tw0 / 4, ty = oy + 3, tm = ty + 7.6; // the level ladder as a grid like the XP one
    page.drawRectangle({ x: x0, y: Y(tm), width: tw0, height: 7.6, color: T.tint }); steps.forEach(([l, n2], k) => { const x = x0 + k * cw2;
      text(l, x, ty + 5.8, 5.6, { align: "c", w: cw2 }); text(String(n2), x, ty + 13.4, 6.4, { f: bold, align: "c", w: cw2 }); if (k) line(x, ty, x, ty + 15, T.line, .5); }); line(x0, tm, x0 + tw0, tm, T.line, .5); box(x0, ty, tw0, 15, { r: d.orb ? 0 : 2 });
    line(rx + 5, oy + 21, rx + rw - 5, oy + 21); label("Points Spent", rx + 6, oy + 21 + row / 2 + 2.6, { c: T.ink, size: 7 }); const many = Math.max(4, d.copMax || 0), // always 4: yours bold, the rest dotted, to ink in by hand when they level up
      gap2 = Math.min(22, (rw - 112 - 70) / many);
    for (let k = 0; k < many; k++) tick("COP" + (k + 1), false, bx + k * gap2, oy + 21 + (row - big) / 2, big, k < d.copMax ? { lw: 1.9, c: T.ink } : { lw: .8, c: T.line, dash: [1.6, 1.8] }); text("Refills each combat", rx, oy + 21 + row / 2 + 2, 6, { align: "r", w: rw - 6, c: T.soft }); line(rx + 5, oy + 39, rx + rw - 5, oy + 39); }
  const qy = optList.length ? paras(optList, rx + 6, oy + 40, rw - 12, optH - 58, { size: 7.8 }) : oy + 40; for (let q = qy + 11; q < oy + optH - 17; q += 13) line(rx + 6, q, rx + rw - 6, q);
  // ---- GEAR: what you wear and hold, the Loadout, Tiny things, the Stash
  const g = d.gear, hw = (IW - 8) / 3, stashN = d.orb ? "Stash" : "Stash House"; let q = heading("Gear", M, gy, IW, "S 1 / M 2 / L 4 / Max 8") + 3;
  [["Armor", "Armor", g.armor], ["Left hand", "Left", g.left], ["Right hand", "Right", g.right]].forEach(([lab, k, vv], i) => { const x = M + i * (hw + 4), nt = g[["armorNote", "leftNote", "rightNote"][i]] || ""; fbox(lab, k + "Slot", vv, x, q, hw, 26, 9.5); if (nt) text(nt, x, q + 8, fit(nt, reg, 6, hw - 52, 4.8), { c: T.soft, align: "r", w: hw - 5 }); }); q += 30;
  const join = (l, n) => l.length <= n ? l : [...l.slice(0, n - 1), l.slice(n - 1).join(", ")], ld = g.loadout; let rows = Math.min(14, Math.max(8, ld.length)); const lwd = 262, gh = H - 22 - q - 10, rh = gh / rows; label("Loadout", M + 1, q + 7, { size: 6.4, c: T.ink }); { text("points", M, q + 7, 5.6, { c: T.soft, align: "r", w: lwd - 32 }); val("LoadUsed", g.used == null || !g.loadout.length ? "" : String(g.used), M + lwd - 30, q + .2, 18, 10, 7, { align: "c", b: true }); text(`/ ${g.max}`, M + lwd - 12, q + 7, 7, { f: bold }); }
  const ly0 = q + 10; box(M, ly0, lwd, gh, { r: d.orb ? 0 : 2 }); for (let i = 0; i < rows; i++) { const it = (i === rows - 1 && ld.length > rows ? { n: ld.slice(i).map(z => z.n).join(", "), pts: ld.slice(i).reduce((a, z) => a + (z.pts || 0), 0) } : ld[i]) || {}, yy = ly0 + i * rh; if (i) line(M, yy, M + lwd, yy, T.faint, .5); const tk = Math.min(8, rh - 2), fw = lwd - 64, zn = it.n ? Math.min(8.2, rh * .7, fit(it.n, reg, 8.2, fw - 6)) : 8.2, nw = it.n ? textWidth(reg, it.n, zn) + 7 : fw, left = fw - nw, note = it.note && left > 40; tick("Gone" + i, false, M + 4, yy + (rh - tk) / 2, tk); val("Load" + i, it.n || "", M + 15, yy + .5, note ? nw : fw, rh - 1, zn); if (note) { const lim = left - 4, t = noteFit(it.note, (q) => textWidth(reg, q, 5.8) <= lim); if (t) val("Note" + i, t, M + 15 + nw, yy + .5, left, rh - 1, 6.8); } val("Size" + i, it.size || "", M + lwd - 47, yy + .5, 22, rh - 1, Math.min(8.2, rh * .7), { align: "c" }); val("Pts" + i, it.n ? String(it.pts) : "", M + lwd - 24, yy + .5, 22, rh - 1, Math.min(8.2, rh * .7), { align: "c", b: true }); }
  line(M + lwd - 48, ly0, M + lwd - 48, ly0 + gh, T.faint, .5); line(M + lwd - 25, ly0, M + lwd - 25, ly0 + gh, T.faint, .5);
  const tx = M + lwd + 8, tw = 106; label("Tiny things", tx + 1, q + 7, { size: 6.4, c: T.ink }); text(`Max ${g.tinyMax}`, tx, q + 7, 5.6, { c: T.soft, align: "r", w: tw }); box(tx, ly0, tw, gh, { r: d.orb ? 0 : 2 }); const tn = Math.min(13, Math.max(8, g.tiny.length)), th = gh / tn, tl = join(g.tiny, tn); for (let i = 0; i < tn; i++) { const yy = ly0 + i * th; if (i) line(tx, yy, tx + tw, yy, T.faint, .5); val("Tiny" + i, tl[i] || "", tx + 2, yy + .5, tw - 4, th - 1, Math.min(8, th * .7)); }
  const sx = tx + tw + 8, sw = W - M - sx; label(stashN, sx + 1, q + 7, { size: 6.4, c: T.ink }); text("Stored", sx, q + 7, 5.6, { c: T.soft, align: "r", w: sw }); box(sx, ly0, sw, gh, { r: d.orb ? 0 : 2 });
  { const L = g.stash.length, cN = L <= 8 ? 1 : L <= 24 ? 2 : 3, sr = L <= 16 ? 8 : 12, sh = gh / sr, cW = sw / cN, st = join(g.stash, cN * sr); // more things: more columns, then shorter rows
    for (let i = 0; i < sr; i++) { const yy = ly0 + i * sh; if (i) line(sx, yy, sx + sw, yy, T.faint, .5); for (let c = 0; c < cN; c++) val("Stash" + (c * sr + i), st[c * sr + i] || "", sx + c * cW + 2, yy + .5, cW - 4, sh - 1, Math.min(cN === 1 ? 8 : 7, sh * .7)); }
    for (let c = 1; c < cN; c++) line(sx + c * cW, ly0, sx + c * cW, ly0 + gh, T.faint, .5); }

  // =============================================================== PAGE 2+: Mages and Priests only
  if (d.caster) {
    const top = (sub) => { title(sub); fbox("Name", "Name", d.name, 196, 26, 200, 37, 13, { b: true }); fbox("Type", "Type", d.type, 400, 26, 92, 37, 10.5); fbox("Level", "Level", d.level, 496, 26, 92, 37, 13, { align: "c", b: true }); return 76; };
    const track = (yy, lab, max) => { const n0 = parseInt(max) || (d.mage ? 12 : 8), h = 24; box(M, yy, IW, h, { fill: T.tint }); label(lab, M + 6, yy + 15, { size: 7, c: T.ink }); const x0 = M + 92; for (let i = 0; i < Math.min(24, n0); i++) tick("Pip" + i, max && d.points !== "" && i >= (parseInt(d.points) || 0) ? true : false, x0 + i * 15.5, yy + 7, 10.5); text(max ? `${max}/Day` : "Refills with a night's sleep", M, yy + 15, 6.4, { align: "r", w: IW - 6, c: T.soft }); return yy + h + 6; };
    let yy = top(d.mage ? "Spells" : "Prayers");
    if (d.mage) {
      yy = track(yy, "Spell points", d.pointsMax); const hw2 = (IW - 4) / 2; fbox("Major school", "Major", [].concat(d.schools.major || []).join(", "), M, yy, hw2, 28, 11, { b: true }); fbox("Minor school (Trick, Small, Medium)", "Minor", [].concat(d.schools.minor || []).join(", "), M + hw2 + 4, yy, hw2, 28, 11, { b: true }); yy += 33;
      paras([{ n: "Cast", t: "Spend SP, roll Spellcasting vs. Difficulty. Takes your action. On a miss the spell fizzles and the SP are spent." }, { n: "Spell Attack", t: "Spellcasting vs. Adroitness, plus the spell's Damage Bonus." }, { n: "+, +, +, +", t: "One size up for free, or a second target." }, { n: "-, -, -, -", t: "Wild magic. Take a Light Wound." }], M + 1, yy - 2, IW - 8, 40, { size: 7.6, gap: 1 }); yy += 42;
      const cs = [["Spell", 0, 104], ["Size", 104, 40], ["SP", 144, 24], ["Diff.", 168, 28], ["What it does", 196, IW - 196]];
      const hd = (y0, t) => { let z = heading(t, M, y0, IW); cs.forEach(([t2, o, w], i) => label(t2, M + o + (i === 0 || i === 4 ? 5 : 0), z + 7, { size: 5.4, align: i === 0 || i === 4 ? "l" : "c", w })); return z + 9; };
      const list = d.spells, sumH = d.summons.length ? 46 : 0; const floor = H - 24; let size = 7.4; const hOf = (sp, z) => wrap(sp.does, reg, z, IW - 204).length * z * 1.16 + 4; const groups = [...new Set(list.map(x => x.school))];
      const total = (z) => groups.length * 26 + list.reduce((a, x) => a + hOf(x, z), 0); while (size > 6.1 && total(size) + (size > 6.6 ? sumH : 0) > floor - yy) size -= .1; if (total(size) > floor - yy) size = 7.4;
      for (const gr of groups) { const its = list.filter(x => x.school === gr); if (yy + 60 > floor) yy = top("Spells, continued"); yy = hd(yy, gr); let y1 = yy;
        const close = () => { box(M, y1, IW, yy - y1, { r: d.orb ? 0 : 2 }); };
        its.forEach((sp, i) => { const h = hOf(sp, size); if (yy + h > floor) { close(); yy = hd(top("Spells, continued"), gr + ", continued"); y1 = yy; } if (i % 2) page.drawRectangle({ x: M + .5, y: Y(yy + h), width: IW - 1, height: h, color: T.tint });
          const by = yy + size * 1.02 + 1.6; text(sp.n, M + 5, by, fit(sp.n, bold, size + .3, 98), { f: bold }); text(sp.size, M + 104, by, size - .4, { align: "c", w: 40 }); text(sp.sp, M + 144, by, size - .2, { align: "c", w: 24, f: bold }); text(sp.diff, M + 168, by, size - .2, { align: "c", w: 28 }); wrap(sp.does, reg, size, IW - 204).forEach((ln, k) => text(ln, M + 201, by + k * size * 1.16, size)); yy += h; if (i < its.length - 1) line(M, yy, W - M, yy, T.faint, .4); }); close(); yy += 5; }
      if (sumH && list.length) { if (yy + sumH - 4 > floor) yy = top("Summons"); const y1 = heading("Summons", M, yy, IW, "One at a time / Move 30 ft. / Lasts the scene / 1 attack on each of your turns, starting next turn"), sw4 = IW / d.summons.length;
        box(M, y1, IW, 27); d.summons.forEach((u, i) => { const x = M + i * sw4; if (i) line(x, y1, x, y1 + 27); text(u.n, x + 5, y1 + 8, 7, { f: bold }); text(u.cost, x, y1 + 8, 6, { align: "r", w: sw4 - 5, c: T.soft }); text(u.nums, x + 5, y1 + 16, fit(u.nums, reg, 6.2, sw4 - 9)); text(u.wounds, x + 5, y1 + 23.5, fit(u.wounds, reg, 6.2, sw4 - 9)); }); yy = y1 + 31; }
      if (!list.length) { yy = hd(yy, "Spells"); const rhh = 17, rn = Math.floor((floor - yy) / rhh); box(M, yy, IW, rn * rhh, { r: 0 }); for (let i = 1; i < rn; i++) line(M, yy + i * rhh, W - M, yy + i * rhh); cs.slice(1).forEach(([, o]) => line(M + o, yy, M + o, yy + rn * rhh)); }
    } else {
      yy = track(yy, "Invocations", d.pointsMax); const gw = d.godText ? 150 : IW; fbox("God", "God", d.god, M, yy, gw, 38, 13, { b: true }); if (d.godText) { box(M + gw + 4, yy, IW - gw - 4, 38, { fill: T.tint }); paras([{ n: "", t: d.godText }], M + gw + 10, yy + 1, IW - gw - 16, 34, { size: 7.8 }); } yy += 44; yy = heading("Prayers", M, yy, IW);
      const y0p = yy, room = H - 24 - yy - 96; yy = paras(d.prayers.map(([a, b]) => ({ n: a, t: b })), M + 7, yy + 3, IW - 14, room - 8, { size: 10, gap: 5 }) + 3; box(M, y0p, IW, yy - y0p); let ny = heading("Notes", M, yy + 7, IW); box(M, ny, IW, H - 24 - ny); for (let k = ny + 16; k < H - 26; k += 15) line(M + 6, k, W - M - 6, k);
    }
  }
  // Dec 25 (Jake): "simple uniform look is best". Chrome and Acrobat tint every box you can type in or click, which ate the edges of
  // the boxes. The sheet is for printing and pencils, so its fields are locked: same words, no tint.
  for (const f of form.getFields()) f.enableReadOnly();
  return pdf.save();
}
