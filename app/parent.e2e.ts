import { expect, test, type Page } from '@playwright/test';
import { GAME_IDS, hold, makePhoto, openApp, openParentArea, readStorage } from '../e2e/helpers';

const gear = (page: Page) => page.getByRole('button', { name: /hold for 2 seconds/ });

test.describe('the parent gate', () => {
  test('a quick press on the gear does nothing', async ({ page }) => {
    await openApp(page);
    await gear(page).tap();
    await hold(page, gear(page), 900);
    await page.waitForTimeout(300);
    await expect(page.getByTestId('gate-question')).toHaveCount(0);
  });

  test('holding the gear for 2 seconds asks a sum of two numbers from 5 to 9', async ({ page }) => {
    await openApp(page);
    await hold(page, gear(page), 2400);
    const question = page.getByTestId('gate-question');
    await expect(question).toBeVisible();
    for (const name of ['data-a', 'data-b']) {
      const n = Number(await question.getAttribute(name));
      expect(n).toBeGreaterThanOrEqual(5);
      expect(n).toBeLessThanOrEqual(9);
    }
  });

  test('a wrong answer closes the gate', async ({ page }) => {
    await openApp(page);
    await hold(page, gear(page), 2400);
    const question = page.getByTestId('gate-question');
    const a = Number(await question.getAttribute('data-a'));
    const b = Number(await question.getAttribute('data-b'));
    for (const digit of String(a + b === 18 ? 17 : a + b + 1)) {
      await page.getByRole('button', { name: digit, exact: true }).click();
    }
    await expect(question).toHaveCount(0);
    await expect(page).toHaveURL(/#\/$/);
    await expect(page.locator('.home__tile')).toHaveCount(GAME_IDS.length);
  });

  test('the right answer opens the parent area', async ({ page }) => {
    await openApp(page);
    await openParentArea(page);
    await expect(page.getByRole('heading', { name: 'Child' })).toBeVisible();
    await page.getByRole('button', { name: 'Back to games' }).click();
    await expect(page.locator('.home__tile')).toHaveCount(GAME_IDS.length);
  });

  test('the parent area stays locked without the gate', async ({ page }) => {
    await openApp(page, '#/parent/sound');
    await expect(page).toHaveURL(/#\/$/);
    await expect(page.locator('.home__tile')).toHaveCount(GAME_IDS.length);
  });
});

test('name and words survive closing and reopening the app', async ({ page, context }) => {
  await openApp(page);
  await openParentArea(page);
  await page.getByRole('textbox', { name: 'Name' }).fill('ştefan-ana');
  await expect(page.getByTestId('name-preview')).toHaveText('ȘTEFAN-ANA');
  const word = page.getByRole('textbox', { name: 'New word' });
  for (const w of ['mama', 'ţaţa', 'Mama']) {
    await word.fill(w);
    await page.getByRole('button', { name: 'Add', exact: true }).click();
  }
  await expect(page.locator('.chip')).toHaveText(['MAMA×', 'ȚAȚA×']);
  await page.getByRole('button', { name: 'Remove ȚAȚA' }).click();
  await word.fill('tata');
  await page.getByRole('button', { name: 'Add', exact: true }).click();
  await expect(page.locator('.chip')).toHaveText(['MAMA×', 'TATA×']);
  // Saved on the tablet before the app is closed.
  await expect
    .poll(() => readStorage(page, 'profile'))
    .toEqual({ childName: 'ştefan-ana', words: ['MAMA', 'TATA'] });

  await page.close();
  const reopened = await context.newPage();
  await reopened.goto('./');
  await openParentArea(reopened);
  await expect(reopened.getByRole('textbox', { name: 'Name' })).toHaveValue('ştefan-ana');
  await expect(reopened.getByTestId('name-preview')).toHaveText('ȘTEFAN-ANA');
  await expect(reopened.locator('.chip')).toHaveText(['MAMA×', 'TATA×']);
});

test('pictures, picture slots, levels and volume survive reopening', async ({ page, context }) => {
  await openApp(page);
  await openParentArea(page);

  // My Pictures: add a photo, position it, save it square at 800 px.
  await page.getByRole('link', { name: 'My Pictures', exact: true }).click();
  await page.getByTestId('picture-input').setInputFiles({
    name: 'toy.jpg',
    mimeType: 'image/jpeg',
    buffer: await makePhoto(page, 1600, 1000),
  });
  const crop = page.getByTestId('crop-view');
  await expect(crop.locator('img')).toBeVisible();
  const box = await crop.boundingBox();
  if (!box) throw new Error('No crop view');
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 80, box.y + box.height / 2, { steps: 5 });
  await page.mouse.up();
  await page.getByRole('button', { name: 'Use this photo' }).click();
  const thumbnail = page.getByRole('img', { name: 'Picture 1' });
  await expect(thumbnail).toBeVisible();
  expect(
    await thumbnail.evaluate(async (img: HTMLImageElement) => {
      await img.decode();
      return [img.naturalWidth, img.naturalHeight];
    }),
  ).toEqual([800, 800]);

  // Games: set a level and put the photo in a picture slot.
  await page.getByRole('link', { name: 'Games', exact: true }).click();
  await page.getByRole('link', { name: 'Settings for Memory Pairs' }).click();
  await page.getByRole('button', { name: /6 pairs/ }).click();
  await expect(page.getByRole('button', { name: /6 pairs/ })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await page.getByRole('button', { name: 'Picture 1' }).click();
  await expect(page.getByRole('list', { name: 'Chosen' }).locator('img')).toHaveCount(1);

  // Sound: turn the volume down.
  await page.getByRole('link', { name: 'Sound', exact: true }).click();
  await page.getByRole('slider', { name: /^Volume/ }).fill('40');
  await expect(page.getByText('40%')).toBeVisible();
  await expect.poll(() => readStorage(page, 'settings')).toMatchObject({ volume: 0.4 });

  await page.close();
  const reopened = await context.newPage();
  await reopened.goto('./');
  await openParentArea(reopened);
  await reopened.getByRole('link', { name: 'My Pictures', exact: true }).click();
  await expect(reopened.getByRole('img', { name: 'Picture 1' })).toBeVisible();
  await reopened.getByRole('link', { name: 'Games', exact: true }).click();
  await expect(reopened.getByRole('link', { name: 'Settings for Memory Pairs' })).toContainText(
    'Level 3 of 5',
  );
  await reopened.getByRole('link', { name: 'Settings for Memory Pairs' }).click();
  await expect(reopened.getByRole('button', { name: /6 pairs/ })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(reopened.getByRole('list', { name: 'Chosen' }).locator('img')).toHaveCount(1);
  await reopened.getByRole('link', { name: 'Sound', exact: true }).click();
  await expect(reopened.getByRole('slider', { name: /^Volume/ })).toHaveValue('40');
  expect(await readStorage(reopened, 'progress:memory-pairs')).toEqual({ level: 3, recent: [] });

  // Deleting the photo takes it out of the slot too.
  await reopened.getByRole('link', { name: 'My Pictures', exact: true }).click();
  await reopened.getByRole('button', { name: 'Delete picture 1' }).click();
  await reopened.getByRole('button', { name: 'Tap again to delete' }).click();
  await expect(reopened.getByText('No pictures yet.')).toBeVisible();
  expect(await readStorage(reopened, 'slots:memory-pairs:cards')).toEqual([]);
});

test('play time can be limited and topped up', async ({ page }) => {
  await openApp(page);
  await openParentArea(page);
  await page.getByRole('link', { name: 'Play time', exact: true }).click();
  await page.getByRole('checkbox', { name: 'Limit play time each day' }).check();
  await expect(page.getByText('30 min', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Less' }).click();
  await expect(page.getByText('25 min', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Add 10 minutes today' }).click();
  await expect(page.getByText('Used today: 0 of 35 min')).toBeVisible();
  expect(await readStorage(page, 'settings')).toMatchObject({ dailyMinutes: 25 });
});

test('About shows the version and install instructions', async ({ page }) => {
  await openApp(page);
  await openParentArea(page);
  await page.getByRole('link', { name: 'About', exact: true }).click();
  await expect(page.getByTestId('app-version')).toHaveText(/^[0-9a-f]{7}$|^dev$/);
  await expect(page.getByText(/Add to Home Screen/)).toBeVisible();
});

test('each game page explains how to play it', async ({ page }) => {
  await openApp(page);
  await openParentArea(page);
  await page.getByRole('link', { name: 'Games', exact: true }).click();
  await page.getByRole('link', { name: 'Settings for Freeze Dance' }).click();
  await expect(page.getByRole('heading', { name: 'How to play' })).toBeVisible();
  await expect(
    page.getByRole('list', { name: 'How to play' }).getByRole('listitem'),
  ).not.toHaveCount(0);
  await expect(page.getByText(/hold the house in the top-left corner/i).first()).toBeVisible();
});

test('a game page shows what moves its level and how the last rounds went', async ({ page }) => {
  await openApp(page, '#/', {
    'progress:memory-pairs': { level: 2, recent: ['great', 'great'], note: 'Found every pair.' },
  });
  await openParentArea(page);
  await page.getByRole('link', { name: 'Games', exact: true }).click();
  await page.getByRole('link', { name: 'Settings for Memory Pairs' }).click();
  const progress = page.getByTestId('level-progress');
  await expect(progress).toContainText('moves up by itself after 3 great rounds in a row');
  await expect(progress.getByRole('listitem')).toHaveText(['great', 'great']);
  await expect(progress).toContainText('One more great round moves it up a level.');
  await expect(progress).toContainText('Last round: Found every pair.');

  // A game whose level only the parent sets says so instead.
  await page.getByRole('link', { name: '‹ All games' }).click();
  await page.getByRole('link', { name: 'Settings for Number Race' }).click();
  await expect(page.getByText('only changes when you choose one here')).toBeVisible();
  await expect(page.getByTestId('level-progress')).toHaveCount(0);
});

test('game pages show the shared settings they use, and shared pages say who uses them', async ({
  page,
}) => {
  await openApp(page, '#/', { profile: { childName: 'ana', words: ['MAMA'] } });
  await openParentArea(page);
  await page.getByRole('link', { name: 'Games', exact: true }).click();
  await page.getByRole('link', { name: 'Settings for Letters of My Name' }).click();
  const shared = page.getByRole('region', { name: 'Shared settings this game uses' });
  await expect(shared).toContainText('NameANA');
  await expect(shared).toContainText('Extra wordsMAMA');
  await expect(shared).toContainText('Volume80%');
  await expect(shared).toContainText('Play timeNo daily limit.');
  await shared.getByRole('link', { name: 'Change on Child' }).first().click();
  await expect(page).toHaveURL(/#\/parent\/child$/);
  await expect(
    page.getByRole('list').filter({ hasText: 'Letters of My Name' }).getByRole('link'),
  ).toContainText(['Letters of My Name']);

  await page.getByRole('link', { name: 'Sound', exact: true }).click();
  await expect(page.getByText('Volume applies to every game’s sounds.')).toBeVisible();
  await page.getByRole('link', { name: 'My Pictures', exact: true }).click();
  await expect(page.getByText('Card pictures (up to 10)')).toBeVisible();
});
