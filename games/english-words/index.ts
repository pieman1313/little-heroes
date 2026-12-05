import type { GameModule } from '@kit';
import { Tile } from './Tile';

// Placeholder until the English Words session builds the game (see README.md).
const game: GameModule = {
  id: 'english-words',
  order: 6,
  title: 'English Words',
  levels: [
    'Two pictures, one word',
    'Three pictures, a short question',
    'Four pictures, look-alikes',
    'Colors and things: the red car',
    'Numbers and things: three ducks',
  ],
  howToPlay: [
    'Coming soon: this game isn’t built yet, so for now it shows a sleeping hero.',
    'When it’s ready, a friendly hero will ask for things in English, like “Where’s the cat?”, and your child will tap the matching picture.',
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
};

export default game;
