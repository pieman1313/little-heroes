import { expect, test } from '@playwright/test';
import { GAME_IDS, holdHome, openApp } from '../e2e/helpers';

test('first launch opens the parent area at Child once, with a skip button', async ({ page }) => {
  await page.goto('./');
  await expect(page).toHaveURL(/#\/parent\/child$/);
  await expect(page.getByRole('heading', { name: 'Welcome to Little Heroes' })).toBeVisible();
  await page.getByRole('button', { name: 'Skip for now' }).click();
  await expect(page).toHaveURL(/#\/$/);
  await expect(page.locator('.home__tile')).toHaveCount(GAME_IDS.length);

  // The next launch goes straight to the home screen.
  await page.goto('about:blank');
  await page.goto('./');
  await expect(page.locator('.home__tile')).toHaveCount(GAME_IDS.length);
  await expect(page).not.toHaveURL(/parent/);
});

test('the home screen shows one wordless tile per game, in rows of three', async ({ page }) => {
  await openApp(page);
  const tiles = page.locator('.home__tile');
  await expect(tiles).toHaveCount(GAME_IDS.length);
  expect(await tiles.evaluateAll((all) => all.map((t) => t.getAttribute('data-game')))).toEqual(
    GAME_IDS,
  );

  // Rows of three, each row centered: 3 + 2 for five games, 3 + 3 for six.
  const boxes = await tiles.evaluateAll((all) =>
    all.map((t) => {
      const r = t.getBoundingClientRect();
      return { x: r.x, y: r.y, w: r.width, h: r.height };
    }),
  );
  const rows: (typeof boxes)[] = [];
  for (const box of boxes) {
    const row = rows.find((r) => Math.abs((r[0]?.y ?? NaN) - box.y) < 2);
    if (row) row.push(box);
    else rows.push([box]);
  }
  expect(rows.map((row) => row.length)).toEqual(
    Array.from({ length: Math.ceil(boxes.length / 3) }, (_, i) =>
      Math.min(3, boxes.length - i * 3),
    ),
  );
  const center = (row: typeof boxes) =>
    ((row[0]?.x ?? 0) + (row.at(-1)?.x ?? 0) + (row.at(-1)?.w ?? 0)) / 2;
  for (const row of rows) expect(Math.abs(center(row) - center(rows[0] ?? []))).toBeLessThan(2);
  for (const box of boxes) expect(Math.min(box.w, box.h)).toBeGreaterThanOrEqual(88);

  // Nothing to read on his screen.
  await expect(page.locator('.lh-stage')).toHaveText('');
});

for (const id of GAME_IDS) {
  test(`the ${id} tile opens its game, and holding the house goes home`, async ({ page }) => {
    await openApp(page);
    await page.locator(`[data-game="${id}"]`).tap();
    await expect(page).toHaveURL(new RegExp(`#/play/${id}$`));
    // Every game screen has the house, whether the game is built or still a placeholder.
    await expect(page.getByRole('button', { name: 'Home', exact: true })).toBeVisible();
    await expect(page.getByTestId('game-unavailable')).toHaveCount(0);

    // A quick tap on the house does nothing: it needs a 1-second hold.
    await page.getByRole('button', { name: 'Home', exact: true }).tap();
    await page.waitForTimeout(400);
    await expect(page).toHaveURL(new RegExp(`#/play/${id}$`));

    await holdHome(page);
    await expect(page).toHaveURL(/#\/$/);
    await expect(page.locator('.home__tile')).toHaveCount(GAME_IDS.length);
  });
}

test('an unknown game goes back home', async ({ page }) => {
  await openApp(page, '#/play/not-a-game');
  await expect(page).toHaveURL(/#\/$/);
  await expect(page.locator('.home__tile')).toHaveCount(GAME_IDS.length);
});

test('used-up play time shows a sleeping hero instead of the tiles', async ({ page }) => {
  const now = new Date();
  const day = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  await openApp(page, '#/', {
    settings: { volume: 0.8, musicVolume: 0.6, dailyMinutes: 10 },
    playtime: { day, usedMs: 11 * 60_000, bonusMinutes: 0 },
  });
  await expect(page.getByTestId('rest')).toBeVisible();
  await expect(page.locator('.home__tile')).toHaveCount(0);
  // The gear is still there for a grown-up.
  await expect(page.getByRole('button', { name: /hold for 2 seconds/ })).toBeVisible();
});
