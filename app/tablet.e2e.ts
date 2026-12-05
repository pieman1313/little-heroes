import { expect, test } from '@playwright/test';
import { GAME_IDS, holdHome, openApp, openParentArea } from '../e2e/helpers';

test('child screens block zoom, selection, callouts and context menus', async ({ page }) => {
  await openApp(page);
  await expect(page.locator('meta[name="viewport"]')).toHaveAttribute(
    'content',
    /user-scalable=no.*viewport-fit=cover/,
  );

  const screens = [
    { path: '#/', ready: page.locator('.home__tile').first() },
    {
      path: '#/play/memory-pairs',
      ready: page.getByRole('button', { name: 'Home', exact: true }),
    },
  ];
  for (const { path, ready } of screens) {
    await page.goto(`./${path}`);
    // Wait for the screen itself, not the loading star it replaces.
    await expect(ready).toBeVisible();
    const stage = page.locator('.lh-stage');
    await expect(stage).toHaveCount(1);
    const style = await stage.evaluate((element) => {
      const s = getComputedStyle(element);
      return {
        touchAction: s.touchAction,
        userSelect: s.userSelect || s.getPropertyValue('-webkit-user-select'),
        overscroll: s.overscrollBehaviorY,
        // Only iOS and iPadOS know -webkit-touch-callout.
        callout: CSS.supports('-webkit-touch-callout', 'none')
          ? s.getPropertyValue('-webkit-touch-callout')
          : 'none',
      };
    });
    expect(style.touchAction).toBe('none');
    expect(style.userSelect).toBe('none');
    expect(style.overscroll).toBe('none');
    expect(style.callout).toBe('none');

    const blocked = await page.evaluate(() =>
      ['contextmenu', 'gesturestart', 'selectstart', 'dblclick'].map((type) => {
        const event = new Event(type, { bubbles: true, cancelable: true });
        document.querySelector('.lh-stage__frame')?.dispatchEvent(event);
        return event.defaultPrevented;
      }),
    );
    expect(blocked).toEqual([true, true, true, true]);
  }

  // No overscroll bounce or pull-to-refresh on the page itself.
  expect(
    await page.evaluate(() => getComputedStyle(document.documentElement).overscrollBehaviorY),
  ).toBe('none');
});

test('the parent area can scroll, select and type', async ({ page }) => {
  await openApp(page);
  await openParentArea(page);
  const style = await page
    .locator('.parent')
    .evaluate((element) => getComputedStyle(element).touchAction);
  expect(style).toBe('manipulation');
  const allowed = await page.evaluate(() => {
    const event = new Event('selectstart', { bubbles: true, cancelable: true });
    document.querySelector('input')?.dispatchEvent(event);
    return !event.defaultPrevented;
  });
  expect(allowed).toBe(true);
});

test('in portrait, a turn-the-tablet picture covers the screen', async ({ page }) => {
  await openApp(page, '#/play/drive-the-road');
  const overlay = page.locator('.lh-portrait');
  await expect(overlay).toBeHidden();
  await page.setViewportSize({ width: 820, height: 1180 });
  await expect(overlay).toBeVisible();
  await page.setViewportSize({ width: 1180, height: 820 });
  await expect(overlay).toBeHidden();
  await holdHome(page);
  await expect(page).toHaveURL(/#\/$/);
});

test('works at the smallest and largest iPad sizes', async ({ page }) => {
  await openApp(page);
  for (const size of [
    { width: 1024, height: 768 },
    { width: 1366, height: 1024 },
  ]) {
    await page.setViewportSize(size);
    await page.reload();
    const tiles = page.locator('.home__tile');
    await expect(tiles).toHaveCount(GAME_IDS.length);
    const boxes = await tiles.evaluateAll((all) =>
      all.map((t) => {
        const r = t.getBoundingClientRect();
        return { left: r.left, top: r.top, right: r.right, bottom: r.bottom };
      }),
    );
    for (const box of boxes) {
      expect(box.left).toBeGreaterThanOrEqual(0);
      expect(box.right).toBeLessThanOrEqual(size.width);
      expect(box.bottom).toBeLessThanOrEqual(size.height);
      // Clear of the gear in the top-right corner.
      expect(box.top).toBeGreaterThanOrEqual(80);
    }
  }
});

test('a quick tap on the house wiggles it: it wants a hold', async ({ page }) => {
  await openApp(page, '#/play/freeze-dance');
  const house = page.getByRole('button', { name: 'Home', exact: true });
  await expect(house).toBeVisible();
  await house.tap();
  await expect(house).toHaveAttribute('data-nudge', 'true');
  await expect(house).toHaveAttribute('data-nudge', 'false');
  await expect(page).toHaveURL(/#\/play\/freeze-dance$/);
});
