import type { GameModule } from '@kit';
import { LEVELS } from './levels';
import { Tile } from './Tile';

// English Words (Hello Hero): a hero who speaks only English asks for things, and the child
// finds them among big pictures. See README.md. The only game that talks.
const game: GameModule = {
  id: 'english-words',
  order: 6,
  title: 'English Words',
  levels: [...LEVELS],
  howToPlay: [
    'A friendly hero asks for something in English, like “Where’s the cat?”, and your child taps the matching picture. This is the only game that talks, and the hero only ever speaks English.',
    'A right pick flies into the row of stickers and the hero says the word again. A wrong pick wiggles and she asks again, with no penalty; after two misses in a row, the right picture glows. Tapping the big ear button, or the hero, asks again.',
    'New words come a couple at a time: the hero shows each one big and says it twice, and your child taps it to go on. Words keep coming back in later rounds until they stick.',
    'Play along in English: say the word with the hero, point and cheer. There’s no need to make your child say it: children starting a new language often listen for weeks before they speak.',
    'Add photos under Mommy, Daddy, Grandma, Grandpa, Brother and Sister below, and the hero will ask for them too (“Where’s Grandma?”).',
    'The levels go from two pictures to four, then colors (“Where’s the red car?”) and numbers (“Show me three ducks!”).',
    'A round is ten finds. Then the hero names the words again, and a celebration offers play again or home. The book on the first screen collects every word met so far, with a gold star for words known well: tap one to hear it.',
  ],
  Tile,
  pictureSlots: [
    { id: 'mommy', label: 'Mommy', max: 2 },
    { id: 'daddy', label: 'Daddy', max: 2 },
    { id: 'grandma', label: 'Grandma', max: 2 },
    { id: 'grandpa', label: 'Grandpa', max: 2 },
    { id: 'brother', label: 'Brother', max: 2 },
    { id: 'sister', label: 'Sister', max: 2 },
  ],
  load: () => import('./Game'),
  parentPanel: () => import('./ParentPanel'),
};

export default game;
