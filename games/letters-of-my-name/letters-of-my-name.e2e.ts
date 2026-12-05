import { expect, test, type Locator, type Page } from '@playwright/test';
import { holdHome, openApp, readStorage } from '../../e2e/helpers';

const GAME = '#/play/letters-of-my-name?seed=1';

/** Stored values for a child whose name was typed as "ana", at a level. */
function ana(level: number): Record<string, unknown> {
  return {
    profile: { childName: 'ana', words: [] },
    'progress:letters-of-my-name': { level, recent: [] },
  };
}

const game = (page: Page) => page.getByTestId('letters-game');
const stones = (page: Page) => page.getByTestId('stone');
const slot = (page: Page, index: number) =>
  page.locator(`[data-testid="slot"][data-index="${index}"]`);

async function centerOf(locator: Locator): Promise<{ x: number; y: number }> {
  const box = await locator.boundingBox();
  if (!box) throw new Error('Not on screen');
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

/** Drags a stone carrying `letter` onto slot `index` with one finger (a mouse pointer). */
async function dragStone(page: Page, letter: string, index: number): Promise<void> {
  // Stones sent home by a wrong drop settle first.
  await expect(page.locator('[data-testid="stone"][data-returning]')).toHaveCount(0);
  const from = await centerOf(
    stones(page)
      .and(page.locator(`[data-letter="${letter}"]`))
      .first(),
  );
  const to = await centerOf(slot(page, index));
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps: 6 });
  await page.mouse.up();
}

/** The word on the blade, read from its slots once the game is on screen. */
async function slotLetters(page: Page): Promise<string[]> {
  await expect(game(page)).toHaveAttribute('data-phase', 'placing');
  await expect(slot(page, 0)).toBeVisible();
  return page
    .getByTestId('slot')
    .evaluateAll((all) => all.map((element) => element.getAttribute('data-letter') ?? ''));
}

/** Places every letter of the word on the blade, left to right. */
async function spellWord(page: Page): Promise<string[]> {
  const letters = await slotLetters(page);
  for (const [index, letter] of letters.entries()) {
    await dragStone(page, letter, index);
    await expect(slot(page, index)).toHaveAttribute('data-filled', 'true');
  }
  return letters;
}

/** Puts a test photo in the `portrait` picture slot, the way the parent area stores it. */
async function addPortrait(page: Page): Promise<void> {
  await page.evaluate(async () => {
    const canvas = document.createElement('canvas');
    canvas.width = 240;
    canvas.height = 240;
    const g = canvas.getContext('2d');
    if (!g) throw new Error('No canvas');
    g.fillStyle = '#3a9fe0';
    g.fillRect(0, 0, 240, 240);
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/jpeg', 0.9),
    );
    if (!blob) throw new Error('No photo');
    const bytes = await blob.arrayBuffer();
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('little-heroes');
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error ?? new Error('IndexedDB failed'));
    });
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction('kv', 'readwrite');
      const store = tx.objectStore('kv');
      store.put([{ id: 'photo-1', bytes, type: 'image/jpeg', createdAt: 1 }], 'pictures');
      store.put(['photo-1'], 'slots:letters-of-my-name:portrait');
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('IndexedDB write failed'));
    });
    db.close();
  });
}

test('completes his name in any order at level 1', async ({ page }) => {
  await openApp(page, GAME, ana(1));
  await expect(game(page)).toHaveAttribute('data-level', '1');
  expect(await slotLetters(page)).toEqual(['A', 'N', 'A']);
  // Only the word's letters lie on the grass.
  await expect(stones(page)).toHaveCount(3);

  // A wrong letter floats back: nothing is placed.
  await dragStone(page, 'N', 0);
  await expect(slot(page, 0)).toHaveAttribute('data-filled', 'false');
  await expect(stones(page)).toHaveCount(3);

  // Any order, and either A fits either A slot.
  await dragStone(page, 'A', 2);
  await expect(slot(page, 2)).toHaveAttribute('data-filled', 'true');
  await dragStone(page, 'N', 1);
  await expect(slot(page, 1)).toHaveAttribute('data-filled', 'true');
  await dragStone(page, 'A', 0);
  await expect(slot(page, 0)).toHaveAttribute('data-filled', 'true');
  await expect(stones(page)).toHaveCount(0);

  // The sword powers up, then the finish card shows the word.
  await expect(game(page)).toHaveAttribute('data-phase', 'complete');
  const card = page.getByTestId('finish-card');
  await expect(card).toBeVisible({ timeout: 10_000 });
  await expect(card).toHaveAttribute('data-word', 'ANA');
  await expect(page.getByTestId('portrait')).toHaveCount(0);

  // Then the next word.
  await page.getByRole('button', { name: 'Next' }).click();
  await expect(card).toHaveCount(0);
  await expect(game(page)).toHaveAttribute('data-phase', 'placing');
  expect(['MAMA', 'TATA']).toContain(await game(page).getAttribute('data-word'));
});

test('completes his name left to right at level 2', async ({ page }) => {
  await openApp(page, GAME, ana(2));
  await expect(game(page)).toHaveAttribute('data-level', '2');
  // Only the next slot is open, and it pulses.
  await expect(slot(page, 0)).toHaveAttribute('data-open', 'true');
  await expect(slot(page, 1)).toHaveAttribute('data-open', 'false');

  // Right letters in slots that aren't open yet float back.
  await dragStone(page, 'N', 1);
  await expect(slot(page, 1)).toHaveAttribute('data-filled', 'false');
  await dragStone(page, 'A', 2);
  await expect(slot(page, 2)).toHaveAttribute('data-filled', 'false');
  // After two wrong drops in a row, the stones for the open slot glow.
  const glowing = page.locator('[data-testid="stone"][data-glow="true"]');
  await expect(glowing).toHaveCount(2);
  expect(await glowing.evaluateAll((all) => all.map((s) => s.getAttribute('data-letter')))).toEqual(
    ['A', 'A'],
  );

  await dragStone(page, 'A', 0);
  await expect(slot(page, 0)).toHaveAttribute('data-filled', 'true');
  await expect(glowing).toHaveCount(0);
  await expect(slot(page, 1)).toHaveAttribute('data-open', 'true');
  await dragStone(page, 'N', 1);
  await expect(slot(page, 2)).toHaveAttribute('data-open', 'true');
  await dragStone(page, 'A', 2);

  const card = page.getByTestId('finish-card');
  await expect(card).toBeVisible({ timeout: 10_000 });
  await expect(card).toHaveAttribute('data-word', 'ANA');
});

test('a round is three words, then all done, and it counts toward the level', async ({ page }) => {
  await openApp(page, GAME, ana(1));
  const words: string[] = [];
  for (let word = 0; word < 3; word++) {
    await expect(game(page)).toHaveAttribute('data-phase', 'placing');
    words.push((await spellWord(page)).join(''));
    await page.getByRole('button', { name: 'Next' }).click({ timeout: 10_000 });
  }
  expect(words[0]).toBe('ANA');
  expect(words.slice(1).sort()).toEqual(['MAMA', 'TATA']);

  await expect(page.getByTestId('all-done')).toBeVisible();
  // Three words with no wrong drops: a great round.
  await expect
    .poll(() => readStorage(page, 'progress:letters-of-my-name'))
    .toEqual({ level: 1, recent: ['great'] });

  // Play again: his name comes first again.
  await page.getByRole('button', { name: 'Play again' }).click();
  await expect(page.getByTestId('all-done')).toHaveCount(0);
  await expect(game(page)).toHaveAttribute('data-word', 'ANA');
});

test('fits a 12-letter Romanian name at 1024 × 768 and builds it', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  // Typed with a cedilla Ş, as some keyboards do: the game uses the comma-below Ș.
  await openApp(page, GAME, {
    profile: { childName: 'ştefan-andrei', words: [] },
    'progress:letters-of-my-name': { level: 2, recent: [] },
  });
  await expect(game(page)).toHaveAttribute('data-word', 'ȘTEFAN-ANDREI');
  // Twelve slots: the hyphen is a decoration, not a stone.
  expect(await slotLetters(page)).toEqual([...'ȘTEFANANDREI']);
  const boxes = await page
    .locator('[data-testid="slot"], [data-testid="stone"]')
    .evaluateAll((all) =>
      all.map((element) => {
        const r = element.getBoundingClientRect();
        return { slot: element.matches('[data-testid="slot"]'), ...r.toJSON() } as {
          slot: boolean;
          left: number;
          right: number;
          top: number;
          bottom: number;
          width: number;
        };
      }),
    );
  for (const box of boxes) {
    if (box.slot) expect(box.width).toBeGreaterThanOrEqual(72);
    expect(box.left).toBeGreaterThanOrEqual(0);
    expect(box.right).toBeLessThanOrEqual(1024);
    expect(box.top).toBeGreaterThanOrEqual(0);
    expect(box.bottom).toBeLessThanOrEqual(768);
  }

  // Ș is a letter of its own, and repeated letters (A, N, E) go in order.
  await spellWord(page);
  await expect(page.getByTestId('finish-card')).toHaveAttribute('data-word', 'ȘTEFAN-ANDREI', {
    timeout: 10_000,
  });
});

test('the finish card shows the portrait photo when one is set', async ({ page }) => {
  await openApp(page, GAME, ana(1));
  await expect(game(page)).toBeVisible();
  await addPortrait(page);
  await page.reload();
  await spellWord(page);
  await expect(page.getByTestId('finish-card')).toBeVisible({ timeout: 10_000 });
  const portrait = page.getByTestId('portrait');
  await expect(portrait).toBeVisible();
  expect(await portrait.getAttribute('src')).toMatch(/^blob:/);
});

test('with no name set, a gear-and-pencil hint shows and MAMA, TATA and ANA play', async ({
  page,
}) => {
  await openApp(page, GAME, { 'progress:letters-of-my-name': { level: 1, recent: [] } });
  await expect(page.getByTestId('no-name-hint')).toBeVisible();
  expect(['MAMA', 'TATA', 'ANA']).toContain(await game(page).getAttribute('data-word'));
  await holdHome(page);
  await expect(page).toHaveURL(/#\/$/);
});

test('higher levels add extra stones, and level 5 hides the word after a peek', async ({
  page,
}) => {
  await openApp(page, GAME, ana(5));
  await expect(game(page)).toHaveAttribute('data-level', '5');
  await expect(stones(page)).toHaveCount(6);
  const outline = page.locator('[data-testid="slot"] .lm-outline').first();
  await expect(outline).toHaveAttribute('data-outline', 'clear');
  await expect(outline).toHaveAttribute('data-outline', 'none', { timeout: 6_000 });
});
