# -*- coding: utf-8 -*-
"""Replace the agenda slide with a feature flow-chart slide ("moi phan he lam duoc gi")
and move it to position 6. Then renumber the page footers."""

import re
import sys
from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.enum.shapes import MSO_SHAPE

INK = "1B2A26"
PRIMARY = "0F6B57"
PRIMARY_DARK = "0B3D34"
PRIMARY_SOFT = "E7F1ED"
GOLD = "B9862B"
GOLD_SOFT = "FBF3E2"
MUTED = "5D6F69"
LINE = "D8E3DF"
WHITE = "FFFFFF"
FONT = "Segoe UI"
SW, SH = 13.333, 7.5


def C(h):
    return RGBColor.from_string(h)


def rect(slide, x, y, w, h, fill=None, line=None, lw=1.0, shape=MSO_SHAPE.RECTANGLE, radius=None):
    s = slide.shapes.add_shape(shape, Inches(x), Inches(y), Inches(w), Inches(h))
    s.shadow.inherit = False
    if fill:
        s.fill.solid()
        s.fill.fore_color.rgb = C(fill)
    else:
        s.fill.background()
    if line:
        s.line.color.rgb = C(line)
        s.line.width = Pt(lw)
    else:
        s.line.fill.background()
    if radius is not None and shape == MSO_SHAPE.ROUNDED_RECTANGLE:
        try:
            s.adjustments[0] = radius
        except Exception:
            pass
    s.text_frame.text = ""
    return s


def textbox(slide, x, y, w, h, anchor=MSO_ANCHOR.TOP):
    tb = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tf = tb.text_frame
    tf.word_wrap = True
    tf.vertical_anchor = anchor
    tf.margin_left = tf.margin_right = Inches(0.02)
    tf.margin_top = tf.margin_bottom = Inches(0.02)
    return tf


def para(tf, text, size, color, bold=False, italic=False, align=PP_ALIGN.LEFT,
         space_after=0, line=None, first=False):
    p = tf.paragraphs[0] if first else tf.add_paragraph()
    p.alignment = align
    p.space_after = Pt(space_after)
    if line:
        p.line_spacing = line
    r = p.add_run()
    r.text = text
    r.font.size = Pt(size)
    r.font.name = FONT
    r.font.color.rgb = C(color)
    r.font.bold = bold
    r.font.italic = italic
    return p


def node(slide, x, y, w, h, title, sub=None, fill=WHITE, line=PRIMARY, title_color=INK,
         tsize=9.5, ssize=8, sub_color=MUTED):
    s = rect(slide, x, y, w, h, fill=fill, line=line, lw=1.1,
             shape=MSO_SHAPE.ROUNDED_RECTANGLE, radius=0.1)
    tf = s.text_frame
    tf.word_wrap = True
    tf.margin_left = tf.margin_right = Inches(0.05)
    tf.margin_top = tf.margin_bottom = Inches(0.02)
    tf.vertical_anchor = MSO_ANCHOR.MIDDLE
    p = tf.paragraphs[0]
    p.alignment = PP_ALIGN.CENTER
    p.line_spacing = 0.98
    r = p.add_run()
    r.text = title
    r.font.size = Pt(tsize)
    r.font.name = FONT
    r.font.bold = True
    r.font.color.rgb = C(title_color)
    if sub:
        p2 = tf.add_paragraph()
        p2.alignment = PP_ALIGN.CENTER
        p2.line_spacing = 0.98
        r2 = p2.add_run()
        r2.text = sub
        r2.font.size = Pt(ssize)
        r2.font.name = FONT
        r2.font.color.rgb = C(sub_color)
    return s


def down_arrow(slide, x, y, w, h, fill=GOLD):
    rect(slide, x, y, w, h, fill=fill, shape=MSO_SHAPE.DOWN_ARROW)


def header(slide, section, title, page, total=20):
    rect(slide, 0, 0, SW, SH, fill=WHITE)
    rect(slide, 0, 0, 0.16, SH, fill=PRIMARY)
    tf = textbox(slide, 0.72, 0.32, 11.6, 0.3)
    para(tf, section.upper(), 11.5, PRIMARY, bold=True, first=True)
    tf = textbox(slide, 0.72, 0.62, 11.9, 0.75)
    para(tf, title, 27, INK, bold=True, first=True)
    rect(slide, 0.74, 1.42, 0.9, 0.055, fill=GOLD)
    rect(slide, 0.72, 6.98, 11.9, 0.012, fill=LINE)
    tf = textbox(slide, 0.72, 7.03, 8.0, 0.3)
    para(tf, "MEMS \u00b7 B\u00e1o c\u00e1o \u0111\u1ed3 \u00e1n t\u1ed1t nghi\u1ec7p", 9.5, MUTED, first=True)
    tf = textbox(slide, 11.0, 7.03, 1.6, 0.3)
    para(tf, "%02d / %d" % (page, total), 9.5, MUTED, align=PP_ALIGN.RIGHT, first=True)


def band(slide, x, y, w, h, text, lead=None, fill=GOLD_SOFT, color=INK, size=11.5):
    rect(slide, x, y, w, h, fill=fill, shape=MSO_SHAPE.ROUNDED_RECTANGLE, radius=0.12)
    rect(slide, x, y, 0.06, h, fill=GOLD)
    tf = textbox(slide, x + 0.22, y, w - 0.36, h, anchor=MSO_ANCHOR.MIDDLE)
    p = tf.paragraphs[0]
    if lead:
        r = p.add_run()
        r.text = lead
        r.font.size = Pt(size)
        r.font.name = FONT
        r.font.bold = True
        r.font.color.rgb = C(color)
    r2 = p.add_run()
    r2.text = text
    r2.font.size = Pt(size)
    r2.font.name = FONT
    r2.font.color.rgb = C(color)


COLUMNS = [
    ("Qu\u1ea3n l\u00fd sinh vi\u00ean", "STUDENT_MANAGEMENT", [
        "Danh m\u1ee5c, m\u00f4n h\u1ecdc, ch\u01b0\u01a1ng tr\u00ecnh \u0111\u00e0o t\u1ea1o (ch\u1eb7n chu tr\u00ecnh ti\u00ean quy\u1ebft)",
        "L\u1edbp h\u1ecdc v\u00e0 ghi danh sinh vi\u00ean",
        "H\u1ed3 s\u01a1 sinh vi\u00ean \u00b7 c\u1ea5p t\u00e0i kho\u1ea3n (ki\u1ec3m maxUsers)",
        "C\u1ed5ng sinh vi\u00ean: h\u1ed3 s\u01a1, l\u1edbp, l\u1ecbch c\u00e1 nh\u00e2n",
    ]),
    ("Gi\u00e1o vi\u00ean v\u00e0 ph\u00e2n c\u00f4ng", "TEACHER_ASSIGNMENT", [
        "H\u1ed3 s\u01a1 gi\u00e1o vi\u00ean v\u00e0 chuy\u00ean m\u00f4n",
        "M\u00f4n \u0111\u1ee7 \u0111i\u1ec1u ki\u1ec7n d\u1ea1y (quy t\u1eafc D1)",
        "\u0110\u1ecbnh m\u1ee9c ti\u1ebft CO_HUU / THINH_GIANG",
        "Ph\u00e2n c\u00f4ng l\u1edbp v\u00e0 duy\u1ec7t l\u1ecbch b\u1eadn",
    ]),
    ("L\u1ecbch h\u1ecdc v\u00e0 x\u1ebfp t\u1ef1 \u0111\u1ed9ng", "SCHEDULE_MANAGEMENT", [
        "Khung ti\u1ebft, ng\u00e0y h\u1ecdc c\u1ee7a t\u1ed5 ch\u1ee9c",
        "X\u1ebfp / s\u1eeda / hu\u1ef7 bu\u1ed5i \u00b7 xem l\u1ecbch theo ph\u00f2ng",
        "AutoScheduleSolver t\u1ea1o b\u1ea3n nh\u00e1p DRAFT",
        "X\u00e1c nh\u1eadn v\u00e0o b\u1ea3ng session (409 n\u1ebfu tr\u00f9ng)",
    ]),
    ("CSVC, kho v\u00e0 s\u1eeda ch\u1eefa", "FACILITY_MANAGEMENT", [
        "Ph\u00f2ng h\u1ecdc, thi\u1ebft b\u1ecb, 5 linh ki\u1ec7n serial",
        "B\u00e1o s\u1ef1 c\u1ed1 \u2192 t\u1ef1 giao k\u1ef9 thu\u1eadt vi\u00ean",
        "Xu\u1ea5t kho \u00b7 khai v\u00e0 duy\u1ec7t chi ph\u00ed (FOR UPDATE)",
        "\u0110\u00f3ng s\u1ef1 c\u1ed1 \u00b7 5 b\u00e1o c\u00e1o CSVC",
    ]),
]


def build_slide(slide):
    header(slide, "PH\u00c2N T\u00cdCH & THI\u1ebeT K\u1ebe",
           "S\u01a1 \u0111\u1ed3 ch\u1ee9c n\u0103ng \u2014 m\u1ed7i ph\u00e2n h\u1ec7 l\u00e0m \u0111\u01b0\u1ee3c g\u00ec", 6)
    tf = textbox(slide, 0.75, 1.52, 11.83, 0.28)
    para(tf, "M\u1ed7i c\u1ed9t l\u00e0 m\u1ed9t module th\u01b0\u01a1ng m\u1ea1i trong License; m\u0169i t\u00ean l\u00e0 th\u1ee9 t\u1ef1 nghi\u1ec7p v\u1ee5 t\u1eeb d\u1eef li\u1ec7u g\u1ed1c \u0111\u1ebfn k\u1ebft qu\u1ea3.",
         10.5, MUTED, italic=True, first=True)

    w, gap = 2.83, 0.17
    for i, (name, code, steps) in enumerate(COLUMNS):
        x = 0.75 + i * (w + gap)
        accent = PRIMARY if i % 2 == 0 else GOLD
        rect(slide, x, 1.84, w, 0.66, fill=PRIMARY_DARK, shape=MSO_SHAPE.ROUNDED_RECTANGLE, radius=0.1)
        tf = textbox(slide, x + 0.1, 1.87, w - 0.2, 0.62)
        para(tf, name, 12, WHITE, bold=True, first=True, line=0.95, align=PP_ALIGN.CENTER)
        para(tf, code, 8, "D9B463", bold=True, align=PP_ALIGN.CENTER)
        y = 2.60
        for j, step in enumerate(steps):
            node(slide, x, y, w, 0.62, step, line=accent, fill=WHITE, tsize=9.5)
            if j < len(steps) - 1:
                down_arrow(slide, x + w / 2 - 0.09, y + 0.64, 0.18, 0.18, fill=accent)
            y += 0.82

    band(slide, 0.75, 5.92, 11.83, 0.74,
         "t\u1ed5 ch\u1ee9c, ph\u00f2ng ban, ch\u1ee9c v\u1ee5, 65 m\u00e3 quy\u1ec1n, \u1ee7y quy\u1ec1n, ngh\u1ec9 vi\u1ec7c v\u00e0 \u0111i\u1ec1u chuy\u1ec3n l\u00e0 ph\u1ea7n l\u00f5i, kh\u00f4ng ph\u1ee5 thu\u1ed9c License; \u0111\u0103ng nh\u1eadp JWT v\u00e0 License Ed25519 do IdentityService \u0111\u1ea3m nhi\u1ec7m.",
         lead="Ngo\u00e0i 4 module:  ", size=11)


def main():
    prs = Presentation("PROJECT_PRESENTATION.pptx")
    slide = prs.slides[1]  # agenda slide, index 1 == slide 2
    for sh in list(slide.shapes):
        sh._element.getparent().remove(sh._element)
    build_slide(slide)

    # move to position 6 (index 5)
    id_list = prs.slides._sldIdLst
    items = list(id_list)
    el = items[1]
    id_list.remove(el)
    id_list.insert(5, el)

    # renumber footers
    total = len(prs.slides)
    for i, s in enumerate(prs.slides, start=1):
        for sh in s.shapes:
            if not sh.has_text_frame:
                continue
            for p in sh.text_frame.paragraphs:
                for r in p.runs:
                    if re.fullmatch(r"\d{2} / %d" % total, r.text.strip()):
                        r.text = "%02d / %d" % (i, total)
    dst = sys.argv[1] if len(sys.argv) > 1 else "PROJECT_PRESENTATION.pptx"
    prs.save(dst)
    print("slides:", len(prs.slides))
    for i, s in enumerate(prs.slides, 1):
        title = ""
        for sh in s.shapes:
            if sh.has_text_frame and sh.text_frame.text.strip():
                t = sh.text_frame.text.strip().split("\n")
                if len(t) > 1 and " / " not in t[0]:
                    title = t[1] if len(t[0]) < 30 else t[0]
                    break
        print(i, title[:60])


if __name__ == "__main__":
    main()
