import { describe, expect, it } from 'vitest';
import { roundNote, type ShapeReport } from './notes';

const shape = (label: string, departures = 0, slow = false): ShapeReport => ({
  label,
  departures,
  slow,
});

describe('the note about a round', () => {
  it('says when every shape was driven cleanly', () => {
    expect(
      roundNote([shape('line down'), shape('corner'), shape('rails'), shape('waves')], 'shape'),
    ).toBe('All 4 shapes driven cleanly.');
    expect(roundNote([shape('letter A'), shape('letter N'), shape('letter A')], 'letter')).toBe(
      'All 3 letters driven cleanly.',
    );
  });

  it('says how often the finger left the road, and where', () => {
    expect(roundNote([shape('circle', 1), shape('cross')], 'shape')).toBe(
      'Left the road once, on the circle.',
    );
    expect(roundNote([shape('circle', 2), shape('cross')], 'shape')).toBe(
      'Left the road twice, all on the circle.',
    );
    expect(roundNote([shape('square'), shape('circle', 2), shape('cross', 1)], 'shape')).toBe(
      'Left the road 3 times, mostly on the circle.',
    );
    expect(roundNote([shape('circle', 1), shape('cross', 1), shape('X', 2)], 'shape')).toBe(
      'Left the road 4 times, on the X, the circle and the cross.',
    );
    expect(
      roundNote(
        [shape('V', 1), shape('zigzag', 1), shape('triangle', 1), shape('square', 1)],
        'shape',
      ),
    ).toBe('Left the road 4 times, on 4 different shapes.');
  });

  it('counts a letter that comes twice together', () => {
    expect(
      roundNote([shape('letter A', 1), shape('letter N'), shape('letter A', 2)], 'letter'),
    ).toBe('Left the road 3 times, all on the letter A.');
  });

  it('says which shapes took a while', () => {
    expect(
      roundNote(
        [
          shape('waves'),
          shape('circle', 0, true),
          shape('cross'),
          shape('slant down to the right'),
        ],
        'shape',
      ),
    ).toBe('All 4 shapes driven without leaving the road. Took a while on the circle.');
    expect(roundNote([shape('square', 1, true), shape('X', 0, true)], 'shape')).toBe(
      'Left the road once, on the square. Took a while on the square and the X.',
    );
    expect(
      roundNote(
        ['V', 'zigzag', 'triangle', 'square'].map((label) => shape(label, 0, true)),
        'shape',
      ),
    ).toBe('All 4 shapes driven without leaving the road. Took a while on 4 shapes.');
  });

  it('stays short', () => {
    const busy = ['a', 'b', 'c', 'd', 'e'].map((label) => shape(`shape ${label}`, 3, true));
    expect(roundNote(busy, 'shape').length).toBeLessThan(100);
  });
});
