// Development only (`#/play/english-words?debug=words`): every picture with a button for each
// of its lines, to check the pictures by eye and the pronunciation by ear.
import { useEffect, useState, type ReactNode } from 'react';
import type { GameProps } from '@kit';
import { FaceArt, type FamilyPhotos } from './Card';
import { lineId, LINES, lineText, PRAISE } from './lines';
import type { CardFace } from './round';
import { isLoaded, loadClips, MANIFEST, speak } from './voice';
import { COLOR_THINGS, COUNT_THINGS, NUMBERS, THING_COLORS, WORDS } from './words';

const NO_PHOTOS: FamilyPhotos = {
  mommy: [],
  daddy: [],
  grandma: [],
  grandpa: [],
  brother: [],
  sister: [],
};

function LineButton({ id, ready }: { id: string; ready: boolean }) {
  const ms = MANIFEST[id]?.ms;
  return (
    <button
      type="button"
      data-loaded={ready ? isLoaded(id) : undefined}
      title={id}
      onClick={() => speak([id], { gapMs: 0, pace: 1 })}
    >
      {lineText(id) ?? id} {ms ? <small>({ms} ms)</small> : null}
    </button>
  );
}

function Item({
  face,
  lines,
  ready,
}: {
  face: CardFace;
  lines: string[];
  ready: boolean;
}): ReactNode {
  return (
    <div className="ew-debug__item">
      <div style={{ position: 'relative', width: 140, height: 140, margin: '0 auto 6px' }}>
        <FaceArt face={face} photos={NO_PHOTOS} />
      </div>
      {lines.map((id) => (
        <LineButton key={id} id={id} ready={ready} />
      ))}
    </div>
  );
}

export default function DebugSheet({ exit }: GameProps) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    void loadClips(LINES.map((line) => line.id)).then(() => setReady(true));
  }, []);
  const missing = ready ? LINES.filter((line) => !isLoaded(line.id)).length : null;
  return (
    <div className="ew-debug">
      <p>
        <button type="button" onClick={exit}>
          ← Back to the games
        </button>{' '}
        {LINES.length} lines.{' '}
        {missing === null
          ? 'Loading the clips…'
          : missing === 0
            ? 'Every clip loaded and decoded.'
            : `${missing} clips did not load.`}
      </p>
      <h2>Words</h2>
      <div className="ew-debug__grid">
        {WORDS.map((w) => (
          <Item
            key={w.id}
            face={{ kind: 'word', word: w.id }}
            lines={[lineId.excited(w.id), lineId.calm(w.id), lineId.question(w.id)]}
            ready={ready}
          />
        ))}
      </div>
      <h2>Colors and things (level 4)</h2>
      <div className="ew-debug__grid">
        {COLOR_THINGS.flatMap((thing) =>
          THING_COLORS.map((color) => (
            <Item
              key={`${color}-${thing}`}
              face={{ kind: 'colored', thing, color }}
              lines={[lineId.colorQuestion(color, thing)]}
              ready={ready}
            />
          )),
        )}
      </div>
      <h2>Numbers and things (level 5)</h2>
      <div className="ew-debug__grid">
        {COUNT_THINGS.flatMap((thing) =>
          NUMBERS.map((number) => (
            <Item
              key={`${number}-${thing}`}
              face={{ kind: 'count', thing, number }}
              lines={[lineId.countQuestion(number, thing)]}
              ready={ready}
            />
          )),
        )}
      </div>
      <h2>Praise and the rest</h2>
      <div className="ew-debug__item">
        {[...PRAISE.map((line) => line.id), lineId.hello, lineId.look, lineId.bye].map((id) => (
          <LineButton key={id} id={id} ready={ready} />
        ))}
      </div>
    </div>
  );
}
