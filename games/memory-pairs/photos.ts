import { useEffect, useState } from 'react';

const NONE: readonly string[] = Object.freeze([]);

/** Gives up on a photo that hasn't decoded by then: a hero takes its place. */
const DECODE_TIMEOUT_MS = 4000;

function decodePhoto(url: string): Promise<string | null> {
  const image = new Image();
  image.src = url;
  const decoded = image.decode().then(
    () => url,
    () => null,
  );
  const timeout = new Promise<null>((resolve) =>
    setTimeout(() => resolve(null), DECODE_TIMEOUT_MS),
  );
  return Promise.race([decoded, timeout]);
}

/**
 * The photos that decoded, so a flip never shows a blank card; `null` while the first ones
 * load. If the list changes later, the last decoded list stays until the new one is ready,
 * so a round in play is never taken down. A photo that can't be decoded is left out, and
 * heroes fill its place.
 */
export function useLoadedPhotos(urls: readonly string[]): readonly string[] | null {
  const [loaded, setLoaded] = useState<readonly string[]>();

  useEffect(() => {
    if (urls.length === 0) return;
    let cancelled = false;
    void Promise.all(urls.map(decodePhoto)).then((results) => {
      if (!cancelled) {
        setLoaded(results.filter((url): url is string => url !== null));
      }
    });
    return () => {
      cancelled = true;
    };
  }, [urls]);

  if (urls.length === 0) return NONE;
  return loaded ?? null;
}
