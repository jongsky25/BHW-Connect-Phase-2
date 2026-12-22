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
Path("src/lib/elearning/chapter2-passages.json").write_text(
    json.dumps(sections, ensure_ascii=False, indent=2) + "\n")
