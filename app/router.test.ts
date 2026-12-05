import { describe, expect, it } from 'vitest';
import { parseRoute, routePath, type Route } from './router';

describe('hash routes', () => {
  it('reads the home screen from an empty or root hash', () => {
    for (const hash of ['', '#', '#/', '#/nowhere']) {
      expect(parseRoute(hash)).toEqual({ name: 'home' });
    }
  });

  it('reads a game, ignoring its own query', () => {
    expect(parseRoute('#/play/memory-pairs')).toEqual({ name: 'play', gameId: 'memory-pairs' });
    expect(parseRoute('#/play/drive-the-road?debug=letters')).toEqual({
      name: 'play',
      gameId: 'drive-the-road',
    });
    expect(parseRoute('#/play')).toEqual({ name: 'home' });
  });

  it('reads the parent area and its pages', () => {
    expect(parseRoute('#/parent')).toEqual({ name: 'parent', page: 'child' });
    expect(parseRoute('#/parent/pictures')).toEqual({ name: 'parent', page: 'pictures' });
    expect(parseRoute('#/parent/unknown')).toEqual({ name: 'parent', page: 'child' });
    expect(parseRoute('#/parent/games/number-race')).toEqual({
      name: 'parent',
      page: 'games',
      gameId: 'number-race',
    });
  });

  it('survives malformed escapes', () => {
    expect(parseRoute('#/play/%E0%A4%A')).toEqual({ name: 'play', gameId: '%E0%A4%A' });
  });

  it('writes paths that read back the same', () => {
    const routes: Route[] = [
      { name: 'home' },
      { name: 'play', gameId: 'freeze-dance' },
      { name: 'parent', page: 'sound' },
      { name: 'parent', page: 'games', gameId: 'letters-of-my-name' },
      { name: 'kit' },
    ];
    for (const route of routes) expect(parseRoute(`#${routePath(route)}`)).toEqual(route);
  });
});
