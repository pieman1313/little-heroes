import './game.css';
import {
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import {
  AllDone,
  Celebration,
  GameStage,
  HintHand,
  HomeButton,
  averageResult,
  random,
  sfx,
  theme,
  useGameSettings,
  useIdle,
  usePictures,
  useProfile,
  useProgress,
  useReducedMotion,
  useStageSize,
  type GameProps,
  type Point,
} from '@kit';
import {
  COLORS,
  DragonArt,
  GEM_COLORS,
  HeroArm,
  HeroBody,
  Lightning,
  NoNameArt,
  Scene,
  SocketArt,
  StoneFace,
  SwordArt,
  dragonSeat,
} from './art';
import { FinishCard } from './FinishCard';
import {
  dropTargets,
  layoutBlade,
  raiseKeyframes,
  scatterStones,
  type BladeLayout,
} from './layout';
import { LEVELS } from './levels';
import { playNote } from './notes';
import {
  currentSetup,
  hintMove,
  judgeDrop,
  nextSlot,
  planRound,
  reducer,
  showsHelp,
  slotsFor,
  startState,
  stonesForNextSlot,
} from './state';

const GAME_ID = 'letters-of-my-name';

/** After the last stone snaps in, the letters start lighting up, one by one. */
const READ_START_MS = 350;
/** From the sword going up to the finish card. */
const POWER_MS = 2300;
/** Hint after this long without a touch. */
const IDLE_MS = 8000;

/** A wrong drop: the stone wobbles where it was let go, before floating home. */
const WOBBLE: Keyframe[] = [
  { transform: 'rotate(0deg)' },
  { transform: 'rotate(-12deg)' },
  { transform: 'rotate(10deg)' },
  { transform: 'rotate(-6deg)' },
  { transform: 'rotate(3deg)' },
  { transform: 'rotate(0deg)' },
];
/** Idle: the next stone to place bounces before the hand shows the move. */
const BOUNCE: Keyframe[] = [
  { transform: 'translateY(0) scale(1)' },
  { transform: 'translateY(-26px) scale(1.06)', offset: 0.35 },
  { transform: 'translateY(0) scale(0.96, 1.04)', offset: 0.7 },
  { transform: 'translateY(-8px) scale(1)', offset: 0.85 },
  { transform: 'translateY(0) scale(1)' },
];

/** One finger dragging one stone. */
interface Drag {
  stoneId: number;
  pointerId: number;
  element: HTMLDivElement;
  /** The game's box when the drag started, and the pointer's start inside it. */
  box: DOMRect;
  start: Point;
  home: Point;
  /** Where the stone already was, relative to its home: caught while floating back. */
  base: Point;
}

/** The last right drop: where the stone was let go, relative to its slot. */
interface Snap {
  key: number;
  word: string;
  slot: number;
  dx: number;
  dy: number;
  scale: number;
}

/** A hint on the way: the stone bounces first (idle), then the hand shows the move. */
interface Hint {
  key: number;
  word: string;
  stoneId: number;
  slot: number;
  first: boolean;
}

export default function Game({ exit }: GameProps) {
  return (
    <GameStage background={`linear-gradient(${COLORS.sky} 0 50%, ${COLORS.grass} 50% 100%)`}>
      <PowerName exit={exit} />
    </GameStage>
  );
}

function capture(element: Element, pointerId: number): void {
  try {
    element.setPointerCapture(pointerId);
  } catch {
    // A synthetic or already-released pointer: following still works while it stays on the stone.
  }
}

function PowerName({ exit }: GameProps) {
  const size = useStageSize();
  const profile = useProfile();
  const { level, recordRound } = useProgress(GAME_ID, LEVELS.length);
  const portraits = usePictures(GAME_ID, 'portrait');
  const [settings, updateSettings] = useGameSettings(GAME_ID, { hintShown: false });
  const calm = useReducedMotion();
  const [rng] = useState(() => random());
  const [state, dispatch] = useReducer(reducer, null, () =>
    startState(planRound(profile, level, rng)),
  );

  const setup = currentSetup(state);
  const { word, stones, seed } = setup;
  const { rules } = state.plan;
  const wordKey = `${state.round}:${state.index}`;
  const layout = useMemo(() => layoutBlade(size, word), [size, word]);
  const homes = useMemo(
    () => scatterStones(stones, word, layout, seed),
    [stones, word, layout, seed],
  );
  const colorOf = (id: number) => GEM_COLORS[(id + seed) % GEM_COLORS.length] ?? COLORS.gold;

  const container = useRef<HTMLDivElement>(null);
  const sword = useRef<HTMLDivElement>(null);
  const arm = useRef<SVGSVGElement>(null);
  const drag = useRef<Drag | null>(null);
  /** Stones floating home after a drop, with the animations taking them there. */
  const motions = useRef(new Map<number, Animation[]>());
  const counter = useRef(0);
  const [holding, setHolding] = useState<number | null>(null);
  const [snap, setSnap] = useState<Snap | null>(null);
  const [hint, setHint] = useState<Hint | null>(null);
  const [powered, setPowered] = useState<string | null>(null);
  const [peekDone, setPeekDone] = useState<string | null>(null);

  const placing = state.phase === 'placing';
  const reading = !placing;
  const isPowered = powered === wordKey;
  const peeking = placing && rules.peekMs > 0 && peekDone !== wordKey;
  const lastSnap = snap?.word === wordKey ? snap : null;
  const step = calm ? 260 : Math.round(Math.min(340, 2400 / word.letters.length));

  // ---- Help ------------------------------------------------------------------------------

  const help = showsHelp(state);
  const glowSlots = help && !rules.inOrder && holding !== null ? slotsFor(state, holding) : [];
  const glowStones = help && rules.inOrder ? stonesForNextSlot(state) : [];
  const openSlot = rules.inOrder && placing ? nextSlot(state) : -1;

  const showHint = (first: boolean) => {
    const move = hintMove(state);
    if (!move) return;
    counter.current += 1;
    setHint({ key: counter.current, word: wordKey, first, ...move });
  };

  // The very first time: the hand drags the first stone into its slot.
  const firstHint = useEffectEvent(() => {
    if (drag.current) updateSettings({ hintShown: true });
    else showHint(true);
  });
  useEffect(() => {
    if (settings.hintShown || state.phase !== 'placing' || state.index !== 0) return;
    const timer = window.setTimeout(firstHint, 900);
    return () => window.clearTimeout(timer);
  }, [settings.hintShown, state.phase, state.index, state.round]);

  // Idle: the next stone bounces, then the hand shows the move.
  useIdle(
    IDLE_MS,
    () => {
      if (drag.current || hintMove(state) === null) return;
      dispatch({ type: 'help' });
      showHint(false);
    },
    placing && !peeking,
  );

  const activeHint = hint && hint.word === wordKey && placing ? hint : null;
  useEffect(() => {
    if (!activeHint || activeHint.first) return;
    const body = container.current?.querySelector(
      `[data-stone="${activeHint.stoneId}"] .lm-stone__body`,
    );
    const animation = body?.animate(BOUNCE, { duration: calm ? 300 : 650, easing: 'ease-out' });
    return () => animation?.cancel();
  }, [activeHint, calm]);

  const endHint = (ended: Hint) => {
    if (ended.first) updateSettings({ hintShown: true });
    setHint((current) => (current?.key === ended.key ? null : current));
  };

  // The letters font loads per subset: fetch the round's letters (Ș, Ț, Ă…) before they show.
  useEffect(() => {
    const text = state.plan.words.map((w) => w.word.text).join('');
    document.fonts?.load(`700 56px ${theme.font.letters}`, text).catch(() => {});
  }, [state.plan]);

  // ---- Level 5: the word shows for a moment, then hides ---------------------------------

  useEffect(() => {
    if (rules.peekMs <= 0) return;
    const timer = window.setTimeout(() => setPeekDone(wordKey), rules.peekMs);
    return () => window.clearTimeout(timer);
  }, [rules.peekMs, wordKey]);

  // ---- The power-up: letters light up left to right, then the sword goes up -------------

  useEffect(() => {
    if (state.phase !== 'complete') return;
    const timers: number[] = [];
    const later = (ms: number, run: () => void) => timers.push(window.setTimeout(run, ms));
    word.letters.forEach((_, i) => later(READ_START_MS + i * step, () => playNote(i)));
    const raiseAt = READ_START_MS + word.letters.length * step + 150;
    later(raiseAt, () => setPowered(wordKey));
    later(raiseAt + POWER_MS, () => dispatch({ type: 'showCard' }));
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [state.phase, wordKey, word, step]);

  useEffect(() => {
    if (!isPowered) return;
    const frames = raiseKeyframes(layout);
    const options: KeyframeAnimationOptions = {
      duration: calm ? 300 : 750,
      easing: 'cubic-bezier(0.3, 0.7, 0.3, 1)',
      fill: 'forwards',
    };
    const animations = [
      sword.current?.animate(frames.sword, options),
      arm.current?.animate(frames.arm, options),
    ];
    return () => animations.forEach((animation) => animation?.cancel());
  }, [isPowered, layout, calm]);

  // ---- Dragging stones -------------------------------------------------------------------

  const local = (event: { clientX: number; clientY: number }, box: DOMRect): Point => ({
    x: event.clientX - box.left,
    y: event.clientY - box.top,
  });

  /** The stone wobbles where it was dropped (a wrong drop), then floats home. */
  const sendHome = (element: HTMLDivElement, stoneId: number, offset: Point, wobble: boolean) => {
    element.dataset.returning = 'true';
    const wobbleMs = wobble ? (calm ? 200 : 420) : 0;
    const animations: Animation[] = [];
    const body = element.querySelector('.lm-stone__body');
    if (wobble) {
      sfx.play('boing');
      if (body)
        animations.push(body.animate(WOBBLE, { duration: wobbleMs, easing: 'ease-in-out' }));
    }
    const back = element.animate(
      [
        { transform: `translate(${offset.x}px, ${offset.y}px)` },
        { transform: 'translate(0px, 0px)' },
      ],
      {
        duration: calm ? 260 : 520,
        delay: wobbleMs,
        easing: 'cubic-bezier(0.25, 0.8, 0.35, 1)',
        fill: 'backwards',
      },
    );
    animations.push(back);
    element.style.transform = '';
    motions.current.set(stoneId, animations);
    const done = () => {
      if (motions.current.get(stoneId) !== animations) return;
      motions.current.delete(stoneId);
      delete element.dataset.returning;
    };
    back.onfinish = done;
    back.oncancel = done;
  };

  /** Where a stone is now, relative to its home: (0, 0) unless it's floating back. */
  const catchStone = (element: HTMLDivElement, stoneId: number): Point => {
    const moving = motions.current.get(stoneId);
    if (!moving) return { x: 0, y: 0 };
    const matrix = new DOMMatrixReadOnly(getComputedStyle(element).transform);
    motions.current.delete(stoneId);
    for (const animation of moving) animation.cancel();
    delete element.dataset.returning;
    element.style.transform = `translate(${matrix.m41}px, ${matrix.m42}px)`;
    return { x: matrix.m41, y: matrix.m42 };
  };

  const onStoneDown = (event: ReactPointerEvent<HTMLDivElement>, stoneId: number) => {
    if (drag.current || !placing) return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    const box = container.current?.getBoundingClientRect();
    const home = homes[stoneId];
    if (!box || !home) return;
    const element = event.currentTarget;
    capture(element, event.pointerId);
    drag.current = {
      stoneId,
      pointerId: event.pointerId,
      element,
      box,
      start: local(event, box),
      home,
      base: catchStone(element, stoneId),
    };
    setHolding(stoneId);
    sfx.play('tap', 0.5);
  };

  /** How far the dragged stone is from its home. */
  const offsetOf = (current: Drag, event: { clientX: number; clientY: number }): Point => {
    const point = local(event, current.box);
    return {
      x: current.base.x + point.x - current.start.x,
      y: current.base.y + point.y - current.start.y,
    };
  };

  const onStoneMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const current = drag.current;
    if (!current || event.pointerId !== current.pointerId) return;
    const offset = offsetOf(current, event);
    current.element.style.transform = `translate(${offset.x}px, ${offset.y}px)`;
  };

  const onStoneUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    const current = drag.current;
    if (!current || event.pointerId !== current.pointerId) return;
    drag.current = null;
    setHolding(null);
    const offset = offsetOf(current, event);
    const center = { x: current.home.x + offset.x, y: current.home.y + offset.y };
    const targets = dropTargets(center, layout);
    const outcome = judgeDrop(state, current.stoneId, targets);
    dispatch({ type: 'drop', stoneId: current.stoneId, targets });
    const slot = outcome.kind === 'place' ? layout.slots[outcome.slot] : undefined;
    if (outcome.kind === 'place' && slot) {
      sfx.play('snap');
      counter.current += 1;
      setSnap({
        key: counter.current,
        word: wordKey,
        slot: outcome.slot,
        dx: center.x - slot.x,
        dy: center.y - slot.y,
        scale: layout.stone / layout.slot,
      });
    } else {
      sendHome(current.element, current.stoneId, offset, outcome.kind === 'miss');
    }
  };

  const onStoneCancel = (event: ReactPointerEvent<HTMLDivElement>) => {
    const current = drag.current;
    if (!current || event.pointerId !== current.pointerId) return;
    drag.current = null;
    setHolding(null);
    sendHome(current.element, current.stoneId, offsetOf(current, event), false);
  };

  // ---- Between words ---------------------------------------------------------------------

  const onNext = () => {
    if (state.phase !== 'finishCard') return;
    if (state.index + 1 >= state.plan.words.length) recordRound(averageResult(state.ratings));
    dispatch({ type: 'next' });
  };

  const playAgain = () => dispatch({ type: 'newRound', plan: planRound(profile, level, rng) });

  const hit = layout.stone + 24;
  const s = layout.slot;
  const outline = peeking ? 'clear' : rules.outline;

  return (
    <div
      ref={container}
      className="lm-game"
      data-testid="letters-game"
      data-phase={state.phase}
      data-level={rules.level}
      data-word={word.text}
      data-reading={reading}
      data-powered={isPowered}
      style={{ '--step': `${step}ms`, '--read-start': `${READ_START_MS}ms` } as CSSProperties}
    >
      <Scene layout={layout} />
      <HeroBody layout={layout} happy={isPowered} />

      <div
        ref={sword}
        className="lm-sword"
        style={{ transformOrigin: `${layout.grip.x}px ${layout.grip.y}px` }}
      >
        <div
          className="lm-sword__glow"
          style={{
            left: layout.bladeLeft - 0.4 * s,
            top: layout.bladeY - 1.1 * s,
            width: layout.tipX - layout.bladeLeft + 0.8 * s,
            height: 2.2 * s,
          }}
        />
        <SwordArt layout={layout} />
        {word.letters.map((letter, i) => {
          const center = layout.slots[i];
          if (!center) return null;
          const stoneId = state.filled[i];
          const stone = stoneId === null || stoneId === undefined ? undefined : stones[stoneId];
          return (
            <div
              key={`${wordKey}:${i}`}
              className="lm-slot"
              data-testid="slot"
              data-index={i}
              data-letter={letter}
              data-filled={stone !== undefined}
              data-open={openSlot === i}
              data-glow={glowSlots.includes(i)}
              style={
                {
                  left: center.x - s / 2,
                  top: center.y - s / 2,
                  width: s,
                  height: s,
                  '--i': i,
                } as CSSProperties
              }
            >
              <div className="lm-slot__glow" />
              <div className="lm-slot__ring" />
              <div className="lm-slot__socket">
                <SocketArt letter={letter} outline={outline} />
              </div>
              {stone && (
                <PlacedStone
                  letter={stone.letter}
                  color={colorOf(stone.id)}
                  snap={lastSnap?.slot === i ? lastSnap : undefined}
                  calm={calm}
                />
              )}
            </div>
          );
        })}
        {lastSnap && layout.slots[lastSnap.slot] && (
          <Spark key={lastSnap.key} from={layout.slots[lastSnap.slot] as Point} layout={layout} />
        )}
        {isPowered && <Lightning layout={layout} calm={calm} />}
      </div>

      <HeroArm ref={arm} layout={layout} />
      <Dragon layout={layout} cheer={lastSnap?.key} loop={isPowered} calm={calm} />

      {stones.map((stone, order) => {
        const home = homes[stone.id];
        if (!home || state.filled.includes(stone.id)) return null;
        return (
          <div
            key={`${wordKey}:${stone.id}`}
            className="lm-stone"
            data-testid="stone"
            data-stone={stone.id}
            data-letter={stone.letter}
            data-holding={holding === stone.id}
            data-glow={glowStones.includes(stone.id)}
            style={
              {
                left: home.x - hit / 2,
                top: home.y - hit / 2,
                width: hit,
                height: hit,
                '--d': `${layout.stone}px`,
                '--delay': `${(-((stone.id * 0.73) % 3.2)).toFixed(2)}s`,
                '--appear': `${order * 60}ms`,
              } as CSSProperties
            }
            onPointerDown={(event) => onStoneDown(event, stone.id)}
            onPointerMove={onStoneMove}
            onPointerUp={onStoneUp}
            onPointerCancel={onStoneCancel}
            onLostPointerCapture={onStoneCancel}
          >
            <div className="lm-stone__shadow" />
            <div className="lm-stone__float">
              <div className="lm-stone__glow" />
              <div className="lm-stone__body">
                <StoneFace letter={stone.letter} color={colorOf(stone.id)} />
              </div>
            </div>
          </div>
        );
      })}

      {state.plan.noName && state.index === 0 && placing && (
        <div className="lm-noname" data-testid="no-name-hint">
          <NoNameArt />
        </div>
      )}

      {isPowered && (
        <Celebration
          key={`power:${wordKey}`}
          size="big"
          at={{ x: (layout.bladeLeft + layout.tipX) / 2, y: layout.bladeY - 0.6 * s }}
        />
      )}

      {activeHint && homes[activeHint.stoneId] && layout.slots[activeHint.slot] && (
        <DelayedHint
          key={`hint:${activeHint.key}`}
          delayMs={activeHint.first ? 0 : calm ? 320 : 680}
          path={[homes[activeHint.stoneId] as Point, layout.slots[activeHint.slot] as Point]}
          onDone={() => endHint(activeHint)}
        />
      )}

      {state.phase === 'finishCard' && (
        <FinishCard
          key={`card:${wordKey}`}
          text={word.text}
          photo={portraits.length > 0 ? portraits[state.index % portraits.length] : undefined}
          onNext={onNext}
        />
      )}

      <HomeButton onExit={exit} />

      {state.phase === 'allDone' && <AllDone onPlayAgain={playAgain} onHome={exit} />}
    </div>
  );
}

/** A stone in its slot. It snaps in from where it was let go. */
function PlacedStone({
  letter,
  color,
  snap,
  calm,
}: {
  letter: string;
  color: string;
  snap: Snap | undefined;
  calm: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (!snap) return;
    ref.current?.animate(
      [
        { transform: `translate(${snap.dx}px, ${snap.dy}px) scale(${snap.scale})` },
        { transform: 'translate(0px, 0px) scale(1.14)', offset: 0.65 },
        { transform: 'translate(0px, 0px) scale(1)' },
      ],
      { duration: calm ? 160 : 280, easing: 'ease-out' },
    );
  }, [snap, calm]);
  return (
    <div ref={ref} className="lm-slot__stone" data-testid="placed-stone" data-letter={letter}>
      <div className="lm-slot__lit" />
      <div className="lm-slot__pop">
        <StoneFace letter={letter} color={color} />
      </div>
    </div>
  );
}

/** A spark that runs up the blade, from a slot to the tip. */
function Spark({ from, layout }: { from: Point; layout: BladeLayout }) {
  const ref = useRef<HTMLDivElement>(null);
  const distance = layout.tipX - from.x;
  useLayoutEffect(() => {
    ref.current?.animate(
      [
        { transform: 'translateX(0px) scale(0.5) rotate(0deg)', opacity: 0 },
        { opacity: 1, offset: 0.15 },
        { transform: `translateX(${distance}px) scale(1) rotate(180deg)`, opacity: 0 },
      ],
      { duration: 560, easing: 'ease-in', fill: 'forwards' },
    );
  }, [distance]);
  return (
    <div
      ref={ref}
      className="lm-spark"
      style={{ left: from.x, top: layout.bladeY - 0.42 * layout.slot, opacity: 0 }}
    >
      <svg viewBox="-20 -20 40 40" aria-hidden="true">
        <path
          d="M0 -18L4 -4L18 0L4 4L0 18L-4 4L-18 0L-4 -4Z"
          fill="#fff8c8"
          stroke={COLORS.goldDeep}
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}

/** The friendly dragon on its tower: hops when a stone snaps in, loops when the word is done. */
function Dragon({
  layout,
  cheer,
  loop,
  calm,
}: {
  layout: BladeLayout;
  cheer: number | undefined;
  loop: boolean;
  calm: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const seat = dragonSeat(layout);
  const hop = seat.size * 0.24;

  useEffect(() => {
    if (cheer === undefined) return;
    const animation = ref.current?.animate(
      [
        { transform: 'translateY(0px)' },
        { transform: `translateY(${-hop}px)`, offset: 0.4 },
        { transform: 'translateY(0px)' },
      ],
      { duration: 420, easing: 'ease-out' },
    );
    return () => animation?.cancel();
  }, [cheer, hop]);

  useEffect(() => {
    if (!loop) return;
    const r = hop * 3;
    const animation = calm
      ? ref.current?.animate(
          [
            { transform: 'translateY(0px)' },
            { transform: `translateY(${-hop}px)` },
            { transform: 'translateY(0px)' },
          ],
          { duration: 700, delay: 200, easing: 'ease-in-out' },
        )
      : ref.current?.animate(
          [
            { transform: `translateY(${-r}px) rotate(0deg) translateY(${r}px)` },
            { transform: `translateY(${-r}px) rotate(-360deg) translateY(${r}px)` },
          ],
          { duration: 1400, delay: 250, easing: 'ease-in-out' },
        );
    return () => animation?.cancel();
  }, [loop, calm, hop]);

  return (
    <div
      ref={ref}
      className="lm-dragon"
      style={{ left: seat.x, top: seat.y, width: seat.size, height: seat.size }}
    >
      <DragonArt />
    </div>
  );
}

/** The hint hand, after a short wait for the bouncing stone; a touch meanwhile cancels it. */
function DelayedHint({
  delayMs,
  path,
  onDone,
}: {
  delayMs: number;
  path: Point[];
  onDone: () => void;
}) {
  const [ready, setReady] = useState(delayMs === 0);
  const done = useEffectEvent(onDone);
  useEffect(() => {
    if (ready) return;
    const timer = window.setTimeout(() => setReady(true), delayMs);
    const cancel = () => done();
    window.addEventListener('pointerdown', cancel, true);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('pointerdown', cancel, true);
    };
  }, [ready, delayMs]);
  return ready ? <HintHand gesture="drag" path={path} onDone={onDone} /> : null;
}
