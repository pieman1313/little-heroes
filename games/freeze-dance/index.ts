import type { GameModule } from '@kit';
import { Tile } from './Tile';

// Freeze Dance (Lightning Freeze): dance while the music plays, freeze when it stops.
// See README.md. The levels match LEVELS in timeline.ts.
const game: GameModule = {
  id: 'freeze-dance',
  order: 5,
  title: 'Freeze Dance',
  howToPlay: [
    'Stand the tablet up on a table or the floor where everyone can see it, with the sound up. This game is played a few steps away from the screen: all dancing, no tapping.',
    'Tap the big lightning button to start the music. The hero dances, and so does your child: any moves will do.',
    'When the music stops and the screen turns to ice, everyone freezes and holds still. When the ice cracks, the music comes back and the dancing goes on.',
    'Dance along! Nothing checks who moved, so let yourself get “caught” wobbling now and then: children love catching a grown-up.',
    'The level doesn’t change by itself in this game: choose it below. Level 1 is a classic freeze. Level 2 shows the hero’s pose as a big shape at every freeze, to copy. Level 3 switches between slow music (a snail) and fast music (a lightning bolt), to dance slowly or quickly to match.',
    'After 6 to 8 freezes (2–3 minutes), slow music starts a cool-down: stretch, then take three slow breaths with the glowing circle, in as it grows and out as it shrinks. Then a celebration, and play again or go home.',
    'A photo chosen under Dance buddy below bounces next to the hero. If you switch apps, the game pauses: tap the lightning to carry on.',
  ],
  levels: ['Classic freeze', 'Copy the pose', 'Slow and fast'],
  // Nothing can tell how a round went, so only the parent sets the level.
  levelChange: 'manual',
  uses: {
    music:
      'The dance music and the slow cool-down music play at this volume; the freeze and thaw sounds follow Volume.',
  },
  Tile,
  pictureSlots: [{ id: 'buddy', label: 'Dance buddy', max: 3 }],
  load: () => import('./Game'),
};

export default game;
