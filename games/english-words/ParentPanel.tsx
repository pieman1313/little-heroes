// English Words' own settings on its page in the parent area: the word groups, progress, and
// starting the words over. Parent-facing, in plain English.
import { useState } from 'react';
import { useGameSettings, usePictures } from '@kit';
import { DEFAULT_SETTINGS, GAME_ID, type Settings } from './config';
import { isKnown, isMet } from './scheduler';
import { GROUPS, WORDS, wordsIn, type GroupId } from './words';

const EXAMPLES: Record<GroupId, string> = {
  pets: 'cat, dog, fish, duck, cow, pig, horse, sheep',
  family: 'Mommy, Daddy, Grandma, Grandpa, brother, sister, from the photos below',
  colors: 'red, blue, yellow, green, orange, purple, pink, brown, black, white',
  food: 'apple, banana, pizza, cake, egg, milk, cheese, carrot',
  toys: 'ball, teddy, doll, kite, drum, robot, balloon, book',
  numbers: 'one to five',
  go: 'car, bus, train, plane, boat, bike, tractor, rocket',
  zoo: 'lion, tiger, elephant, monkey, giraffe, zebra, bear, crocodile',
  nature: 'sun, moon, star, cloud, rainbow, tree, flower, snowman',
};

function usePhotoSlots(): number {
  const counts = [
    usePictures(GAME_ID, 'mommy').length,
    usePictures(GAME_ID, 'daddy').length,
    usePictures(GAME_ID, 'grandma').length,
    usePictures(GAME_ID, 'grandpa').length,
    usePictures(GAME_ID, 'brother').length,
    usePictures(GAME_ID, 'sister').length,
  ];
  return counts.filter((n) => n > 0).length;
}

export default function ParentPanel() {
  const [settings, update] = useGameSettings<Settings>(GAME_ID, DEFAULT_SETTINGS);
  const [confirming, setConfirming] = useState(false);
  const [reset, setReset] = useState(false);
  const slotsWithPhotos = usePhotoSlots();
  const off = new Set(settings.groupsOff);
  const regularOn = GROUPS.filter((group) => group.id !== 'family' && !off.has(group.id));

  const toggle = (id: GroupId, on: boolean) =>
    update({
      groupsOff: on
        ? settings.groupsOff.filter((group) => group !== id)
        : [...settings.groupsOff.filter((group) => group !== id), id],
    });

  const met = WORDS.filter((w) => isMet(settings.words, w.id));
  const known = met.filter((w) => isKnown(settings.words, w.id));
  const learning = met.filter((w) => !isKnown(settings.words, w.id));

  return (
    <>
      <section className="card" aria-labelledby="ew-groups">
        <h3 id="ew-groups">Word groups</h3>
        <p className="muted">
          New words come from the first group that’s on and not finished yet, in this order. A group
          that’s off is left out of the game; what your child has learned in it is kept.
        </p>
        {GROUPS.map((group) => {
          const on = !off.has(group.id);
          const words = wordsIn(group.id);
          const metHere = words.filter((w) => isMet(settings.words, w.id)).length;
          const last = on && group.id !== 'family' && regularOn.length <= 1;
          return (
            <label key={group.id} className="toggle">
              <input
                type="checkbox"
                checked={on}
                disabled={last}
                onChange={(event) => toggle(group.id, event.target.checked)}
              />
              <span>
                {group.title}{' '}
                <span className="muted">
                  ({EXAMPLES[group.id]}; {metHere} of {words.length} met)
                </span>
              </span>
            </label>
          );
        })}
        {regularOn.length <= 1 && (
          <p className="muted">At least one group stays on, so there are always words to find.</p>
        )}
        <p className="muted">
          Family words appear once at least two of the family slots below have a photo
          {slotsWithPhotos > 0
            ? ` (${slotsWithPhotos} ${slotsWithPhotos === 1 ? 'has' : 'have'} one now).`
            : '.'}{' '}
          They always show as your photos.
        </p>
      </section>

      <section className="card" aria-labelledby="ew-progress">
        <h3 id="ew-progress">Progress</h3>
        {met.length === 0 ? (
          <p data-testid="ew-progress">
            No words met yet. They come a few at a time, starting with pets and farm animals.
          </p>
        ) : (
          <>
            <p data-testid="ew-progress">
              {met.length} {met.length === 1 ? 'word' : 'words'} met so far, {known.length} known
              well (a gold star in the Word Book), in {settings.rounds}{' '}
              {settings.rounds === 1 ? 'round' : 'rounds'}.
            </p>
            {learning.length > 0 && (
              <p>
                <strong>Learning now:</strong> {learning.map((w) => w.text).join(', ')}.
              </p>
            )}
          </>
        )}
        <p className="muted">
          A word moves up a step each round it’s found on the first try, and goes back to the start
          after a wrong tap. Known words come back less and less often, but they do come back.
        </p>
      </section>

      <section className="card" aria-labelledby="ew-start-over">
        <h3 id="ew-start-over">Start the words over</h3>
        <p className="muted">
          Forget which words your child has met, and start again with the first group. The level,
          the word groups and the photos stay as they are.
        </p>
        {confirming ? (
          <>
            <p>
              Forget {met.length === 1 ? 'the 1 word' : `all ${met.length} words`} met so far? This
              can’t be undone.
            </p>
            <div className="row">
              <button
                type="button"
                className="button button--danger"
                onClick={() => {
                  update({ words: {}, rounds: 0 });
                  setConfirming(false);
                  setReset(true);
                }}
              >
                Yes, start over
              </button>
              <button type="button" className="button" onClick={() => setConfirming(false)}>
                Cancel
              </button>
            </div>
          </>
        ) : (
          <button
            type="button"
            className="button"
            disabled={met.length === 0}
            onClick={() => {
              setReset(false);
              setConfirming(true);
            }}
          >
            Start the words over…
          </button>
        )}
        {reset && <p className="muted">Done: the next round starts with new words.</p>}
      </section>
    </>
  );
}
