import type { GameModule } from '@kit';
import { Tile } from './Tile';

// Drive the Road (Night City Drive): steer the hero's car along roads shaped like handwriting
// strokes, then the letters of his name. See README.md.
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
  howToPlay: [
    'Your child puts a finger on the car and drags it along the glowing road, the way the arrows point. The car only moves along the road, never backwards.',
    'Stars pop as the car passes them. At the end the garage door rolls up, the car drives in and the shape turns gold. Photos added to Inside the garage below show up in there.',
    'If the finger slides off the road, the car waits with its hazard lights blinking. Nothing is lost: touching the car again carries on.',
    'Shapes with more than one line, like the cross, the square and most letters, are driven one road at a time, in the order they are written.',
    'The levels go from lines and curves to the circle, square and triangle, then the letters of the name from the Child page, one at a time, and at the top the whole name and the extra words. Without a name it uses the words, or A, M, T and O.',
    'Play along: name each shape or letter as it is driven, say the letters of the name together, and try the same shape with a crayon afterwards.',
    'A hand shows how to drive when a round starts, after a few quiet seconds, and after two taps that miss the car. A round is 4 to 6 shapes, or a name or word letter by letter, then a big celebration with play again or home.',
  ],
  Tile,
  pictureSlots: [{ id: 'garage', label: 'Inside the garage', max: 6 }],
  load: () => import('./Game'),
};

export default game;
