import { expect, test, type Page } from '@playwright/test';
import { holdHome, openApp, openParentArea, readStorage } from '../../e2e/helpers';

const GAME = '#/play/freeze-dance?seed=1&fast=1';
const POSES = ['arms-up', 'star', 'one-leg', 'crouch', 'flex', 'statue'];

/** What the page records for the test: every change of the game's state, and some sound and wake-lock counters. */
interface Probe {
  changes: Change[];
  notes: number;
  wake: { requests: number; releases: number };
}

/** The game's state at one change, read from its data attributes. */
interface Change {
  at: number;
  phase?: string;
  freeze?: string;
  freezes?: string;
  pose?: string;
  tempo?: string;
  loop?: string;
  bpm?: string;
  breath?: string;
  breaths?: string;
  ice?: string;
  clock?: string;
  card?: string;
  cardSize?: number;
  cue?: string;
  trails: boolean;
}

const game = (page: Page) => page.getByTestId('freeze-dance');
const start = (page: Page) => page.getByRole('button', { name: 'Start', exact: true });
const probe = (page: Page) => page.evaluate(() => (window as unknown as { probe: Probe }).probe);

/**
 * Before the app loads: counts the sound sources started (every note of the music and of the
 * sound effects) and stands in for the Screen Wake Lock API, counting requests and releases.
 */
async function installProbe(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const probe: Probe = { changes: [], notes: 0, wake: { requests: 0, releases: 0 } };
    (window as unknown as { probe: Probe }).probe = probe;
    // Oscillators and buffer sources (every drum, bass and melody note) start here.
    const proto = AudioScheduledSourceNode.prototype;
    const startSource = Object.getOwnPropertyDescriptor(proto, 'start')?.value as (
      this: AudioScheduledSourceNode,
      ...args: unknown[]
    ) => void;
    Object.defineProperty(proto, 'start', {
      configurable: true,
      writable: true,
      value(this: AudioScheduledSourceNode, ...args: unknown[]) {
        probe.notes++;
        startSource.apply(this, args);
      },
    });
    Object.defineProperty(navigator, 'wakeLock', {
      configurable: true,
      value: {
        request: () => {
          probe.wake.requests++;
          const sentinel = Object.assign(new EventTarget(), {
            released: false,
            type: 'screen',
            release: () => {
              probe.wake.releases++;
              return Promise.resolve();
            },
          });
          return Promise.resolve(sentinel);
        },
      },
    });
  });
}

/** Records every change of the game's state from now on, as the page sees it. */
async function record(page: Page): Promise<void> {
  await expect(game(page)).toBeVisible();
  await page.evaluate(() => {
    const root = document.querySelector<HTMLElement>('[data-testid="freeze-dance"]');
    if (!root) throw new Error('No game');
    const { probe } = window as unknown as { probe: Probe };
    const keys = [
      'phase',
      'freeze',
      'pose',
      'tempo',
      'loop',
      'breath',
      'breaths',
      'clock',
    ] as const;
    let last = '';
    const snapshot = () => {
      const d = root.dataset;
      const card = root.querySelector<HTMLElement>('[data-testid="pose-card"]');
      const cue = root.querySelector<HTMLElement>('[data-testid="tempo-cue"]');
      const key = keys.map((k) => d[k] ?? '').join('|');
      if (key === last) return;
      last = key;
      probe.changes.push({
        at: performance.now(),
        phase: d.phase,
        freeze: d.freeze,
        freezes: d.freezes,
        pose: d.pose,
        tempo: d.tempo,
        loop: d.loop,
        bpm: d.bpm,
        breath: d.breath,
        breaths: d.breaths,
        ice: d.ice,
        clock: d.clock,
        card: card?.dataset.pose,
        cardSize: card?.parentElement?.offsetHeight,
        cue: cue?.dataset.tempo,
        trails: root.querySelector('.fd-trails') !== null,
      });
    };
    new MutationObserver(snapshot).observe(root, { attributes: true, subtree: true });
    snapshot();
  });
}

/** The recorded phases, each change once. */
function phasesOf(changes: Change[]): string[] {
  return changes
    .map((c) => c.phase ?? '')
    .filter((phase, i, all) => i === 0 || phase !== all[i - 1]);
}

/** The state at the moment each phase began. */
function entering(changes: Change[], phase: string): Change[] {
  return changes.filter((c, i) => c.phase === phase && changes[i - 1]?.phase !== phase);
}

/** Waits for the end of the round, and returns every change recorded on the way. */
async function finishRound(page: Page): Promise<Change[]> {
  await expect(page.getByTestId('all-done')).toBeVisible({ timeout: 45_000 });
  return (await probe(page)).changes;
}

/** Taps the lightning button and plays a whole round. */
async function playRound(page: Page): Promise<Change[]> {
  await start(page).tap();
  await expect(game(page)).not.toHaveAttribute('data-phase', 'ready');
  return finishRound(page);
}

/** Pretends the app went to the background (or came back), as switching apps would. */
async function setHidden(page: Page, hidden: boolean): Promise<void> {
  await page.evaluate((isHidden) => {
    Object.defineProperty(document, 'visibilityState', {
      configurable: true,
      get: () => (isHidden ? 'hidden' : 'visible'),
    });
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => isHidden });
    document.dispatchEvent(new Event('visibilitychange'));
  }, hidden);
}

test.beforeEach(async ({ page }) => {
  await installProbe(page);
});

test('plays a round with a fixed seed: dances, freezes, thaws, cools down, then all done', async ({
  page,
}) => {
  test.setTimeout(120_000);
  await openApp(page, GAME);

  // One big lightning button, and nothing to read.
  await expect(start(page)).toBeVisible();
  await expect(game(page)).toHaveAttribute('data-phase', 'ready');
  const button = await start(page).boundingBox();
  const screen = page.viewportSize()?.height ?? 0;
  expect(Math.min(button?.width ?? 0, button?.height ?? 0)).toBeGreaterThan(0.4 * screen);
  await expect(page.locator('.lh-stage')).toHaveText('');
  expect((await probe(page)).wake.requests).toBe(0);

  await record(page);
  await start(page).tap();

  // The first tap starts the music and keeps the screen on.
  await expect(game(page)).toHaveAttribute('data-phase', 'dance');
  await expect.poll(async () => (await probe(page)).wake.requests).toBeGreaterThan(0);
  const clock = await game(page).getAttribute('data-clock');
  if (clock === 'audio') {
    await expect.poll(async () => (await probe(page)).notes).toBeGreaterThan(20);
  } else {
    test.info().annotations.push({
      type: 'note',
      description: 'Audio is not running in this browser: the round followed wall time.',
    });
  }

  const changes = await finishRound(page);
  const freezes = Number(await game(page).getAttribute('data-freezes'));
  expect(freezes).toBeGreaterThanOrEqual(6);
  expect(freezes).toBeLessThanOrEqual(8);

  // Dance, freeze, thaw, again and again, then the cool-down and the end.
  expect(phasesOf(changes)).toEqual([
    'ready',
    'intro',
    ...Array.from({ length: freezes }, () => ['dance', 'freeze', 'thaw']).flat(),
    'cooldown',
    'done',
  ]);

  // Every freeze turns the screen to ice, in one of the six poses.
  const frozen = entering(changes, 'freeze');
  expect(frozen.map((c) => c.freeze)).toEqual(
    Array.from({ length: freezes }, (_, i) => `${i + 1}`),
  );
  for (const c of frozen) {
    expect(c.ice).toBe('on');
    expect(POSES).toContain(c.pose);
    // Classic freeze: no silhouette card and no tempo cue.
    expect(c.card).toBeUndefined();
    expect(c.cue).toBeUndefined();
  }
  for (const c of entering(changes, 'thaw')) expect(c.ice).toBe('crack');
  for (const c of entering(changes, 'dance')) expect(c.ice).toBe('off');

  // With the fast timings: 0.6–1.5 s of dancing before each freeze, and 0.3–0.6 s frozen.
  const at = (phase: string) => entering(changes, phase).map((c) => c.at);
  const dances = at('dance');
  const freezeStarts = at('freeze');
  const thaws = at('thaw');
  freezeStarts.forEach((t, i) => {
    expect(t - (dances[i] ?? 0)).toBeGreaterThan(600 - 200);
    expect(t - (dances[i] ?? 0)).toBeLessThan(1500 + 200);
    expect((thaws[i] ?? 0) - t).toBeGreaterThan(300 - 200);
    expect((thaws[i] ?? 0) - t).toBeLessThan(600 + 200);
  });

  // The cool-down: a stretch, three breaths in and out, then rest.
  const breaths = changes
    .filter((c) => c.phase === 'cooldown')
    .map((c) => `${c.breath}${c.breath === 'in' || c.breath === 'out' ? c.breaths : ''}`)
    .filter((b, i, all) => i === 0 || b !== all[i - 1]);
  expect(breaths).toEqual(['stretch', 'in1', 'out1', 'in2', 'out2', 'in3', 'out3', 'rest']);

  // The screen may sleep again once the round is over.
  await expect.poll(async () => (await probe(page)).wake.releases).toBeGreaterThan(0);

  // Play again starts a new round straight away; the house goes home.
  await page.getByRole('button', { name: 'Play again' }).tap();
  await expect(page.getByTestId('all-done')).toHaveCount(0);
  await expect(game(page)).toHaveAttribute('data-phase', /intro|dance/);
  await holdHome(page);
  await expect(page).toHaveURL(/#\/$/);
});

test('the same seed plays the same round', async ({ page }) => {
  const firstFreeze = async () => {
    await record(page);
    await start(page).tap();
    await expect(game(page)).toHaveAttribute('data-phase', 'thaw');
    const { changes } = await probe(page);
    const dance = entering(changes, 'dance')[0];
    return {
      freezes: await game(page).getAttribute('data-freezes'),
      loop: dance?.loop,
      bpm: dance?.bpm,
      pose: entering(changes, 'freeze')[0]?.pose,
    };
  };
  await openApp(page, GAME);
  const first = await firstFreeze();
  expect(first.pose).toBeTruthy();
  expect(first.loop).toBeTruthy();
  // Open the game again with the same seed.
  await page.goto('about:blank');
  await page.goto(`./${GAME}`);
  expect(await firstFreeze()).toEqual(first);
});

test('Copy the pose shows the hero’s pose as a big silhouette at every freeze', async ({
  page,
}) => {
  test.setTimeout(120_000);
  await openApp(page, GAME, { 'progress:freeze-dance': { level: 2, recent: [] } });
  await expect(game(page)).toHaveAttribute('data-level', '2');
  await record(page);
  const changes = await playRound(page);
  const frozen = entering(changes, 'freeze');
  const screen = page.viewportSize()?.height ?? 0;
  expect(frozen.length).toBeGreaterThanOrEqual(6);
  for (const c of frozen) {
    expect(c.card).toBe(c.pose);
    // Big enough to see from across the room.
    expect(c.cardSize ?? 0).toBeGreaterThan(0.4 * screen);
  }
  // The first six freezes show all six poses.
  expect(new Set(frozen.slice(0, 6).map((c) => c.pose))).toEqual(new Set(POSES));
  // No card while dancing.
  for (const c of entering(changes, 'dance')) expect(c.card).toBeUndefined();
});

test('Slow and fast switches the music between slow and fast, each with its big cue', async ({
  page,
}) => {
  test.setTimeout(120_000);
  await openApp(page, GAME, { 'progress:freeze-dance': { level: 3, recent: [] } });
  await record(page);
  const changes = await playRound(page);
  const dances = entering(changes, 'dance');
  expect(dances.length).toBeGreaterThanOrEqual(6);
  dances.forEach((c, i) => {
    expect(c.tempo === 'slow' || c.tempo === 'fast').toBe(true);
    if (i > 0) expect(c.tempo).not.toBe(dances[i - 1]?.tempo);
    expect(c.cue).toBe(c.tempo);
    const bpm = Number(c.bpm);
    if (c.tempo === 'slow') expect(bpm).toBeLessThanOrEqual(105);
    else expect(bpm).toBeGreaterThanOrEqual(135);
  });
  // The cue for the next stretch shows while the ice cracks.
  entering(changes, 'thaw').forEach((c, i) => {
    if (i + 1 < dances.length) expect(c.cue).toBe(dances[i + 1]?.tempo);
  });
});

test('pauses when the app is hidden, and the lightning button carries on', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openApp(page, GAME);
  await start(page).tap();
  await expect(game(page)).toHaveAttribute('data-phase', 'dance');
  // Calmer motion: no lightning trails.
  await expect(game(page)).toHaveAttribute('data-calm', 'true');
  await expect(page.locator('.fd-trails')).toHaveCount(0);

  await setHidden(page, true);
  await expect(game(page)).toHaveAttribute('data-phase', 'paused');
  await setHidden(page, false);
  // Back on screen it waits for a tap, with the hand showing where.
  await expect(start(page)).toBeVisible();
  await page.waitForTimeout(800);
  await expect(game(page)).toHaveAttribute('data-phase', 'paused');
  await expect(page.locator('.lh-hint')).toBeAttached({ timeout: 5000 });

  await start(page).tap();
  await expect(game(page)).toHaveAttribute('data-phase', /intro|dance/);
  await expect(game(page)).toHaveAttribute('data-phase', 'freeze');
  await holdHome(page);
  await expect(page).toHaveURL(/#\/$/);
});

test('a grown-up reads how to play and sets the level on the game’s page', async ({ page }) => {
  await openApp(page);
  await openParentArea(page);
  await page.getByRole('link', { name: 'Games', exact: true }).click();
  await page.getByRole('link', { name: 'Settings for Freeze Dance' }).click();
  const items = page.getByRole('list', { name: 'How to play' }).getByRole('listitem');
  await expect(items.first()).toBeVisible();
  expect(await items.count()).toBeGreaterThanOrEqual(4);
  expect(await items.count()).toBeLessThanOrEqual(7);
  await expect(items.filter({ hasText: /choose it below/ })).toHaveCount(1);
  // Only the grown-up moves the level, and the game says how it uses the music volume.
  await expect(page.getByText('only changes when you choose one here')).toBeVisible();
  await expect(page.getByTestId('level-progress')).toHaveCount(0);
  const shared = page.getByRole('region', { name: 'Shared settings this game uses' });
  await expect(shared).toContainText('Music volume60%');
  await expect(shared).toContainText('cool-down music');

  await page.getByRole('button', { name: /Slow and fast/ }).click();
  await expect(page.getByRole('button', { name: /Slow and fast/ })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect
    .poll(() => readStorage(page, 'progress:freeze-dance'))
    .toEqual({
      level: 3,
      recent: [],
    });

  await page.goto('./#/play/freeze-dance');
  await expect(game(page)).toHaveAttribute('data-level', '3');
});
