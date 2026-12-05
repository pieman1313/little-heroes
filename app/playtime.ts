import { useEffect, useState } from 'react';
import { readStored, storageKeys, useStored, writeStored } from '@kit/storage';
import { useSettings } from '@kit/settings';

/** What `playtime` holds: today's play, reset every day. */
export interface PlayTime {
  /** Local date, `YYYY-MM-DD`. */
  day: string;
  usedMs: number;
  /** Extra minutes a grown-up added today. */
  bonusMinutes: number;
}

const MINUTE = 60_000;

export function dayKey(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Today's record; a record from another day counts as a fresh one. */
export function playTimeToday(stored: unknown, now: Date): PlayTime {
  const day = dayKey(now);
  const record = stored as Partial<PlayTime> | undefined;
  if (!record || record.day !== day) return { day, usedMs: 0, bonusMinutes: 0 };
  return {
    day,
    usedMs: Math.max(0, Number(record.usedMs) || 0),
    bonusMinutes: Math.max(0, Number(record.bonusMinutes) || 0),
  };
}

/** Milliseconds left today; `Infinity` without a daily limit. */
export function remainingMs(dailyMinutes: number | undefined, today: PlayTime): number {
  if (dailyMinutes === undefined || dailyMinutes <= 0) return Infinity;
  return Math.max(0, (dailyMinutes + today.bonusMinutes) * MINUTE - today.usedMs);
}

export function isTimeUp(dailyMinutes: number | undefined, today: PlayTime): boolean {
  return remainingMs(dailyMinutes, today) <= 0;
}

export function withUsage(today: PlayTime, ms: number): PlayTime {
  return { ...today, usedMs: today.usedMs + Math.max(0, ms) };
}

export function withBonus(today: PlayTime, minutes: number): PlayTime {
  return { ...today, bonusMinutes: today.bonusMinutes + minutes };
}

function update(change: (today: PlayTime) => PlayTime): Promise<void> {
  const today = playTimeToday(readStored(storageKeys.playTime), new Date());
  return writeStored(storageKeys.playTime, change(today));
}

export const addPlayTime = (ms: number) => update((today) => withUsage(today, ms));
export const addBonusMinutes = (minutes: number) => update((today) => withBonus(today, minutes));
export const resetPlayTimeToday = () =>
  update((today) => ({ ...today, usedMs: 0, bonusMinutes: 0 }));

/** Counts play while `active` (a game is open) and the app is visible. */
export function usePlayTimeTracker(active: boolean): void {
  useEffect(() => {
    if (!active) return;
    let last = performance.now();
    let pending = 0;
    const measure = () => {
      const now = performance.now();
      // A long gap means the tablet slept: count at most one interval of it.
      if (document.visibilityState === 'visible') pending += Math.min(now - last, 20_000);
      last = now;
    };
    const flush = () => {
      measure();
      if (pending >= 1000) {
        void addPlayTime(pending);
        pending = 0;
      }
    };
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') flush();
      else last = performance.now();
    };
    const timer = window.setInterval(flush, 15_000);
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', flush);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', flush);
      flush();
    };
  }, [active]);
}

/** Today's play time and limit, refreshed every 30 seconds and on every change. */
export function usePlayTime(): {
  today: PlayTime;
  dailyMinutes: number | undefined;
  timeUp: boolean;
} {
  const { dailyMinutes } = useSettings();
  const stored = useStored(storageKeys.playTime);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);
  const today = playTimeToday(stored, new Date(now));
  return { today, dailyMinutes, timeUp: isTimeUp(dailyMinutes, today) };
}
