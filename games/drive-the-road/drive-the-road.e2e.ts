import { expect, test, type Page } from '@playwright/test';
import { holdHome, openApp, openParentArea, readStorage } from '../../e2e/helpers';

interface Point {
  x: number;
  y: number;
}

/**
 * The road he's driving now: points along its center line every ~24 px, in the page's px
 * (`client`) and in the stage's px (`local`), from the active road's `data-path`.
 */
async function activeRoad(page: Page): Promise<{ client: Point[]; local: Point[] }> {
  const road = page.locator('[data-road][data-state="active"]');
  await expect(road).toHaveCount(1);
  const path = (await road.getAttribute('data-path')) ?? '';
  const box = await page.getByTestId('drive-surface').boundingBox();
  if (!box || !path) throw new Error('No road to drive');
  const local = path.split(' ').map((pair) => {
    const [x = 0, y = 0] = pair.split(',').map(Number);
    return { x, y };
  });
  return { local, client: local.map((p) => ({ x: box.x + p.x, y: box.y + p.y })) };
}

/**
 * Drags one finger along the points with simulated touch: touch pointer events on the game's
 * surface, one move per animation frame, as a finger on a tablet sends them.
 */
async function touchDrag(page: Page, points: Point[]): Promise<void> {
  await page.getByTestId('drive-surface').evaluate(async (surface, path) => {
    const touch = (type: string, p: { x: number; y: number }) =>
      surface.dispatchEvent(
        new PointerEvent(type, {
          pointerId: 7,
          pointerType: 'touch',
          isPrimary: true,
          clientX: p.x,
          clientY: p.y,
          buttons: type === 'pointerup' ? 0 : 1,
          pressure: type === 'pointerup' ? 0 : 0.5,
          width: 24,
          height: 24,
          bubbles: true,
          cancelable: true,
        }),
      );
    const nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve));
    const [first, ...rest] = path;
    if (!first) return;
    touch('pointerdown', first);
    for (const p of rest) {
      await nextFrame();
      touch('pointermove', p);
    }
    await nextFrame();
    touch('pointerup', rest[rest.length - 1] ?? first);
  }, points);
}

/**
 * How far the car has been driven, once it stops changing: the car's attributes follow the
 * finger on the next animation frame.
 */
async function settledProgress(page: Page): Promise<number> {
  const car = page.getByTestId('car');
  const read = async () => Number(await car.getAttribute('data-progress'));
  let last = await read();
  for (let i = 0; i < 20; i++) {
    await page.waitForTimeout(100);
    const now = await read();
    if (now === last) return now;
    last = now;
  }
  return last;
}

/** A sideways step of `distance` px from the road's first stretch. */
function sideways(road: Point[], distance: number): Point {
  const [a, b] = road;
  if (!a || !b) throw new Error('The road is too short');
  const length = Math.hypot(b.x - a.x, b.y - a.y);
  return { x: (-(b.y - a.y) / length) * distance, y: ((b.x - a.x) / length) * distance };
}

/**
 * Drives the current shape by touch from road `from` on, road by road, until the garage opens.
 * Each road waits for the car to be at its start, ready to drive.
 */
async function driveShape(page: Page, from = 0): Promise<void> {
  const drive = page.getByTestId('drive');
  const strokes = Number(await drive.getAttribute('data-strokes'));
  for (let stroke = from; stroke < strokes; stroke++) {
    await expect(drive).toHaveAttribute('data-stroke', String(stroke));
    await expect(drive).toHaveAttribute('data-phase', 'play');
    await touchDrag(page, (await activeRoad(page)).client);
  }
  // The garage door rolls up and the car drives in.
  await expect(page.getByTestId('garage')).toHaveAttribute('data-open', 'true');
}

/** Level 1's straight-line shapes. */
const STRAIGHT = /^(line-down|line-across|rails|fence|corner|steps)$/;

test('drives a whole level 1 round by touch, rates it and moves up sooner', async ({ page }) => {
  test.setTimeout(120_000);
  // One great round already: a second in a row moves him up.
  await openApp(page, '#/play/drive-the-road?seed=1', {
    'progress:drive-the-road': { level: 1, recent: ['great'] },
  });
  const game = page.getByTestId('drive-the-road');
  await expect(game).toHaveAttribute('data-level', '1');
  await expect(game).toHaveAttribute('data-shapes', '4');

  const driven: string[] = [];
  for (let i = 0; i < 4; i++) {
    const drive = page.getByTestId('drive');
    await expect(game).toHaveAttribute('data-shape-index', String(i));
    await expect(drive).toHaveAttribute('data-phase', 'play');
    driven.push((await drive.getAttribute('data-shape')) ?? '');
    await driveShape(page);
    await expect(page.getByTestId('car')).toHaveAttribute('data-state', 'parked');
    // Every star on the road was collected on the way.
    await expect(page.locator('[data-star][data-collected="false"]')).toHaveCount(0);
  }
  // Three different straight-line shapes, then a first wave.
  expect(driven.slice(0, 3)).toEqual(driven.slice(0, 3).filter((id) => STRAIGHT.test(id)));
  expect(new Set(driven).size).toBe(4);
  expect(driven[3]).toBe('waves');

  await expect(page.getByTestId('all-done')).toBeVisible({ timeout: 10_000 });
  // No finger left the road: a great round, the second in a row, so up to level 2, with a note
  // about the round for grown-ups.
  const note = 'All 4 shapes driven cleanly.';
  await expect
    .poll(() => readStorage(page, 'progress:drive-the-road'))
    .toEqual({ level: 2, recent: [], note });

  await page.getByRole('button', { name: 'Play again' }).click();
  await expect(page.getByTestId('all-done')).toHaveCount(0);
  await expect(game).toHaveAttribute('data-level', '2');
  await expect(game).toHaveAttribute('data-shape-index', '0');
  await expect(page.getByTestId('drive')).toHaveAttribute('data-phase', 'play');
  await holdHome(page);
  await expect(page).toHaveURL(/#\/$/);

  // The game's page in the parent area shows the note.
  await openParentArea(page);
  await page.getByRole('link', { name: 'Games' }).click();
  await page.getByRole('link', { name: 'Settings for Drive the Road' }).click();
  await expect(page.getByText(note)).toBeVisible();
});

test('the car moves only along the road, only forward, and waits off the road', async ({
  page,
}) => {
  await openApp(page, '#/play/drive-the-road?seed=1');
  const drive = page.getByTestId('drive');
  const car = page.getByTestId('car');
  await expect(drive).toHaveAttribute('data-phase', 'play');
  const { client: road } = await activeRoad(page);
  const start = road[0]!;
  const end = road[road.length - 1]!;

  // A tap at the end of the road doesn't move the car.
  await page.mouse.click(end.x, end.y);
  await page.waitForTimeout(300);
  await expect(car).toHaveAttribute('data-progress', '0');

  // Pick up the car, leave the road and come to its end another way: the car waits, and a soft
  // light shows on the road's edge where the finger left.
  const side = sideways(road, 260);
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(start.x + side.x, start.y + side.y, { steps: 10 });
  await expect(car).toHaveAttribute('data-on-road', 'false');
  await expect(car).toHaveAttribute('data-state', 'stopped');
  const glow = page.getByTestId('exit-glow');
  await expect(glow).toHaveAttribute('data-back', 'false');
  const { local } = await activeRoad(page);
  const spot = {
    x: Number(await glow.getAttribute('cx')),
    y: Number(await glow.getAttribute('cy')),
  };
  // On the road's edge (level 1 roads are 120 px wide), on the side the finger went.
  expect(Math.hypot(spot.x - local[0]!.x, spot.y - local[0]!.y)).toBeLessThan(90);
  expect((spot.x - local[0]!.x) * side.x + (spot.y - local[0]!.y) * side.y).toBeGreaterThan(0);
  await page.mouse.move(end.x + side.x, end.y + side.y, { steps: 10 });
  await page.mouse.move(end.x, end.y, { steps: 10 });
  await page.waitForTimeout(200);
  expect(Number(await car.getAttribute('data-progress'))).toBeLessThan(40);
  await expect(car).toHaveAttribute('data-on-road', 'false');

  // Back at the car, it carries on and the light fades away; then all the way to the garage.
  await page.mouse.move(start.x, start.y, { steps: 10 });
  await expect(car).toHaveAttribute('data-on-road', 'true');
  await expect(glow).toHaveCount(0);
  const halfway = Math.floor(road.length / 2);
  for (const p of road.slice(0, halfway)) await page.mouse.move(p.x, p.y, { steps: 2 });
  const middle = await settledProgress(page);
  expect(middle).toBeGreaterThan(200);

  // Going back along the road doesn't take the car back.
  for (const p of road.slice(1, halfway).reverse()) await page.mouse.move(p.x, p.y);
  expect(await settledProgress(page)).toBe(middle);

  for (const p of road) await page.mouse.move(p.x, p.y, { steps: 2 });
  await page.mouse.up();
  // A shape with more roads goes on with the next one; drive those by touch.
  await driveShape(page, 1);
  await expect(drive).toHaveAttribute('data-phase', /^(arrive|done)$/);
});

test('drives the letters of his name, Romanian letters and strokes in order', async ({ page }) => {
  await openApp(page, '#/play/drive-the-road?seed=1', {
    profile: { childName: 'ștefan', words: [] },
    'progress:drive-the-road': { level: 6, recent: [] },
  });
  const game = page.getByTestId('drive-the-road');
  const drive = page.getByTestId('drive');
  await expect(game).toHaveAttribute('data-level', '6');
  await expect(game).toHaveAttribute('data-shapes', '6');
  await expect(drive).toHaveAttribute('data-shape', 'letter-Ș');
  await expect(drive).toHaveAttribute('data-strokes', '2');
  await expect(drive).toHaveAttribute('data-phase', 'play');

  // The S first, while the comma's road waits.
  await expect(page.locator('[data-road="1"]')).toHaveAttribute('data-state', 'waiting');
  await touchDrag(page, (await activeRoad(page)).client);

  // Then the comma's start lights up and the car hops to it.
  await expect(drive).toHaveAttribute('data-stroke', '1');
  await expect(drive).toHaveAttribute('data-phase', 'play');
  await expect(page.locator('[data-road="0"]')).toHaveAttribute('data-state', 'done');
  const comma = await activeRoad(page);
  const car = page.getByTestId('car');
  await expect
    .poll(async () => {
      const x = Number(await car.getAttribute('data-x'));
      const y = Number(await car.getAttribute('data-y'));
      return Math.hypot(x - comma.local[0]!.x, y - comma.local[0]!.y);
    })
    .toBeLessThan(3);
  await touchDrag(page, comma.client);

  // Into the garage, then the next letter of his name.
  await expect(page.getByTestId('garage')).toHaveAttribute('data-open', 'true');
  await expect(drive).toHaveAttribute('data-shape', 'letter-T', { timeout: 10_000 });
  await expect(drive).toHaveAttribute('data-strokes', '2');
});
