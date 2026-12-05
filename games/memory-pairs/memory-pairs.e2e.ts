import { expect, test, type Page } from '@playwright/test';
import { holdHome, makePhoto, openApp, readStorage } from '../../e2e/helpers';

const GAME = '#/play/memory-pairs';
/** Skips the first-time hint, for tests about something else. */
const INTRODUCED = { 'game:memory-pairs:settings': { introduced: true } };

const board = (page: Page) => page.getByTestId('memory-board');
const card = (page: Page, index: number) => page.locator(`[data-card="${index}"]`);
const faceUp = (page: Page) => page.locator('[data-card][data-up="true"]');
const filledSpots = (page: Page) => page.locator('.mp-spot[data-filled="true"]');

/** The face of every card, in grid order, from the `data-face` attributes. */
function faces(page: Page): Promise<string[]> {
  return page
    .locator('[data-card]')
    .evaluateAll((all) => all.map((element) => element.getAttribute('data-face') ?? ''));
}

/** The two cards of every pair, in the order their faces first appear. */
function pairsOf(keys: string[]): [number, number][] {
  return [...new Set(keys)].map((key) => [keys.indexOf(key), keys.lastIndexOf(key)]);
}

async function waitUntilPlayable(page: Page): Promise<void> {
  await expect(board(page)).toHaveAttribute('data-phase', 'idle', { timeout: 8000 });
}

/** Turns over two cards, then waits until the game is ready for the next turn. */
async function playTurn(page: Page, a: number, b: number): Promise<void> {
  const turns = Number(await board(page).getAttribute('data-turns'));
  await card(page, a).tap();
  await card(page, b).tap();
  await expect(board(page)).toHaveAttribute('data-turns', String(turns + 1));
  await expect(board(page)).toHaveAttribute('data-phase', /^(idle|won)$/);
}

/** Writes photos into My Pictures and assigns them to the `cards` slot. */
async function seedPhotos(page: Page, photos: Buffer[]): Promise<void> {
  await page.evaluate(
    async (encoded) => {
      const pictures = encoded.map((base64, i) => ({
        id: `photo-${i}`,
        bytes: Uint8Array.from(atob(base64), (c) => c.charCodeAt(0)).buffer,
        type: 'image/jpeg',
        createdAt: Date.now() - i,
      }));
      const db = await new Promise<IDBDatabase>((resolve, reject) => {
        const request = indexedDB.open('little-heroes');
        request.onupgradeneeded = () => request.result.createObjectStore('kv');
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error ?? new Error('IndexedDB failed'));
      });
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction('kv', 'readwrite');
        tx.objectStore('kv').put(pictures, 'pictures');
        tx.objectStore('kv').put(
          pictures.map((picture) => picture.id),
          'slots:memory-pairs:cards',
        );
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error ?? new Error('IndexedDB write failed'));
      });
      db.close();
    },
    photos.map((photo) => photo.toString('base64')),
  );
}

test('finds every pair at level 1 with a fixed seed, then plays again a level up', async ({
  page,
}) => {
  // Two great rounds already: one more and the level goes up.
  await openApp(page, `${GAME}?seed=1`, {
    'progress:memory-pairs': { level: 1, recent: ['great', 'great'] },
  });

  // Level 1: three pairs, all face up for a peek, then face down.
  await expect(page.locator('[data-card]')).toHaveCount(6);
  await expect(board(page)).toHaveAttribute('data-phase', 'peek');
  await expect(faceUp(page)).toHaveCount(6);
  await waitUntilPlayable(page);
  await expect(faceUp(page)).toHaveCount(0);

  // A first-time player gets a hand that shows the move.
  await expect(page.locator('.lh-hint')).toHaveCount(1);
  await expect
    .poll(() => readStorage(page, 'game:memory-pairs:settings'))
    .toEqual({ introduced: true });

  const pairs = pairsOf(await faces(page));
  expect(pairs).toHaveLength(3);
  for (const [i, [a, b]] of pairs.entries()) {
    await card(page, a).tap();
    await expect(faceUp(page)).toHaveCount(1);
    await card(page, b).tap();
    // The pair flies down to the team line-up.
    await expect(filledSpots(page)).toHaveCount(i + 1);
    await expect(card(page, a)).toHaveAttribute('data-matched', 'true');
    await expect(card(page, b)).toHaveAttribute('data-matched', 'true');
  }
  await expect(board(page)).toHaveAttribute('data-phase', 'won');
  await expect(page.getByTestId('all-done')).toBeVisible();

  // Three turns for three pairs is a great round: the third in a row, so up a level.
  await expect
    .poll(() => readStorage(page, 'progress:memory-pairs'))
    .toEqual({ level: 2, recent: [] });

  // Nothing to read on his screen.
  await expect(page.locator('.lh-stage')).toHaveText('');

  // Play again: level 2 has four pairs, and the hint doesn't come back.
  await page.getByRole('button', { name: 'Play again' }).click();
  await expect(page.getByTestId('all-done')).toHaveCount(0);
  await expect(board(page)).toHaveAttribute('data-level', '2');
  await expect(page.locator('[data-card]')).toHaveCount(8);
  await expect(filledSpots(page)).toHaveCount(0);
  await expect(page.locator('.mp-spot')).toHaveCount(4);
  await expect(page.locator('.lh-hint')).toHaveCount(0);

  await holdHome(page);
  await expect(page).toHaveURL(/#\/$/);
});

test('never shows more than two cards, however fast he taps', async ({ page }) => {
  await openApp(page, `${GAME}?seed=2`, INTRODUCED);
  await waitUntilPlayable(page);
  const keys = await faces(page);

  // Every card at once, then a second finger: only two cards turn over.
  await page.evaluate(() => {
    for (const element of document.querySelectorAll('[data-card]')) {
      element.dispatchEvent(
        new PointerEvent('pointerdown', { bubbles: true, isPrimary: true, pointerType: 'touch' }),
      );
    }
  });
  await expect(faceUp(page)).toHaveCount(2);
  await expect(board(page)).toHaveAttribute('data-turns', '1');
  const up = await faceUp(page).evaluateAll((all) => all.map((e) => e.getAttribute('data-card')));
  expect(up).toEqual(['0', '1']);
  await expect(board(page)).toHaveAttribute('data-phase', 'idle');
  const matched = keys[0] === keys[1];
  await expect(filledSpots(page)).toHaveCount(matched ? 1 : 0);
  await expect(faceUp(page)).toHaveCount(0);

  // A second finger on the screen is ignored.
  await page.evaluate(() => {
    document
      .querySelector('[data-card="2"]')
      ?.dispatchEvent(
        new PointerEvent('pointerdown', { bubbles: true, isPrimary: false, pointerType: 'touch' }),
      );
  });
  await page.waitForTimeout(200);
  await expect(faceUp(page)).toHaveCount(0);

  // Tapping a face-up card again does nothing.
  await card(page, 2).tap();
  await card(page, 2).tap();
  await expect(faceUp(page)).toHaveCount(1);
  await expect(board(page)).toHaveAttribute('data-phase', 'oneUp');
});

test('after four misses in a row, the partner of a seen card glows', async ({ page }) => {
  await openApp(page, `${GAME}?seed=1`, INTRODUCED);
  await waitUntilPlayable(page);
  const keys = await faces(page);
  const a = 0;
  const b = keys.findIndex((key) => key !== keys[a]);
  const partner = keys.indexOf(keys[a] ?? '', a + 1);

  for (let miss = 0; miss < 3; miss++) await playTurn(page, a, b);
  await card(page, a).tap();
  await page.waitForTimeout(200);
  await expect(page.getByTestId('glow')).toHaveCount(0);
  await card(page, b).tap();
  await expect(board(page)).toHaveAttribute('data-phase', 'idle');

  // The peek showed every card, so the partner has been seen: it glows.
  await card(page, a).tap();
  await expect(card(page, partner).getByTestId('glow')).toHaveCount(1);
  await expect(page.getByTestId('glow')).toHaveCount(1);
  // Finding the pair ends the help.
  await card(page, partner).tap();
  await expect(page.getByTestId('glow')).toHaveCount(0);
  await expect(filledSpots(page)).toHaveCount(1);
});

test('puts the parent’s photos on cards and heroes on the rest', async ({ page }) => {
  await openApp(page, '#/', INTRODUCED);
  await seedPhotos(page, [await makePhoto(page, 900, 900), await makePhoto(page, 1000, 700)]);
  await page.goto('about:blank');
  await page.goto(`./${GAME}?seed=3`);
  await waitUntilPlayable(page);

  const keys = await faces(page);
  expect(keys.filter((key) => key.startsWith('photo:'))).toHaveLength(4);
  expect(keys.filter((key) => !key.startsWith('photo:'))).toHaveLength(2);
  const photos = page.locator('[data-card] img.mp-photo');
  await expect(photos).toHaveCount(4);
  for (const loaded of await photos.evaluateAll((all) =>
    all.map((img) => (img as HTMLImageElement).complete && (img as HTMLImageElement).naturalWidth),
  )) {
    expect(loaded).toBeGreaterThan(0);
  }

  // A found photo pair stands in the line-up as a circle badge.
  const photoPair = pairsOf(keys).find(([first]) => keys[first]?.startsWith('photo:'));
  expect(photoPair).toBeDefined();
  if (!photoPair) return;
  await playTurn(page, ...photoPair);
  await expect(filledSpots(page).locator('img.mp-member__badge')).toHaveCount(1);
  await expect(page.locator('.lh-stage')).toHaveText('');
});

/** Card and line-up boxes on screen. */
function boxes(page: Page, selector: string) {
  return page.locator(selector).evaluateAll((all) =>
    all.map((element) => {
      const { left, right, top, bottom, width, height } = element.getBoundingClientRect();
      return { left, right, top, bottom, width, height };
    }),
  );
}

/** Sets the level the way the parent area does, then opens the game fresh at `seed`. */
async function openAtLevel(page: Page, level: number, seed: number): Promise<void> {
  await page.evaluate(async (n) => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('little-heroes');
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error ?? new Error('IndexedDB failed'));
    });
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction('kv', 'readwrite');
      tx.objectStore('kv').put({ level: n, recent: [] }, 'progress:memory-pairs');
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('IndexedDB write failed'));
    });
    db.close();
  }, level);
  await page.goto('about:blank');
  await page.goto(`./${GAME}?seed=${seed}`);
}

for (const size of [
  { width: 1024, height: 768 },
  { width: 1366, height: 1024 },
]) {
  test(`every level fits at ${size.width} × ${size.height}, cards of at least 120 px`, async ({
    page,
  }) => {
    await page.setViewportSize(size);
    await openApp(page, '#/', INTRODUCED);
    for (const [index, pairs] of [3, 4, 6, 8, 10].entries()) {
      const level = index + 1;
      await openAtLevel(page, level, level);
      await expect(board(page)).toHaveAttribute('data-level', String(level));
      await expect(page.locator('[data-card]')).toHaveCount(pairs * 2);
      await expect(page.locator('.mp-spot')).toHaveCount(pairs);
      // Let the deal-in pop settle.
      await page.waitForTimeout(1200);

      const home = await page.getByRole('button', { name: 'Home', exact: true }).boundingBox();
      const cards = await boxes(page, '[data-card]');
      const lineupTop = Math.min(...(await boxes(page, '.mp-spot')).map((spot) => spot.top));
      for (const box of cards) {
        expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(120);
        expect(box.left).toBeGreaterThanOrEqual(0);
        expect(box.right).toBeLessThanOrEqual(size.width);
        expect(box.top).toBeGreaterThanOrEqual(0);
        expect(box.bottom).toBeLessThanOrEqual(lineupTop);
        // Clear of the house button.
        expect(box.left).toBeGreaterThan((home?.x ?? 0) + (home?.width ?? 0));
      }
      // 16–24 px between neighbors.
      const [first, second] = cards;
      expect(first && second && second.left - first.right).toBeGreaterThanOrEqual(16);
      expect(first && second && second.left - first.right).toBeLessThanOrEqual(24);
      // The last level mixes in look-alikes.
      if (level === 5) expect((await faces(page)).some((key) => key.includes('~'))).toBe(true);
    }
  });
}
