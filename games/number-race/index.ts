import type { GameModule } from '@kit';
import { Tile } from './Tile';

// Number Race (Pizza Rooftop Race): spin, then hop your ninja along numbered rooftops to the
// pizza. See README.md. The levels match LEVELS in race.ts.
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
