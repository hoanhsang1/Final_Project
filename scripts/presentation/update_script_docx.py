# -*- coding: utf-8 -*-
"""Update PRESENTATION_SCRIPT.docx: drop the agenda section, add the module
feature flow-chart section (slide 6) and renumber slides 3..6 to 2..5."""

import copy
import re
import docx
from docx.text.paragraph import Paragraph

DOC = "PRESENTATION_SCRIPT.docx"
d = docx.Document(DOC)
paras = d.paragraphs


def idx_of(prefix, start=0):
    for i in range(start, len(paras)):
        if paras[i].text.strip().startswith(prefix):
            return i
    raise LookupError(prefix)


# --- 1. delete the agenda section (Slide 2 .. before Slide 3) ------------
a = idx_of("Slide 2 \u2014 N\u1ed9i dung tr\u00ecnh b\u00e0y")
b = idx_of("Slide 3 \u2014 L\u00fd do ch\u1ecdn \u0111\u1ec1 t\u00e0i")
for p in paras[a:b]:
    p._element.getparent().remove(p._element)

paras = d.paragraphs

# --- 2. renumber old slides 3..6 to 2..5 ---------------------------------
for p in paras:
    t = p.text.strip()
    m = re.match(r"^Slide (\d+) \u2014 ", t)
    if m and 3 <= int(m.group(1)) <= 6:
        new = int(m.group(1)) - 1
        for r in p.runs:
            r.text = re.sub(r"^Slide \d+", "Slide %d" % new, r.text)
        continue
    m = re.search(r"Slide (\d+)/20$", t)
    if m and 3 <= int(m.group(1)) <= 6:
        new = int(m.group(1)) - 1
        for r in p.runs:
            r.text = re.sub(r"Slide \d+/20", "Slide %d/20" % new, r.text)

# --- 3. cover tweaks -----------------------------------------------------
for p in d.paragraphs:
    if p.text.startswith("T\u1ed5ng th\u1eddi l\u01b0\u1ee3ng:"):
        for r in p.runs:
            r.text = r.text.replace("18:20", "18:50")
    if p.text.startswith("Chuy\u1ec3n ti\u1ebfp: \u201cEm xin \u0111i v\u00e0o ph\u1ea7n \u0111\u1ea7u ti\u00ean"):
        for r in p.runs:
            r.text = ("Chuy\u1ec3n ti\u1ebfp: \u201cEm xin \u0111i v\u00e0o ph\u1ea7n \u0111\u1ea7u ti\u00ean: "
                      "l\u00fd do ch\u1ecdn \u0111\u1ec1 t\u00e0i.\u201d")

# --- 4. build the new section before "Slide 7 - Kien truc tong the" ------
paras = d.paragraphs
head7 = next(p for p in paras if p.text.strip().startswith("Slide 7 \u2014"))
t_head = head7
t_dur = t_loidai = t_body = t_terms = t_bullet = t_trans = t_blank = None
for i, p in enumerate(paras):
    if p is head7:
        t_dur = paras[i + 1]
    if p.text.strip() == "L\u1eddi tho\u1ea1i" and t_loidai is None:
        t_loidai = p
    if p.text.strip() == "Thu\u1eadt ng\u1eef c\u1ea7n gi\u1ea3i th\u00edch" and t_terms is None:
        t_terms = p
    if p.text.startswith("\u2022") and len(p.runs) == 3 and t_bullet is None:
        t_bullet = p
    if p.text.startswith("Chuy\u1ec3n ti\u1ebfp:") and t_trans is None:
        t_trans = p
    if p.text.strip() == "" and p._element.getprevious() is not None and t_blank is None:
        t_blank = p
# a plain one-run body paragraph
for p in paras:
    if len(p.runs) == 1 and p.text.strip() and not p.text.startswith(("Slide", "Th\u1eddi l\u01b0\u1ee3ng")) \
            and p.text.strip() not in ("L\u1eddi tho\u1ea1i", "Thu\u1eadt ng\u1eef c\u1ea7n gi\u1ea3i th\u00edch"):
        t_body = p
        break

HEAD = "Slide 6 \u2014 S\u01a1 \u0111\u1ed3 ch\u1ee9c n\u0103ng: m\u1ed7i ph\u00e2n h\u1ec7 l\u00e0m \u0111\u01b0\u1ee3c g\u00ec"
DUR = "Th\u1eddi l\u01b0\u1ee3ng: 1:00  \u00b7  Slide 6/20"
LOI = "L\u1eddi tho\u1ea1i"
BODY = [
    "Slide n\u00e0y tr\u1ea3 l\u1eddi c\u00e2u h\u1ecfi: m\u1ed7i module l\u00e0m \u0111\u01b0\u1ee3c g\u00ec. B\u1ed1n c\u1ed9t l\u00e0 b\u1ed1n module th\u01b0\u01a1ng m\u1ea1i ghi trong gi\u1ea5y ph\u00e9p.",
    "C\u1ed9t m\u1ed9t l\u00e0 qu\u1ea3n l\u00fd sinh vi\u00ean: danh m\u1ee5c v\u00e0 m\u00f4n h\u1ecdc, ch\u01b0\u01a1ng tr\u00ecnh \u0111\u00e0o t\u1ea1o, l\u1edbp h\u1ecdc, h\u1ed3 s\u01a1 sinh vi\u00ean, c\u1ea5p t\u00e0i kho\u1ea3n c\u00f3 ki\u1ec3m tra gi\u1edbi h\u1ea1n, v\u00e0 c\u1ed5ng sinh vi\u00ean.",
    "C\u1ed9t hai l\u00e0 gi\u00e1o vi\u00ean v\u00e0 ph\u00e2n c\u00f4ng: h\u1ed3 s\u01a1, chuy\u00ean m\u00f4n, m\u00f4n \u0111\u1ee7 \u0111i\u1ec1u ki\u1ec7n d\u1ea1y theo quy t\u1eafc D1, \u0111\u1ecbnh m\u1ee9c ti\u1ebft c\u01a1 h\u1eefu v\u00e0 th\u1ec9nh gi\u1ea3ng.",
    "C\u1ed9t ba l\u00e0 l\u1ecbch h\u1ecdc: khung ti\u1ebft, x\u1ebfp bu\u1ed5i th\u1ee7 c\u00f4ng, b\u1ed9 x\u1ebfp l\u1ecbch t\u1ef1 \u0111\u1ed9ng t\u1ea1o b\u1ea3n nh\u00e1p, r\u1ed3i x\u00e1c nh\u1eadn v\u00e0o b\u1ea3ng bu\u1ed5i h\u1ecdc ch\u00ednh th\u1ee9c.",
    "C\u1ed9t b\u1ed1n l\u00e0 c\u01a1 s\u1edf v\u1eadt ch\u1ea5t: ph\u00f2ng, thi\u1ebft b\u1ecb, linh ki\u1ec7n c\u00f3 serial, s\u1ef1 c\u1ed1, xu\u1ea5t kho, chi ph\u00ed v\u00e0 n\u0103m b\u00e1o c\u00e1o.",
    "M\u0169i t\u00ean trong m\u1ed7i c\u1ed9t l\u00e0 th\u1ee9 t\u1ef1 nghi\u1ec7p v\u1ee5, kh\u00f4ng ph\u1ea3i lu\u1ed3ng d\u1eef li\u1ec7u gi\u1eefa c\u00e1c module.",
    "D\u1ea3i v\u00e0ng b\u00ean d\u01b0\u1edbi: t\u1ed5 ch\u1ee9c v\u00e0 nh\u00e2n s\u1ef1 l\u00e0 ph\u1ea7n l\u00f5i, kh\u00f4ng ph\u1ee5 thu\u1ed9c gi\u1ea5y ph\u00e9p; \u0111\u0103ng nh\u1eadp v\u00e0 gi\u1ea5y ph\u00e9p do IdentityService \u0111\u1ea3m nhi\u1ec7m.",
]
TERMS = "Thu\u1eadt ng\u1eef c\u1ea7n gi\u1ea3i th\u00edch"
BULLETS = [
    ["\u2022  ", "Module", ": m\u1ed9t nh\u00f3m ch\u1ee9c n\u0103ng b\u00e1n ri\u00eang trong gi\u1ea5y ph\u00e9p; \u0111\u1ed3 \u00e1n c\u00f3 b\u1ed1n module."],
    ["\u2022  ", "Quy t\u1eafc D1", ": gi\u00e1o vi\u00ean ch\u1ec9 d\u1ea1y m\u00f4n thu\u1ed9c chuy\u00ean m\u00f4n \u0111\u00e3 \u0111\u0103ng k\u00fd."],
    ["\u2022  ", "B\u1ea3n nh\u00e1p (DRAFT)", ": l\u1ecbch \u0111\u00e3 x\u1ebfp nh\u01b0ng ch\u01b0a ghi ch\u00ednh th\u1ee9c, c\u00f2n s\u1eeda v\u00e0 x\u00e1c nh\u1eadn \u0111\u01b0\u1ee3c."],
]
TRANS = ("Chuy\u1ec3n ti\u1ebfp: \u201cB\u1ed1n module n\u00e0y ch\u1ea1y tr\u00ean ki\u1ebfn tr\u00fac microservices "
         "nh\u01b0 sau.\u201d")


def make(tmpl, texts):
    new_p = copy.deepcopy(tmpl._p)
    head7._p.addprevious(new_p)
    par = Paragraph(new_p, head7._parent)
    runs = par.runs
    for k, txt in enumerate(texts):
        runs[k].text = txt
    for r in runs[len(texts):]:
        r._element.getparent().remove(r._element)
    return par


make(t_head, [HEAD])
make(t_dur, [DUR])
make(t_loidai, [LOI])
for line in BODY:
    make(t_body, [line])
make(t_terms, [TERMS])
for parts in BULLETS:
    make(t_bullet, parts)
make(t_trans, [TRANS])
make(t_blank, [""])

d.save(DOC)
print("paragraphs:", len(docx.Document(DOC).paragraphs))
for p in docx.Document(DOC).paragraphs:
    if p.text.startswith("Slide "):
        print(p.text)
