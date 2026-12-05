import type { GameModule } from '@kit';
import { Tile } from './Tile';

// Placeholder until the Freeze Dance session builds the game (see README.md).
const game: GameModule = {
  id: 'freeze-dance',
  order: 5,
  title: 'Freeze Dance',
  levels: ['Classic freeze', 'Copy the pose', 'Slow and fast'],
  Tile,
  pictureSlots: [{ id: 'buddy', label: 'Dance buddy', max: 3 }],
  load: () => import('./Game'),
};

export default game;
