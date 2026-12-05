import type { GameModule } from '@kit';
import { Tile } from './Tile';

// Placeholder until the Memory Pairs session builds the game (see README.md).
const game: GameModule = {
  id: 'memory-pairs',
  order: 1,
  title: 'Memory Pairs',
  levels: ['3 pairs, peek first', '4 pairs', '6 pairs', '8 pairs', '10 pairs, look-alikes'],
  Tile,
  pictureSlots: [{ id: 'cards', label: 'Card pictures', max: 10 }],
  load: () => import('./Game'),
};

export default game;
