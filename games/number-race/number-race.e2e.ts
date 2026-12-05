import { expect, test, type Locator, type Page } from '@playwright/test';
import { holdHome, openApp, readStorage } from '../../e2e/helpers';

const race = (page: Page) => page.getByTestId('number-race');
const spinner = (page: Page, player: number) => page.locator(`[data-spinner="${player}"]`);
const token = (page: Page, player: number) => page.locator(`[data-token-player="${player}"]`);

async function numberAttr(locator: Locator, name: string): Promise<number> {
  return Number(await locator.getAttribute(name));
}

/** Picks a token for each seat on the pick screen and waits for the race to start. */
async function pick(page: Page, first: string, second: string): Promise<void> {
  await expect(page.getByTestId('pick-screen')).toBeVisible();
  await expect(race(page)).toHaveAttribute('data-turn', '0');
  await page.getByRole('button', { name: first }).tap();
  await expect(page.locator('[data-seat="0"]')).not.toHaveAttribute('data-token', '');
  await expect(race(page)).toHaveAttribute('data-turn', '1');
  await page.getByRole('button', { name: second }).tap();
  await expect(race(page)).toHaveAttribute('data-phase', 'ready');
}

/** Waits until it's this person's move (their spinner glows), or the race is over. */
async function waitForTurn(page: Page, player: number): Promise<'turn' | 'finished'> {
  await page.waitForFunction(
    (who) => {
      const root = document.querySelector('[data-testid="number-race"]');
      const phase = root?.getAttribute('data-phase');
      return (
        phase === 'finished' || (phase === 'ready' && root?.getAttribute('data-turn') === `${who}`)
      );
    },
    player,
    { timeout: 30_000 },
  );
  return (await race(page).getAttribute('data-phase')) === 'finished' ? 'finished' : 'turn';
}

/**
 * One person's turn: spin, then one tap per hop. Checks that every tap is one hop, that the
 * hops equal the spin (fewer only at the pizza), and that extra taps do nothing.
 */
async function playTurn(page: Page, player: number, squares: number): Promise<number> {
  const me = token(page, player);
  const from = await numberAttr(me, 'data-at');

  // Whose turn it is shows: the ring, the glowing spinner, the other spinner dimmed.
  await expect(page.locator('.nr-ring')).toHaveAttribute('data-ring', `${player}`);
  await expect(spinner(page, player)).toHaveAttribute('data-waiting', 'true');
  await expect(spinner(page, 1 - player)).toHaveAttribute('data-dim', 'true');
  await expect(me).toHaveAttribute('data-active', 'true');

  // Tapping the token before spinning does nothing (it's not its move: forced past the check).
  await me.tap({ force: true });
  await expect(me).toHaveAttribute('data-at', `${from}`);

  await spinner(page, player).tap();
  await expect(race(page)).toHaveAttribute('data-phase', 'spinning');
  await expect(race(page)).toHaveAttribute('data-phase', 'hopping', { timeout: 5000 });
  const spin = await numberAttr(spinner(page, player), 'data-spin');
  expect(spin).toBeGreaterThanOrEqual(1);
  expect(spin).toBeLessThanOrEqual(await numberAttr(race(page), 'data-spinner-max'));
  const hops = Math.min(spin, squares - from);
  expect(await numberAttr(race(page), 'data-hops')).toBe(hops);

  for (let hop = 1; hop <= hops; hop++) {
    await me.tap();
    await expect(me).toHaveAttribute('data-at', `${from + hop}`);
    // The square's number pops up as the token lands.
    await expect(page.locator(`[data-pop="${from + hop}"]`)).toBeAttached();
  }
  // Extra taps do nothing.
  await me.tap({ force: true });
  await me.tap({ force: true });
  await page.waitForTimeout(450);
  await expect(me).toHaveAttribute('data-at', `${from + hops}`);
  return from + hops;
}

test('plays a whole race against the robot-ninja with a fixed seed', async ({ page }) => {
  test.setTimeout(240_000);
  await openApp(page, '#/play/number-race?seed=1');
  await expect(page.getByRole('button', { name: 'Robot ninja' })).toBeVisible();

  // Pick the green ninja, then the robot-ninja for the computer. A picked ninja is taken.
  await expect(page.locator('[data-seat="0"]')).toHaveAttribute('data-picking', 'true');
  await page.getByRole('button', { name: 'Green ninja' }).tap();
  await expect(page.locator('[data-seat="0"]')).toHaveAttribute('data-token', 'green');
  await expect(page.locator('[data-seat="1"]')).toHaveAttribute('data-picking', 'true');
  await page.getByRole('button', { name: 'Green ninja' }).tap({ force: true });
  await expect(page.locator('[data-seat="1"]')).toHaveAttribute('data-token', '');
  await page.getByRole('button', { name: 'Robot ninja' }).tap();
  await expect(page.locator('[data-seat="1"]')).toHaveAttribute('data-token', 'robot');
  await expect(race(page)).toHaveAttribute('data-phase', 'ready');

  // The track: one straight row, the platform then 1 to 10 left to right, dots at level 1.
  await expect(race(page)).toHaveAttribute('data-squares', '10');
  const squares = await page.locator('[data-square]').evaluateAll((all) =>
    all.map((element) => {
      const box = element.getBoundingClientRect();
      const numeral = element.querySelector('.nr-roof__numeral');
      return {
        square: Number(element.getAttribute('data-square')),
        left: box.left,
        right: box.right,
        top: box.top,
        numeral: numeral?.textContent ?? '',
        size: numeral ? parseFloat(getComputedStyle(numeral).fontSize) : 0,
        dots: Number(element.querySelector('[data-dots]')?.getAttribute('data-dots') ?? 0),
      };
    }),
  );
  expect(squares.map((s) => s.square)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  for (const [i, s] of squares.entries()) {
    expect(s.top).toBe(squares[0]?.top);
    if (i > 0) expect(s.left).toBeGreaterThan(squares[i - 1]?.right ?? Infinity);
    if (s.square > 0) {
      expect(s.numeral).toBe(`${s.square}`);
      expect(s.size).toBeGreaterThanOrEqual(64);
      expect(s.dots).toBe(s.square);
    }
  }
  // The whole track fits on screen.
  expect(squares.at(-1)?.right).toBeLessThanOrEqual(1180);
  await expect(token(page, 0)).toHaveAttribute('data-at', '0');
  await expect(token(page, 1)).toHaveAttribute('data-at', '0');

  // Play: my turns by tapping, the robot's turns by themselves, until someone has the pizza.
  let robotAt = 0;
  let myTurns = 0;
  for (;;) {
    if ((await waitForTurn(page, 0)) === 'finished') break;
    const robotNow = await numberAttr(token(page, 1), 'data-at');
    if (myTurns > 0) {
      // The robot spun and hopped on its own: exactly its spin, at most to the pizza.
      const robotSpin = await numberAttr(spinner(page, 1), 'data-spin');
      expect(robotNow).toBe(Math.min(10, robotAt + robotSpin));
    }
    robotAt = robotNow;
    const at = await playTurn(page, 0, 10);
    myTurns += 1;
    if (at === 10) break;
    // The turn passes to the robot automatically.
    await expect(race(page)).toHaveAttribute('data-turn', '1', { timeout: 5000 });
  }

  // The pizza: the race ends, the winner on top, and both ninjas munch a slice.
  await expect(race(page)).toHaveAttribute('data-phase', 'finished');
  const winner = await numberAttr(race(page), 'data-winner');
  await expect(token(page, winner)).toHaveAttribute('data-at', '10');
  expect(await numberAttr(token(page, 1 - winner), 'data-at')).toBeLessThan(10);
  await expect(page.locator('.lh-celebration').first()).toBeAttached();
  await expect(token(page, 0)).toHaveAttribute('data-pose', 'munch');
  await expect(token(page, 1)).toHaveAttribute('data-pose', 'munch');
  expect(myTurns).toBeGreaterThan(2);

  // Then the end-of-round screen; playing again keeps the players and the other one starts.
  await expect(page.getByTestId('all-done')).toBeVisible();
  await page.getByRole('button', { name: 'Play again' }).tap();
  await expect(page.getByTestId('all-done')).toHaveCount(0);
  await expect(race(page)).toHaveAttribute('data-turn', '1');
  await expect(token(page, 0)).toHaveAttribute('data-at', '0');
  await expect(token(page, 1)).toHaveAttribute('data-token', 'robot');
  // The robot starts this time, by itself.
  await expect(token(page, 1)).not.toHaveAttribute('data-at', '0', { timeout: 10_000 });

  // The picks are remembered for next time.
  expect(await readStorage(page, 'game:number-race:settings')).toEqual({
    picks: ['green', 'robot'],
  });
  await holdHome(page);
  await expect(page).toHaveURL(/#\/$/);
});

test('the 20-rooftop track is one straight row and follows the active token', async ({ page }) => {
  test.setTimeout(120_000);
  await openApp(page, '#/play/number-race?seed=2', {
    'progress:number-race': { level: 4, recent: [] },
  });
  await pick(page, 'Pink ninja', 'Teal ninja');
  await expect(race(page)).toHaveAttribute('data-squares', '20');
  await expect(race(page)).toHaveAttribute('data-spinner-max', '2');

  // One straight row from 1 to 20, wider than the screen, with no dots at this level.
  const squares = await page.locator('[data-square]').evaluateAll((all) =>
    all.map((element) => ({
      square: Number(element.getAttribute('data-square')),
      left: element.getBoundingClientRect().left,
      top: element.getBoundingClientRect().top,
      dots: element.querySelectorAll('[data-dots]').length,
    })),
  );
  expect(squares.map((s) => s.square)).toEqual(Array.from({ length: 21 }, (_, i) => i));
  for (const [i, s] of squares.entries()) {
    expect(s.top).toBe(squares[0]?.top);
    expect(s.dots).toBe(0);
    if (i > 0) expect(s.left).toBeGreaterThan(squares[i - 1]?.left ?? Infinity);
  }
  expect(squares.at(-1)?.left).toBeGreaterThan(1180);

  /** Whether a token is fully on screen. */
  const onScreen = async (player: number) => {
    await page.waitForTimeout(800); // the view glides to follow
    const box = await token(page, player).boundingBox();
    return !!box && box.x >= 0 && box.x + box.width <= 1180;
  };

  // Two people take turns; the view keeps the active token in view, and both while they fit.
  for (let turn = 0; turn < 6; turn++) {
    const player = turn % 2;
    if ((await waitForTurn(page, player)) === 'finished') break;
    expect(await onScreen(player)).toBe(true);
    const at = await playTurn(page, player, 20);
    expect(await onScreen(player)).toBe(true);
    const other = await numberAttr(token(page, 1 - player), 'data-at');
    if (Math.abs(at - other) <= 4) expect(await onScreen(1 - player)).toBe(true);
  }
  // By now the view has scrolled along the track.
  const first = await page.locator('[data-square="0"]').boundingBox();
  expect(first?.x ?? 0).toBeLessThan(0);
});

test('photo tokens from the players slot can be picked', async ({ page }) => {
  await openApp(page);
  // A photo in My Pictures, assigned to Number Race's players slot.
  await page.evaluate(async () => {
    const canvas = document.createElement('canvas');
    canvas.width = 200;
    canvas.height = 200;
    const g = canvas.getContext('2d');
    if (!g) throw new Error('No canvas');
    g.fillStyle = '#3a9fe0';
    g.fillRect(0, 0, 200, 200);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg'));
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
      store.put([{ id: 'p1', bytes, type: 'image/jpeg', createdAt: 1 }], 'pictures');
      store.put(['p1'], 'slots:number-race:players');
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('IndexedDB write failed'));
    });
    db.close();
  });
  await page.goto('about:blank');
  await page.goto('./#/play/number-race?seed=3');

  // The photo joins the ninjas and the robot on the pick screen.
  await expect(page.locator('[data-choice]')).toHaveCount(6);
  await expect(page.locator('[data-choice]').nth(4)).toHaveAttribute('data-choice', 'photo:0');
  await pick(page, 'Photo 1', 'Yellow ninja');

  // On the track and in the spinner, the token shows the photo.
  await expect(token(page, 0)).toHaveAttribute('data-token', 'photo:0');
  await expect(token(page, 0).locator('image')).toHaveAttribute('href', /^blob:/);
  await expect(spinner(page, 0).locator('image')).toHaveAttribute('href', /^blob:/);
  await expect(token(page, 1)).toHaveAttribute('data-token', 'yellow');

  // And it hops like any other token.
  await playTurn(page, 0, 10);
});
