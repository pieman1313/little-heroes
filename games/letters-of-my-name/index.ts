import type { GameModule } from '@kit';
import { LEVELS } from './levels';
import { Tile } from './Tile';

const game: GameModule = {
  id: 'letters-of-my-name',
  order: 4,
  title: 'Letters of My Name',
  levels: LEVELS,
  howToPlay: [
    'Your child drags glowing letter stones from the grass into the slots on the hero’s sword to spell a word.',
    'A right letter snaps in; a wrong one wobbles and floats back, with no penalty. When the word is complete, it lights up letter by letter and the sword powers up.',
    'Play along: name each letter as it goes in, then read the whole word together as it lights up.',
    'The first word is always your child’s name from the Child page, then two of the extra words saved there (MAMA and TATA when there aren’t enough). With no name yet, it plays MAMA, TATA and ANA, and a small gear-and-pencil picture reminds you to add one.',
    'After two wrong tries in a row, the right stone or slot glows. The very first time, a hand shows the first move.',
    'Each word ends on a banner, with a photo in the golden frame if you’ve chosen one below; the big arrow goes on to the next word. After three words, a celebration offers to play again or go home.',
  ],
  uses: {
    name: 'The first word of every round is the name, spelled on the sword.',
    words:
      'The other two words of a round are picked from these (MAMA and TATA when there aren’t enough).',
  },
  Tile,
  pictureSlots: [{ id: 'portrait', label: 'Portrait in the golden frame', max: 3 }],
  load: () => import('./Game'),
};

export default game;
