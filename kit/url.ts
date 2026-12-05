/**
 * Reads a URL parameter from the hash route's query (`#/play/x?seed=4`) or, failing that,
 * from the page's query string (`?seed=4#/play/x`).
 */
export function urlParam(name: string): string | null {
  if (typeof location === 'undefined') return null;
  return paramFrom(location, name);
}

/** The pure part of `urlParam`, for tests. */
export function paramFrom(url: { search: string; hash: string }, name: string): string | null {
  const hashQuery = url.hash.includes('?') ? url.hash.slice(url.hash.indexOf('?') + 1) : '';
  return new URLSearchParams(hashQuery).get(name) ?? new URLSearchParams(url.search).get(name);
}
