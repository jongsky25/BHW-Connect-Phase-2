import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {expect, test} from '@playwright/test';
import {createThrowawayAssessor, getAccessToken, restGet, STABLE_CITY_ADMIN, STABLE_SUPER_ADMIN} from './fixtures/auth';
import proposal from '../src/app/admin/courses/chapter-3-review/chapter-3-assessment.draft.json';
import blueprint from '../content/training/chapter3-core-competencies/chapter-blueprint.json';

test('Chapter 3 release exercises study, threshold, retries and issuance only on disposable Supabase', async ({request}) => {
  expect(new URL(process.env.NEXT_PUBLIC_SUPABASE_URL!).origin).toMatch(/^http:\/\/(127\.0\.0\.1|localhost):54321$/);
  const token = await getAccessToken(request, STABLE_CITY_ADMIN.username, STABLE_CITY_ADMIN.password);
  const assessor = await createThrowawayAssessor(request, token, '00000000-0000-0000-0000-000000000004');
  const [actor] = await restGet(request, token, `users?select=id&username=eq.${assessor.username}`) as Array<{id:string}>;
  expect(actor.id).toMatch(/^[a-f0-9-]{36}$/);
  const lessons = blueprint.modules.flatMap((m, position) => m.lessons.map((l, index) => ({position,index,key:l.lesson_key})));
  // Never put real forms or keys into CI. The lesson pairing alone is shared.
  const form = (phase: string) => proposal.questions.map(({lesson}, i) => ({
    lesson,
    prompt: {en: `${phase} question ${i}`, fil: `${phase} tanong ${i}`},
    options: [1,2,3].map(n => ({en: `${phase} option ${n}`, fil: `${phase} sagot ${n}`})),
    correct_option_index: (i + (phase === 'A' ? 0 : 1)) % 3,
  }));
  const orientation = {...proposal.orientation, cases:proposal.orientation.cases.map(({indicator,critical,lesson},i) => ({
    id:'c3v2-case-'+String(i+1).padStart(2,'0'),indicator,critical,lesson,
    case:{en:'Case '+i,fil:'Kaso '+i},correct:['kaya_na','hindi_pa','kailangan_practice'][i%3],
    reason:{en:'Test explanation',fil:'Paliwanag sa pagsubok'},
  }))};
  const payload = Buffer.from(JSON.stringify({
    version: 'c3-assessor-v2', passing_percent: proposal.passing_percent, orientation,
    lessons, pretest: form('A'), posttest: form('B'),
  })).toString('base64');
  const sql = readFileSync('e2e/fixtures/chapter3-assessment.sql','utf8')
    .replace('__OFFLINE_PLATFORM__','')
    .replace('__INSTALL__', () => readFileSync('scripts/chapter3-assessor/install.sql','utf8'))
    .replaceAll('__ACTOR_ID__',actor.id).replace('__PACKAGE__',payload);
  const out = execFileSync('docker',['exec','-i','supabase_db_bhw-connect-phase-2','psql','-U','postgres','-d','postgres','-v','ON_ERROR_STOP=1','-At'],
    {input:sql,encoding:'utf8',timeout:30000});
  expect(out).toContain('Chapter 3 rehearsal rolled back');
});

test('the super admin reviews both languages on a phone without publishing', async ({page}) => {
  await page.goto('/login');
  await page.getByLabel('Username').fill(STABLE_SUPER_ADMIN.username);
  await page.getByLabel('Password').fill(STABLE_SUPER_ADMIN.password);
  await page.getByRole('button',{name:'Mag-login'}).click();
  await expect(page).toHaveURL('/home',{timeout:10000});
  await page.setViewportSize({width:360,height:800});
  await page.goto('/admin/courses/chapter-3-review?unit=10&lang=en');
  await expect(page.getByRole('heading',{name:'Chapter 3 assessment review'})).toBeVisible();
  await page.getByText('Check answer and reasoning',{exact:true}).first().click();
  await expect(page.getByText(proposal.questions[18].reason.en)).toBeVisible();
  await page.getByRole('link',{name:'Basahin sa Filipino'}).click();
  await expect(page.getByText(proposal.orientation.cases[9].case.fil)).toBeVisible();
  await page.getByText('Suriin ang mungkahing marka',{exact:true}).click();
  await expect(page.getByText(proposal.orientation.cases[9].reason.fil)).toBeVisible();
  await expect(page.getByRole('link',{name:'3.10',exact:true})).toHaveAttribute('aria-current','page');
  await expect(page.getByRole('region',{name:'Pagsusuri ng pagsusulit sa Kabanata 3'}).getByRole('button')).toHaveCount(0);

  await page.getByRole('link',{name:'Ihambing ang dalawang wika'}).click();
  await expect(page).toHaveURL(/unit=10&lang=fil&compare=1$/);
  const first = page.getByRole('article').first();
  await expect(first.getByText(proposal.questions[18].prompt.fil,{exact:true})).toBeVisible();
  await expect(first.getByText(proposal.questions[18].prompt.en,{exact:true})).toBeVisible();
  // The first explanation was opened in English. Changing display mode
  // keeps the same question mounted, so the explanation stays open.
  await expect(first.locator('details')).toHaveJSProperty('open',true);
  await first.locator('summary').click();
  await expect(first.locator('details')).toHaveJSProperty('open',false);
  await first.locator('summary').click();
  await expect(first.getByText(proposal.questions[18].reason.en,{exact:true})).toBeVisible();
  await expect(first.getByText(proposal.questions[18].reason.fil,{exact:true})).toBeVisible();
  await page.getByRole('navigation',{name:'Mga kritikal na kaso'}).getByRole('link',{name:'3.4.4',exact:true}).click();
  await expect(page).toHaveURL(/unit=4&lang=fil&compare=1#c3-review-1-u4-fil-both-case-3-4-4$/);
  await expect(page.getByText(proposal.orientation.cases[3].case.fil,{exact:true})).toBeVisible();
  await expect(page.getByRole('article').last().locator('details[open]')).toHaveCount(0);
  await expect(page.locator('#coverage details')).toHaveCount(12);
  await page.locator('#coverage summary').last().click();
  const lesson = page.locator('#coverage details').last();
  await expect(lesson.locator('dt')).toHaveCount(3);
  await expect(lesson.getByText('Mungkahing halimbawa',{exact:true})).toBeVisible();
  await expect(lesson.getByText('Draft example',{exact:true})).toBeVisible();
  await expect(page.locator('#coverage')).toContainText('Unahin ang kaligtasan');
  await expect(page.locator('#coverage')).toContainText('Check safety first');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await expect(page.getByRole('region',{name:'Pagsusuri ng pagsusulit sa Kabanata 3'}).getByRole('button')).toHaveCount(0);
});

test('ordinary admins cannot retrieve the review content by direct URL', async ({page}) => {
  await page.goto('/login');
  await page.getByLabel('Username').fill(STABLE_CITY_ADMIN.username);
  await page.getByLabel('Password').fill(STABLE_CITY_ADMIN.password);
  await page.getByRole('button',{name:'Mag-login'}).click();
  await expect(page).toHaveURL('/home',{timeout:10000});
  const response = await page.goto('/admin/courses/chapter-3-review?unit=1&lang=en');
  expect(response).toBeTruthy();
  const html = await response!.text();
  expect(html).not.toContain(proposal.questions[0].prompt.en);
  expect(html).not.toContain(proposal.questions[0].reason.en);
  expect(html).not.toContain(proposal.orientation.cases[0].reason.en);
  await expect(page.locator('#chapter3-draft')).toHaveCount(0);
});
