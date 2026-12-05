import './english-words.css';
import { useSettings } from '@kit/settings';
import {
  lazy,
  Suspense,
  useEffect,
  useEffectEvent,
  useMemo,
  useState,
  type CSSProperties,
} from 'react';
import {
  GameStage,
  HintHand,
  HomeButton,
  random,
  sfx,
  urlParam,
  useGameSettings,
  useIdle,
  usePictures,
  useProgress,
  useReducedMotion,
  useStageSize,
  type GameProps,
  type RoundResult,
} from '@kit';
import type { FamilyPhotos } from './Card';
import {
  DEFAULT_SETTINGS,
  FAST_TIMING,
  GAME_ID,
  TIMING,
  type Settings,
  type Timing,
} from './config';
import { Hero } from './Hero';
import { BookIcon, HQ, PlayIcon, WORLD } from './hq';
import { center, layoutHello, layoutScreen, type Box, type Layout } from './layout';
import { lineId } from './lines';
import { LEVELS } from './levels';
import { buildRound, type Round } from './round';
import { RoundView } from './RoundView';
import type { WordState, WordStates } from './scheduler';
import { loadClips, useVoice, type Voice } from './voice';
import { WordBook } from './WordBook';
import { FAMILY_SLOTS, type FamilySlot } from './words';

/** Every picture with a button for each of its lines (`?debug=words`): development only. */
const DebugSheet = import.meta.env.DEV ? lazy(() => import('./DebugSheet')) : null;

const at = (box: Box): CSSProperties => ({ left: box.x, top: box.y, width: box.w, height: box.h });

/** English Words (Hello Hero): a hero asks for things in English, he finds the pictures. */
export default function Game({ exit }: GameProps) {
  if (DebugSheet && urlParam('debug') === 'words') {
    return (
      <Suspense fallback={null}>
        <DebugSheet exit={exit} />
      </Suspense>
    );
  }
  return (
    <GameStage background={WORLD.cream}>
      <EnglishWords exit={exit} />
      <HomeButton onExit={exit} />
    </GameStage>
  );
}

function useFamilyPhotos(): FamilyPhotos {
  const mommy = usePictures(GAME_ID, 'mommy');
  const daddy = usePictures(GAME_ID, 'daddy');
  const grandma = usePictures(GAME_ID, 'grandma');
  const grandpa = usePictures(GAME_ID, 'grandpa');
  const brother = usePictures(GAME_ID, 'brother');
  const sister = usePictures(GAME_ID, 'sister');
  return useMemo(
    () => ({ mommy, daddy, grandma, grandpa, brother, sister }),
    [mommy, daddy, grandma, grandpa, brother, sister],
  );
}

function photoCounts(photos: FamilyPhotos): Partial<Record<FamilySlot, number>> {
  return Object.fromEntries(FAMILY_SLOTS.map((slot) => [slot, photos[slot].length]));
}

/** Animation lengths for the CSS, quicker with the `fast` test parameter. */
function motion(fast: boolean): CSSProperties {
  return {
    '--ew-in': fast ? '60ms' : '420ms',
    '--ew-out': fast ? '50ms' : '340ms',
    '--ew-pop': fast ? '60ms' : '420ms',
  } as CSSProperties;
}

interface Playing {
  round: Round;
  /** The words' memory when the round started. */
  before: WordStates;
}

function EnglishWords({ exit }: { exit: () => void }) {
  const stage = useStageSize();
  const layout = useMemo(() => layoutScreen(stage), [stage]);
  const calm = useReducedMotion();
  const [fast] = useState(() => urlParam('fast') !== null);
  const timing = fast ? FAST_TIMING : TIMING;
  const { level, recordRound } = useProgress(GAME_ID, LEVELS.length);
  const [settings, update] = useGameSettings<Settings>(GAME_ID, DEFAULT_SETTINGS);
  const { volume } = useSettings();
  const photos = useFamilyPhotos();
  const voice = useVoice(fast, timing.gap);
  const [screen, setScreen] = useState<'hello' | 'book' | 'round'>('hello');
  const [playing, setPlaying] = useState<Playing | null>(null);
  // She says hello once each time the game opens, not every time the first screen comes back.
  const [greeted, setGreeted] = useState(false);

  useEffect(() => {
    void loadClips([lineId.hello, lineId.look, lineId.bye, ...lineId.praise]);
  }, []);

  /** Starts the next round: built now, from the words' memory, the level and the photos. */
  const start = () => {
    const round = buildRound({
      words: settings.words,
      round: settings.rounds + 1,
      level,
      groupsOff: settings.groupsOff,
      photos: photoCounts(photos),
      rng: random(),
    });
    update({ rounds: round.number });
    setPlaying({ round, before: settings.words });
    setScreen('round');
  };

  const finished = (result: RoundResult, note: string) => recordRound(result, note);
  const saveWords = (words: Record<string, WordState>) => update({ words });

  return (
    <div
      className="ew-game"
      data-testid="ew-game"
      data-screen={screen}
      data-said={voice.said ?? undefined}
      data-calm={calm}
      style={motion(fast)}
    >
      <div className="ew-world">
        <HQ />
      </div>
      <div className="ew-safe">
        {screen === 'hello' && (
          <Hello
            layout={layout}
            timing={timing}
            voice={voice}
            greet={!greeted}
            onGreeted={() => setGreeted(true)}
            firstTime={!settings.hintShown}
            onPlay={() => {
              sfx.play('tap');
              start();
            }}
            onBook={() => {
              sfx.play('tap');
              voice.stop();
              setScreen('book');
            }}
          />
        )}
        {screen === 'book' && (
          <WordBook
            layout={layout}
            words={settings.words}
            photos={photos}
            voice={voice}
            onBack={() => setScreen('hello')}
          />
        )}
        {screen === 'round' && playing && (
          <RoundView
            key={playing.round.number}
            round={playing.round}
            layout={layout}
            timing={timing}
            calm={calm}
            voice={voice}
            photos={photos}
            muted={volume <= 0}
            before={playing.before}
            firstTime={!settings.hintShown}
            onFirstHintShown={() => update({ hintShown: true })}
            onWords={saveWords}
            onFinished={finished}
            onPlayAgain={start}
            exit={exit}
          />
        )}
      </div>
    </div>
  );
}

/** The first screen: the hero waves and says hello; a big play button, and the Word Book. */
function Hello({
  layout,
  timing,
  voice,
  greet,
  onGreeted,
  firstTime,
  onPlay,
  onBook,
}: {
  layout: Layout;
  timing: Timing;
  voice: Voice;
  /** She hasn't said hello since the game opened. */
  greet: boolean;
  onGreeted: () => void;
  firstTime: boolean;
  onPlay: () => void;
  onBook: () => void;
}) {
  const { play, book } = layoutHello(layout.area);
  const [ready, setReady] = useState(!greet);
  const say = voice.say;
  const greeted = useEffectEvent(onGreeted);
  // Idle on the first screen: the hand shows the play button again.
  const [idleHints, setIdleHints] = useState(0);
  useIdle(timing.idle, () => setIdleHints((n) => n + 1), ready);

  useEffect(() => {
    if (!greet) return;
    let timer: number | undefined;
    let live = true;
    void loadClips([lineId.hello]).then(() => {
      if (!live) return;
      timer = window.setTimeout(() => {
        greeted();
        say([lineId.hello], () => setReady(true));
      }, timing.hello);
    });
    return () => {
      live = false;
      window.clearTimeout(timer);
    };
  }, [greet, say, timing.hello]);

  return (
    <div className="ew-hello">
      <div className="ew-hero-spot" style={at(layout.bigHero)}>
        <Hero pose="wave" talking={voice.line !== null} />
      </div>
      <button
        type="button"
        className="ew-round-button ew-play"
        aria-label="Play"
        style={at(play)}
        onClick={onPlay}
      >
        <span className="ew-round-button__face ew-play__pulse">
          <svg viewBox="0 0 100 100" aria-hidden="true">
            <PlayIcon />
          </svg>
        </span>
      </button>
      <button
        type="button"
        className="ew-round-button ew-book"
        aria-label="Word Book"
        style={at(book)}
        onClick={onBook}
      >
        <span className="ew-round-button__face">
          <svg viewBox="0 0 100 100" aria-hidden="true">
            <BookIcon />
          </svg>
        </span>
      </button>
      {firstTime && ready && idleHints === 0 && <HintHand gesture="tap" at={center(play)} />}
      {idleHints > 0 && <HintHand key={idleHints} gesture="tap" at={center(play)} />}
    </div>
  );
}
