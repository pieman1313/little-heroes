import type { GameModule } from '@kit';
import { Tile } from './Tile';

// Placeholder until the Number Race session builds the game (see README.md).
const game: GameModule = {
  id: 'number-race',
  order: 2,
  title: 'Number Race',
  levels: [
    '1–10, spinner 1–2, dots',
    '1–10, spinner 1–2',
    '1–10, spinner 1–3',
    '1–20, spinner 1–2',
    '1–20, spinner 1–3',
  ],
  Tile,
  pictureSlots: [{ id: 'players', label: 'Player tokens', max: 4 }],
  load: () => import('./Game'),
};

export default game;
