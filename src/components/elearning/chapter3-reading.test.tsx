import {chapter3Practice} from '@/lib/elearning/chapter3-practice';
import {GuidedPractice} from './guided-practice';
import {fireEvent, render, screen} from '@testing-library/react';
import {expect, it} from 'vitest';
import {chapter3Reading} from '@/lib/elearning/chapter3-reading';
import {manualSource} from '@/lib/elearning/chapter1-manual-reference';
import {ManualReference} from './chapter1-manual-reference';
import {ReadingSupport} from './chapter1-reading-support';
import blueprint from '../../../content/training/chapter3-core-competencies/chapter-blueprint.json';

it('links all 65 lessons to their own bilingual help, topic pages and cited excerpts', () => {
  const lessons = blueprint.modules.flatMap(m => m.lessons);
  expect(lessons).toHaveLength(65);
  for (const lesson of lessons) {
    const {term, sections: [section], topicPages} = chapter3Reading(lesson.lesson_key)!;
    expect(term.fil).toBeTruthy();
    expect(term.en).toBeTruthy();
    expect(section.id).toBe(lesson.code);
    expect(topicPages).toEqual(lesson.source_pages.R);
    expect(section.printedPages).toEqual(section.pdfPages.map(p => p - 14));
    expect(section.blocks.length).toBeGreaterThan(0);
    expect(JSON.stringify(section.blocks)).not.toMatch(/mmHg|140\/90|2020 Immunization Schedule|\d+ dose|\d+ mg/i);
  }
  expect(chapter3Reading('prepare-a-response')).toBeUndefined();
  expect(chapter3Reading('__proto__')).toBeUndefined();
});

it.each(['en','fil'])('separates study help and clinical limits from quoted source words in %s', locale => {
  const {term, sections, topicPages} = chapter3Reading('bp-measurement-and-handover')!;
  render(<><ReadingSupport locale={locale} entries={[term]}/>
    <ManualReference locale={locale} reference={{source:manualSource, sections, partialSupport:false}} topicPages={topicPages}/></>);
  const details = screen.getByText(/Read the Reference Manual|Basahin ang Reference Manual/).closest('details')!;
  details.open = true;
  fireEvent(details, new Event('toggle'));
  expect(screen.getByText(term[locale === 'en' ? 'en' : 'fil']).closest('blockquote')).toBeNull();
  expect(screen.getByText(/supervised training|aktuwal na pagsasanay/).closest('blockquote')).toBeNull();
  expect(screen.getByText(/Sa pagtibok ng puso/).closest('blockquote')).toBeTruthy();
  expect(screen.getByText(/120, 121, 122/)).toBeVisible();
});

it.each(['en','fil'])('practises every subchapter with retries and no saved state in %s', locale => {
  expect(chapter3Practice('__proto__')).toBeUndefined();
  for (const [i, module] of blueprint.modules.entries()) {
    const scene = chapter3Practice(module.lessons[0].lesson_key)!;
    const {unmount} = render(<GuidedPractice locale={locale} chapter={3} first={i+1} cases={[scene]}/>);
    fireEvent.click(screen.getByText(/Chapter 3 guided practice|Gabay sa pagsasanay sa Kabanata 3/));
    const radios = screen.getAllByRole('radio');
    expect(radios).toHaveLength(2);
    fireEvent.click(radios[1-scene.correct]);
    expect(screen.getByText(/Try again\.|Subukan muli\./)).toBeVisible();
    fireEvent.click(radios[scene.correct]);
    expect(screen.getByText(/1\/1/)).toBeVisible();
    fireEvent.click(screen.getByRole('button', {name:/Start over|Ulitin/}));
    expect(screen.getByText(/0\/1/)).toBeVisible();
    unmount();
  }
});
