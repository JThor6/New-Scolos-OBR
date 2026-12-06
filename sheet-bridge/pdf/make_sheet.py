"""Build: python3 make_sheet.py New_Scolos_Character_Sheet.pdf && node add_portrait.js New_Scolos_Character_Sheet.pdf portrait_rect.json
(needs Bangers-Regular.ttf from github.com/google/fonts ofl/bangers, qpdf, and npm pdf-lib@1.17.1). New Scolos fillable character sheet (2 pages, Letter). Printer friendly: white page, purple lines, light lavender tints.
Field names match sheet-bridge exportPdf. Run: python3 make_sheet.py out.pdf"""
import sys
from reportlab.pdfgen import canvas
from reportlab.lib.colors import HexColor, white
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont

pdfmetrics.registerFont(TTFont("Bangers", "Bangers-Regular.ttf"))
W, H = 612, 792
M = 24
INK = HexColor("#3d2a6e")      # headings, values
LINE = HexColor("#8c79c4")     # box outlines
FAINT = HexColor("#cfc4ec")    # writing lines, grid
TINT = HexColor("#f4f0fb")     # label strips, shaded boxes
SOFT = HexColor("#6b5aa0")     # small labels

c = canvas.Canvas(sys.argv[1] if len(sys.argv) > 1 else "sheet.pdf", pagesize=(W, H))
c.setTitle("New Scolos Character Sheet")
c.setAuthor("New Scolos")
F = c.acroForm


CENTER = set()
MSIZE = 10                  # text size in the big boxes (whole points: reportlab writes /DA sizes as integers)
STEP = MSIZE * 1.2 * 0.925  # ruled-line spacing = pdf-lib multiline line height, so filled text lands on the lines


def tf(name, x, y, w, h, size=10, multi=False, align=None, maxlen=None):
    if align == "c": CENTER.add(name)
    kw = dict(name=name, x=x, y=y, width=w, height=h, borderWidth=0, fillColor=None, borderColor=None,
              textColor=INK, fontName="Helvetica", fontSize=size, maxlen=maxlen or (4000 if multi else 120))
    if multi:
        kw["fieldFlags"] = "multiline doNotSpellCheck"
    else:
        kw["fieldFlags"] = "doNotSpellCheck"
    F.textfield(**kw)


def cb(name, x, y, s=11):
    c.setStrokeColor(LINE); c.setLineWidth(1); c.setFillColor(white)
    c.roundRect(x, y, s, s, 1.5, stroke=1, fill=1)
    F.checkbox(name=name, x=x, y=y, size=s, buttonStyle="cross", borderWidth=0, fillColor=None, borderColor=None,
               textColor=INK, fieldFlags="")


def label(x, y, txt, size=6.3, col=SOFT, font="Helvetica-Bold", right=False, center=False):
    c.setFillColor(col); c.setFont(font, size)
    t = txt.upper()
    if center: c.drawCentredString(x, y, t)
    elif right: c.drawRightString(x, y, t)
    else: c.drawString(x, y, t)


def box(x, y, w, h, r=4, fill=None, lw=1, col=LINE):
    c.setStrokeColor(col); c.setLineWidth(lw)
    if fill: c.setFillColor(fill)
    c.roundRect(x, y, w, h, r, stroke=1, fill=1 if fill else 0)


def heading(x, y, w, txt, h=15):
    """Section title: lavender strip with a purple rule underneath, Bangers caption."""
    c.setFillColor(TINT); c.setStrokeColor(LINE); c.setLineWidth(1)
    c.roundRect(x, y, w, h, 3, stroke=1, fill=1)
    c.setFillColor(INK); c.setFont("Bangers", 11.5)
    c.drawString(x + 6, y + 3.6, txt.upper())


def field_box(x, y, w, h, lab, name, size=10, center=False, multi=False):
    box(x, y, w, h)
    label(x + 4, y + h - 8, lab)
    if center:
        tf(name, x + 3, y + 2, w - 6, h - 11, size=size, align="c")
    else:
        tf(name, x + 4, y + 2, w - 8, h - 11, size=size, multi=multi)


def ruled(name, x, y_top, w, bottom):
    """Writing lines plus a multiline field whose text sits on them (pdf-lib layout: first baseline 1pt + one line
    height below the field top)."""
    c.setStrokeColor(FAINT); c.setLineWidth(0.6)
    first = y_top - 4
    n = int((first - bottom - 2) // STEP)
    for i in range(1, n + 1):
        c.line(x, first - i * STEP, x + w, first - i * STEP)
    tf(name, x, bottom + 2, w, first + 3 - bottom - 2, size=MSIZE, multi=True)


def page_header(sub, name_field):
    # Title block left, name box right. No solid fills: the comic font in purple outline-free ink.
    c.setFillColor(INK); c.setFont("Bangers", 34)
    c.drawString(M, H - M - 30, "NEW SCOLOS")
    c.setFont("Bangers", 12.5); c.setFillColor(SOFT)
    c.drawString(M + 2, H - M - 44, sub)
    c.setStrokeColor(INK); c.setLineWidth(1.6)
    c.line(M, H - M - 50, W - M, H - M - 50)
    return name_field


# ---------------------------------------------------------------- PAGE 1
page_header("CHARACTER SHEET", None)
top = H - M - 50  # 718
# identity block (right of title)
ix = 206
field_box(ix, top + 6, 222, 40, "Character Name", "Name", size=13)
field_box(ix + 228, top + 6, 70, 40, "Level", "Level", size=14, center=True)
field_box(ix + 304, top + 6, 78, 40, "Credits", "Credits", size=12, center=True)

row = top - 40  # 678
field_box(M, row, 150, 32, "Type", "Type", size=11)
field_box(M + 156, row, 150, 32, "Player", "Player", size=11)
field_box(M + 312, row, 124, 32, "Current XP", "CurrentXP", size=11, center=True)
field_box(M + 442, row, 122, 32, "Spent XP", "SpentXP", size=11, center=True)

bodytop = row - 8  # 670
lx, lw = M, 92
mx, mw = M + lw + 8, 262
rx = mx + mw + 8
rw = W - M - rx

# ---- PORTRAIT (top left): a circle like the extension's (thin accent ring). Export puts the character's portrait in it;
# on a blank sheet the "Portrait" button over it takes a picture in Acrobat (added by add_portrait.js).
PB = 92                      # height of the portrait / vitality band
PR = 44                      # circle radius
PCX, PCY = lx + lw / 2, bodytop - PB / 2
c.setStrokeColor(FAINT); c.setLineWidth(0.8); c.circle(PCX, PCY, PR - 4, stroke=1, fill=0)
c.setStrokeColor(LINE); c.setLineWidth(2); c.circle(PCX, PCY, PR, stroke=1, fill=0)
label(PCX, PCY - 2, "Portrait", size=6, center=True, col=FAINT)
import json as _json
open("portrait_rect.json", "w").write(_json.dumps({"page": 0, "cx": PCX, "cy": PCY, "r": PR}))

# ---- VITALITY TRACK: left to right (Jake, Dec 6), so healing slides back toward the left
vx, vw = mx, W - M - mx
heading(vx, bodytop - 15, vw, "Vitality Track")
label(vx + vw - 6, bodytop - 9.6, "Wounds fill left to right  ·  healing slides to the left", size=5.8, right=True, font="Helvetica")
vt = bodytop - 19
vh = PB - 19
box(vx, bodytop - PB, vw, vh)
wounds = [("1-2", "Light Wound", ""), ("1-2", "Light Wound", ""), ("1-2", "Light Wound", ""), ("3-4", "Medium Wound", ""),
          ("5-6", "Critical Wound", "-1"), ("7-8", "Down & KO'ed", "-1"), ("9+", "Dead", "")]
cwid = vw / 7
for i, (rng, nm, pen) in enumerate(wounds):
    x0 = vx + i * cwid
    if i in (4, 5):
        c.setFillColor(TINT); c.rect(x0 + (1 if i == 0 else 0), bodytop - PB + 1, cwid, vh - 2, stroke=0, fill=1)
    if i:
        c.setStrokeColor(FAINT if i != 6 else LINE); c.setLineWidth(0.6 if i != 6 else 1)
        c.line(x0, vt, x0, bodytop - PB)
    cxm = x0 + cwid / 2
    c.setFillColor(INK); c.setFont("Helvetica-Bold", 10); c.drawCentredString(cxm, vt - 13, rng)
    c.setFont("Helvetica", 6.8); c.drawCentredString(cxm, vt - 22, nm)
    if pen:
        c.setFont("Helvetica-Bold", 6.8); c.drawCentredString(cxm, vt - 30, "(" + pen + ")")
    cb(f"Wound{i + 1}", cxm - 8, bodytop - PB + 7, 16)

y = bodytop - PB - 8
# ---- LEFT column: attributes, damage penalty, attribute points, point-buy chart
heading(lx, y - 15, lw, "Attributes"); y -= 21
for lab, name in [("Adroitness", "Adroitness"), ("Raw Strength", "RawStrength"), ("Intellect", "Intellect"), ("Charm", "Charm")]:
    h = 56
    box(lx, y - h, lw, h, r=6)
    label(lx + lw / 2, y - 11, lab, size=7, center=True, col=INK)
    # inner value oval
    c.setStrokeColor(FAINT); c.setLineWidth(1); c.roundRect(lx + 18, y - h + 7, lw - 36, 31, 10, stroke=1, fill=0)
    tf(name, lx + 20, y - h + 9, lw - 40, 27, size=20, align="c")
    y -= h + 5
# damage penalty: shaded, it comes from wounds
h = 54
box(lx, y - h, lw, h, r=6, fill=TINT)
label(lx + lw / 2, y - 11, "Damage Penalty", size=7, center=True, col=INK)
label(lx + lw / 2, y - 19, "from wounds", size=5.5, center=True, font="Helvetica")
c.setFillColor(white); c.setStrokeColor(FAINT); c.roundRect(lx + 24, y - h + 7, lw - 48, 24, 7, stroke=1, fill=1)
tf("DamagePenalty", lx + 26, y - h + 8, lw - 52, 22, size=15, align="c")
y -= h + 5
field_box(lx, y - 30, lw, 30, "Attr. Points Spent", "AttrSpent", size=11, center=True); y -= 35
field_box(lx, y - 30, lw, 30, "Attr. Points Left", "AttrRemaining", size=11, center=True); y -= 37
# point buy chart (reference)
heading(lx, y - 15, lw, "Point Buy"); y -= 19
label(lx + 4, y - 6, "Raise", size=5.6); label(lx + lw - 4, y - 6, "XP", size=5.6, right=True)
y -= 9
chart = [("-4 to -3", "1"), ("-3 to -2", "1"), ("-2 to -1", "2"), ("-1 to 0", "4"), ("0 to +1", "7"),
         ("+1 to +2", "11"), ("+2 to +3", "16"), ("+3 to +4", "22"), ("+4 to +5", "29")]
rh = (y - 2 - M) / len(chart)  # stretch to the bottom margin, level with the other columns
box(lx, y - rh * len(chart) - 2, lw, rh * len(chart) + 2, r=3)
for i, (a, b) in enumerate(chart):
    yy = y - (i + 1) * rh
    if i % 2 == 0:
        c.setFillColor(TINT); c.rect(lx + 1, yy - 1, lw - 2, rh, stroke=0, fill=1)
    c.setFillColor(INK); c.setFont("Helvetica", 7); c.drawString(lx + 6, yy + rh / 2 - 3.5, a)
    c.setFont("Helvetica-Bold", 7); c.drawRightString(lx + lw - 6, yy + rh / 2 - 3.5, b)
left_bottom = y - rh * len(chart) - 2

# ---- MIDDLE column: extraordinary power, skills
y = bodytop - PB - 8
heading(mx, y - 15, mw, "Extraordinary Power"); y -= 19
h = 56
box(mx, y - h, mw, h)
tf("ExtPower", mx + 4, y - h + 17, mw - 8, h - 20, size=9, multi=True)
c.setStrokeColor(FAINT); c.setLineWidth(0.6); c.line(mx + 4, y - h + 15, mx + mw - 4, y - h + 15)
label(mx + 6, y - h + 5, "Used today:", size=6.3)
cb("ExtPowerUsed", mx + 62, y - h + 3, 9); label(mx + 74, y - h + 5, "Combat", size=6.3, col=INK)
cb("UtilityPowerUsed", mx + 112, y - h + 3, 9); label(mx + 124, y - h + 5, "Utility", size=6.3, col=INK)
label(mx + mw - 6, y - h + 5, "refresh: new day", size=5.5, right=True, font="Helvetica")
y -= h + 8

cols = [("Skill", 0, 112), ("Attribute", 112, 58), ("Rank", 170, 30), ("Level", 200, 30), ("Total", 230, 32)]
SKF = ["Skill", "Attribute", "Rank", "Level", "Total"]


def skill_table(title, prefix, n, y, rh=13.4):
    heading(mx, y - 15, mw, title); y -= 18
    for lab, off, w in cols:
        if lab == "Skill": label(mx + off + 4, y - 7, lab, size=5.8)
        else: label(mx + off + w / 2, y - 7, lab, size=5.8, center=True)
    y -= 10
    tbl_h = rh * n
    box(mx, y - tbl_h, mw, tbl_h, r=3)
    for i in range(n):
        yy = y - (i + 1) * rh
        if i % 2 == 1:
            c.setFillColor(TINT); c.rect(mx + 1, yy, mw - 2, rh, stroke=0, fill=1)
    c.setStrokeColor(FAINT); c.setLineWidth(0.5)
    for i in range(1, n):
        c.line(mx, y - i * rh, mx + mw, y - i * rh)
    for lab, off, w in cols[1:]:
        c.line(mx + off, y, mx + off, y - tbl_h)
    # total column gets a stronger frame (it's the number you roll)
    c.setStrokeColor(LINE); c.setLineWidth(1); c.line(mx + 230, y, mx + 230, y - tbl_h)
    for i in range(n):
        yy = y - (i + 1) * rh
        for (lab, off, w), suf in zip(cols, SKF):
            bold = suf == "Total"
            tf(f"{prefix}{i + 1}_{suf}", mx + off + 2, yy + 1, w - 4, rh - 2, size=8.5 if not bold else 9.5,
               align=None if suf in ("Skill", "Attribute") else "c")
    return y - tbl_h


y = skill_table("Trained Skills", "Trained", 16, y)
y -= 7
y = skill_table("Untrained Skills", "Untrained", 8, y)
y -= 7
# Equipped fills the rest of the middle column
eh = y - M
heading(mx, y - 15, mw, "Equipped"); y -= 18
box(mx, M, mw, y - M)
ruled("Equipped", mx + 4, y, mw - 8, M)

# ---- RIGHT column: combat, COP, combat options, inventory, notes
y = bodytop - PB - 8
heading(rx, y - 15, rw, "Combat"); y -= 19
bw = (rw - 8) / 3
for i, (lab, name) in enumerate([("Melee Dmg", "MeleeDmg"), ("Ranged Dmg", "RangedDmg"), ("Armor", "ArmorBonus")]):
    field_box(rx + i * (bw + 4), y - 38, bw, 38, lab, name, size=15, center=True)
y -= 43
hw = (rw - 4) / 2
field_box(rx, y - 32, hw, 32, "COP per combat", "COPPerCombat", size=12, center=True)
field_box(rx + hw + 4, y - 32, hw, 32, "COP spent", "COPSpent", size=12, center=True)
y -= 40

def ruled_section(title, name, x, y, w, bottom):
    heading(x, y - 15, w, title); y -= 18
    box(x, bottom, w, y - bottom)
    ruled(name, x + 4, y, w - 8, bottom)


# Combat Options: room for 5 (Jake, Dec 6: "up to 4 or 5")
co_bottom = y - 18 - (5 * STEP + 9)
ruled_section("Combat Options", "CombatOptions", rx, y, rw, co_bottom)
y = co_bottom - 8
# Inventory and Notes share the rest of the right column
inv_bottom = M + (y - M) * 0.36
ruled_section("Inventory", "Inventory", rx, y, rw, inv_bottom)
ruled_section("Notes", "Notes", rx, inv_bottom - 8, rw, M)

c.setFillColor(SOFT); c.setFont("Helvetica", 5.5)
c.drawCentredString(W / 2, 12, "New Scolos")
c.showPage()

# ---------------------------------------------------------------- PAGE 2
page_header("SPELLS & INVOCATIONS", None)
top = H - M - 50
field_box(206, top + 6, 222, 40, "Character Name", "Name2", size=13)
field_box(434, top + 6, W - M - 434, 40, "Type", "Type2", size=12)

y = top - 8
heading(M, y - 15, W - 2 * M, "Spellcasting & Invocations"); y -= 19
# 5e-style top band: points name, current, max; god; schools
bh = 40
x = M
field_box(x, y - bh, 116, bh, "Spell Pts / Invocations", "PointsName", size=10); x += 120
field_box(x, y - bh, 58, bh, "Current", "PointsCurrent", size=16, center=True); x += 62
field_box(x, y - bh, 58, bh, "Maximum", "PointsMax", size=16, center=True); x += 62
field_box(x, y - bh, 108, bh, "God (Priest)", "God", size=10); x += 112
field_box(x, y - bh, 100, bh, "Major School (Mage)", "MajorSchool", size=10); x += 104
field_box(x, y - bh, W - M - x, bh, "Minor School (Mage)", "MinorSchool", size=10)
y -= bh + 6
# pencil tracker
box(M, y - 22, W - 2 * M, 22, fill=TINT)
label(M + 6, y - 13.5, "Spent today (pencil):", size=6.3, col=INK)
for i in range(20):
    cb(f"Pip{i + 1}", M + 92 + i * 15.5, y - 17, 10)
label(W - M - 6, y - 13.5, "refill: new day", size=5.8, right=True, font="Helvetica")
y -= 28

# spell size reference
sizes = [("Trick", "free", "diff 0", ""), ("Small", "2 SP", "diff +2", "dmg +2"), ("Medium", "4 SP", "diff +4", "dmg +3"),
         ("Large", "6 SP", "diff +6", "dmg +4"), ("Huge", "8 SP", "diff +8", "dmg +5")]
sw = (W - 2 * M - 4 * 4) / 5
for i, (a, b, d, e) in enumerate(sizes):
    xx = M + i * (sw + 4)
    box(xx, y - 24, sw, 24, r=3)
    c.setFillColor(INK); c.setFont("Bangers", 11); c.drawString(xx + 6, y - 16, a.upper())
    c.setFont("Helvetica-Bold", 6.6); c.drawRightString(xx + sw - 6, y - 10, b)
    c.setFont("Helvetica", 6); c.drawRightString(xx + sw - 6, y - 19, "  ".join(t for t in (d, e) if t))
y -= 30
label(M, y - 2, "Minor school: Tricks to Medium only.  Full spell text: Spell Book (Owlbear REFERENCE).", size=5.8, font="Helvetica", col=SOFT)
y -= 8

# spell list, two columns filling the page
heading(M, y - 15, W - 2 * M, "Spells · Invocations · Prayers"); y -= 18
gap = 8
cw = (W - 2 * M - gap) / 2
sc = [("Name", 0, cw * 0.50), ("School", cw * 0.50, cw * 0.22), ("Size", cw * 0.72, cw * 0.17), ("SP", cw * 0.89, cw * 0.11)]
rh = 15.4
rows = int((y - 10 - M) // rh)
for col in range(2):
    xx = M + col * (cw + gap)
    for lab, off, w in sc:
        if lab == "Name": label(xx + off + 4, y - 7, lab, size=5.8)
        else: label(xx + off + w / 2, y - 7, lab, size=5.8, center=True)
    yt = y - 10
    box(xx, yt - rows * rh, cw, rows * rh, r=3)
    for i in range(rows):
        yy = yt - (i + 1) * rh
        if i % 2 == 1:
            c.setFillColor(TINT); c.rect(xx + 1, yy, cw - 2, rh, stroke=0, fill=1)
    c.setStrokeColor(FAINT); c.setLineWidth(0.5)
    for i in range(1, rows):
        c.line(xx, yt - i * rh, xx + cw, yt - i * rh)
    for lab, off, w in sc[1:]:
        c.line(xx + off, yt, xx + off, yt - rows * rh)
    for i in range(rows):
        k = col * rows + i + 1
        yy = yt - (i + 1) * rh
        for (lab, off, w) in sc:
            tf(f"Spell{k}_{lab}", xx + off + 2, yy + 1, w - 4, rh - 2, size=8, align="c" if lab in ("Size", "SP") else None)
c.setFillColor(SOFT); c.setFont("Helvetica", 5.5)
c.drawCentredString(W / 2, 12, "New Scolos  ·  spellcasting page (Priests and Mages)")
c.showPage()
c.save()

# centre the number fields (/Q 1): reportlab has no option for it, so add it to each field dict in the file bytes
# (pypdf rewrites /DA with escapes pdf-lib can't read, so no pypdf here)
import re
out = sys.argv[1] if len(sys.argv) > 1 else "sheet.pdf"
b = open(out, "rb").read()
for nm in CENTER:
    b, k = re.subn(rb"/T \(" + re.escape(nm.encode()) + rb"\)", b"/Q 1 /T (" + nm.encode() + b")", b)
    assert k == 1, (nm, k)
open(out + ".tmp", "wb").write(b)
import subprocess, os  # qpdf rebuilds the xref table the inserts moved
subprocess.run(["qpdf", out + ".tmp", out], check=False, capture_output=True)
os.remove(out + ".tmp")
