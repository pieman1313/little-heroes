import { useMemo } from 'react';
import { readStored, storageKeys, storedKeys, useStored, writeStored } from './storage';

/**
 * One photo in My Pictures: cropped square, at most 800 px, JPEG. The bytes are kept as an
 * ArrayBuffer because WebKit can't store Blobs in IndexedDB in ephemeral sessions (private
 * browsing, test browsers).
 */
export interface StoredPicture {
  id: string;
  bytes: ArrayBuffer;
  type: string;
  createdAt: number;
}

const NO_URLS: readonly string[] = Object.freeze([]);
const NO_PICTURES: readonly StoredPicture[] = Object.freeze([]);
const NO_IDS: readonly string[] = Object.freeze([]);

/** One object URL per picture for the whole session, revoked when the picture is deleted. */
const urls = new Map<string, { bytes: ArrayBuffer; url: string }>();

export function pictureUrl(picture: StoredPicture): string {
  const known = urls.get(picture.id);
  if (known && known.bytes === picture.bytes) return known.url;
  if (known) URL.revokeObjectURL(known.url);
  const url = URL.createObjectURL(new Blob([picture.bytes], { type: picture.type }));
  urls.set(picture.id, { bytes: picture.bytes, url });
  return url;
}

function forgetUrl(id: string): void {
  const known = urls.get(id);
  if (known) URL.revokeObjectURL(known.url);
  urls.delete(id);
}

const isPicture = (item: unknown): item is StoredPicture =>
  !!item &&
  typeof (item as StoredPicture).id === 'string' &&
  (item as StoredPicture).bytes instanceof ArrayBuffer;

/** The stored photos, skipping anything malformed (a photo is never worth a crash). */
const checked = new WeakMap<object, readonly StoredPicture[]>();
function asPictures(value: unknown): readonly StoredPicture[] {
  if (!Array.isArray(value)) return NO_PICTURES;
  let pictures = checked.get(value);
  if (!pictures) {
    pictures = value.every(isPicture) ? value : value.filter(isPicture);
    checked.set(value, pictures);
  }
  return pictures;
}

function asIds(value: unknown): readonly string[] {
  return Array.isArray(value) ? (value as string[]) : NO_IDS;
}

/**
 * Object URLs of the photos assigned to a picture slot, in the parent's order;
 * `[]` when there are none. Use them as `<img src>` (or SVG `<image href>`).
 */
export function usePictures(gameId: string, slotId: string): readonly string[] {
  const pictures = asPictures(useStored(storageKeys.pictures));
  const ids = asIds(useStored(storageKeys.slot(gameId, slotId)));
  return useMemo(() => {
    if (ids.length === 0 || pictures.length === 0) return NO_URLS;
    const byId = new Map(pictures.map((picture) => [picture.id, picture]));
    const found = ids.flatMap((id) => {
      const picture = byId.get(id);
      return picture ? [pictureUrl(picture)] : [];
    });
    return found.length ? found : NO_URLS;
  }, [pictures, ids]);
}

/** Every photo in My Pictures, newest first, for the parent area. */
export function usePictureLibrary(): readonly StoredPicture[] {
  return asPictures(useStored(storageKeys.pictures));
}

/** The ids assigned to one slot, for the parent area. */
export function useSlotIds(gameId: string, slotId: string): readonly string[] {
  return asIds(useStored(storageKeys.slot(gameId, slotId)));
}

function newId(): string {
  return typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

export async function addPicture(image: Blob): Promise<StoredPicture> {
  const picture: StoredPicture = {
    id: newId(),
    bytes: await image.arrayBuffer(),
    type: image.type || 'image/jpeg',
    createdAt: Date.now(),
  };
  await writeStored(storageKeys.pictures, [
    picture,
    ...asPictures(readStored(storageKeys.pictures)),
  ]);
  return picture;
}

/** Deletes a photo and takes it out of every picture slot. */
export async function deletePicture(id: string): Promise<void> {
  const pictures = asPictures(readStored(storageKeys.pictures));
  const writes = [
    writeStored(
      storageKeys.pictures,
      pictures.filter((picture) => picture.id !== id),
    ),
  ];
  for (const key of storedKeys()) {
    if (!key.startsWith('slots:')) continue;
    const ids = asIds(readStored(key));
    if (ids.includes(id)) {
      writes.push(
        writeStored(
          key,
          ids.filter((other) => other !== id),
        ),
      );
    }
  }
  forgetUrl(id);
  await Promise.all(writes);
}

/** Changes the ids assigned to a slot, starting from their latest value. */
export function updateSlotIds(
  gameId: string,
  slotId: string,
  change: (current: readonly string[]) => readonly string[],
): Promise<void> {
  const key = storageKeys.slot(gameId, slotId);
  return writeStored(key, [...change(asIds(readStored(key)))]);
}
