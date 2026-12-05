import type { GameModule } from '@kit';
import { LEVEL_CHANGE, LEVEL_NAMES } from './levels';
import { Tile } from './Tile';

// Drive the Road (Night City Drive): steer the hero's car along roads shaped like handwriting
// strokes, then the letters of his name. See README.md.
const game: GameModule = {
  id: 'drive-the-road',
  order: 3,
  title: 'Drive the Road',
  levels: [...LEVEL_NAMES],
  levelChange: LEVEL_CHANGE,
  howToPlay: [
    'Your child puts a finger on the car and drags it along the glowing road, the way the arrows point. The car only moves along the road, never backwards.',
    'Stars pop as the car passes them. At the end the garage door rolls up, the car drives in and the shape turns gold. Photos added to Inside the garage below show up in there.',
    'If the finger slides off the road, the car stops with its hazard lights blinking, a soft light shows where the finger went off, and the car bounces to call it back. Nothing is lost: touching the car again carries on.',
    'Shapes with more than one line, like the cross, the square and most letters, are driven one road at a time, in the order they are written.',
    'Rounds mix shapes: some of the level’s own, one from an earlier level to warm up, and a first try at the next level’s easiest shape. The last two levels drive the letters of the name from the Child page.',
    'Play along: name each shape or letter as it is driven, say the letters of the name together, and try the same shape with a crayon afterwards.',
    'A hand shows how to drive when a round starts, after a few quiet seconds, and after two taps that miss the car. A round is 4 or 5 shapes, or a name or word letter by letter, then a big celebration with play again or home.',
  ],
  uses: {
    name: 'Levels 6 and 7 drive the letters of the name, one letter at a time, Romanian letters included.',
    words:
      'Level 7 drives these words after the name, a word at a time; without a name, level 6 uses their letters.',
  },
  Tile,
  pictureSlots: [{ id: 'garage', label: 'Inside the garage', max: 6 }],
  load: () => import('./Game'),
};

export default game;
