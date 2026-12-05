import { readFile, writeFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';
import { GAME_IDS, holdHome, openApp } from '../e2e/helpers';

// This test has its own server and build (see playwright.config.ts): it "deploys" a new
// version by changing that build's service worker, which must not disturb the other tests.
const SW_FILE = new URL('../dist-e2e-update/sw.js', import.meta.url);
const port = Number(process.env.E2E_PORT ?? 4173) + 1;
test.use({ baseURL: `http://localhost:${port}/little-heroes/` });

/** The same service worker with one precache revision changed: to the browser, a new version. */
function newVersionOf(sw: string): string {
  const at = sw.indexOf('revision:"') + 'revision:"'.length;
  if (at < 'revision:"'.length) throw new Error('No precache revision in sw.js');
  return sw.slice(0, at) + (sw[at] === 'a' ? 'b' : 'a') + sw.slice(at + 1);
}

const marked = (page: Page) =>
  page
    .evaluate(() => (window as unknown as { marker?: boolean }).marker === true)
    .catch(() => true); // the page is reloading: not reloaded yet

test('an update deployed while a game is open waits for the home screen', async ({
  page,
  browserName,
}) => {
  // Playwright's WebKit never activates a service worker on this second server.
  test.skip(browserName !== 'chromium', 'Service worker updates are checked in Chromium');
  const original = await readFile(SW_FILE, 'utf8');
  try {
    await openApp(page);
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.waitForFunction(() => navigator.serviceWorker.controller !== null);

    await page.locator('[data-game="memory-pairs"]').tap();
    await expect(page.getByRole('button', { name: 'Home', exact: true })).toBeVisible();
    await page.evaluate(() => {
      (window as unknown as { marker: boolean }).marker = true;
    });

    await writeFile(SW_FILE, newVersionOf(original));
    await page.evaluate(async () => {
      await (await navigator.serviceWorker.getRegistration())?.update();
    });
    await page.waitForFunction(
      async () => !!(await navigator.serviceWorker.getRegistration())?.waiting,
      undefined,
      { polling: 200 },
    );

    // The new version waits: the game is never reloaded.
    await page.waitForTimeout(3000);
    expect(await marked(page)).toBe(true);
    await expect(page).toHaveURL(/#\/play\/memory-pairs$/);

    // Back on the home screen, it takes over.
    await holdHome(page);
    await expect.poll(() => marked(page), { timeout: 15_000 }).toBe(false);
    await expect(page).toHaveURL(/#\/$/);
    await expect(page.locator('.home__tile')).toHaveCount(GAME_IDS.length);
    expect(
      await page.evaluate(async () => !!(await navigator.serviceWorker.getRegistration())?.waiting),
    ).toBe(false);
  } finally {
    await writeFile(SW_FILE, original);
  }
});
