import { expect, test, type Page } from '@playwright/test';
import { holdHome, openApp, readStorage } from '../../e2e/helpers';

const GAME = '#/play/english-words?seed=1&fast=1';

const stage = (page: Page) => page.getByTestId('ew-stage');
const game = (page: Page) => page.getByTestId('ew-game');

interface StoredSettings {
  words: Record<string, { box: number; lastRound: number }>;
  rounds: number;
  hintShown: boolean;
}

/** Waits for call `index` to be ready for a tap, going through its meet if it has one. */
async function reachChoosing(page: Page, index: number): Promise<void> {
  await expect(stage(page)).toHaveAttribute('data-call', String(index));
  await expect(stage(page)).toHaveAttribute('data-phase', /^(meet|choosing)$/);
  if ((await stage(page).getAttribute('data-phase')) === 'meet') {
    // A tap on the new word goes on once she has said it.
    await expect(stage(page)).toHaveAttribute('data-ready', 'true');
    await page.getByTestId('ew-meet').tap();
  }
  await expect(stage(page)).toHaveAttribute('data-phase', 'choosing');
}

test('plays a level 1 round through to AllDone, finding each picture by its word', async ({
  page,
}) => {
  await openApp(page, GAME);

  // The first screen: the hero, a big play button and the Word Book.
  await page.getByRole('button', { name: 'Play' }).tap();
  await expect(stage(page)).toHaveAttribute('data-level', '1');

  for (let i = 0; i < 10; i++) {
    await reachChoosing(page, i);
    const target = await stage(page).getAttribute('data-target');
    expect(target).toBeTruthy();
    // Level 1: two pictures.
    await expect(page.locator('.ew-card')).toHaveCount(2);

    if (i === 4) {
      // A wrong pick wiggles and she asks again; nothing glows after just one miss.
      await page.locator(`.ew-card:not([data-word="${target}"])`).tap();
      await expect(stage(page)).toHaveAttribute('data-phase', 'choosing');
      await expect(stage(page)).toHaveAttribute('data-found', '4');
      await expect(page.getByTestId('glow')).toHaveCount(0);
    }

    await page.locator(`.ew-card[data-word="${target}"]`).tap();
    // The picture flies into the next sticker space.
    await expect(stage(page)).toHaveAttribute('data-found', String(i + 1));
  }

  // The recap shows the four words found, then she says bye-bye and AllDone appears.
  await expect(page.locator('.ew-recap')).toHaveCount(4);
  await expect(page.getByTestId('all-done')).toBeVisible();
  await expect(game(page)).toHaveAttribute('data-said', 'bye-bye');

  // One wrong tap and no help is still a great round, with a note for the grown-up.
  await expect
    .poll(() => readStorage(page, 'progress:english-words'))
    .toEqual({
      level: 1,
      recent: ['great'],
      note: expect.stringMatching(
        /^9 of 10 found on the first try; new words: cat, dog, fish, duck; tricky: \w+\.$/,
      ),
    });
  // The words met are remembered, so closing the app loses nothing.
  const settings = await readStorage<StoredSettings>(page, 'game:english-words:settings');
  expect(Object.keys(settings?.words ?? {}).sort()).toEqual(['cat', 'dog', 'duck', 'fish']);
  expect(settings?.rounds).toBe(1);
  expect(settings?.hintShown).toBe(true);

  // Nothing to read on his screen.
  await expect(page.locator('.lh-stage')).toHaveText('');

  // Play again starts the next round.
  await page.getByRole('button', { name: 'Play again' }).click();
  await expect(page.getByTestId('all-done')).toHaveCount(0);
  await expect(stage(page)).toHaveAttribute('data-call', '0');
  await expect(stage(page)).toHaveAttribute('data-phase', /^(meet|asking|choosing)$/);
  await expect
    .poll(
      async () => (await readStorage<StoredSettings>(page, 'game:english-words:settings'))?.rounds,
    )
    .toBe(2);

  await holdHome(page);
  await expect(page).toHaveURL(/#\/$/);
});

test('opens the Word Book, where tapping a sticker makes the hero say the word', async ({
  page,
}) => {
  await openApp(page, GAME, {
    'game:english-words:settings': {
      words: {
        cat: { box: 4, lastRound: 6 },
        dog: { box: 2, lastRound: 6 },
        red: { box: 1, lastRound: 6 },
      },
      rounds: 6,
      hintShown: true,
      groupsOff: [],
    },
  });

  await page.getByRole('button', { name: 'Word Book' }).tap();
  const book = page.getByTestId('ew-book');
  await expect(book).toHaveAttribute('data-page', 'pets');

  // Stickers for words met, a gold star for a word known, soft outlines for the rest.
  const space = (id: string) => page.locator(`.ew-space[data-word="${id}"]`);
  await expect(space('cat')).toHaveAttribute('data-known', 'true');
  await expect(space('cat').locator('.ew-space__star')).toHaveCount(1);
  await expect(space('dog')).toHaveAttribute('data-met', 'true');
  await expect(space('dog').locator('.ew-space__star')).toHaveCount(0);
  await expect(space('pig')).toHaveAttribute('data-met', 'false');
  await expect(space('pig').locator('.ew-space__outline')).toHaveCount(1);
  await expect(page.locator('.ew-space')).toHaveCount(8);

  // Tapping a sticker: the hero says the word.
  await space('dog').tap();
  await expect(game(page)).toHaveAttribute('data-said', 'calm-dog');
  await space('cat').tap();
  await expect(game(page)).toHaveAttribute('data-said', 'calm-cat');
  // A word not met yet says nothing.
  await space('pig').tap();
  await page.waitForTimeout(150);
  await expect(game(page)).toHaveAttribute('data-said', 'calm-cat');

  // Big arrows turn the pages; there's no family page without family photos.
  await page.getByRole('button', { name: 'Next page' }).tap();
  await expect(book).toHaveAttribute('data-page', 'colors');
  await expect(space('red')).toHaveAttribute('data-met', 'true');
  await space('red').tap();
  await expect(game(page)).toHaveAttribute('data-said', 'calm-red');
  await page.getByRole('button', { name: 'Previous page' }).tap();
  await expect(book).toHaveAttribute('data-page', 'pets');

  // Back to the first screen.
  await page.getByRole('button', { name: 'Back' }).tap();
  await expect(page.getByRole('button', { name: 'Play' })).toBeVisible();
  await expect(page.locator('.lh-stage')).toHaveText('');
  await holdHome(page);
  await expect(page).toHaveURL(/#\/$/);
});
