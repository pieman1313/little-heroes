import { describe, expect, it } from 'vitest';
import { random } from '@kit';
import { buildRound, recapWords, type Round } from './round';
import {
  askedSoFar,
  metSoFar,
  rateRound,
  reduce,
  roundNote,
  startState,
  type GameEvent,
  type GameState,
  type Tally,
} from './state';
import { word } from './words';

const round: Round = buildRound({
  words: {},
  round: 1,
  level: 1,
  groupsOff: [],
  photos: {},
  rng: random('state-test'),
});

function run(state: GameState, ...events: GameEvent[]): GameState {
  return events.reduce(reduce, state);
}

const wrongCard = (state: GameState) => {
  const call = state.round.calls[state.call];
  return call ? (call.target + 1) % call.cards.length : -1;
};
const rightCard = (state: GameState) => state.round.calls[state.call]?.target ?? -1;

/** From a call's start (meet or asking) to its cards being bright. */
function toChoosing(state: GameState): GameState {
  let next = state;
  if (next.phase === 'meet') next = run(next, { type: 'spoken' }, { type: 'tapMeet' });
  return run(next, { type: 'spoken' });
}

/** Plays a call right on the first try, to the next call. */
function findIt(state: GameState): GameState {
  const choosing = toChoosing(state);
  return run(
    choosing,
    { type: 'tapCard', card: rightCard(choosing) },
    { type: 'spoken' },
    { type: 'nextCall' },
  );
}

describe('the round reducer', () => {
  it('starts with the clips loading, then meets the first new word', () => {
    const state = startState(round);
    expect(state.phase).toBe('start');
    const begun = run(state, { type: 'begin' });
    expect(begun.phase).toBe('meet');
    expect(begun.meetReady).toBe(false);
    expect(begun.call).toBe(0);
  });

  it('ignores a tap on the new word until the hero has said it', () => {
    const meet = run(startState(round), { type: 'begin' });
    expect(run(meet, { type: 'tapMeet' })).toBe(meet);
    const ready = run(meet, { type: 'spoken' });
    expect(ready.meetReady).toBe(true);
    const asking = run(ready, { type: 'tapMeet' });
    expect(asking.phase).toBe('asking');
    expect(asking.ask).toBe('question');
  });

  it('ignores card taps and the ear button while she asks', () => {
    const asking = run(
      startState(round),
      { type: 'begin' },
      { type: 'spoken' },
      { type: 'tapMeet' },
    );
    expect(run(asking, { type: 'tapCard', card: rightCard(asking) })).toBe(asking);
    expect(run(asking, { type: 'askAgain' })).toBe(asking);
    expect(run(asking, { type: 'spoken' }).phase).toBe('choosing');
  });

  it('wiggles a wrong card and asks again, with nothing else lost', () => {
    const choosing = toChoosing(run(startState(round), { type: 'begin' }));
    const card = wrongCard(choosing);
    const again = run(choosing, { type: 'tapCard', card });
    expect(again.phase).toBe('asking');
    expect(again.ask).toBe('again');
    expect(again.wiggle).toEqual({ card, n: 1 });
    expect(again.glow).toBe(false);
    expect(again.tallies[0]).toEqual({ wrong: 1, helped: false });
    expect(again.found).toBe(0);
  });

  it('makes the right card glow after two misses in a row, and says the word on its own', () => {
    const choosing = toChoosing(run(startState(round), { type: 'begin' }));
    const card = wrongCard(choosing);
    const once = run(choosing, { type: 'tapCard', card }, { type: 'spoken' });
    const twice = run(once, { type: 'tapCard', card });
    expect(twice.glow).toBe(true);
    expect(twice.ask).toBe('word');
    expect(twice.wiggle?.n).toBe(2);
    expect(twice.tallies[0]).toEqual({ wrong: 2, helped: true });
  });

  it('finds the right card, then moves on to the next call', () => {
    const choosing = toChoosing(run(startState(round), { type: 'begin' }));
    const found = run(choosing, { type: 'tapCard', card: rightCard(choosing) });
    expect(found.phase).toBe('found');
    expect(found.found).toBe(1);
    expect(run(found, { type: 'tapCard', card: 0 })).toBe(found);
    const next = run(found, { type: 'spoken' });
    expect(next.phase).toBe('next');
    const second = run(next, { type: 'nextCall' });
    expect(second.call).toBe(1);
    expect(second.phase).toBe(round.calls[1]?.meet ? 'meet' : 'asking');
    expect(second.misses).toBe(0);
    expect(second.glow).toBe(false);
  });

  it('asks again from the ear button, and counts the idle hand as help', () => {
    const choosing = toChoosing(run(startState(round), { type: 'begin' }));
    const again = run(choosing, { type: 'askAgain' });
    expect(again.phase).toBe('asking');
    expect(again.asks).toBe(choosing.asks + 1);
    const hinted = run(choosing, { type: 'hint' });
    expect(hinted.tallies[0]).toEqual({ wrong: 0, helped: true });
  });

  it('plays ten calls, the recap, a quiet moment and bye-bye, then ends', () => {
    let state = run(startState(round), { type: 'begin' });
    for (let i = 0; i < round.calls.length; i++) state = findIt(state);
    expect(state.phase).toBe('recap');
    expect(state.found).toBe(10);
    const words = recapWords(round, 10);
    for (let i = 0; i < words.length; i++) {
      expect(state.recap).toBe(i);
      state = run(state, { type: 'spoken' });
    }
    expect(state.recap).toBe(words.length);
    expect(run(state, { type: 'spoken' })).toBe(state);
    state = run(state, { type: 'recapDone' });
    expect(state.recap).toBe(words.length + 1);
    state = run(state, { type: 'spoken' });
    expect(state.phase).toBe('done');
    expect(rateRound(state.tallies)).toBe('great');
  });

  it('tells the scheduler which words were met and how each find went', () => {
    let state = run(startState(round), { type: 'begin' });
    expect(metSoFar(state)).toEqual(['cat']);
    state = findIt(state);
    const choosing = toChoosing(state);
    state = run(
      choosing,
      { type: 'tapCard', card: wrongCard(choosing) },
      { type: 'spoken' },
      { type: 'tapCard', card: rightCard(choosing) },
    );
    expect(metSoFar(state)).toEqual(['cat', 'dog']);
    expect(askedSoFar(state)).toEqual([
      { word: 'cat', outcome: 'first' },
      { word: 'dog', outcome: 'missed' },
    ]);
  });
});

describe('rating a round', () => {
  const tallies = (...calls: [number, boolean][]): Tally[] =>
    calls.map(([wrong, helped]) => ({ wrong, helped }));
  const clean = Array.from({ length: 10 }, (): [number, boolean] => [0, false]);

  it('is great with at most one wrong tap and no help', () => {
    expect(rateRound(tallies(...clean))).toBe('great');
    expect(rateRound(tallies([1, false], ...clean.slice(1)))).toBe('great');
  });

  it('is ok with a little more', () => {
    expect(rateRound(tallies([1, false], [1, false], ...clean.slice(2)))).toBe('ok');
    expect(rateRound(tallies([0, true], ...clean.slice(1)))).toBe('ok');
    expect(rateRound(tallies([2, true], [0, true], [1, false], ...clean.slice(3)))).toBe('ok');
  });

  it('is hard with wrong taps in 4 calls, or help in 3', () => {
    expect(
      rateRound(tallies([1, false], [1, false], [1, false], [1, false], ...clean.slice(4))),
    ).toBe('hard');
    expect(rateRound(tallies([0, true], [0, true], [0, true], ...clean.slice(3)))).toBe('hard');
  });

  it('writes a short note for the grown-up', () => {
    const note = roundNote(
      round,
      tallies([0, false], [1, false], ...clean.slice(2)),
      (id) => word(id).text,
    );
    expect(note).toBe(
      `9 of 10 found on the first try; new words: cat, dog, fish, duck; tricky: ${word(round.calls[1]?.word ?? '').text}.`,
    );
  });
});
