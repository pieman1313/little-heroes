import { createStore, del, entries, set, type UseStore } from 'idb-keyval';
import { useCallback, useSyncExternalStore } from 'react';

/**
 * Everything personal stays in the tablet's IndexedDB (database `little-heroes`, store `kv`).
 * The app loads every key into memory before the first screen, so hooks read synchronously;
 * writes update memory at once and are saved to IndexedDB right away.
 */
export const storageKeys = {
  profile: 'profile',
  pictures: 'pictures',
  settings: 'settings',
  app: 'app',
  playTime: 'playtime',
  slot: (gameId: string, slotId: string) => `slots:${gameId}:${slotId}`,
  progress: (gameId: string) => `progress:${gameId}`,
  game: (gameId: string, key: string) => `game:${gameId}:${key}`,
};

export const DB_NAME = 'little-heroes';
export const STORE_NAME = 'kv';

let store: UseStore | undefined;
const getStore = () => (store ??= createStore(DB_NAME, STORE_NAME));

const cache = new Map<string, unknown>();
/** Keys written or removed before the initial load finished: the load must not undo them. */
const touched = new Set<string>();
const listeners = new Map<string, Set<() => void>>();
let loading: Promise<void> | undefined;
let loaded = false;

function notify(key: string): void {
  listeners.get(key)?.forEach((listener) => listener());
}

function warn(error: unknown): void {
  console.warn('[storage]', error);
}

/** Loads every stored key into memory. Safe to call more than once. */
export function loadStorage(): Promise<void> {
  loading ??= entries(getStore())
    .then((all) => {
      for (const [key, value] of all) {
        if (typeof key === 'string' && !touched.has(key)) cache.set(key, value);
      }
    })
    .catch(warn)
    .finally(() => {
      loaded = true;
      for (const key of listeners.keys()) notify(key);
    });
  return loading;
}

export function isStorageLoaded(): boolean {
  return loaded;
}

/** The value in memory for `key`, or `undefined`. */
export function readStored<T>(key: string): T | undefined {
  return cache.get(key) as T | undefined;
}

/** Stores `value` under `key`: memory and listeners now, IndexedDB right after. */
export function writeStored(key: string, value: unknown): Promise<void> {
  if (!loaded) touched.add(key);
  cache.set(key, value);
  notify(key);
  return set(key, value, getStore()).catch(warn);
}

export function removeStored(key: string): Promise<void> {
  if (!loaded) touched.add(key);
  cache.delete(key);
  notify(key);
  return del(key, getStore()).catch(warn);
}

/** Every key in memory, for clean-ups such as removing a deleted picture from all slots. */
export function storedKeys(): string[] {
  return [...cache.keys()];
}

export function subscribeStored(key: string, listener: () => void): () => void {
  let group = listeners.get(key);
  if (!group) listeners.set(key, (group = new Set()));
  group.add(listener);
  return () => {
    group.delete(listener);
  };
}

/** Subscribes a component to one stored key. Returns `undefined` while there's no value. */
export function useStored<T>(key: string): T | undefined {
  const subscribe = useCallback((listener: () => void) => subscribeStored(key, listener), [key]);
  return useSyncExternalStore(subscribe, () => readStored<T>(key));
}
