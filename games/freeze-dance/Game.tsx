import './freeze-dance.css';
import { lazy, Suspense, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import {
  AllDone,
  GameStage,
  getAudio,
  HintHand,
  HomeButton,
  random,
  sfx,
  urlParam,
  useIdle,
  usePictures,
  useProgress,
  useReducedMotion,
  useStageSize,
  useWakeLock,
  type AudioKit,
  type GameProps,
} from '@kit';
import {
  Backdrop,
  BreathCircle,
  BreathStars,
  Frost,
  IceBlock,
  PhotoBuddy,
  PoseCard,
  SparkBuddy,
  StartButtonArt,
  TempoCue,
  Trails,
  WORLD,
} from './art';
import { Hero, type HeroProps } from './Hero';
import { HERO_BOX, layout } from './layout';
import { findLoop } from './loops';
import { RoundPlayer, type TimeSource } from './player';
import { FREEZE_POSES } from './poses';
import { Sequencer } from './sequencer';
import { FAST_TIMING, GAME_ID, LEVELS, planRound, TIMING, type Plan, type View } from './timeline';

/** Before the first tap, during a round, paused (the app was hidden), and the end. */
type Screen = 'ready' | 'round' | 'paused' | 'done';

/** The shared audio, woken up inside the tap that starts the music; null without Web Audio. */
function wakeAudio(): AudioKit | null {
  try {
    const audio = getAudio();
    if (audio.ctx.state !== 'running') audio.ctx.resume().catch(() => {});
    return audio;
  } catch {
    return null;
  }
}

function timeSource(audio: AudioKit | null): TimeSource {
  return {
    audio: () => (audio?.ctx.state === 'running' ? audio.ctx.currentTime : null),
    wall: () => performance.now() / 1000,
  };
}

/** Every pose on one sheet (`?debug=poses`): development only. */
const PoseSheet = import.meta.env.DEV ? lazy(() => import('./PoseSheet')) : null;

/** Freeze Dance (Lightning Freeze): dance while the music plays, freeze when it stops. */
export default function Game({ exit }: GameProps) {
  if (PoseSheet && urlParam('debug') === 'poses') {
    return (
      <Suspense fallback={null}>
        <PoseSheet exit={exit} />
      </Suspense>
    );
  }
  return (
    <GameStage background={WORLD.night}>
      <FreezeDance exit={exit} />
      <HomeButton onExit={exit} />
    </GameStage>
  );
}

interface Round {
  plan: Plan;
  number: number;
}

/** How the hero moves in each part of the round. */
function heroMove(
  phase: string,
  view: View | null,
  beat: number,
  groove: string,
): Omit<HeroProps, 'calm'> {
  switch (phase) {
    case 'ready':
    case 'paused':
      return { dance: 'wave', beat: 0.55 };
    case 'dance':
      return { dance: groove, beat, cycle: view?.dance ?? 0 };
    case 'freeze':
    case 'thaw':
      return { pose: view?.pose ?? 'star', seconds: 0.14, cycle: view?.freeze ?? 0 };
    case 'cooldown':
      switch (view?.breath) {
        case 'stretch':
          return { pose: 'stretch', seconds: (view.seconds || 1) * 0.8 };
        case 'in':
          return { pose: 'breathe-in', seconds: view.seconds, cycle: view.breaths };
        case 'out':
          return { pose: 'breathe-out', seconds: view.seconds, cycle: view.breaths };
        default:
          return { pose: 'neutral', seconds: 1 };
      }
    default:
      return { pose: 'neutral', seconds: 0.3 };
  }
}

function FreezeDance({ exit }: { exit: () => void }) {
  const stage = useStageSize();
  const calm = useReducedMotion();
  const { level } = useProgress(GAME_ID, LEVELS.length);
  const photos = usePictures(GAME_ID, 'buddy');
  const [timing] = useState(() => (urlParam('fast') !== null ? FAST_TIMING : TIMING));
  const [screen, setScreen] = useState<Screen>('ready');
  const [round, setRound] = useState<Round | null>(null);
  const [view, setView] = useState<View | null>(null);
  const [hint, setHint] = useState({ key: 0, on: false });
  const [clock, setClock] = useState<'audio' | 'wall' | null>(null);
  const player = useRef<RoundPlayer | null>(null);
  const button = useRef<HTMLButtonElement>(null);

  const roundLevel = round?.plan.level ?? level;
  const place = useMemo(() => layout(stage, roundLevel), [stage, roundLevel]);
  const waiting = screen === 'ready' || screen === 'paused';
  const phase = screen === 'round' ? (view?.phase ?? 'intro') : screen;

  // The screen stays on from the first tap to the end of the round.
  useWakeLock(screen === 'round' || screen === 'paused');

  // A new round: its music and its clock.
  useEffect(() => {
    if (!round) return;
    const audio = wakeAudio();
    const music = audio ? new Sequencer(audio.ctx, audio.music) : null;
    const next = new RoundPlayer(
      round.plan,
      timeSource(audio),
      music,
      {
        view: (v) => {
          setView(v);
          if (v.phase === 'done') setScreen('done');
        },
        sound: (name) => sfx.play(name),
        clock: setClock,
      },
      timing.leadIn,
    );
    player.current = next;
    next.start();
    return () => {
      next.dispose();
      if (player.current === next) player.current = null;
    };
  }, [round, timing]);

  // While the round is on: tick every 25 ms, and pause everything if the app is hidden.
  useEffect(() => {
    if (screen !== 'round') return;
    const timer = window.setInterval(() => player.current?.tick(), 25);
    const onVisibility = () => {
      const current = player.current;
      if (document.visibilityState === 'hidden' && current?.isRunning) {
        current.pause();
        setScreen('paused');
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [screen]);

  // The hand shows the tap on the lightning button soon after it appears, and whenever he's idle.
  useEffect(() => {
    if (!waiting) return;
    const timer = window.setTimeout(() => setHint((h) => ({ key: h.key + 1, on: true })), 1500);
    return () => window.clearTimeout(timer);
  }, [waiting]);
  useIdle(8000, () => setHint((h) => ({ key: h.key + 1, on: true })), waiting && !hint.on);

  const startRound = () => {
    const plan = planRound(level, random(), timing);
    setView(null);
    setRound((previous) => ({ plan, number: (previous?.number ?? 0) + 1 }));
    setScreen('round');
  };

  const tapLightning = () => {
    wakeAudio();
    sfx.play('whoosh', 0.7);
    setHint((h) => ({ ...h, on: false }));
    const current = player.current;
    if (screen === 'paused' && current) {
      current.resume();
      setScreen('round');
    } else {
      startRound();
    }
  };

  const loop = findLoop(view?.loop ?? '');
  const beat = 60 / (loop?.bpm ?? 120);
  const groove = loop?.feel === 'slow' || loop?.feel === 'fast' ? loop.feel : 'mid';
  const ice = phase === 'freeze' ? 'on' : phase === 'thaw' ? 'crack' : 'off';
  const pose = view?.pose ?? null;
  const tempo = roundLevel === 3 && screen === 'round' ? view?.tempo : null;
  const photo = photos.length > 0 ? photos[(view?.dance ?? 0) % photos.length] : undefined;
  const { hero, buddy, card, button: start, cue, badge, breath } = place;
  const heroTop = hero.floor - (HERO_BOX.floor / HERO_BOX.height) * hero.height;
  const breathsDone =
    view?.breath === 'rest'
      ? 3
      : view?.breath === 'in' || view?.breath === 'out'
        ? view.breaths - 1
        : 0;

  const box = (c: { x: number; y: number; size: number }): CSSProperties => ({
    left: c.x - c.size / 2,
    top: c.y - c.size / 2,
    width: c.size,
    height: c.size,
  });

  return (
    <div
      className="fd-game"
      data-testid="freeze-dance"
      data-phase={phase}
      data-level={roundLevel}
      data-freezes={round?.plan.freezes}
      data-freeze={screen === 'ready' ? undefined : view?.freeze}
      data-pose={phase === 'freeze' || phase === 'thaw' ? (pose ?? undefined) : undefined}
      data-loop={phase === 'dance' ? view?.loop : undefined}
      data-bpm={phase === 'dance' ? loop?.bpm : undefined}
      data-tempo={tempo ?? undefined}
      data-groove={groove}
      data-breath={phase === 'cooldown' ? (view?.breath ?? undefined) : undefined}
      data-breaths={phase === 'cooldown' ? view?.breaths : undefined}
      data-ice={ice}
      data-calm={calm}
      data-clock={clock ?? undefined}
      style={
        {
          '--beat': `${beat}s`,
          '--breath': `${view?.seconds ?? 1}s`,
        } as CSSProperties
      }
    >
      <div className="fd-safe">
        <Backdrop stage={stage} layout={place} />
        <div className="fd-tint" />

        {phase === 'cooldown' && (
          <div
            className="fd-breath"
            data-testid="breath-circle"
            data-breath={view?.breath}
            style={box(breath)}
          >
            <BreathCircle />
          </div>
        )}

        {roundLevel === 2 && pose && (phase === 'freeze' || phase === 'thaw') && (
          <div key={view?.freeze} className="fd-card" style={box(card)}>
            <PoseCard pose={FREEZE_POSES[pose]} id={pose} />
          </div>
        )}

        <div
          className="fd-buddy"
          data-testid="buddy"
          data-photo={photo ? 'true' : 'false'}
          style={box(buddy)}
        >
          <div className="fd-buddy__hop">
            {photo ? <PhotoBuddy key={photo} src={photo} /> : <SparkBuddy />}
            <div className="fd-buddy__ice" />
          </div>
        </div>

        <div
          className="fd-hero"
          data-testid="hero"
          data-waiting={waiting}
          style={{
            left: hero.x - hero.width / 2,
            top: heroTop,
            width: hero.width,
            height: hero.height,
            transform: waiting
              ? `translateX(${place.waiting.dx}px) scale(${place.waiting.scale})`
              : undefined,
          }}
        >
          <div className="fd-hero__inner">
            {!calm && phase === 'dance' && <Trails />}
            <Hero {...heroMove(phase, view, beat, groove)} calm={calm} />
            <IceBlock />
          </div>
        </div>

        {phase === 'cooldown' && (
          <div
            className="fd-breath-stars"
            style={{
              left: hero.x - hero.height * 0.22,
              top: Math.max(8, heroTop - hero.height * 0.16),
              width: hero.height * 0.44,
              height: hero.height * 0.13,
            }}
          >
            <BreathStars done={breathsDone} />
          </div>
        )}

        <Frost stage={stage} />

        {tempo && (phase === 'intro' || phase === 'dance' || phase === 'thaw') && (
          <div
            key={view?.dance}
            className="fd-cue"
            data-testid="tempo-cue"
            data-tempo={tempo}
            data-size={phase === 'dance' ? 'badge' : 'big'}
            style={
              {
                ...box(badge),
                '--cue-x': `${cue.x - badge.x}px`,
                '--cue-y': `${cue.y - badge.y}px`,
                '--cue-scale': cue.size / badge.size,
              } as CSSProperties
            }
          >
            <TempoCue tempo={tempo} />
          </div>
        )}

        {waiting && (
          <button
            ref={button}
            type="button"
            className="fd-start"
            aria-label="Start"
            style={box(start)}
            onClick={tapLightning}
          >
            <span className="fd-start__pulse">
              <StartButtonArt />
            </span>
          </button>
        )}

        {waiting && hint.on && (
          <HintHand
            key={hint.key}
            gesture="tap"
            at={button}
            onDone={() => setHint((h) => ({ ...h, on: false }))}
          />
        )}

        {screen === 'done' && <AllDone onPlayAgain={startRound} onHome={exit} />}
      </div>
    </div>
  );
}
