import { AllDone, Celebration, HintHand, sfx, useIdle, type Point, type RoundResult } from '@kit';
import {
  useCallback,
  useEffect,
  useEffectEvent,
  useMemo,
  useReducer,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
} from 'react';
import { CardView, FaceArt, Sticker, type CardLook, type FamilyPhotos } from './Card';
import type { Timing } from './config';
import { Hero, type Pose } from './Hero';
import { EarIcon } from './hq';
import { center, layoutCards, layoutMeet, layoutRecap, type Box, type Layout } from './layout';
import { lineId } from './lines';
import { recapWords, roundLines, type CardFace, type Round } from './round';
import { afterRound, type WordState, type WordStates } from './scheduler';
import {
  askedSoFar,
  metSoFar,
  rateRound,
  reduce,
  roundNote,
  startState,
  type GameState,
} from './state';
import { loadClips, type Voice } from './voice';
import { word } from './words';

export interface RoundViewProps {
  round: Round;
  layout: Layout;
  timing: Timing;
  /** Reduced motion: no flights or wiggles; stickers fade in. */
  calm: boolean;
  voice: Voice;
  photos: FamilyPhotos;
  /** The parent's volume is 0: the ear button says so. */
  muted: boolean;
  /** The words' memory before this round. */
  before: WordStates;
  /** The first round ever: a hand shows the first moves. */
  firstTime: boolean;
  onFirstHintShown: () => void;
  /** The words' memory so far, after every meet and every find. */
  onWords: (words: Record<string, WordState>) => void;
  onFinished: (result: RoundResult, note: string) => void;
  onPlayAgain: () => void;
  exit: () => void;
}

/** How the hero stands in each part of a round. */
function heroPose(state: GameState, words: number): Pose {
  switch (state.phase) {
    case 'meet':
      return 'point';
    case 'asking':
      return 'ask';
    case 'found':
      return state.call % 2 === 0 ? 'cheer' : 'thumbs';
    case 'recap':
      return state.recap > words ? 'wave' : 'point';
    case 'done':
      return 'wave';
    default:
      return 'stand';
  }
}

function cardLook(state: GameState, index: number, target: number): CardLook {
  switch (state.phase) {
    case 'choosing':
      return 'live';
    case 'found':
      return index === target ? 'right' : 'rest';
    case 'next':
      return 'out';
    default:
      return 'dim';
  }
}

interface Flight {
  n: number;
  face: CardFace;
  from: Box;
  to: Box;
}

/** A found picture flying from its card into its sticker space. */
function FlyingSticker({
  flight,
  photos,
  timing,
  calm,
  onLanded,
}: {
  flight: Flight;
  photos: FamilyPhotos;
  timing: Timing;
  calm: boolean;
  onLanded: (n: number) => void;
}) {
  const element = useRef<HTMLDivElement>(null);
  // Where it flies is settled when it takes off.
  const [{ n, face, from, to }] = useState(flight);
  const landed = useEffectEvent(() => {
    sfx.play('pop');
    onLanded(n);
  });
  useEffect(() => {
    const el = element.current;
    // Calmer motion: no flight, the sticker just fades into its space.
    if (calm || !el) {
      const timer = window.setTimeout(landed, 0);
      return () => window.clearTimeout(timer);
    }
    const dx = to.x + to.w / 2 - (from.x + from.w / 2);
    const dy = to.y + to.h / 2 - (from.y + from.h / 2);
    const scale = to.w / from.w;
    const animation = el.animate(
      [
        { transform: 'translate(0, 0) scale(1)', offset: 0 },
        { transform: `translate(${dx * 0.1}px, ${dy * 0.1 - 40}px) scale(0.9)`, offset: 0.25 },
        { transform: `translate(${dx}px, ${dy}px) scale(${scale})`, offset: 1 },
      ],
      { duration: timing.flight, easing: 'cubic-bezier(0.45, 0, 0.6, 1)', fill: 'forwards' },
    );
    animation.onfinish = landed;
    return () => {
      animation.onfinish = null;
      animation.cancel();
    };
  }, [calm, from, to, timing.flight]);
  if (calm) return null;
  const style: CSSProperties = { left: from.x, top: from.y, width: from.w, height: from.h };
  return (
    <div ref={element} className="ew-flight" style={style}>
      <Sticker face={face} photos={photos} />
    </div>
  );
}

/** One round: meet the new words, ten finds, the recap, then AllDone. */
export function RoundView({
  round,
  layout,
  timing,
  calm,
  voice,
  photos,
  muted,
  before,
  firstTime,
  onFirstHintShown,
  onWords,
  onFinished,
  onPlayAgain,
  exit,
}: RoundViewProps) {
  const [state, dispatch] = useReducer(reduce, round, startState);
  const call = round.calls[state.call];
  const target = call?.cards[call.target];
  const recapList = useMemo(() => recapWords(round, state.found), [round, state.found]);
  const cardBoxes = useMemo(
    () => (call ? layoutCards(layout.area, call.cards.length) : []),
    [layout.area, call],
  );
  const meetBox = useMemo(() => layoutMeet(layout.area), [layout.area]);
  const recapBoxes = useMemo(
    () => layoutRecap(layout.area, recapList.length),
    [layout.area, recapList.length],
  );
  const targetBox = call ? cardBoxes[call.target] : undefined;

  // The round's clips load (from the cache, usually at once), then the first call begins.
  useEffect(() => {
    let live = true;
    void loadClips(roundLines(round)).then(() => {
      if (live) dispatch({ type: 'begin' });
    });
    return () => {
      live = false;
    };
  }, [round]);

  // Hints: the first-time hand, and the idle hand after she has asked again.
  const [hint, setHint] = useState<{ key: number; at: Point } | null>(null);
  const hints = useRef(0);
  const idles = useRef({ call: -1, count: 0 });
  const [earPulse, setEarPulse] = useState(0);
  const firstHints = useRef({ meet: false, call: false });
  const showHint = (at: Point | undefined) => {
    if (!at) return;
    hints.current += 1;
    setHint({ key: hints.current, at });
  };

  // What the hero says in each turn. A turn key changes whenever she should start again.
  const lastWiggle = useRef(0);
  const [recapTaps, setRecapTaps] = useState(0);
  const turn =
    state.phase === 'meet'
      ? `meet:${state.call}`
      : state.phase === 'asking'
        ? `ask:${state.asks}`
        : state.phase === 'found'
          ? `found:${state.call}`
          : state.phase === 'recap'
            ? `recap:${state.recap}:${state.recap === recapList.length ? recapTaps : 0}`
            : state.phase;
  const speak = useEffectEvent((): (() => void) | undefined => {
    const later = (ms: number, action: () => void) => {
      const timer = window.setTimeout(action, ms);
      return () => window.clearTimeout(timer);
    };
    const spoken = () => dispatch({ type: 'spoken' });
    // The very first time, a hand shows the first moves once she has spoken.
    const first = firstTime && state.call === 0 ? firstHints.current : null;
    if (!call && state.phase !== 'recap') return undefined;
    switch (state.phase) {
      case 'meet':
        return later(timing.meetIn, () =>
          voice.say(
            [lineId.look, lineId.excited(call?.word ?? ''), lineId.calm(call?.word ?? '')],
            () => {
              spoken();
              if (first && !first.meet) {
                first.meet = true;
                showHint(center(meetBox));
              }
            },
          ),
        );
      case 'asking': {
        const wrong = (state.wiggle?.n ?? 0) !== lastWiggle.current;
        lastWiggle.current = state.wiggle?.n ?? 0;
        const lines = state.ask === 'word' ? [call?.answer ?? ''] : (call?.ask ?? []);
        const wait =
          state.ask === 'question' ? timing.cardsIn : wrong ? timing.wiggle : timing.reask;
        return later(wait, () =>
          voice.say(lines, () => {
            spoken();
            if (first && !first.call) {
              first.call = true;
              showHint(targetBox && center(targetBox));
              onFirstHintShown();
            }
          }),
        );
      }
      case 'found': {
        // "Yes! … Cat.", then a moment for the grown-up to say it too.
        let echo: (() => void) | undefined;
        const cheer = later(timing.praise, () =>
          voice.say([call?.praise ?? '', call?.answer ?? ''], () => {
            echo = later(timing.echo, spoken);
          }),
        );
        return () => {
          cheer();
          echo?.();
        };
      }
      case 'recap': {
        const count = recapList.length;
        if (state.recap < count) {
          const id = recapList[state.recap] ?? '';
          return later(state.recap === 0 ? timing.recapIn : timing.recapGap, () =>
            voice.say([lineId.calm(id)], spoken),
          );
        }
        if (state.recap === count)
          return later(timing.recapPause, () => dispatch({ type: 'recapDone' }));
        return later(timing.bye, () => voice.say([lineId.bye], spoken));
      }
      case 'next':
        return later(timing.cardsOut, () => dispatch({ type: 'nextCall' }));
      default:
        return undefined;
    }
  });
  useEffect(() => speak(), [turn]);

  // Sounds for what just happened: a soft boing for a wrong tap (the right one chimes).
  useEffect(() => {
    if (state.wiggle) sfx.play('boing', 0.7);
  }, [state.wiggle]);

  // Each found picture flies into its sticker space, and counts once it lands.
  const [landed, setLanded] = useState(0);
  const flights = useMemo(() => {
    const list: Flight[] = [];
    for (let n = landed + 1; n <= state.found; n++) {
      const found = round.calls[n - 1];
      const to = layout.slots[n - 1];
      const from = found && layoutCards(layout.area, found.cards.length)[found.target];
      const face = found?.cards[found.target]?.face;
      if (from && to && face) list.push({ n, face, from, to });
    }
    return list;
  }, [landed, state.found, round, layout]);
  const land = useCallback((n: number) => setLanded((count) => Math.max(count, n)), []);

  // The words' memory after every meet and every find, so closing the app loses nothing.
  const metCount = metSoFar(state).length;
  const saveWords = useEffectEvent(() => {
    onWords(afterRound(before, metSoFar(state), askedSoFar(state), round.number));
  });
  useEffect(() => {
    if (metCount > 0 || state.found > 0) saveWords();
  }, [metCount, state.found]);

  // The end: rate the round once, for the level and the grown-up's note.
  const finished = useRef(false);
  const finish = useEffectEvent(() => {
    if (finished.current) return;
    finished.current = true;
    onFinished(
      rateRound(state.tallies),
      roundNote(round, state.tallies, (id) => word(id).text),
    );
  });
  useEffect(() => {
    if (state.phase === 'done') finish();
  }, [state.phase]);

  const idleActive =
    (state.phase === 'choosing' || (state.phase === 'meet' && state.meetReady)) && !hint;
  useIdle(
    timing.idle,
    () => {
      if (state.phase === 'meet') {
        showHint(center(meetBox));
        return;
      }
      if (state.phase !== 'choosing' || !targetBox) return;
      const count = idles.current.call === state.call ? idles.current.count + 1 : 1;
      idles.current = { call: state.call, count };
      if (count % 2 === 1) {
        setEarPulse((n) => n + 1);
        dispatch({ type: 'askAgain' });
      } else {
        showHint(center(targetBox));
        dispatch({ type: 'hint' });
      }
    },
    idleActive,
  );

  const tapCard = useCallback((index: number, event: PointerEvent<HTMLDivElement>) => {
    if (!event.isPrimary || event.button > 0) return;
    dispatch({ type: 'tapCard', card: index });
  }, []);
  const tapMeet = (event: PointerEvent<HTMLDivElement>) => {
    if (!event.isPrimary || event.button > 0 || state.phase !== 'meet' || !state.meetReady) return;
    sfx.play('pop');
    dispatch({ type: 'tapMeet' });
  };
  const askAgain = (event: PointerEvent<HTMLElement>) => {
    if (!event.isPrimary || event.button > 0) return;
    dispatch({ type: 'askAgain' });
  };
  const tapRecap = (id: string) => {
    if (state.phase !== 'recap' || state.recap !== recapList.length) return;
    voice.say([lineId.calm(id)]);
    setRecapTaps((n) => n + 1);
  };

  const showCards =
    !!call &&
    (state.phase === 'asking' ||
      state.phase === 'choosing' ||
      state.phase === 'found' ||
      state.phase === 'next');
  const naming = state.phase === 'recap' ? recapList[state.recap] : undefined;

  return (
    <div
      className="ew-round"
      data-testid="ew-stage"
      data-phase={state.phase}
      data-call={state.call}
      data-target={showCards ? target?.key : undefined}
      data-ready={state.phase === 'meet' ? state.meetReady : undefined}
      data-found={landed}
      data-level={round.level}
    >
      <div
        className="ew-hero-spot"
        style={{
          left: layout.hero.x,
          top: layout.hero.y,
          width: layout.hero.w,
          height: layout.hero.h,
        }}
        onPointerDown={askAgain}
      >
        <Hero pose={heroPose(state, recapList.length)} talking={voice.line !== null} />
      </div>
      <button
        type="button"
        className="ew-round-button ew-ear"
        aria-label="Ask again"
        data-muted={muted}
        style={{ left: layout.ear.x, top: layout.ear.y, width: layout.ear.w, height: layout.ear.h }}
        onPointerDown={askAgain}
      >
        <span key={earPulse} className="ew-round-button__face" data-pulse={earPulse > 0}>
          <svg viewBox="0 0 100 100" aria-hidden="true">
            <EarIcon muted={muted} />
          </svg>
        </span>
      </button>

      {state.phase === 'meet' && call && target && (
        <div
          key={state.call}
          className="ew-meet"
          data-testid="ew-meet"
          data-word={target.key}
          style={{ left: meetBox.x, top: meetBox.y, width: meetBox.w, height: meetBox.h }}
          onPointerDown={tapMeet}
        >
          <div className="ew-meet__in">
            <div className="ew-card__face">
              <FaceArt face={target.face} photos={photos} />
            </div>
          </div>
        </div>
      )}

      {showCards &&
        call.cards.map((card, i) => {
          const box = cardBoxes[i];
          if (!box) return null;
          return (
            <CardView
              key={`${state.call}-${card.key}`}
              index={i}
              cardKey={card.key}
              face={card.face}
              box={box}
              photos={photos}
              look={cardLook(state, i, call.target)}
              glow={
                state.glow &&
                i === call.target &&
                (state.phase === 'asking' || state.phase === 'choosing')
              }
              wiggle={state.wiggle?.card === i ? state.wiggle.n : 0}
              delay={i * timing.stagger}
              calm={calm}
              onTap={tapCard}
            />
          );
        })}

      {(state.phase === 'recap' || state.phase === 'done') &&
        recapList.map((id, i) => {
          const box = recapBoxes[i];
          if (!box) return null;
          return (
            <div
              key={id}
              className="ew-recap"
              data-recap-word={id}
              data-naming={naming === id}
              style={
                {
                  left: box.x,
                  top: box.y,
                  width: box.w,
                  height: box.h,
                  '--ew-delay': `${i * timing.stagger}ms`,
                } as CSSProperties
              }
              onPointerDown={() => tapRecap(id)}
            >
              <div className="ew-recap__in">
                <div className="ew-recap__pulse">
                  <Sticker face={{ kind: 'word', word: id }} photos={photos} />
                </div>
              </div>
            </div>
          );
        })}

      <div
        className="ew-strip"
        style={{
          left: layout.strip.x,
          top: layout.strip.y,
          width: layout.strip.w,
          height: layout.strip.h,
        }}
      />
      {layout.slots.map((slot, i) => {
        const found = round.calls[i];
        const face = i < landed && found ? found.cards[found.target]?.face : undefined;
        return (
          <div
            key={i}
            className="ew-slot"
            data-filled={!!face}
            style={{ left: slot.x, top: slot.y, width: slot.w, height: slot.h }}
          >
            {face && <Sticker face={face} photos={photos} />}
          </div>
        );
      })}
      {flights.map((flight) => (
        <FlyingSticker
          key={flight.n}
          flight={flight}
          photos={photos}
          timing={timing}
          calm={calm}
          onLanded={land}
        />
      ))}

      {state.phase === 'found' && targetBox && (
        <Celebration key={state.found} size="small" at={center(targetBox)} />
      )}
      {hint && <HintHand key={hint.key} gesture="tap" at={hint.at} onDone={() => setHint(null)} />}
      {state.phase === 'done' && <AllDone onPlayAgain={onPlayAgain} onHome={exit} />}
    </div>
  );
}
