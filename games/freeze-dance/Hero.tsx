import { useCallback, useLayoutEffect, useRef } from 'react';
import { theme } from '@kit';
import { HERO_BOX } from './layout';
import {
  BREATHE_IN,
  BREATHE_OUT,
  DANCES,
  FREEZE_POSES,
  NEUTRAL,
  partTransforms,
  SIDE_STRETCH,
  SKELETON,
  soften,
  WAVE,
  type Dance,
  type Part,
  type Pose,
} from './poses';

const { ink } = theme.colors;
const OUTLINE = 5;

/** The speedster kid: electric blue with yellow, goggles, and a double-chevron emblem. */
export const HERO = {
  suit: '#2f6bff',
  suitShade: '#2257de',
  yellow: theme.colors.sun,
  skin: '#f0bd94',
  cheek: '#f59a8c',
  hair: '#5b3a24',
  lens: '#a8ecff',
} as const;

const ARM_WIDTH = 17;
const LEG_WIDTH = 20;

/** Something drawn as a thick rounded stroke with a dark sticker outline. */
function Stroke({
  d,
  width,
  color,
  layer,
}: {
  d: string;
  width: number;
  color: string;
  layer: Layer;
}) {
  return layer === 'ink' ? (
    <path d={d} fill="none" stroke={ink} strokeWidth={width + OUTLINE * 2} strokeLinecap="round" />
  ) : (
    <path d={d} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" />
  );
}

/** Limbs are drawn twice, outlines first, so their joints have no seams. */
type Layer = 'ink' | 'color';

interface Paint {
  /** One flat color for everything: the pose card's silhouette. */
  flat?: string;
}

type Register = (part: Part, layer: Layer) => ((element: SVGGElement | null) => void) | undefined;

function Arm({
  side,
  layer,
  pose,
  paint,
  register,
}: {
  side: 'L' | 'R';
  layer: Layer;
  pose: Record<Part, string>;
  paint: Paint;
  register: Register;
}) {
  const x = side === 'L' ? -SKELETON.shoulder.x : SKELETON.shoulder.x;
  const upper = side === 'L' ? 'armL' : 'armR';
  const lower = side === 'L' ? 'foreL' : 'foreR';
  const suit = paint.flat ?? HERO.suit;
  const glove = paint.flat ?? HERO.yellow;
  return (
    <g transform={`translate(${x} ${SKELETON.shoulder.y})`}>
      <g ref={register(upper, layer)} className="fd-part" transform={pose[upper]}>
        <Stroke d={`M0 0L0 ${SKELETON.upperArm}`} width={ARM_WIDTH} color={suit} layer={layer} />
        <g transform={`translate(0 ${SKELETON.upperArm})`}>
          <g ref={register(lower, layer)} className="fd-part" transform={pose[lower]}>
            <Stroke d={`M0 0L0 ${SKELETON.forearm}`} width={ARM_WIDTH} color={suit} layer={layer} />
            {layer === 'color' && (
              <circle
                cx="0"
                cy={SKELETON.forearm + 2}
                r="12"
                fill={glove}
                stroke={paint.flat ?? ink}
                strokeWidth={OUTLINE}
              />
            )}
          </g>
        </g>
      </g>
    </g>
  );
}

function Leg({
  side,
  layer,
  pose,
  paint,
  register,
}: {
  side: 'L' | 'R';
  layer: Layer;
  pose: Record<Part, string>;
  paint: Paint;
  register: Register;
}) {
  const x = side === 'L' ? -SKELETON.hip : SKELETON.hip;
  const upper = side === 'L' ? 'legL' : 'legR';
  const lower = side === 'L' ? 'shinL' : 'shinR';
  const suit = paint.flat ?? HERO.suitShade;
  const boot = paint.flat ?? HERO.yellow;
  // The boot points away from the body.
  const toe = side === 'L' ? -1 : 1;
  return (
    <g transform={`translate(${x} 0)`}>
      <g ref={register(upper, layer)} className="fd-part" transform={pose[upper]}>
        <Stroke d={`M0 0L0 ${SKELETON.thigh}`} width={LEG_WIDTH} color={suit} layer={layer} />
        <g transform={`translate(0 ${SKELETON.thigh})`}>
          <g ref={register(lower, layer)} className="fd-part" transform={pose[lower]}>
            <Stroke
              d={`M0 0L0 ${SKELETON.shin - 6}`}
              width={LEG_WIDTH}
              color={suit}
              layer={layer}
            />
            {layer === 'color' && (
              <path
                d={`M${-11 * toe} ${SKELETON.shin - 16}L${11 * toe} ${SKELETON.shin - 16}L${12 * toe} ${SKELETON.shin - 2}Q${20 * toe} ${SKELETON.shin - 1} ${21 * toe} ${SKELETON.shin + 6}Q${21 * toe} ${SKELETON.shin + 10} ${16 * toe} ${SKELETON.shin + 10}L${-11 * toe} ${SKELETON.shin + 10}Z`}
                fill={boot}
                stroke={paint.flat ?? ink}
                strokeWidth={OUTLINE}
                strokeLinejoin="round"
              />
            )}
          </g>
        </g>
      </g>
    </g>
  );
}

/** Two chevrons pointing ahead: the speedster's emblem. */
function Emblem() {
  const chevron = (x: number) =>
    `M${x - 9} -66L${x + 3} -54L${x - 9} -42L${x - 3} -42L${x + 9} -54L${x - 3} -66Z`;
  return (
    <g fill={HERO.yellow} stroke={ink} strokeWidth="3" strokeLinejoin="round">
      <path d={chevron(-6)} />
      <path d={chevron(8)} />
    </g>
  );
}

function Head({ paint }: { paint: Paint }) {
  const flat = paint.flat;
  if (flat) {
    return (
      <g fill={flat} stroke={flat} strokeWidth={OUTLINE} strokeLinejoin="round">
        <circle cx="0" cy="-42" r="44" />
        <path d="M-40 -56C-44 -86 -14 -102 14 -96C30 -110 52 -100 62 -92C50 -90 44 -86 42 -80C50 -74 50 -62 44 -54Z" />
      </g>
    );
  }
  return (
    <g>
      <circle cx="0" cy="-42" r="44" fill={HERO.skin} stroke={ink} strokeWidth={OUTLINE} />
      {/* Windswept hair, blown back by speed */}
      <path
        d="M-40 -56C-44 -86 -14 -102 14 -96C30 -110 52 -100 62 -92C50 -90 44 -86 42 -80C50 -74 50 -62 44 -54C30 -70 6 -76 -40 -56Z"
        fill={HERO.hair}
        stroke={ink}
        strokeWidth={OUTLINE}
        strokeLinejoin="round"
      />
      {/* The goggles' strap, then the two lenses */}
      <path d="M-43 -46L43 -46" stroke={ink} strokeWidth="15" strokeLinecap="round" />
      <path d="M-43 -46L43 -46" stroke={HERO.yellow} strokeWidth="7" strokeLinecap="round" />
      {[-17, 17].map((x) => (
        <g key={x}>
          <circle cx={x} cy="-46" r="15" fill={HERO.lens} stroke={ink} strokeWidth={OUTLINE} />
          <circle cx={x + 1} cy="-44" r="5.5" fill={ink} />
          <circle cx={x + 3} cy="-46.5" r="2" fill="#ffffff" />
          <path
            d={`M${x - 9} -51A10 10 0 0 1 ${x - 3} -57`}
            stroke="#ffffff"
            strokeWidth="3"
            fill="none"
            strokeLinecap="round"
          />
        </g>
      ))}
      <circle cx="-30" cy="-22" r="6" fill={HERO.cheek} opacity="0.75" />
      <circle cx="30" cy="-22" r="6" fill={HERO.cheek} opacity="0.75" />
      {/* A big happy smile */}
      <path
        d="M-15 -21Q0 -4 15 -21Z"
        fill="#ffffff"
        stroke={ink}
        strokeWidth="4.5"
        strokeLinejoin="round"
      />
    </g>
  );
}

function Torso({ paint }: { paint: Paint }) {
  const flat = paint.flat;
  const body = 'M-30 -78Q0 -86 30 -78Q36 -40 28 4L-28 4Q-36 -40 -30 -78Z';
  return (
    <g>
      <path
        d={body}
        fill={flat ?? HERO.suit}
        stroke={flat ?? ink}
        strokeWidth={OUTLINE}
        strokeLinejoin="round"
      />
      {!flat && (
        <>
          <path d="M-30 -6L30 -6" stroke={ink} strokeWidth="13" strokeLinecap="round" />
          <path d="M-29 -6L29 -6" stroke={HERO.yellow} strokeWidth="6" strokeLinecap="round" />
          <Emblem />
        </>
      )}
    </g>
  );
}

export interface FigureProps {
  pose: Pose;
  /** One flat color: the big silhouette on the pose card. */
  flat?: string;
  register?: Register;
}

/**
 * The hero, standing on the floor of a 260 × 300 box. The joints are groups that turn about
 * their own origin, so a pose is a handful of rotations.
 */
export function HeroFigure({ pose, flat, register = () => undefined }: FigureProps) {
  const t = partTransforms(pose, false);
  const paint: Paint = { flat };
  const limbs = (layer: Layer, kind: 'arm' | 'leg') =>
    (['L', 'R'] as const).map((side) =>
      kind === 'arm' ? (
        <Arm key={side} side={side} layer={layer} pose={t} paint={paint} register={register} />
      ) : (
        <Leg key={side} side={side} layer={layer} pose={t} paint={paint} register={register} />
      ),
    );
  return (
    <svg
      viewBox={`0 0 ${HERO_BOX.width} ${HERO_BOX.height}`}
      width="100%"
      height="100%"
      overflow="visible"
      aria-hidden="true"
    >
      <g transform={`translate(${HERO_BOX.hipX} ${HERO_BOX.hipY})`}>
        <g ref={register('body', 'color')} className="fd-part" transform={t.body}>
          {limbs('ink', 'leg')}
          {limbs('color', 'leg')}
          <Torso paint={paint} />
          {limbs('ink', 'arm')}
          {limbs('color', 'arm')}
          <g transform={`translate(0 ${SKELETON.neck})`}>
            <g ref={register('head', 'color')} className="fd-part" transform={t.head}>
              <Head paint={paint} />
            </g>
          </g>
        </g>
      </g>
    </svg>
  );
}

/** Poses the hero can go into, by name. */
export const POSES: Readonly<Record<string, Pose>> = {
  ...FREEZE_POSES,
  neutral: NEUTRAL,
  'breathe-in': BREATHE_IN,
  'breathe-out': BREATHE_OUT,
  stretch: SIDE_STRETCH,
};

/** Dances the hero can do, by name. */
export const MOVES: Readonly<Record<string, Dance>> = { ...DANCES, wave: WAVE };

/** How the hero moves: dancing in a loop, or going into a pose over some seconds. */
export type Motion =
  { kind: 'dance'; dance: Dance; beat: number } | { kind: 'pose'; pose: Pose; seconds: number };

/** A pose part of the way from one to another. */
export function between(a: Pose, b: Pose, t: number): Pose {
  const mix = (x: number, y: number) => x + (y - x) * t;
  const limb = (p: Pose['armL'], q: Pose['armL']) => ({
    out: mix(p.out, q.out),
    bend: mix(p.bend, q.bend),
  });
  return {
    armL: limb(a.armL, b.armL),
    armR: limb(a.armR, b.armR),
    legL: limb(a.legL, b.legL),
    legR: limb(a.legR, b.legR),
    lean: mix(a.lean, b.lean),
    head: mix(a.head, b.head),
    lift: mix(a.lift, b.lift),
  };
}

/** Where a dance is at `progress` (0–1 through its cycle). */
export function poseInDance(dance: Dance, progress: number): Pose {
  const p = ((progress % 1) + 1) % 1;
  const frames = dance.frames;
  for (let i = 1; i < frames.length; i++) {
    const a = frames[i - 1];
    const b = frames[i];
    if (a && b && p <= b.at) return between(a.pose, b.pose, (p - a.at) / (b.at - a.at || 1));
  }
  return frames[0]?.pose ?? NEUTRAL;
}

/** With reduced motion the dance moves are this much of their full size. */
const CALM = 0.4;

interface Playing {
  motion: Motion;
  from: Pose;
  started: number;
}

/** The pose a motion shows `now` (ms), to carry on smoothly into the next one. */
function poseNow(playing: Playing, now: number, calm: boolean): Pose {
  const { motion } = playing;
  const elapsed = (now - playing.started) / 1000;
  if (motion.kind === 'dance') {
    const pose = poseInDance(motion.dance, elapsed / (motion.dance.beats * motion.beat));
    return calm ? soften(pose, CALM) : pose;
  }
  if (motion.seconds <= 0) return motion.pose;
  return between(playing.from, motion.pose, Math.min(1, elapsed / motion.seconds));
}

export interface HeroProps {
  /** A dance from `MOVES`, looping to the beat. */
  dance?: string;
  /** Seconds per beat while dancing. */
  beat?: number;
  /** Otherwise a pose from `POSES`, reached in `seconds`. */
  pose?: string;
  seconds?: number;
  /** Changes to start the same move over (a new dance stretch). */
  cycle?: number;
  calm: boolean;
}

/** The animated hero: the drawing, with its joints moved by the Web Animations API. */
export function Hero({
  dance,
  beat = 0.5,
  pose = 'neutral',
  seconds = 0,
  cycle = 0,
  calm,
}: HeroProps) {
  const elements = useRef(new Map<string, SVGGElement>());
  const playing = useRef<Playing | null>(null);

  const register = useCallback<Register>(
    (part, layer) => (element) => {
      const key = `${part}:${layer}`;
      if (element) elements.current.set(key, element);
      else elements.current.delete(key);
    },
    [],
  );

  const moves = dance ? MOVES[dance] : undefined;
  const target = POSES[pose] ?? NEUTRAL;

  // Before paint, so the new pose never flashes up ahead of its animation.
  useLayoutEffect(() => {
    const motion: Motion = moves
      ? { kind: 'dance', dance: moves, beat }
      : { kind: 'pose', pose: target, seconds };
    const now = performance.now();
    const from = playing.current ? poseNow(playing.current, now, calm) : NEUTRAL;
    playing.current = { motion, from, started: now };
    const animations: Animation[] = [];
    const each = (run: (element: SVGGElement, part: Part) => Animation) => {
      for (const [key, element] of elements.current) {
        if (typeof element.animate !== 'function') continue;
        animations.push(run(element, key.split(':')[0] as Part));
      }
    };

    if (motion.kind === 'dance') {
      const frames = motion.dance.frames.map((frame) => ({
        at: frame.at,
        parts: partTransforms(calm ? soften(frame.pose, CALM) : frame.pose),
      }));
      const duration = motion.dance.beats * motion.beat * 1000;
      each((element, part) =>
        element.animate(
          frames.map((frame) => ({
            offset: frame.at,
            transform: frame.parts[part],
            easing: 'ease-in-out',
          })),
          { duration, iterations: Infinity },
        ),
      );
    } else if (motion.seconds > 0) {
      const start = partTransforms(from);
      const end = partTransforms(motion.pose);
      each((element, part) =>
        element.animate([{ transform: start[part] }, { transform: end[part] }], {
          duration: motion.seconds * 1000,
          easing: motion.seconds < 0.3 ? 'cubic-bezier(0.2, 0.9, 0.3, 1.25)' : 'ease-in-out',
          fill: 'forwards',
        }),
      );
    }
    return () => {
      for (const animation of animations) animation.cancel();
    };
  }, [moves, beat, target, seconds, cycle, calm]);

  // The drawing itself holds the pose the motion ends in.
  const first = moves?.frames[0]?.pose;
  const shown = first ? (calm ? soften(first, CALM) : first) : target;
  return <HeroFigure pose={shown} register={register} />;
}
