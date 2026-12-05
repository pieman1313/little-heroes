import './game.css';
import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import {
  AllDone,
  averageResult,
  GameStage,
  HomeButton,
  random,
  urlParam,
  usePictures,
  useProfile,
  useProgress,
  type GameProps,
  type Profile,
  type Rng,
  type RoundResult,
} from '@kit';
import { City, NIGHT } from './art';
import { Drive } from './Drive';
import { createEngine, type Engine } from './engine';
import { LEVEL_CHANGE } from './levels';
import { roundNote, type ShapeReport } from './notes';
import type { ShapeOutcome } from './rating';
import { buildRound, LEVEL_COUNT, type Round } from './rounds';

const GAME_ID = 'drive-the-road';

/** Every letter (`?debug=letters`) or shape (`?debug=shapes`) on one sheet: development only. */
const DebugSheet = import.meta.env.DEV ? lazy(() => import('./DebugSheet')) : null;

/** Drive the Road: steer the hero's car along glowing roads shaped like strokes and letters. */
export default function Game({ exit }: GameProps) {
  const debug = urlParam('debug');
  if (DebugSheet && (debug === 'letters' || debug === 'shapes')) {
    return (
      <Suspense fallback={null}>
        <DebugSheet kind={debug} exit={exit} />
      </Suspense>
    );
  }
  return <NightDrive exit={exit} />;
}

interface Play {
  round: Round;
  /** Where the next round at this level carries on in a long name or the words list. */
  cursor: number;
  /** Counts rounds, so each one's shapes are new elements. */
  number: number;
}

function nextPlay(level: number, profile: Profile, rng: Rng, previous?: Play): Play {
  const cursor = previous?.round.level === level ? previous.cursor : 0;
  const next = buildRound(level, profile, rng, cursor);
  return { round: next.round, cursor: next.cursor, number: (previous?.number ?? 0) + 1 };
}

function NightDrive({ exit }: GameProps) {
  const { level, recordRound } = useProgress(GAME_ID, LEVEL_COUNT, LEVEL_CHANGE);
  const profile = useProfile();
  const pictures = usePictures(GAME_ID, 'garage');
  const [rng] = useState(() => random());
  const [play, setPlay] = useState(() => nextPlay(level, profile, rng));
  const [done, setDone] = useState(0);
  /** How each shape of the round went so far. */
  const reports = useRef<ShapeReport[]>([]);
  const results = useRef<RoundResult[]>([]);
  const engine = useRef<Engine | null>(null);

  useEffect(() => {
    const created = createEngine();
    engine.current = created;
    return () => {
      created.dispose();
      engine.current = null;
    };
  }, []);

  const { shapes } = play.round;
  const finished = done >= shapes.length;
  const index = Math.min(done, shapes.length - 1);
  const shape = shapes[index];

  const shapeDone = (label: string, { result, departures, slow }: ShapeOutcome) => {
    results.current.push(result);
    reports.current.push({ label, departures, slow });
    setDone(results.current.length);
    if (results.current.length === shapes.length) {
      recordRound(averageResult(results.current), roundNote(reports.current, play.round.unit));
    }
  };

  const playAgain = () => {
    results.current = [];
    reports.current = [];
    setPlay(nextPlay(level, profile, rng, play));
    setDone(0);
  };

  return (
    <GameStage background={NIGHT}>
      <div
        className="dtr-game"
        data-testid="drive-the-road"
        data-level={play.round.level}
        data-shape-index={index}
        data-shapes={shapes.length}
      >
        <City />
        {shape && (
          <Drive
            key={`${play.number}:${index}`}
            shape={shape}
            roadWidth={play.round.roadWidth}
            picture={
              pictures.length > 0 ? pictures[(play.number + index) % pictures.length] : undefined
            }
            engine={engine}
            hintOnStart={index === 0}
            onDone={(outcome) => shapeDone(shape.label, outcome)}
          />
        )}
      </div>
      <HomeButton onExit={exit} />
      {finished && <AllDone onPlayAgain={playAgain} onHome={exit} />}
    </GameStage>
  );
}
