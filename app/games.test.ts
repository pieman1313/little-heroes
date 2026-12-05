import { describe, expect, it } from 'vitest';
import type { GameModule } from '@kit';
import { checkGame, gameModules, games } from './games';

// Every game folder must follow the game contract in docs/architecture.md.
describe('the game contract', () => {
  it('finds every game folder', () => {
    expect(games.map((game) => game.id)).toEqual([
      'memory-pairs',
      'number-race',
      'drive-the-road',
      'letters-of-my-name',
      'freeze-dance',
      'english-words',
    ]);
  });

  it.each(Object.entries(gameModules))('%s follows the contract', (path, module) => {
    expect(checkGame(path, module.default)).toEqual([]);
  });

  it('gives every game its own place on the home screen', () => {
    const orders = games.map((game) => game.order);
    expect(new Set(orders).size).toBe(orders.length);
  });

  it('spots mistakes', () => {
    const broken = {
      id: 'wrong-name',
      order: 1,
      title: '',
      levels: [],
      howToPlay: ['  '],
      levelChange: { upAfter: 0 },
      uses: { name: '' },
      Tile: () => null,
      pictureSlots: [
        { id: 'a', label: 'A', max: 0 },
        { id: 'a', label: 'A again', max: 2 },
      ],
      load: () => Promise.reject(new Error('unused')),
    };
    const problems = checkGame('/games/some-game/index.ts', broken);
    expect(problems.join('\n')).toMatch(/should match its folder/);
    expect(problems.join('\n')).toMatch(/title is missing/);
    expect(problems.join('\n')).toMatch(/at least one level/);
    expect(problems.join('\n')).toMatch(/unique id/);
    expect(problems.join('\n')).toMatch(/max of at least 1/);
    expect(problems.join('\n')).toMatch(/howToPlay should list/);
    expect(problems.join('\n')).toMatch(/levelChange should be/);
    expect(problems.join('\n')).toMatch(/uses.name should be/);
    const notAPanel = { ...broken, parentPanel: 'nope' } as unknown as GameModule;
    expect(checkGame('/games/some-game/index.ts', notAPanel).join('\n')).toMatch(/parentPanel/);
  });
});
