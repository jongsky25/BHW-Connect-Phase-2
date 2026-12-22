// Actual reference component and application CSS, local-only; no database.
import {chromium, expect} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import {createServer} from 'vite';
import {readFileSync} from 'node:fs';
import {resolve, join} from 'node:path';
const root = resolve(import.meta.dirname, '..');
const fixture = join(root, 'scripts/tests/fixtures/chapter1-manual');
const chapter3 = process.argv.includes('--chapter3');
const directory = chapter3 ? 'chapter3-core-competencies' : 'chapter2-common-competencies';
const manual = JSON.parse(readFileSync(join(root, 'content/training', directory, 'chapter-blueprint.json')));
const server = await createServer({configFile: false, root: fixture, publicDir: join(root, 'public'),
  resolve: {alias: [{find: 'next/image', replacement: join(fixture, 'image.tsx')}, {find: /^@\//, replacement: `${root}/src/`}]},
  esbuild: {jsx: 'automatic'}, server: {host: '127.0.0.1', port: 0}, logLevel: 'error'});
let browser;
try {
  await server.listen();
  browser = await chromium.launch({headless: true, args: ['--no-sandbox'], executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined});
  const context = await browser.newContext({viewport: {width: 320, height: 844}});
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const base = server.resolvedUrls.local[0];
  let cases = 0;
  const sources = new Set();
  for (const locale of ['en','fil']) for (const m of manual.modules) for (const lesson of m.lessons) {
    await page.goto(base + 'chapter2.html?chapter=' + (chapter3 ? 3 : 2) + '&locale=' + locale + '&lesson=' + lesson.lesson_key);
    await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
    await expect(page.locator('main > details > summary')).toHaveCount(2);
    for (const summary of await page.locator('main > details > summary').all()) {
      await summary.focus();
      await page.keyboard.press('Enter');
    }
    await expect(page.locator('blockquote').first()).toBeVisible();
    await expect(page.locator('dd')).toBeVisible();
    for (const img of await page.locator('img').all()) {
      await img.scrollIntoViewIfNeeded();
      await expect.poll(() => img.evaluate(el => el.naturalWidth)).toBeGreaterThan(0);
      sources.add(await img.getAttribute('src'));
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),lesson.code).toBe(true);
    if (lesson.code.endsWith('.1')) {
      expect((await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa']).analyze()).violations).toEqual([]);
      await context.setOffline(true);
      const toggle = page.locator('main > details > summary').last();
      await toggle.click(); await toggle.click();
      await expect(page.locator('blockquote').first()).toBeVisible();
      await context.setOffline(false);
    }
    cases++;
  }
  expect(errors).toEqual([]);
  expect(cases).toBe(chapter3 ? 130 : 110);
  expect(sources.size).toBe(chapter3 ? 0 : 6);
  console.log('Passed', cases, 'phone layouts,', sources.size, 'figures and', manual.modules.length * 2, 'accessibility and offline checks.');
} finally { await browser?.close(); await server.close(); }
