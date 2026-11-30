// Nothing on the deck overlaps (HANDOFF "Layout fixes after the bands pass", Starky 2026-11-14): on an iPhone SE,
// a 14 and a Pro Max, held sideways and upright, in all four looks, in RADIO and TAPE, every key, switch and link
// keeps at least 8 px from the next and stays on the screen. A key that's on counts where it's drawn, pressed in.
import { test, expect } from '@playwright/test';
import { openDeck, pickLook } from './side-a-setup.mjs';

// No service worker here: in WebKit, Playwright's stand-ins can't answer a page a service worker controls.
test.use({ serviceWorkers: 'block' });

test.beforeEach(async ({}, info) => {
  test.skip(info.project.name === 'iphone', 'these set their own screen sizes; the other projects cover them');
});

const SIDEWAYS = [[667, 375], [844, 390], [932, 430]];
const UPRIGHT = [[375, 667], [390, 844], [430, 932]];
const MIN_GAP = 8;

// Every key has stopped moving (pressed in, or back out). A fixed 150 ms wait was too short on GitHub's slower
// Linux WebKit: TAPE was still on its way out, 6 px from BAND (run 46289539204, 2026-11-29).
const keysAtRest = (page) => page.waitForFunction(() => document.getAnimations()
  .every((a) => a.playState !== 'running' || !a.effect?.target?.closest?.('button, a, input, select, [role=slider]')));

// Every control on the deck showing: its name and where it's drawn. Then what's wrong: any that leave the screen,
// and any two closer than 8 px (side by side or one above the other, whichever way they're apart).
function crowding(minGap) {
  const deck = document.querySelector('.deck:not([hidden])');
  const boxes = [...deck.querySelectorAll('button, a, input, select, [role=slider]')]
    .map((e) => ({ name: (e.getAttribute('aria-label') || e.textContent).trim().slice(0, 24), b: e.getBoundingClientRect() }))
    .filter(({ b }) => b.width > 0 && b.height > 0);
  const problems = [];
  boxes.forEach(({ name, b }) => {
    if (b.left < 0 || b.top < 0 || b.right > innerWidth || b.bottom > innerHeight) problems.push(`${name} is off the screen`);
  });
  boxes.forEach((one, i) => boxes.slice(i + 1).forEach((two) => {
    const across = Math.max(two.b.left - one.b.right, one.b.left - two.b.right);
    const down = Math.max(two.b.top - one.b.bottom, one.b.top - two.b.bottom);
    const gap = Math.max(across, down);
    if (gap < minGap) problems.push(`${one.name} and ${two.name} are ${gap.toFixed(1)} px apart`);
  }));
  return { count: boxes.length, problems };
}

for (const look of ['Pocket', 'Deck', 'Sport', 'Boombox']) {
  test(`${look} sideways: keys stay 8 px apart and on the screen, on small and big phones`, async ({ page }) => {
    await openDeck(page);
    if (look !== 'Pocket') await pickLook(page, look);
    for (const [width, height] of SIDEWAYS) {
      await page.setViewportSize({ width, height });
      for (const mode of ['RADIO', 'TAPE']) {
        await page.getByRole('button', { name: mode, exact: true }).click();
        await expect(page.getByRole('button', { name: mode, exact: true })).toHaveAttribute('aria-pressed', 'true');
        await keysAtRest(page);
        const { count, problems } = await page.evaluate(crowding, MIN_GAP);
        expect(count, `${look} ${width}x${height} ${mode}: the controls were found`).toBeGreaterThan(12);
        expect(problems, `${look} ${width}x${height} ${mode}`).toEqual([]);
      }
    }
  });
}

// Upright (HANDOFF "Upright looks", Starky 2026-11-29): the same checks on the upright deck, and the cassette stands
// on its side: true 1.57:1, turned a quarter clockwise (the label reads top to bottom), on the screen.
function cassette() {
  const turn = document.querySelector('.deck:not([hidden]) .turn');
  if (!turn) return null;
  const b = turn.getBoundingClientRect();
  const m = new DOMMatrix(getComputedStyle(turn.querySelector('.bay')).transform);
  return {
    ratio: b.height / b.width,
    clockwise: Math.round(m.b) === 1 && Math.round(m.c) === -1,
    onScreen: b.left >= 0 && b.top >= 0 && b.right <= innerWidth && b.bottom <= innerHeight,
  };
}

for (const look of ['Pocket', 'Deck', 'Sport', 'Boombox']) {
  test(`${look} upright: the cassette on its side, keys 8 px apart and on the screen`, async ({ page }) => {
    await openDeck(page);
    if (look !== 'Pocket') await pickLook(page, look);
    for (const [width, height] of UPRIGHT) {
      await page.setViewportSize({ width, height });
      await expect(page.locator('.deck.upright')).toBeVisible();
      for (const mode of ['RADIO', 'TAPE']) {
        await page.getByRole('button', { name: mode, exact: true }).click();
        await expect(page.getByRole('button', { name: mode, exact: true })).toHaveAttribute('aria-pressed', 'true');
        await keysAtRest(page);
        const at = `${look} ${width}x${height} ${mode}`;
        const { count, problems } = await page.evaluate(crowding, MIN_GAP);
        expect(count, `${at}: the controls were found`).toBeGreaterThan(12);
        expect(problems, at).toEqual([]);
        const tape = await page.evaluate(cassette);
        expect(tape.ratio, `${at}: the cassette is 1.57:1`).toBeCloseTo(1.5737, 2);
        expect(tape.clockwise, `${at}: the label reads top to bottom`).toBe(true);
        expect(tape.onScreen, `${at}: the cassette is on the screen`).toBe(true);
      }
    }
  });
}
