import { describe, expect, it } from 'vitest';
import { createRng, randomInt, type Rng } from '@kit/random';
import {
  LEVELS,
  expectedMove,
  initialRace,
  isTokenId,
  levelConfig,
  nextRobotMove,
  photoIndex,
  picker,
  raceReducer,
  tokenChoices,
  type Player,
  type RaceAction,
  type RaceState,
  type TokenId,
} from './race';

const run = (state: RaceState, ...actions: RaceAction[]) => actions.reduce(raceReducer, state);

/** A race already under way between two people (or a person and the robot). */
function started(first: TokenId = 'green', second: TokenId = 'pink', squares = 10, spinnerMax = 2) {
  return run(
    initialRace({ squares, spinnerMax }),
    { type: 'pick', token: first },
    { type: 'pick', token: second },
    { type: 'start' },
  );
}

/** The same race with the players moved to the given squares. */
function at(state: RaceState, squares: number[]): RaceState {
  return {
    ...state,
    players: state.players.map((player, i) => ({ ...player, square: squares[i] ?? 0 })),
  };
}

const player = (state: RaceState, index: number) => state.players[index] as Player;

/** Lands the active token where it is now. */
const landed = (state: RaceState): RaceAction => ({
  type: 'landed',
  player: state.active,
  square: player(state, state.active).square,
});

/** Spins `value` and lets the spinner stop. */
function spinTo(state: RaceState, value: number): RaceState {
  return run(
    state,
    { type: 'spin', player: state.active, value },
    { type: 'spun', player: state.active },
  );
}

/** One hop: a tap and its landing. */
function hop(state: RaceState): RaceState {
  const lifted = raceReducer(state, { type: 'hop', player: state.active });
  return raceReducer(lifted, landed(lifted));
}

describe('levels', () => {
  it('match the README: 10 then 20 squares, spinner 1–2 or 1–3, dots only at level 1', () => {
    expect(LEVELS.map((l) => [l.squares, l.spinnerMax, l.dots])).toEqual([
      [10, 2, true],
      [10, 2, false],
      [10, 3, false],
      [20, 2, false],
      [20, 3, false],
    ]);
  });

  it('clamp out-of-range levels', () => {
    expect(levelConfig(0)).toBe(LEVELS[0]);
    expect(levelConfig(3)).toBe(LEVELS[2]);
    expect(levelConfig(99)).toBe(LEVELS[4]);
    expect(levelConfig(Number.NaN)).toBe(LEVELS[0]);
  });
});

describe('tokens', () => {
  it('offer the four ninjas, then the photos, then the robot', () => {
    expect(tokenChoices(0)).toEqual(['green', 'yellow', 'pink', 'teal', 'robot']);
    expect(tokenChoices(2)).toEqual([
      'green',
      'yellow',
      'pink',
      'teal',
      'photo:0',
      'photo:1',
      'robot',
    ]);
  });

  it('check remembered picks against the photos there are now', () => {
    expect(isTokenId('teal', 0)).toBe(true);
    expect(isTokenId('photo:1', 2)).toBe(true);
    expect(isTokenId('photo:2', 2)).toBe(false);
    expect(isTokenId('blue', 0)).toBe(false);
    expect(isTokenId(7, 0)).toBe(false);
    expect(photoIndex('photo:3')).toBe(3);
    expect(photoIndex('robot')).toBeNull();
  });
});

describe('picking', () => {
  it('fills seat 1, then seat 2, and starts only when both are taken', () => {
    let state = initialRace({ squares: 10, spinnerMax: 2 });
    expect(picker(state)).toBe(0);
    expect(raceReducer(state, { type: 'start' })).toBe(state);

    state = raceReducer(state, { type: 'pick', token: 'teal' });
    expect(picker(state)).toBe(1);
    expect(raceReducer(state, { type: 'start' })).toBe(state);

    state = raceReducer(state, { type: 'pick', token: 'robot' });
    expect(picker(state)).toBeNull();
    expect(raceReducer(state, { type: 'pick', token: 'green' })).toBe(state);

    state = raceReducer(state, { type: 'start' });
    expect(state.phase).toEqual({ name: 'ready' });
    expect(state.active).toBe(0);
    expect(state.players).toEqual([
      { token: 'teal', robot: false, square: 0, lastSpin: null },
      { token: 'robot', robot: true, square: 0, lastSpin: null },
    ]);
  });

  it('never gives both players the same token', () => {
    const state = run(initialRace({ squares: 10, spinnerMax: 2 }), {
      type: 'pick',
      token: 'pink',
    });
    expect(raceReducer(state, { type: 'pick', token: 'pink' })).toBe(state);
  });

  it('lets the robot take seat 1 too', () => {
    const state = started('robot', 'yellow');
    expect(state.players.map((p) => p.robot)).toEqual([true, false]);
  });
});

describe('a turn', () => {
  it('spins only for the active player, then hops', () => {
    const state = started();
    expect(raceReducer(state, { type: 'spin', player: 1, value: 2 })).toBe(state);
    expect(raceReducer(state, { type: 'hop', player: 0 })).toBe(state);

    const spinning = raceReducer(state, { type: 'spin', player: 0, value: 2 });
    expect(spinning.phase).toEqual({ name: 'spinning', spin: 2 });
    expect(player(spinning, 0).lastSpin).toBe(2);
    // Taps on the token while the spinner turns do nothing.
    expect(raceReducer(spinning, { type: 'hop', player: 0 })).toBe(spinning);

    const hopping = raceReducer(spinning, { type: 'spun', player: 0 });
    expect(hopping.phase).toMatchObject({ name: 'hopping', spin: 2, hops: 2, remaining: 2 });
  });

  it('keeps spins between 1 and the spinner size', () => {
    const state = started('green', 'pink', 10, 3);
    expect(raceReducer(state, { type: 'spin', player: 0, value: 9 }).phase).toEqual({
      name: 'spinning',
      spin: 3,
    });
    expect(raceReducer(state, { type: 'spin', player: 0, value: 0 }).phase).toEqual({
      name: 'spinning',
      spin: 1,
    });
  });

  it('moves one square per tap, as many times as the spin, and ignores extra taps', () => {
    let state = spinTo(started(), 2);
    state = hop(state);
    expect(player(state, 0).square).toBe(1);
    expect(state.phase).toMatchObject({ name: 'hopping', remaining: 1, airborne: false });

    state = raceReducer(state, { type: 'hop', player: 0 });
    expect(player(state, 0).square).toBe(2);
    expect(state.phase).toMatchObject({ remaining: 0, airborne: true });
    // An extra tap in the air does nothing…
    expect(raceReducer(state, { type: 'hop', player: 0 })).toBe(state);

    state = raceReducer(state, landed(state));
    expect(state.phase).toEqual({ name: 'nextTurn' });
    // …and so does one after the landing.
    expect(raceReducer(state, { type: 'hop', player: 0 })).toBe(state);
    expect(player(state, 0).square).toBe(2);
    expect(player(state, 1).square).toBe(0);
  });

  it('lets a tap in the air start the next hop when the token lands', () => {
    let state = spinTo(started('green', 'pink', 10, 3), 3);
    state = run(
      state,
      { type: 'hop', player: 0 },
      { type: 'hop', player: 0 },
      { type: 'hop', player: 0 },
      { type: 'hop', player: 0 },
    );
    // One hop in the air, two taps waiting, the fourth tap ignored.
    expect(player(state, 0).square).toBe(1);
    expect(state.phase).toMatchObject({ remaining: 2, airborne: true, queued: 2 });

    state = raceReducer(state, landed(state));
    expect(player(state, 0).square).toBe(2);
    expect(state.phase).toMatchObject({ remaining: 1, airborne: true, queued: 1 });
    state = raceReducer(state, landed(state));
    expect(player(state, 0).square).toBe(3);
    expect(state.phase).toMatchObject({ remaining: 0, airborne: true, queued: 0 });
    state = raceReducer(state, landed(state));
    expect(state.phase).toEqual({ name: 'nextTurn' });
    expect(player(state, 0).square).toBe(3);
  });

  it('ignores landings that do not match the token in the air', () => {
    const state = raceReducer(spinTo(started(), 2), { type: 'hop', player: 0 });
    expect(raceReducer(state, { type: 'landed', player: 0, square: 2 })).toBe(state);
    expect(raceReducer(state, { type: 'landed', player: 1, square: 1 })).toBe(state);
    const grounded = raceReducer(state, landed(state));
    expect(raceReducer(grounded, landed(grounded))).toBe(grounded);
  });

  it('passes the turn to the other player, and back', () => {
    let state = hop(spinTo(started(), 1));
    expect(state.phase).toEqual({ name: 'nextTurn' });
    expect(state.active).toBe(0);

    state = raceReducer(state, { type: 'turnPassed' });
    expect(state.active).toBe(1);
    expect(state.phase).toEqual({ name: 'ready' });
    expect(state.turn).toBe(2);
    expect(raceReducer(state, { type: 'turnPassed' })).toBe(state);

    state = run(hop(spinTo(state, 1)), { type: 'turnPassed' });
    expect(state.active).toBe(0);
    expect(state.players.map((p) => p.square)).toEqual([1, 1]);
  });
});

describe('the pizza', () => {
  it('ends the race when a token reaches the last square exactly', () => {
    let state = at(spinTo(at(started(), [8, 3]), 2), [8, 3]);
    state = hop(hop(state));
    expect(player(state, 0).square).toBe(10);
    expect(state.phase).toEqual({ name: 'finished', winner: 0 });
  });

  it('lands on it with hops to spare, and extra taps do nothing', () => {
    let state = spinTo(at(started('green', 'pink', 10, 3), [9, 4]), 3);
    expect(state.phase).toMatchObject({ name: 'hopping', spin: 3, hops: 1, remaining: 1 });

    state = run(state, { type: 'hop', player: 0 }, { type: 'hop', player: 0 });
    expect(state.phase).toMatchObject({ remaining: 0, airborne: true, queued: 0 });
    state = raceReducer(state, landed(state));
    expect(state.phase).toEqual({ name: 'finished', winner: 0 });
    expect(player(state, 0).square).toBe(10);

    for (const action of [
      { type: 'hop', player: 0 },
      { type: 'spin', player: 1, value: 1 },
      { type: 'turnPassed' },
    ] satisfies RaceAction[]) {
      expect(raceReducer(state, action)).toBe(state);
    }
  });

  it('lets the second player win too', () => {
    let state = { ...at(started(), [5, 9]), active: 1 };
    state = hop(spinTo(state, 2));
    expect(state.phase).toEqual({ name: 'finished', winner: 1 });
    expect(state.players.map((p) => p.square)).toEqual([5, 10]);
  });
});

describe('playing again', () => {
  it('keeps the players, puts both tokens back on the platform, and lets the other start', () => {
    const finished = hop(spinTo(at(started('yellow', 'robot'), [9, 6]), 1));
    expect(finished.phase).toEqual({ name: 'finished', winner: 0 });

    const again = raceReducer(finished, { type: 'playAgain' });
    expect(again.players).toEqual([
      { token: 'yellow', robot: false, square: 0, lastSpin: null },
      { token: 'robot', robot: true, square: 0, lastSpin: null },
    ]);
    expect(again.phase).toEqual({ name: 'ready' });
    expect(again.active).toBe(1);
    expect(again.race).toBe(1);

    const third = raceReducer(again, {
      type: 'playAgain',
      config: { squares: 20, spinnerMax: 3 },
    });
    expect(third.active).toBe(0);
    expect(third.config).toEqual({ squares: 20, spinnerMax: 3 });
  });

  it('needs players first', () => {
    const state = initialRace({ squares: 10, spinnerMax: 2 });
    expect(raceReducer(state, { type: 'playAgain' })).toBe(state);
  });
});

describe('what a person is expected to do', () => {
  it('follows the phases, and is nothing on the robot’s turn', () => {
    let state = initialRace({ squares: 10, spinnerMax: 2 });
    expect(expectedMove(state)).toEqual({ kind: 'pick', seat: 0 });
    state = run(state, { type: 'pick', token: 'green' });
    expect(expectedMove(state)).toEqual({ kind: 'pick', seat: 1 });
    state = run(state, { type: 'pick', token: 'robot' });
    expect(expectedMove(state)).toBeNull();

    state = raceReducer(state, { type: 'start' });
    expect(expectedMove(state)).toEqual({ kind: 'spin', player: 0 });
    state = raceReducer(state, { type: 'spin', player: 0, value: 1 });
    expect(expectedMove(state)).toBeNull();
    state = raceReducer(state, { type: 'spun', player: 0 });
    expect(expectedMove(state)).toEqual({ kind: 'hop', player: 0 });
    state = raceReducer(state, { type: 'hop', player: 0 });
    expect(expectedMove(state)).toBeNull();
    state = run(state, landed(state), { type: 'turnPassed' });
    expect(state.active).toBe(1);
    expect(expectedMove(state)).toBeNull();
  });
});

describe('the robot-ninja', () => {
  it('spins and hops on its own turn, waiting for each landing', () => {
    let state = { ...started('green', 'robot'), active: 1 };
    expect(nextRobotMove(state)).toMatchObject({ move: 'spin', player: 1 });

    state = raceReducer(state, { type: 'spin', player: 1, value: 2 });
    expect(nextRobotMove(state)).toBeNull();
    state = raceReducer(state, { type: 'spun', player: 1 });
    expect(nextRobotMove(state)).toMatchObject({ move: 'hop', player: 1 });
    state = raceReducer(state, { type: 'hop', player: 1 });
    expect(nextRobotMove(state)).toBeNull();
    state = raceReducer(state, landed(state));
    expect(nextRobotMove(state)).toMatchObject({ move: 'hop', player: 1 });
    state = run(state, { type: 'hop', player: 1 });
    state = raceReducer(state, landed(state));
    expect(state.phase).toEqual({ name: 'nextTurn' });
    expect(nextRobotMove(state)).toBeNull();
  });

  it('never moves for a person', () => {
    const state = started('green', 'robot');
    expect(nextRobotMove(state)).toBeNull();
    expect(nextRobotMove(spinTo(state, 2))).toBeNull();
  });
});

/**
 * Plays a whole race the way the screen does: people's moves come from `person`, the robot's
 * from `nextRobotMove`, spins from a seeded generator, and every animation ends at once.
 */
function playRace(
  first: TokenId,
  second: TokenId,
  config = { squares: 10, spinnerMax: 2 },
  seed = 1,
): { final: RaceState; turns: { player: number; spin: number; from: number; to: number }[] } {
  const rng: Rng = createRng(seed);
  let state = run(
    initialRace(config),
    { type: 'pick', token: first },
    { type: 'pick', token: second },
    { type: 'start' },
  );
  const turns: { player: number; spin: number; from: number; to: number }[] = [];
  let from = 0;
  for (let step = 0; step < 2000 && state.phase.name !== 'finished'; step++) {
    const { phase } = state;
    const robot = nextRobotMove(state);
    const person = expectedMove(state);
    let action: RaceAction;
    if (phase.name === 'spinning') {
      action = { type: 'spun', player: state.active };
    } else if (phase.name === 'hopping' && phase.airborne) {
      action = landed(state);
    } else if (phase.name === 'nextTurn') {
      action = { type: 'turnPassed' };
    } else if (robot) {
      expect(person).toBeNull();
      action =
        robot.move === 'spin'
          ? { type: 'spin', player: robot.player, value: randomInt(1, config.spinnerMax, rng) }
          : { type: 'hop', player: robot.player };
    } else if (person?.kind === 'spin') {
      action = { type: 'spin', player: person.player, value: randomInt(1, config.spinnerMax, rng) };
    } else if (person?.kind === 'hop') {
      action = { type: 'hop', player: person.player };
    } else {
      throw new Error(`Stuck in ${phase.name}`);
    }
    const before = state;
    state = raceReducer(state, action);
    expect(state).not.toBe(before);
    if (before.phase.name === 'ready' && state.phase.name === 'spinning') {
      from = player(state, state.active).square;
    }
    if (
      before.phase.name === 'hopping' &&
      (state.phase.name === 'nextTurn' || state.phase.name === 'finished')
    ) {
      turns.push({
        player: state.active,
        spin: before.phase.spin,
        from,
        to: player(state, state.active).square,
      });
    }
  }
  return { final: state, turns };
}

describe('a whole race', () => {
  it('runs with the robot in seat 1 too, taking turns with the person', () => {
    const { final, turns } = playRace('robot', 'teal');
    expect(final.phase.name).toBe('finished');
    expect(turns.length).toBeGreaterThan(2);
    turns.forEach((turn, i) => expect(turn.player).toBe(i % 2));
  });

  for (const config of LEVELS) {
    it(`moves exactly the spin each turn, capped at the pizza (${config.squares} squares, spinner ${config.spinnerMax})`, () => {
      for (const seed of [1, 2, 3, 4, 5]) {
        const { final, turns } = playRace('green', 'robot', config, seed);
        expect(final.phase.name).toBe('finished');
        const winner = final.phase.name === 'finished' ? final.phase.winner : -1;
        expect(player(final, winner).square).toBe(config.squares);
        for (const [i, turn] of turns.entries()) {
          expect(turn.player).toBe(i % 2);
          expect(turn.spin).toBeGreaterThanOrEqual(1);
          expect(turn.spin).toBeLessThanOrEqual(config.spinnerMax);
          expect(turn.to - turn.from).toBe(Math.min(turn.spin, config.squares - turn.from));
        }
        expect(turns.at(-1)?.to).toBe(config.squares);
        expect(player(final, 1 - winner).square).toBeLessThan(config.squares);
      }
    });
  }

  it('is the same race every time with the same seed', () => {
    expect(playRace('pink', 'robot', levelConfig(1), 7)).toEqual(
      playRace('pink', 'robot', levelConfig(1), 7),
    );
  });
});
