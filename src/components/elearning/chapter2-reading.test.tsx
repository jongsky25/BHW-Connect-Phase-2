import {fireEvent, render, screen} from '@testing-library/react';
import {expect, it} from 'vitest';
import {chapter2Reading} from '@/lib/elearning/chapter2-reading';
import {manualSource} from '@/lib/elearning/chapter1-manual-reference';
import {ManualReference} from './chapter1-manual-reference';
import {ReadingSupport} from './chapter1-reading-support';
import blueprint from '../../../content/training/chapter2-common-competencies/chapter-blueprint.json';

it('covers every mapped reading and keeps unknown lessons out', () => {
  for (const m of blueprint.modules) for (const lesson of m.lessons) {
    const reading = chapter2Reading(lesson.lesson_key)!;
    expect(reading.term.fil).toBeTruthy();
    expect(reading.term.en).toBeTruthy();
    expect(reading.sections[0].blocks.length).toBeGreaterThan(0);
    expect(reading.topicPages ?? reading.sections.flatMap(s => s.pdfPages)).toEqual(expect.arrayContaining(lesson.source_pages.R));
  }
  expect(chapter2Reading('bhw-roles-hepo')).toBeUndefined();
  expect(chapter2Reading('__proto__')).toBeUndefined();
});

it.each(['fil', 'en'])('keeps lesson help separate from the complete quotation in %s', locale => {
  const {term, sections} = chapter2Reading('listen-and-clarify')!;
  render(<><ReadingSupport locale={locale} entries={[term]}/>
    <ManualReference locale={locale} reference={{source: manualSource, sections, partialSupport:false}}/></>);
  const summary = screen.getByText(/Read the Reference Manual|Basahin ang Reference Manual/);
  const details = summary.closest('details')!;
  details.open = true;
  fireEvent(details, new Event('toggle'));
  expect(screen.getByText(/9\. Pagkatapos ng pakikipag-usap/)).toBeVisible();
  expect(screen.getByText(/18.*29/)).toBeVisible();
  expect(screen.queryByText(/MATAAS NA KALIDAD/)).toBeNull();
  expect(screen.getByText(locale === 'en' ? term.en : term.fil).closest('blockquote')).toBeNull();
});

import {Chapter2Practice} from './chapter2-practice';

it.each(['fil','en'])('runs all seven fictional cases in %s without giving credit', locale => {
  render(<Chapter2Practice locale={locale}/>);
  fireEvent.click(screen.getByText(/Chapter 2 guided practice|Gabay sa pagsasanay sa Kabanata 2/));
  const radios = screen.getAllByRole('radio');
  expect(radios).toHaveLength(14);
  [1,0,1,1,0,0,1].forEach((correct,i) => {
    fireEvent.click(radios[2*i+1-correct]);
    expect(screen.getByText(/Try again\.|Subukan muli\./)).toBeVisible();
    fireEvent.click(radios[2*i+correct]);
  });
  expect(screen.getByText(/7\/7/)).toBeVisible();
  fireEvent.click(screen.getByRole('button', {name:/Start over|Ulitin/}));
  expect(screen.getByText(/0\/7/)).toBeVisible();
});
