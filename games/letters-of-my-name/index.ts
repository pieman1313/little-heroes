import type { GameModule } from '@kit';
import { Tile } from './Tile';

// Placeholder until the Letters of My Name session builds the game (see README.md).
const game: GameModule = {
  id: 'letters-of-my-name',
  order: 4,
  title: 'Letters of My Name',
  levels: [
    'Any order, clear outlines',
    'Left to right',
    'Left to right, 2 extra letters',
    'Faint outlines, look-alike letters',
    'From memory',
  ],
  Tile,
  pictureSlots: [{ id: 'portrait', label: 'Portrait in the golden frame', max: 3 }],
  load: () => import('./Game'),
};

export default game;
