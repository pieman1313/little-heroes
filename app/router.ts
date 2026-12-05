import { useSyncExternalStore } from 'react';

export const PARENT_PAGES = ['child', 'pictures', 'games', 'sound', 'playtime', 'about'] as const;
export type ParentPage = (typeof PARENT_PAGES)[number];

export type Route =
  | { name: 'home' }
  | { name: 'play'; gameId: string }
  | { name: 'parent'; page: ParentPage; gameId?: string }
  | { name: 'kit' };

function decode(part: string): string {
  try {
    return decodeURIComponent(part);
  } catch {
    return part;
  }
}

/**
 * Hash routes: `#/` home, `#/play/<game-id>`, `#/parent/<page>` (and
 * `#/parent/games/<game-id>`), plus `#/dev/kit` in development. Anything after `?` is left
 * for the screen itself (for example `?seed=4`).
 */
export function parseRoute(hash: string): Route {
  const path = hash.replace(/^#/, '').split('?')[0] ?? '';
  const [first, second, third] = path.split('/').filter(Boolean).map(decode);
  if (first === 'play' && second) return { name: 'play', gameId: second };
  if (first === 'parent') {
    const page = (PARENT_PAGES as readonly string[]).includes(second ?? '')
      ? (second as ParentPage)
      : 'child';
    return page === 'games' && third
      ? { name: 'parent', page, gameId: third }
      : { name: 'parent', page };
  }
  if (first === 'dev' && second === 'kit') return { name: 'kit' };
  return { name: 'home' };
}

export function routePath(route: Route): string {
  switch (route.name) {
    case 'home':
      return '/';
    case 'play':
      return `/play/${encodeURIComponent(route.gameId)}`;
    case 'parent':
      return route.gameId
        ? `/parent/${route.page}/${encodeURIComponent(route.gameId)}`
        : `/parent/${route.page}`;
    case 'kit':
      return '/dev/kit';
  }
}

let lastHash: string | undefined;
let lastRoute: Route = { name: 'home' };

function currentRoute(): Route {
  const hash = location.hash;
  if (hash !== lastHash) {
    lastHash = hash;
    lastRoute = parseRoute(hash);
  }
  return lastRoute;
}

function subscribe(onChange: () => void): () => void {
  window.addEventListener('hashchange', onChange);
  return () => window.removeEventListener('hashchange', onChange);
}

export function useRoute(): Route {
  return useSyncExternalStore(subscribe, currentRoute);
}

/**
 * Goes to a route. `replace` swaps the current history entry instead of adding one: the
 * child's screens use it, so the history never piles up and Back can't step into a game.
 */
export function navigate(path: string, { replace = false } = {}): void {
  const hash = `#${path}`;
  if (location.hash === hash) return;
  if (replace) location.replace(hash);
  else location.hash = hash;
}
