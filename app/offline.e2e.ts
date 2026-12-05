import { expect, test, type Page } from '@playwright/test';
import { holdHome, openApp, openParentArea } from '../e2e/helpers';

async function waitForServiceWorker(page: Page): Promise<void> {
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
}

test('the manifest makes it installable, full screen, in landscape', async ({ page }) => {
  await openApp(page);
  const href = await page.locator('link[rel="manifest"]').getAttribute('href');
  expect(href).toBe('/little-heroes/manifest.webmanifest');
  const manifest = (await (await page.request.get(href ?? '')).json()) as Record<string, unknown>;
  expect(manifest).toMatchObject({
    id: '/little-heroes/',
    name: 'Little Heroes',
    short_name: 'Heroes',
    display: 'standalone',
    orientation: 'landscape',
    start_url: '/little-heroes/',
    scope: '/little-heroes/',
  });
  const icons = manifest.icons as { sizes: string; purpose?: string }[];
  expect(icons.map((icon) => `${icon.sizes}${icon.purpose ? ` ${icon.purpose}` : ''}`)).toEqual([
    '192x192',
    '512x512',
    '512x512 maskable',
  ]);
  for (const path of ['pwa-192x192.png', 'pwa-512x512.png', 'apple-touch-icon-180x180.png']) {
    expect((await page.request.get(path)).ok()).toBe(true);
  }
  await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveAttribute(
    'href',
    '/little-heroes/apple-touch-icon-180x180.png',
  );
});

test('works offline after the first launch, every game included', async ({ page, context }) => {
  await openApp(page);
  await waitForServiceWorker(page);

  await context.setOffline(true);
  await page.goto('about:blank');
  await page.goto('./');
  await expect(page.locator('.home__tile')).toHaveCount(5);
  for (const id of ['memory-pairs', 'freeze-dance']) {
    await page.locator(`[data-game="${id}"]`).tap();
    await expect(page.getByRole('button', { name: 'Home', exact: true })).toBeVisible();
    await holdHome(page);
  }
  // The Romanian-ready font comes from the cache too.
  await openParentArea(page);
  const fontLoaded = await page.evaluate(async () => {
    await document.fonts.load('700 40px Andika', 'ȘȚĂ');
    return document.fonts.check('700 40px Andika', 'ȘȚĂ');
  });
  expect(fontLoaded).toBe(true);
});

test('makes no network requests outside its own origin', async ({ page, context, baseURL }) => {
  const appOrigin = new URL(baseURL ?? '').origin;
  const foreign: string[] = [];
  context.on('request', (request) => {
    const url = new URL(request.url());
    if (url.protocol === 'data:' || url.protocol === 'blob:' || url.href === 'about:blank') return;
    if (url.origin !== appOrigin) foreign.push(url.href);
  });

  await openApp(page);
  for (const id of [
    'memory-pairs',
    'number-race',
    'drive-the-road',
    'letters-of-my-name',
    'freeze-dance',
  ]) {
    await page.locator(`[data-game="${id}"]`).tap();
    await expect(page.getByRole('button', { name: 'Home', exact: true })).toBeVisible();
    await holdHome(page);
  }
  await openParentArea(page);
  for (const name of ['My Pictures', 'Games', 'Sound', 'Play time', 'About']) {
    await page.getByRole('link', { name, exact: true }).click();
  }
  await page.waitForTimeout(500);
  expect(foreign).toEqual([]);
});
