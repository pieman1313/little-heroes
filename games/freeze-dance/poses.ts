import type { PoseId } from './timeline';

/**
 * The hero's skeleton and poses. Everything is measured in the hero drawing's own units,
 * from the middle of the hips, y pointing down. Angles are in degrees, 0 pointing straight
 * down, and mirrored left to right: a positive `out` swings a limb away from the body on
 * either side, a positive `bend` keeps turning the lower part the same way.
 */

export interface Limb {
  /** The upper arm or thigh, from straight down, away from the body. */
  out: number;
  /** The forearm or shin, turned on from the upper part. */
  bend: number;
}

export interface Pose {
  /** The arm and leg on the left of the screen, then on the right. */
  armL: Limb;
  armR: Limb;
  legL: Limb;
  legR: Limb;
  /** The whole body leans this far (positive to the left of the screen). */
  lean: number;
  /** The head tilts this far. */
  head: number;
  /** Height of a hop above the floor. */
  lift: number;
}

export const SKELETON = {
  hip: 13,
  shoulder: { x: 27, y: -66 },
  neck: -76,
  upperArm: 34,
  forearm: 32,
  thigh: 40,
  shin: 40,
} as const;

const limb = (out: number, bend = 0): Limb => ({ out, bend });

/** A pose with both sides the same. */
function both(arm: Limb, leg: Limb, extra: Partial<Pose> = {}): Pose {
  return { armL: arm, armR: arm, legL: leg, legR: leg, lean: 0, head: 0, lift: 0, ...extra };
}

export const NEUTRAL: Pose = both(limb(12, -6), limb(4));

/** The six freeze poses: clear shapes a child can copy. */
export const FREEZE_POSES: Readonly<Record<PoseId, Pose>> = {
  // A wide V, so the arms show beside the big head even as a silhouette.
  'arms-up': both(limb(146, 4), limb(5)),
  star: both(limb(122), limb(27)),
  'one-leg': { ...both(limb(92), limb(3)), legR: limb(64, -108), lean: -3 },
  // A wide squat with the hands on the thighs.
  crouch: both(limb(30, -14), limb(70, -100)),
  flex: both(limb(98, 72), limb(14)),
  // A hero's statue: hands on hips, standing tall.
  statue: both(limb(42, -98), limb(13)),
};

/** The same pose seen in a mirror. */
export function mirror(pose: Pose): Pose {
  return {
    armL: pose.armR,
    armR: pose.armL,
    legL: pose.legR,
    legR: pose.legL,
    lean: -pose.lean,
    head: -pose.head,
    lift: pose.lift,
  };
}

/** A pose part of the way from neutral: calmer dancing with reduced motion. */
export function soften(pose: Pose, amount: number): Pose {
  const mix = (a: number, b: number) => a + (b - a) * amount;
  const mixLimb = (a: Limb, b: Limb): Limb => ({
    out: mix(a.out, b.out),
    bend: mix(a.bend, b.bend),
  });
  return {
    armL: mixLimb(NEUTRAL.armL, pose.armL),
    armR: mixLimb(NEUTRAL.armR, pose.armR),
    legL: mixLimb(NEUTRAL.legL, pose.legL),
    legR: mixLimb(NEUTRAL.legR, pose.legR),
    lean: mix(NEUTRAL.lean, pose.lean),
    head: mix(NEUTRAL.head, pose.head),
    lift: mix(NEUTRAL.lift, pose.lift),
  };
}

const rad = (degrees: number) => (degrees * Math.PI) / 180;

/** How far below the hip a foot reaches. */
function footDepth(leg: Limb): number {
  return (
    SKELETON.thigh * Math.cos(rad(leg.out)) + SKELETON.shin * Math.cos(rad(leg.out + leg.bend))
  );
}

/** How far the body moves down so the lower foot stays on the floor (less a hop). */
export function bodyDrop(pose: Pose): number {
  const standing = SKELETON.thigh + SKELETON.shin;
  return standing - Math.max(footDepth(pose.legL), footDepth(pose.legR)) - pose.lift;
}

/** The parts of the drawing that move. */
export const PARTS = [
  'body',
  'head',
  'armL',
  'foreL',
  'armR',
  'foreR',
  'legL',
  'shinL',
  'legR',
  'shinR',
] as const;
export type Part = (typeof PARTS)[number];

/** Each moving part's transform for a pose, as CSS (`deg`, `px`) or SVG attribute syntax. */
export function partTransforms(pose: Pose, css = true): Record<Part, string> {
  const deg = css ? 'deg' : '';
  const rotate = (angle: number) => `rotate(${angle.toFixed(2)}${deg})`;
  const drop = bodyDrop(pose).toFixed(2);
  return {
    body: css
      ? `translate(0px, ${drop}px) ${rotate(pose.lean)}`
      : `translate(0 ${drop}) ${rotate(pose.lean)}`,
    head: rotate(pose.head),
    // The left side turns clockwise to swing out, the right side anticlockwise.
    armL: rotate(pose.armL.out),
    foreL: rotate(pose.armL.bend),
    armR: rotate(-pose.armR.out),
    foreR: rotate(-pose.armR.bend),
    legL: rotate(pose.legL.out),
    shinL: rotate(pose.legL.bend),
    legR: rotate(-pose.legR.out),
    shinR: rotate(-pose.legR.bend),
  };
}

/** A dance: poses at points through a cycle of `beats` beats (0 to 1), looping. */
export interface Dance {
  beats: number;
  frames: readonly { at: number; pose: Pose }[];
}

export type Groove = 'slow' | 'mid' | 'fast';

const pumpUp: Pose = {
  ...both(limb(14, -40), limb(9, -18)),
  armL: limb(162, 8),
  lean: -3,
  head: -6,
};
const runStep: Pose = {
  armL: limb(40, 95),
  armR: limb(18, -80),
  legL: limb(44, -86),
  legR: limb(5),
  lean: -4,
  head: 4,
  lift: 8,
};
const swayLeft: Pose = {
  armL: limb(128, 18),
  armR: limb(206, 12),
  legL: limb(10, -6),
  legR: limb(16, -14),
  lean: 7,
  head: 9,
  lift: 0,
};
const dip: Pose = both(limb(30, 30), limb(10, -22), { head: 0 });

/** The dance moves for each kind of music. */
export const DANCES: Readonly<Record<Groove, Dance>> = {
  // Pump one fist up, bounce, then the other: one move a beat.
  mid: {
    beats: 2,
    frames: [
      { at: 0, pose: pumpUp },
      { at: 0.25, pose: { ...NEUTRAL, lift: 4 } },
      { at: 0.5, pose: mirror(pumpUp) },
      { at: 0.75, pose: { ...NEUTRAL, lift: 4 } },
      { at: 1, pose: pumpUp },
    ],
  },
  // Running on the spot with knees up and arms swinging, a step a beat.
  fast: {
    beats: 2,
    frames: [
      { at: 0, pose: runStep },
      { at: 0.5, pose: mirror(runStep) },
      { at: 1, pose: runStep },
    ],
  },
  // Big slow waves from side to side, dipping in between.
  slow: {
    beats: 4,
    frames: [
      { at: 0, pose: swayLeft },
      { at: 0.25, pose: dip },
      { at: 0.5, pose: mirror(swayLeft) },
      { at: 0.75, pose: dip },
      { at: 1, pose: swayLeft },
    ],
  },
};

/** Waiting by the lightning button: a friendly wave. */
export const WAVE: Dance = {
  beats: 2,
  frames: [
    { at: 0, pose: { ...NEUTRAL, armR: limb(150, 30), head: -4 } },
    { at: 0.5, pose: { ...NEUTRAL, armR: limb(150, -15), head: -4 } },
    { at: 1, pose: { ...NEUTRAL, armR: limb(150, 30), head: -4 } },
  ],
};

/** The cool-down: reaching up while breathing in, arms floating down while breathing out. */
export const BREATHE_IN: Pose = both(limb(150, 6), limb(6), { head: 0 });
export const BREATHE_OUT: Pose = both(limb(20, -4), limb(5));
/** The stretch before the breaths: a slow lean to each side with both arms up. */
export const SIDE_STRETCH: Pose = { ...both(limb(150, 10), limb(9)), armR: limb(185, 10), lean: 9 };
