import { expect, test } from '@playwright/test';
import { holdHome, openApp } from '../e2e/helpers';

const GAMES = [
  'memory-pairs',
  'number-race',
  'drive-the-road',
  'letters-of-my-name',
  'freeze-dance',
];

test('first launch opens the parent area at Child once, with a skip button', async ({ page }) => {
  await page.goto('./');
  await expect(page).toHaveURL(/#\/parent\/child$/);
  await expect(page.getByRole('heading', { name: 'Welcome to Little Heroes' })).toBeVisible();
  await page.getByRole('button', { name: 'Skip for now' }).click();
  await expect(page).toHaveURL(/#\/$/);
  await expect(page.locator('.home__tile')).toHaveCount(5);

  // The next launch goes straight to the home screen.
  await page.goto('about:blank');
  await page.goto('./');
  await expect(page.locator('.home__tile')).toHaveCount(5);
  await expect(page).not.toHaveURL(/parent/);
});

test('the home screen shows five wordless tiles, 3 + 2, in game order', async ({ page }) => {
  await openApp(page);
  const tiles = page.locator('.home__tile');
  await expect(tiles).toHaveCount(5);
  expect(await tiles.evaluateAll((all) => all.map((t) => t.getAttribute('data-game')))).toEqual(
    GAMES,
  );

  // Three tiles on the first row and two, centered, on the second.
  const boxes = await tiles.evaluateAll((all) =>
    all.map((t) => {
      const r = t.getBoundingClientRect();
      return { x: r.x, y: r.y, w: r.width, h: r.height };
    }),
  );
  const [a, b, c, d, e] = boxes.map((box) => ({ ...box, cx: box.x + box.w / 2 }));
  expect(a && b && c && d && e).toBeTruthy();
  if (!a || !b || !c || !d || !e) return;
  expect(Math.abs(a.y - b.y) + Math.abs(b.y - c.y)).toBeLessThan(2);
  expect(d.y).toBeGreaterThan(a.y + a.h - 1);
  expect(Math.abs(d.y - e.y)).toBeLessThan(2);
  expect(Math.abs((d.cx + e.cx) / 2 - b.cx)).toBeLessThan(2);
  for (const box of boxes) expect(Math.min(box.w, box.h)).toBeGreaterThanOrEqual(88);

  // Nothing to read on his screen.
  await expect(page.locator('.lh-stage')).toHaveText('');
});

for (const id of GAMES) {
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
    await expect(page.locator('.home__tile')).toHaveCount(5);
  });
}

test('an unknown game goes back home', async ({ page }) => {
  await openApp(page, '#/play/not-a-game');
  await expect(page).toHaveURL(/#\/$/);
  await expect(page.locator('.home__tile')).toHaveCount(5);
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
