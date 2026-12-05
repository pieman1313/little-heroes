import type { GameModule } from '@kit';
import { LEVEL_NAMES } from './levels';
import { Tile } from './Tile';

// Memory Pairs (Hero Friends): flip cards to find pairs and gather a team of heroes. See
// README.md. The levels match LEVELS in levels.ts.
const game: GameModule = {
  id: 'memory-pairs',
  order: 1,
  title: 'Memory Pairs',
  levels: LEVEL_NAMES,
  howToPlay: [
    'Cards lie face down. Your child taps two cards to turn them over, looking for a matching pair.',
    'A matching pair jumps and flies down to the team of heroes along the bottom. Two cards that don’t match turn back over after a moment, with no penalty.',
    'On the first level, every card shows its face for three seconds before turning over.',
    'Play along: name the heroes by their color or chest emblem, or the people in the photos, and ask where the other one was.',
    'Photos you add under My Pictures can become card faces: choose them under Card pictures on this page. Heroes fill the other pairs.',
    'The first time, a hand shows the move. After four misses in a row, turning over a card makes its match glow, if that card has been seen before.',
    'When every pair has joined the team, the heroes cheer, then your child can play again or go back to the games.',
  ],
  Tile,
  pictureSlots: [{ id: 'cards', label: 'Card pictures', max: 10 }],
  load: () => import('./Game'),
};

export default game;
