import { describe, expect, it } from 'vitest';
import { dayKey, isTimeUp, playTimeToday, remainingMs, withBonus, withUsage } from './playtime';

const MINUTE = 60_000;
const morning = new Date(2026, 11, 5, 9, 30);
const nextMorning = new Date(2026, 11, 6, 8, 0);

describe('play time', () => {
  it('keys records by the local date', () => {
    expect(dayKey(morning)).toBe('2026-12-05');
    expect(dayKey(new Date(2026, 0, 2, 23, 59))).toBe('2026-01-02');
  });

  it('starts every day fresh', () => {
    const today = withUsage(playTimeToday(undefined, morning), 25 * MINUTE);
    expect(playTimeToday(today, morning).usedMs).toBe(25 * MINUTE);
    expect(playTimeToday(today, nextMorning)).toEqual({
      day: '2026-12-06',
      usedMs: 0,
      bonusMinutes: 0,
    });
  });

  it('has no limit unless minutes per day are set', () => {
    const today = withUsage(playTimeToday(undefined, morning), 600 * MINUTE);
    expect(remainingMs(undefined, today)).toBe(Infinity);
    expect(isTimeUp(undefined, today)).toBe(false);
    expect(isTimeUp(0, today)).toBe(false);
  });

  it('is up once the minutes are used', () => {
    const start = playTimeToday(undefined, morning);
    expect(isTimeUp(30, withUsage(start, 29 * MINUTE))).toBe(false);
    expect(remainingMs(30, withUsage(start, 29 * MINUTE))).toBe(MINUTE);
    expect(isTimeUp(30, withUsage(start, 30 * MINUTE))).toBe(true);
  });

  it('lets a grown-up add time', () => {
    const used = withUsage(playTimeToday(undefined, morning), 30 * MINUTE);
    expect(isTimeUp(30, used)).toBe(true);
    expect(isTimeUp(30, withBonus(used, 10))).toBe(false);
    expect(remainingMs(30, withBonus(used, 10))).toBe(10 * MINUTE);
  });

  it('reads malformed records defensively', () => {
    expect(playTimeToday({ day: '2026-12-05', usedMs: 'lots' }, morning)).toEqual({
      day: '2026-12-05',
      usedMs: 0,
      bonusMinutes: 0,
    });
  });
});
