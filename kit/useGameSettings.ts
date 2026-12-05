import { useCallback, useMemo } from 'react';
import { readStored, storageKeys, useStored, writeStored } from './storage';

/**
 * A small persisted settings object for a game, stored under `game:<gameId>:settings`.
 * `defaults` must be plain JSON data; stored values override them field by field.
 *
 * ```ts
 * const [settings, update] = useGameSettings('number-race', { players: ['green', 'robot'] });
 * update({ players: ['pink', 'robot'] });
 * ```
 */
export function useGameSettings<T extends object>(
  gameId: string,
  defaults: T,
): [T, (patch: Partial<T>) => void] {
  const key = storageKeys.game(gameId, 'settings');
  const stored = useStored<Partial<T>>(key);
  const defaultsJson = JSON.stringify(defaults);
  const settings = useMemo(
    () => ({ ...(JSON.parse(defaultsJson) as T), ...(stored ?? {}) }),
    [defaultsJson, stored],
  );
  const update = useCallback(
    (patch: Partial<T>) =>
      void writeStored(key, { ...(readStored<Partial<T>>(key) ?? {}), ...patch }),
    [key],
  );
  return [settings, update];
}
