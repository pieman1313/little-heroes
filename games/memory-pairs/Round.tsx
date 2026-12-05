import {
  AllDone,
  Celebration,
  HintHand,
  pick,
  random,
  sfx,
  useIdle,
  useReducedMotion,
  useStageSize,
  type Point,
  type RoundResult,
} from '@kit';
import {
  useCallback,
  useEffect,
  useEffectEvent,
  useMemo,
  useReducer,
  useRef,
  useState,
  type PointerEvent,
} from 'react';
import { Card } from './Card';
import { dealRound, type Deal } from './deal';
import { layoutBoard, type BoardLayout } from './layout';
import { LineUp } from './LineUp';
import { canFlip, isFaceUp, rateRound, reduce, startRound } from './rules';

/** How long level 1 shows every card before they flip down. */
export const PEEK_MS = 3000;
/** The CSS flip takes this long. */
export const FLIP_MS = 300;
/** A short look at two cards that don't match before they flip back. */
export const LOOK_MS = 1200;
/** The hand shows a move after this long without a touch. */
export const IDLE_MS = 8000;
const JUMP_MS = 420;
const FLY_MS = 560;
/** After the last pair lands: the line-up cheers, then the AllDone screen. */
const CHEER_AFTER_MS = 450;
const ALL_DONE_AFTER_MS = 2300;

const JUMP: Keyframe[] = [
  { transform: 'translateY(0) scale(1)' },
  { transform: 'translateY(-24px) scale(1.06)', offset: 0.4 },
  { transform: 'translateY(0) scale(1.04, 0.96)', offset: 0.75 },
  { transform: 'translateY(0) scale(1)' },
];

export interface RoundProps {
  level: number;
  /** Photos for card faces, already decoded. */
  photos: readonly string[];
  /** The first round ever: a hand shows how to play. */
  intro: boolean;
  onIntroShown: () => void;
  onFinished: (result: RoundResult) => void;
  onPlayAgain: () => void;
  exit: () => void;
}

/** The two cards of one pair, for the first-time hint: copy the hand and it's a match. */
function introPair(deal: Deal): [number, number] | null {
  const key = deal.cards[0];
  const second = key === undefined ? -1 : deal.cards.indexOf(key, 1);
  return second > 0 ? [0, second] : null;
}

function cardCenter(layout: BoardLayout, card: number): Point {
  const cell = layout.cells[card] ?? { x: 0, y: 0 };
  return { x: cell.x + layout.card / 2, y: cell.y + layout.card / 2 };
}

/**
 * One round: deal the cards, play turns until every pair is in the team line-up, cheer,
 * then offer to play again. The rules live in `rules.ts`; this adds timing, sound, motion
 * and hints.
 */
export function Round({
  level,
  photos,
  intro,
  onIntroShown,
  onFinished,
  onPlayAgain,
  exit,
}: RoundProps) {
  const stage = useStageSize();
  const reduced = useReducedMotion();
  const [{ deal, rng, demo }] = useState(() => {
    const rng = random();
    const deal = dealRound(level, photos, rng);
    return { deal, rng, demo: intro ? introPair(deal) : null };
  });
  const [state, dispatch] = useReducer(reduce, deal, (dealt) =>
    startRound(dealt.cards, dealt.level.peek),
  );
  const faces = useMemo(() => new Map(deal.faces.map((face) => [face.key, face])), [deal]);
  const layout = useMemo(
    () => layoutBoard(stage, deal.level.rows, deal.level.cols, deal.level.pairs),
    [stage, deal],
  );

  const cardElements = useRef<(HTMLDivElement | null)[]>([]);
  const cardRefs = useMemo(
    () =>
      deal.cards.map((_, i) => (element: HTMLDivElement | null) => {
        cardElements.current[i] = element;
      }),
    [deal],
  );

  // Only the first finger flips a card; the rules ignore any tap that doesn't fit.
  const tap = useCallback((card: number, event: PointerEvent<HTMLDivElement>) => {
    if (!event.isPrimary || event.button > 0) return;
    dispatch({ type: 'flip', card });
  }, []);

  // A card just turned over.
  useEffect(() => {
    if (state.up.length > 0) sfx.play('flip');
  }, [state.up.length]);

  // Level 1: a look at every card, then they flip down.
  useEffect(() => {
    if (state.phase !== 'peek') return;
    const timer = window.setTimeout(() => {
      sfx.play('flip');
      dispatch({ type: 'peekEnd' });
    }, PEEK_MS);
    return () => window.clearTimeout(timer);
  }, [state.phase]);

  // Two cards up: once the second has turned, see whether they match.
  useEffect(() => {
    if (state.phase !== 'twoUp') return;
    const timer = window.setTimeout(() => dispatch({ type: 'resolve' }), FLIP_MS + 150);
    return () => window.clearTimeout(timer);
  }, [state.phase]);

  // A pair: both cards jump, the hero waves, and they fly down to the line-up.
  const sendToLineUp = useEffectEvent(() => {
    sfx.play('match');
    const target = layout.slots[state.found.length];
    const flights: Animation[] = [];
    let stopped = false;

    const fly = async () => {
      const cards = state.up.flatMap((card) => {
        const element = cardElements.current[card];
        const cell = layout.cells[card];
        return element && cell ? [{ element, cell }] : [];
      });
      if (!reduced) {
        const jumps = cards.map(({ element }) =>
          element.animate(JUMP, { duration: JUMP_MS, easing: 'ease-in-out' }),
        );
        flights.push(...jumps);
        await Promise.all(jumps.map((jump) => jump.finished));
      }
      if (stopped) return;
      const landing = cards.map(({ element, cell }, i) => {
        const dx = target ? target.x - (cell.x + layout.card / 2) : 0;
        const dy = target ? target.y - (cell.y + layout.card / 2) : 0;
        const scale = (layout.figure * 0.9) / layout.card;
        const keyframes: Keyframe[] = reduced
          ? [{ opacity: 1 }, { opacity: 0 }]
          : [
              { transform: 'translate(0, 0) scale(1)', opacity: 1 },
              { opacity: 1, offset: 0.75 },
              { transform: `translate(${dx}px, ${dy}px) scale(${scale})`, opacity: 0 },
            ];
        return element.animate(keyframes, {
          duration: reduced ? 200 : FLY_MS,
          delay: reduced ? 0 : i * 70,
          easing: 'cubic-bezier(0.5, 0, 0.75, 0.4)',
          fill: 'forwards',
        });
      });
      flights.push(...landing);
      await Promise.all(landing.map((flight) => flight.finished));
      if (!stopped) dispatch({ type: 'settle' });
    };

    // A cancelled animation rejects `finished`: that only happens when the round is left.
    fly().catch(() => {});
    return () => {
      stopped = true;
      for (const flight of flights) if (flight.playState !== 'finished') flight.cancel();
    };
  });

  useEffect(() => {
    if (state.phase !== 'resolving') return;
    if (state.match) return sendToLineUp();
    // No pair: a short look, then both flip back with a soft whoosh.
    const timer = window.setTimeout(() => {
      sfx.play('whoosh');
      dispatch({ type: 'settle' });
    }, LOOK_MS);
    return () => window.clearTimeout(timer);
  }, [state.phase, state.match]);

  // Every pair found: rate the round, the line-up cheers, then AllDone.
  const [cheering, setCheering] = useState(false);
  const [allDone, setAllDone] = useState(false);
  const recorded = useRef(false);
  const finish = useEffectEvent(() => {
    if (recorded.current) return;
    recorded.current = true;
    onFinished(rateRound(state.turns, deal.level.pairs));
  });
  useEffect(() => {
    if (state.phase !== 'won') return;
    finish();
    const cheer = window.setTimeout(() => setCheering(true), CHEER_AFTER_MS);
    const done = window.setTimeout(() => setAllDone(true), ALL_DONE_AFTER_MS);
    return () => {
      window.clearTimeout(cheer);
      window.clearTimeout(done);
    };
  }, [state.phase]);

  // First time ever: the hand taps one card, then another (a pair, as it happens).
  const [demoStep, setDemoStep] = useState(0);
  const demoCard = demo?.[demoStep];
  const showDemo =
    demoCard !== undefined && state.phase === 'idle' && state.turns === 0 && state.up.length === 0;
  const demoShown = useEffectEvent(onIntroShown);
  useEffect(() => {
    if (showDemo) demoShown();
  }, [showDemo]);

  // Idle for a while: the hand taps a face-down card.
  const [idleHint, setIdleHint] = useState<{ key: number; card: number } | null>(null);
  const hints = useRef(0);
  const canHint = (state.phase === 'idle' || state.phase === 'oneUp') && !showDemo && !idleHint;
  useIdle(
    IDLE_MS,
    () => {
      const choices = state.faces.flatMap((_, card) => (canFlip(state, card) ? [card] : []));
      if (choices.length === 0) return;
      hints.current += 1;
      setIdleHint({ key: hints.current, card: pick(choices, rng) });
    },
    canHint,
  );

  const lastSpot = layout.slots[state.found.length - 1];

  return (
    <div
      className="mp-round"
      data-testid="memory-board"
      data-phase={state.phase}
      data-level={level}
      data-turns={state.turns}
    >
      {deal.cards.map((key, i) => {
        const face = faces.get(key);
        const cell = layout.cells[i];
        if (!face || !cell) return null;
        return (
          <Card
            key={i}
            ref={cardRefs[i]}
            index={i}
            face={face}
            x={cell.x}
            y={cell.y}
            size={layout.card}
            up={isFaceUp(state, i)}
            matched={state.matched[i] ?? false}
            glow={state.glow === i ? state.turns : null}
            cheer={state.phase === 'resolving' && state.match === true && state.up.includes(i)}
            dealDelay={reduced ? 0 : i * 40}
            onTap={tap}
          />
        );
      })}
      <LineUp layout={layout} found={state.found} faces={faces} cheer={cheering} />
      {lastSpot && <Celebration key={state.found.length} size="small" at={lastSpot} />}
      {cheering && <Celebration size="big" />}
      {showDemo && (
        <HintHand
          key={`demo-${demoStep}`}
          gesture="tap"
          at={cardCenter(layout, demoCard)}
          loops={1}
          onDone={() => setDemoStep((step) => step + 1)}
        />
      )}
      {idleHint && (
        <HintHand
          key={idleHint.key}
          gesture="tap"
          at={cardCenter(layout, idleHint.card)}
          onDone={() => setIdleHint(null)}
        />
      )}
      {allDone && <AllDone onPlayAgain={onPlayAgain} onHome={exit} />}
    </div>
  );
}
