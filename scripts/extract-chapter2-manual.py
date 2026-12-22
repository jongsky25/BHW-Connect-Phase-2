"""Run from the repository root with the original 2022 PDF and PyMuPDF."""
from pathlib import Path
import hashlib, json, re, sys
import fitz

source = Path(sys.argv[1])
inventory = json.loads(Path("docs/source-material/chapter2-common-competencies/inventory.json").read_text())
assert hashlib.sha256(source.read_bytes()).hexdigest() == inventory["sources"][0]["sha256"]
pdf = fitz.open(source)
sections = {}


def passage(key, title, *ranges):
    blocks = []
    pages = []
    for page, start, end in ranges:
        pages.append(page)
        raw = pdf[page - 1].get_text("blocks", sort=True)
        assert raw[-1][4].strip() == str(page - 11)
        for block in raw[start:end]:
            value = block[4].replace("ﬁ", "fi").replace("ﬂ", "fl")
            for text in re.split(r"(?m)(?=^(?:[0-9]+\.|[●❏○]|[a-z]\.)\s)", value):
                if text.strip():
                    blocks.append(dict(kind="paragraph", text=" ".join(text.split())))
    sections[key] = dict(id=key, title=title, pdfPages=pages,
                         printedPages=[p-11 for p in pages], blocks=blocks)


passage("2.1", "Maayos na pagsagot sa mga kakaibang ugali", (29, 0, 4))

def figure(key, page, caption):
    doc = pdf[page-1]
    images = doc.get_image_info()
    rect = fitz.Rect(images[1]['bbox'])
    for image in images[2:]:
        rect.include_rect(image['bbox'])
    data = doc.get_pixmap(clip=rect, matrix=fitz.Matrix(3, 3)).tobytes("png")
    digest = hashlib.sha256(data).hexdigest()
    path = f"/training/manual-2022/chapter2-p{page}-{digest[:12]}.png"
    Path("public"+path).write_bytes(data)
    sections[key]['blocks'].append(dict(kind="figure", src=path, caption=caption, sha256=digest))


passage('2.2', 'Mataas na kalidad ng serbisyo', (29, 4, -1), (30, 0, -1))
passage('2.3.1', 'Iba’t ibang paraan ng pagkahawa', (31, 0, -1), (32, 0, -1))
figure('2.3.1', 31, 'Paraan ng pagkahawa, halimbawa at pag-iwas — direct contact, fomite at aerosol')
figure('2.3.1', 32, 'Paraan ng pagkahawa, halimbawa at pag-iwas — airborne, oral-fecal, vector-borne at mother-to-child')
passage('2.3.2', 'Lebel ng pagkontrol ng impeksyon', (33, 0, -1))
figure('2.3.2', 33, 'Elimination, engineering controls, administrative controls at personal protective equipment')
passage('2.3.3', 'Wastong paghuhugas ng kamay', (34, 0, -1))
figure('2.3.3', 34, 'Mga hakbang sa paghuhugas ng kamay')
passage('2.3.4', 'Tamang pag-ubo', (35, 0, -1))
figure('2.3.4', 35, 'UMUBO — mga hakbang sa tamang pag-ubo')
passage('2.3.5', 'Pag-iwas sa pagtatae', (36, 0, 3))
passage('2.3.6', 'Mga patakaran sa BHS', (36, 3, -1), (37, 0, -1))
# Retain the course's reviewed exclusions for historical procedures and doses.
# Give exact topic citations separately from the quoted introductory passage.
passage('2.4', 'Paunang lunas o first aid', (38, 0, 3))
passage('2.5', 'Mga halamang gamot sa edisyong 2022', (48, 4, 6))
passage('2.6', 'Community mobilization', (52, 0, -1), (53, 0, -1), (54, 0, 1))
passage('2.7.1', 'Paghahanda para sa kalamidad', (54, 1, -1), (55, 0, 2))
figure('2.7.1', 55, 'Go Bag at E-Balde — mga gamit para sa paghahanda')
passage('2.7.4', 'Barangay Health Emergency Response Team', (55, 2, -1))
passage('2.7.5', 'Mga serbisyong pangkalusugan', (56, 0, -1), (57, 0, -1))

Path("src/lib/elearning/chapter2-passages.json").write_text(
    json.dumps(sections, ensure_ascii=False, indent=2) + "\n")
