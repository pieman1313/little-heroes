import { readStored, storageKeys, useStored, writeStored } from './storage';

/** What `settings` holds. Volumes go from 0 to 1. */
export interface Settings {
  volume: number;
  musicVolume: number;
  /** Play time per day; no limit when unset. */
  dailyMinutes?: number;
}

export const DEFAULT_SETTINGS: Readonly<Settings> = Object.freeze({
  volume: 0.8,
  musicVolume: 0.6,
});

const merged = new WeakMap<object, Settings>();

export function toSettings(stored: Partial<Settings> | undefined): Settings {
  if (!stored || typeof stored !== 'object') return DEFAULT_SETTINGS;
  let settings = merged.get(stored);
  if (!settings) {
    settings = { ...DEFAULT_SETTINGS, ...stored };
    merged.set(stored, settings);
  }
  return settings;
}

export function getSettings(): Settings {
  return toSettings(readStored<Partial<Settings>>(storageKeys.settings));
}

export function useSettings(): Settings {
  return toSettings(useStored<Partial<Settings>>(storageKeys.settings));
}

export function updateSettings(patch: Partial<Settings>): Promise<void> {
  return writeStored(storageKeys.settings, { ...getSettings(), ...patch });
}
