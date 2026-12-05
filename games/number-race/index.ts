import type { GameModule } from '@kit';
import { Tile } from './Tile';

// Number Race (Pizza Rooftop Race): spin, then hop your ninja along numbered rooftops to the
// pizza. See README.md. The levels match LEVELS in race.ts.
const game: GameModule = {
  id: 'number-race',
  order: 2,
  title: 'Number Race',
  howToPlay: [
    'Each player taps a token to race with: one of four ninja kids, or a photo you chose under Player tokens below.',
    'To play alone, pick the robot-ninja for the other player: the tablet takes its turns.',
    'On your turn, tap your spinner, the one in the glowing ring. It stops on a number, shown as a numeral and dots.',
    'Then tap your token once per hop: one tap, one rooftop. It hops exactly the number spun, and extra taps do nothing.',
    'As your token lands, the rooftop’s number pops up big. Say it aloud together (“six, seven!”) rather than counting the hops: naming each number along the row is what teaches them.',
    'Turns pass by themselves. The first to reach the pizza on the last rooftop wins, and both players get a slice.',
    'The level doesn’t change by itself in this game: choose it below.',
  ],
  levelChange: 'manual',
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
