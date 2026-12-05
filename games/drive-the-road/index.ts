import type { GameModule } from '@kit';
import { Tile } from './Tile';

// Placeholder until the Drive the Road session builds the game (see README.md).
const game: GameModule = {
  id: 'drive-the-road',
  order: 3,
  title: 'Drive the Road',
  levels: [
    'Straight lines',
    'Waves and curves',
    'Circle and cross',
    'Square, diagonals, X',
    'Triangle and zigzag',
    'Letters of his name',
    'Whole name and words',
  ],
  Tile,
  pictureSlots: [{ id: 'garage', label: 'Inside the garage', max: 6 }],
  load: () => import('./Game'),
};

export default game;
