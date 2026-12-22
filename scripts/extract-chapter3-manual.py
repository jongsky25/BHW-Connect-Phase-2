"""Rebuild Chapter 3 reading excerpts from the original PDF using PyMuPDF."""
import hashlib
import json
import re
import sys
from pathlib import Path

import fitz

root = Path(__file__).resolve().parents[1]
manual = json.loads((root / 'content/training/day1-basic-competencies/manual-references/chapter1.json').read_text())
source = Path(sys.argv[1])
if hashlib.sha256(source.read_bytes()).hexdigest() != manual['source']['sha256']:
    raise ValueError('Expected the reference manual identified by the source inventory')
pdf = fitz.open(source)
blueprint = json.loads((root / 'content/training/chapter3-core-competencies/chapter-blueprint.json').read_text())
lessons = {lesson['code']: lesson for module in blueprint['modules'] for lesson in module['lessons']}
entries = {}


def extract(page, index, sentences=None):
    # In Chapter 3 the PDF offset differs from Chapter 2. Read the actual footer.
    blocks = pdf[page - 1].get_text('blocks', sort=True)
    printed = int(blocks[-1][4].strip())
    assert printed == page - 14 and index < len(blocks) - 1
    text = ' '.join(blocks[index][4].replace('ﬁ', 'fi').replace('ﬂ', 'fl').split())
    if sentences is not None:
        parts = re.split(r'(?<=\.)\s+', text)
        first, last = sentences if isinstance(sentences, tuple) else (0, sentences)
        text = ' '.join(parts[first:last])
        assert text.endswith('.'), text
    return page, printed, text


def include(code, *selection):
    lesson = lessons[code]
    pages, blocks = {}, []
    for page, printed, text in selection:
        pages[page] = printed
        for part in re.split(r' (?=[●○■] )', text):
            blocks.append(dict(kind='paragraph', text=part))
    key = lesson['lesson_key']
    assert key not in entries
    entries[key] = dict(topicPages=lesson['source_pages']['R'], section=dict(
        id=code, title=lesson['title_fil'], pdfPages=list(pages),
        printedPages=list(pages.values()), blocks=blocks))


def span(page, first, end):
    return [extract(page, i) for i in range(first, end)]


# Facility roles and communication. Stop before the next topic or a service table.
include('3.1.1', extract(62, 3), extract(63, 1, 3))
include('3.1.2', *span(64, 0, 2))
include('3.1.3', *span(65, 0, 3))
include('3.2.1', *span(65, 3, 7), *span(66, 0, 2))
include('3.2.2', *span(66, 2, 5), extract(67, 0))
include('3.2.3', *span(67, 1, 5))
include('3.2.4', *span(67, 5, 8))
include('3.2.5', *span(68, 0, 4))

# Historical context only. Omit schedules, cutoffs, treatment and technique.
include('3.3.1', extract(69, 4))
include('3.3.2', extract(69, 7, (3, 4)))
include('3.3.3', extract(69, 5))
include('3.3.4', extract(73, 2, 1))
include('3.3.5', extract(74, 3, 1), extract(75, 1, 1))
include('3.3.6', extract(76, 1, (1, 2)))
include('3.3.7', extract(77, 2, 2))
include('3.3.8', extract(69, 5))
include('3.4.1', extract(81, 6))
include('3.4.2', extract(83, 7, 1))
include('3.4.3', extract(85, 2, 1))
include('3.4.4', extract(88, 1, 1))
include('3.4.5', extract(83, 5, 2))
include('3.4.6', extract(89, 7, 1))
include('3.4.7', extract(90, 6, 2))
include('3.4.8', extract(91, 2, 1))
include('3.4.9', extract(92, 5, 1))
include('3.4.10', extract(93, 2, 1))
include('3.4.11', extract(93, 5, 1))
include('3.4.12', extract(94, 2, 1), extract(94, 4, 1))
include('3.5.1', extract(96, 1))
include('3.5.2', extract(96, 1))
include('3.6.1', extract(99, 6, 2))
include('3.6.2', extract(99, 4))
include('3.6.3', extract(101, 3))
include('3.7.1', *span(103, 7, 9))
include('3.7.2', extract(102, 4))
include('3.8.1', extract(105, 7))
include('3.8.2', extract(107, 0, (1, 2)))
include('3.8.3', extract(107, 2, 1))
include('3.8.4', extract(110, 2, 2))
include('3.8.5', extract(111, 8, (1, 2)))
include('3.8.6', extract(114, 0, 1))
include('3.8.7', extract(114, 0, 1))
include('3.9.1', extract(115, 7, 1))
include('3.9.2', extract(116, 2, 1))
include('3.9.3', extract(118, 5))
include('3.9.4', extract(119, 2))
include('3.10.1', extract(120, 5))
include('3.10.2', extract(122, 6, 1))
include('3.10.3', extract(120, 4), extract(124, 0, 1))
include('3.10.4', extract(124, 4, 1))
include('3.10.5', extract(125, 6, 2))
include('3.10.6', extract(129, 0, 1))
include('3.10.7', extract(124, 4, 1))

# Record purposes and stewardship. Do not supply obsolete form fields or repair steps.
include('3.11.1', *span(131, 1, 3))
include('3.11.2', extract(132, 0, 2))
include('3.11.3', extract(133, 0, 1), extract(134, 2, 1))
include('3.11.4', extract(135, 0, 1), extract(136, 2, 1))
include('3.11.5', extract(137, 0, 1))
include('3.11.6', *span(138, 0, 2))
include('3.11.7', *span(131, 1, 3))
include('3.12.1', extract(141, 1, 1))
include('3.12.2', extract(141, 2))
include('3.12.3', *span(144, 0, 2))
include('3.12.4', extract(144, 4, 1))
include('3.12.5', extract(145, 2, 1), extract(146, 2, 2))

assert len(entries) == len(lessons) == 65
(root / 'src/lib/elearning/chapter3-passages.json').write_text(
    json.dumps(entries, ensure_ascii=False, indent=2) + '\n')
