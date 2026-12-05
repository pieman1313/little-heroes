import { normalizeName, normalizeWords } from './names';
import { readStored, storageKeys, useStored, writeStored } from './storage';

/** What the parent area stores under `profile`: exactly what the grown-up typed. */
export interface StoredProfile {
  childName: string;
  words: string[];
}

/** The child's name and extra words, normalized and ready for games. */
export interface Profile {
  readonly childName: string;
  readonly words: readonly string[];
}

const EMPTY_PROFILE: Profile = Object.freeze({ childName: '', words: Object.freeze([]) });
const normalized = new WeakMap<object, Profile>();

/** Normalizes a stored profile, returning the same object for the same stored value. */
export function toProfile(stored: Partial<StoredProfile> | undefined): Profile {
  if (!stored || typeof stored !== 'object') return EMPTY_PROFILE;
  let profile = normalized.get(stored);
  if (!profile) {
    profile = Object.freeze({
      childName: normalizeName(typeof stored.childName === 'string' ? stored.childName : ''),
      words: Object.freeze(normalizeWords(Array.isArray(stored.words) ? stored.words : [])),
    });
    normalized.set(stored, profile);
  }
  return profile;
}

/** `{ childName, words }` from the parent area, normalized (see `normalizeName`). */
export function useProfile(): Profile {
  return toProfile(useStored<Partial<StoredProfile>>(storageKeys.profile));
}

function toStoredProfile(stored: Partial<StoredProfile> | undefined): StoredProfile {
  return {
    childName: typeof stored?.childName === 'string' ? stored.childName : '',
    words: Array.isArray(stored?.words) ? stored.words : [],
  };
}

/** The raw profile, as typed, for the parent area's inputs. */
export function useStoredProfile(): StoredProfile {
  return toStoredProfile(useStored<Partial<StoredProfile>>(storageKeys.profile));
}

/** Changes the stored profile, starting from its latest value. */
export function updateProfile(change: (current: StoredProfile) => StoredProfile): Promise<void> {
  const current = toStoredProfile(readStored<Partial<StoredProfile>>(storageKeys.profile));
  return writeStored(storageKeys.profile, change(current));
}
