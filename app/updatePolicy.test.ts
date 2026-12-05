import { describe, expect, it } from 'vitest';
import { canApplyUpdate } from './updatePolicy';

describe('the update policy', () => {
  it('applies a waiting update on the home screen', () => {
    expect(canApplyUpdate({ route: 'home', waiting: true, gateOpen: false })).toBe(true);
  });

  it('never applies one during a game or in the parent area', () => {
    for (const route of ['play', 'parent', 'kit']) {
      expect(canApplyUpdate({ route, waiting: true, gateOpen: false })).toBe(false);
    }
  });

  it('waits while a grown-up is answering the gate', () => {
    expect(canApplyUpdate({ route: 'home', waiting: true, gateOpen: true })).toBe(false);
  });

  it('does nothing without a waiting update', () => {
    expect(canApplyUpdate({ route: 'home', waiting: false, gateOpen: false })).toBe(false);
  });
});
