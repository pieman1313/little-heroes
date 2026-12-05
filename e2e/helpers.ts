import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { expect, type Locator, type Page } from '@playwright/test';

/**
 * Shared helpers for end-to-end tests, for the app and for every game. Each test starts in a
 * fresh browser context, so its storage is empty: a first launch.
 *
 * ```ts
 * await openApp(page, '#/play/memory-pairs?seed=4', { profile: { childName: 'ana', words: [] } });
 * await holdHome(page);
 * ```
 */

const gamesDir = new URL('../games/', import.meta.url);

/**
 * Every game folder with an `index.ts`, in home-screen order (each `index.ts`'s `order`), so
 * the app's tests keep passing as games are added.
 */
export const GAME_IDS: readonly string[] = readdirSync(gamesDir)
  .filter((id) => existsSync(new URL(`${id}/index.ts`, gamesDir)))
  .map((id) => {
    const source = readFileSync(new URL(`${id}/index.ts`, gamesDir), 'utf8');
    return { id, order: Number(/\border:\s*(\d+)/.exec(source)?.[1] ?? Infinity) };
  })
  .sort((a, b) => a.order - b.order || a.id.localeCompare(b.id))
  .map((game) => game.id);

/** Writes values straight into the app's IndexedDB store (database `little-heroes`, store `kv`). */
export async function seedStorage(page: Page, entries: Record<string, unknown>): Promise<void> {
  await page.evaluate(async (data) => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('little-heroes');
      request.onupgradeneeded = () => request.result.createObjectStore('kv');
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error ?? new Error('IndexedDB failed'));
    });
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction('kv', 'readwrite');
      for (const [key, value] of Object.entries(data)) tx.objectStore('kv').put(value, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('IndexedDB write failed'));
    });
    db.close();
  }, entries);
}

/** Reads one value from the app's IndexedDB store. */
export async function readStorage<T>(page: Page, key: string): Promise<T | undefined> {
  return page.evaluate(async (name) => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('little-heroes');
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error ?? new Error('IndexedDB failed'));
    });
    const value = await new Promise<unknown>((resolve, reject) => {
      const request = db.transaction('kv').objectStore('kv').get(name);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error ?? new Error('IndexedDB read failed'));
    });
    db.close();
    return value as T | undefined;
  }, key);
}

/**
 * Opens the app as a returning visitor (the first-launch welcome already seen) at `path`,
 * for example `'#/'` or `'#/play/number-race?seed=1'`, with optional stored values.
 */
export async function openApp(
  page: Page,
  path = '#/',
  storage: Record<string, unknown> = {},
): Promise<void> {
  await page.goto('./');
  await expect(page.getByRole('heading', { name: 'Welcome to Little Heroes' })).toBeVisible();
  // Let the service worker finish installing first: WebKit can leave an install stuck for good
  // when the page that started it navigates away mid-way, and the bigger the precache, the
  // likelier that is.
  await page.evaluate(async () => {
    await navigator.serviceWorker?.ready;
  });
  await seedStorage(page, { app: { welcomed: true }, ...storage });
  await page.goto('about:blank');
  await page.goto(`./${path}`);
}

/** Presses and holds an element with one finger (a mouse pointer) for `ms`. */
export async function hold(page: Page, target: Locator, ms: number): Promise<void> {
  const box = await target.boundingBox();
  if (!box) throw new Error('Nothing to hold');
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(ms);
  await page.mouse.up();
}

/** Holds the kit's house button long enough to leave a game. */
export async function holdHome(page: Page): Promise<void> {
  await hold(page, page.getByRole('button', { name: 'Home', exact: true }), 1300);
}

/** From the home screen: holds the gear for 2 seconds and answers the grown-up sum. */
export async function openParentArea(page: Page): Promise<void> {
  await hold(page, page.getByRole('button', { name: /hold for 2 seconds/ }), 2400);
  const question = page.getByTestId('gate-question');
  await expect(question).toBeVisible();
  const a = Number(await question.getAttribute('data-a'));
  const b = Number(await question.getAttribute('data-b'));
  for (const digit of String(a + b)) {
    await page.getByRole('button', { name: digit, exact: true }).click();
  }
  await expect(page).toHaveURL(/#\/parent/);
}

/** A test photo made on a canvas in the page, as JPEG bytes. */
export async function makePhoto(page: Page, width = 1200, height = 900): Promise<Buffer> {
  const base64 = await page.evaluate(
    ({ w, h }) => {
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const g = canvas.getContext('2d');
      if (!g) throw new Error('No canvas');
      g.fillStyle = '#ffd23f';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#3a9fe0';
      g.beginPath();
      g.arc(w / 2, h / 2, Math.min(w, h) / 3, 0, Math.PI * 2);
      g.fill();
      return canvas.toDataURL('image/jpeg', 0.9).split(',')[1] ?? '';
    },
    { w: width, h: height },
  );
  return Buffer.from(base64, 'base64');
}
