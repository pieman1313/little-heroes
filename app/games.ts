import type { GameModule } from '@kit';

/**
 * Every folder in games/ with an index.ts becomes a tile: there is no registry to edit.
 * The index files are tiny (metadata and the tile); each game screen is its own chunk.
 */
const modules = import.meta.glob<{ default: GameModule }>('/games/*/index.ts', { eager: true });

/** Problems with a game module, so a mistake shows up in tests instead of on the tablet. */
export function checkGame(path: string, game: GameModule | undefined): string[] {
  const folder = /\/games\/([^/]+)\/index\.ts$/.exec(path)?.[1];
  if (!game || typeof game !== 'object') return [`${path} has no default export`];
  const problems: string[] = [];
  if (game.id !== folder) problems.push(`id "${game.id}" should match its folder "${folder}"`);
  if (!Number.isFinite(game.order)) problems.push('order should be a number');
  if (!game.title) problems.push('title is missing');
  if (!Array.isArray(game.levels) || game.levels.length === 0) {
    problems.push('levels should list at least one level');
  }
  if (typeof game.Tile !== 'function' && typeof game.Tile !== 'object') {
    problems.push('Tile is missing');
  }
  if (typeof game.load !== 'function') problems.push('load should be () => import("./Game")');
  if (
    !Array.isArray(game.howToPlay) ||
    game.howToPlay.length === 0 ||
    game.howToPlay.some((item) => typeof item !== 'string' || !item.trim())
  ) {
    problems.push('howToPlay should list a few short, non-empty sentences');
  }
  if (game.parentPanel !== undefined && typeof game.parentPanel !== 'function') {
    problems.push('parentPanel should be () => import("./ParentPanel")');
  }
  const { levelChange, uses } = game;
  if (levelChange !== undefined && levelChange !== 'manual') {
    const values = typeof levelChange === 'object' ? Object.values(levelChange) : [levelChange];
    if (values.some((n) => !Number.isInteger(n) || n < 1)) {
      problems.push("levelChange should be 'manual' or { upAfter, downAfter } in whole rounds");
    }
  }
  for (const [what, sentence] of Object.entries(uses ?? {})) {
    if (typeof sentence !== 'string' || !sentence.trim()) {
      problems.push(`uses.${what} should be a short sentence`);
    }
  }
  const slotIds = new Set<string>();
  for (const slot of game.pictureSlots ?? []) {
    if (!slot.id || slotIds.has(slot.id))
      problems.push(`picture slot "${slot.id}" needs a unique id`);
    slotIds.add(slot.id);
    if (!(slot.max >= 1)) problems.push(`picture slot "${slot.id}" needs a max of at least 1`);
  }
  return problems.map((problem) => `${path}: ${problem}`);
}

export const gameModules: Readonly<Record<string, { default: GameModule }>> = modules;

export const games: readonly GameModule[] = Object.entries(modules)
  .filter(([path, module]) => {
    const problems = checkGame(path, module.default);
    if (problems.length) console.warn(problems.join('\n'));
    return module.default && typeof module.default.load === 'function';
  })
  .map(([, module]) => module.default)
  .sort((a, b) => a.order - b.order || a.id.localeCompare(b.id));

export function findGame(id: string): GameModule | undefined {
  return games.find((game) => game.id === id);
}
