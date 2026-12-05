import type { GameModule } from '@kit';
import { LEVELS } from './levels';
import { Tile } from './Tile';

const game: GameModule = {
  id: 'letters-of-my-name',
  order: 4,
  title: 'Letters of My Name',
  levels: LEVELS,
  Tile,
  pictureSlots: [{ id: 'portrait', label: 'Portrait in the golden frame', max: 3 }],
  load: () => import('./Game'),
};

export default game;
