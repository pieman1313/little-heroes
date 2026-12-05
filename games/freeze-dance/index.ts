import type { GameModule } from '@kit';
import { Tile } from './Tile';

// Placeholder until the Freeze Dance session builds the game (see README.md).
const game: GameModule = {
  id: 'freeze-dance',
  order: 5,
  title: 'Freeze Dance',
  levels: ['Classic freeze', 'Copy the pose', 'Slow and fast'],
  howToPlay: [
    'Coming soon: this game isn’t built yet, so for now it shows a sleeping hero.',
    'Hold the house in the top-left corner for a second to go back to the games.',
  ],
  Tile,
  pictureSlots: [{ id: 'buddy', label: 'Dance buddy', max: 3 }],
  load: () => import('./Game'),
};

export default game;
