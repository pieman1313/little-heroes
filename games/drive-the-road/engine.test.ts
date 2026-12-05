import { describe, expect, it } from 'vitest';
import { engineTone } from './engine';

describe('the engine hum', () => {
  it('is silent unless he is driving', () => {
    expect(engineTone(false, 0).gain).toBe(0);
    expect(engineTone(false, 600).gain).toBe(0);
  });

  it('hums quietly while he drives, higher and a little louder with speed', () => {
    const idle = engineTone(true, 0);
    const slow = engineTone(true, 200);
    const fast = engineTone(true, 800);
    expect(idle.gain).toBeGreaterThan(0);
    expect(slow.frequency).toBeGreaterThan(idle.frequency);
    expect(fast.frequency).toBeGreaterThan(slow.frequency);
    expect(fast.gain).toBeGreaterThan(slow.gain);
    expect(fast.brightness).toBeGreaterThan(slow.brightness);
  });

  it('stays soft and low however fast he goes', () => {
    const flat = engineTone(true, 10_000);
    expect(flat).toEqual(engineTone(true, 900));
    expect(flat.gain).toBeLessThanOrEqual(0.08);
    expect(flat.frequency).toBeLessThan(200);
    expect(engineTone(true, -50)).toEqual(engineTone(true, 0));
  });
});
