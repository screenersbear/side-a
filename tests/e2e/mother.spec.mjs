// SIDE A in a real browser: Notes for Mother (Settings > Notes for Mother). A choice lands as one line, a kind
// switched off writes nothing, Save for Mother hands over one file, and SIDE A works the same with storage blocked.
import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { openDeck, card } from './side-a-setup.mjs';

test.use({ serviceWorkers: 'block' });

test.beforeEach(async ({ page }, info) => {
  test.skip(info.project.name === 'iphone', 'the deck opens sideways on iphone-landscape');
  // No share sheet in the tests: the file is downloaded, the same path a browser without one takes.
  await page.addInitScript(() => { Object.defineProperty(Navigator.prototype, 'share', { configurable: true, value: undefined }); });
});

const lines = (page) => page.locator('.mother-lines li');
const row = (page, name) => page.locator('.mother .clicks-row').filter({ has: page.getByRole('heading', { name, exact: true }) });

async function openNotes(page) {
  await page.getByRole('link', { name: 'Open' }).click();
  await expect(page.getByRole('heading', { name: 'Notes for Mother', level: 1 })).toBeVisible();
}

// From the deck or Notes for Mother (both have a link to Settings), or in Settings already.
async function pick(page, look) {
  if (!(await card(page, look).isVisible())) await page.getByRole('link', { name: 'Settings' }).click();
  await card(page, look).click();
  await expect(card(page, look)).toHaveAttribute('aria-pressed', 'true');
}

test('a look picked lands as one note, and a kind switched off writes nothing', async ({ page }) => {
  await openDeck(page);
  await page.getByRole('link', { name: 'Settings' }).click();
  await openNotes(page);
  await expect(lines(page)).toHaveText(['Nothing yet. Each tape, mixtape and look lands here.']);
  for (const name of ['Write notes', 'Recordings', 'Mixes', 'Looks']) {
    await expect(row(page, name).getByRole('button', { name: 'On' })).toHaveAttribute('aria-pressed', 'true');
  }
  await expect(page.locator('.mother')).toContainText('Nothing new since you last saved.');
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1);

  await pick(page, 'Sport');
  await openNotes(page);
  await expect(lines(page)).toHaveText(['pick Sport']);
  await expect(page.locator('.mother')).toContainText('1 new note since you last saved.');

  await row(page, 'Looks').getByRole('button', { name: 'Off' }).click();
  await expect(row(page, 'Looks').getByRole('button', { name: 'Off' })).toHaveAttribute('aria-pressed', 'true');
  await pick(page, 'Boombox');
  await openNotes(page);
  await expect(lines(page)).toHaveText(['pick Sport']);

  // His switch is kept across a reload, and turning it back on writes again.
  await page.reload();
  await expect(row(page, 'Looks').getByRole('button', { name: 'Off' })).toHaveAttribute('aria-pressed', 'true');
  await row(page, 'Looks').getByRole('button', { name: 'On' }).click();
  await pick(page, 'Deck');
  await openNotes(page);
  await expect(lines(page)).toHaveText(['pick Deck', 'pick Sport']);
});

test('the main switch off writes nothing at all', async ({ page }) => {
  await openDeck(page);
  await page.getByRole('link', { name: 'Settings' }).click();
  await openNotes(page);
  await row(page, 'Write notes').getByRole('button', { name: 'Off' }).click();
  for (const name of ['Recordings', 'Mixes', 'Looks']) {
    await expect(row(page, name).getByRole('button', { name: 'Off' })).toHaveAttribute('aria-pressed', 'true');
  }
  await pick(page, 'Sport');
  await openNotes(page);
  await expect(lines(page)).toHaveText(['Nothing yet. Each tape, mixtape and look lands here.']);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('side-a.mother')).lines)).toEqual([]);
});

test('Save for Mother hands over one file with the new notes, once', async ({ page }) => {
  await openDeck(page);
  await pick(page, 'Sport');
  await pick(page, 'Deck');
  await openNotes(page);
  await expect(page.locator('.mother')).toContainText('2 new notes since you last saved.');
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save for Mother' }).click()]);
  expect(download.suggestedFilename()).toMatch(/^side-a-\d{8}T\d{6}Z\.brain\.json$/);
  const body = JSON.parse(await readFile(await download.path(), 'utf8'));
  expect(body.v).toBe(1);
  expect(body.app.id).toBe('side-a');
  expect(body.app.kinds.map((kind) => [kind.id, kind.on])).toEqual([['recordings', true], ['mixes', true], ['looks', true]]);
  expect(body.actions.map((line) => [line.app, line.kind, line.action, line.item])).toEqual([['side-a', 'looks', 'pick', 'Sport'], ['side-a', 'looks', 'pick', 'Deck']]);
  await expect(page.locator('.mother')).toContainText('Saved to your downloads. Put it in her inbox folder on the Mac.');
  // The notes stay listed, and aren't handed over twice.
  await expect(lines(page)).toHaveText(['pick Deck', 'pick Sport']);
  await page.getByRole('button', { name: 'Save for Mother' }).click();
  await expect(page.locator('.mother')).toContainText('Nothing new to save yet.');
});

test('with storage blocked SIDE A works the same and writes nothing', async ({ page }) => {
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => { throw new Error('blocked'); };
    Storage.prototype.getItem = () => { throw new Error('blocked'); };
  });
  await openDeck(page);
  await pick(page, 'Sport');
  await page.getByRole('link', { name: 'Deck', exact: true }).click();
  await expect(page.locator('.look-sport')).toBeVisible();
  await page.getByRole('link', { name: 'Settings' }).click();
  await openNotes(page);
  await expect(lines(page)).toHaveText(['Nothing yet. Each tape, mixtape and look lands here.']);
});
