import { describe, expect, it } from 'vitest';
import { heroReach, HERO_BOX, layout, type Circle } from './layout';
import { bodyDrop, FREEZE_POSES, NEUTRAL, SKELETON, type Pose } from './poses';
import { POSE_IDS } from './timeline';

/** Landscape tablets, in CSS px: iPads from mini to 12.9", and common Android sizes. */
const TABLETS = [
  { width: 1024, height: 768 },
  { width: 1133, height: 744 },
  { width: 1180, height: 820 },
  { width: 1194, height: 834 },
  { width: 1366, height: 1024 },
  { width: 1280, height: 800 },
  { width: 1340, height: 800 },
  { width: 960, height: 600 },
];

const left = (c: Circle) => c.x - c.size / 2;
const right = (c: Circle) => c.x + c.size / 2;

describe('layout', () => {
  it.each(TABLETS)(
    'fits everything on a $width × $height screen, big from across a room',
    (stage) => {
      for (const level of [1, 2, 3]) {
        const l = layout(stage, level);
        // The hero is most of the screen's height, its feet on the floor near the bottom.
        expect(l.hero.height).toBeGreaterThanOrEqual(0.7 * stage.height);
        expect(l.hero.floor).toBeLessThan(stage.height);
        expect(l.hero.floor - l.hero.height * (HERO_BOX.floor / HERO_BOX.height)).toBeGreaterThan(
          0,
        );
        // Its arms, the buddy and the lightning button stay on the screen.
        const reach = heroReach(l.hero);
        expect(l.hero.x - reach).toBeGreaterThan(0);
        expect(l.hero.x + reach).toBeLessThan(stage.width);
        expect(left(l.buddy)).toBeGreaterThan(l.hero.x + reach);
        expect(right(l.buddy)).toBeLessThanOrEqual(stage.width);
        expect(l.buddy.size).toBeGreaterThanOrEqual(0.19 * stage.height);
        expect(l.button.size).toBeGreaterThanOrEqual(0.4 * stage.height);
        expect(left(l.button)).toBeGreaterThan(0);
        expect(right(l.button)).toBeLessThan(stage.width);
        // Waiting beside the button: on the screen and clear of it.
        const waitX = l.hero.x + l.waiting.dx;
        expect(waitX - reach * l.waiting.scale).toBeGreaterThanOrEqual(0);
        expect(waitX + reach * l.waiting.scale).toBeLessThanOrEqual(left(l.button) + 1);
      }
    },
  );

  it.each(TABLETS)(
    'makes room for a big silhouette card on Copy the pose ($width × $height)',
    (stage) => {
      const l = layout(stage, 2);
      expect(l.card.size).toBeGreaterThanOrEqual(0.45 * stage.height);
      expect(left(l.card)).toBeGreaterThan(0);
      expect(right(l.card)).toBeLessThan(l.hero.x - heroReach(l.hero));
      expect(l.card.y - l.card.size / 2).toBeGreaterThan(96 + 16);
    },
  );

  it('centers the hero when there is no card', () => {
    const l = layout({ width: 1180, height: 820 }, 1);
    expect(l.hero.x).toBe(590);
    expect(layout({ width: 1180, height: 820 }, 3).hero.x).toBe(590);
  });
});

describe('poses', () => {
  const depth = (pose: Pose) =>
    Math.max(
      ...[pose.legL, pose.legR].map(
        (leg) =>
          SKELETON.thigh * Math.cos((leg.out * Math.PI) / 180) +
          SKELETON.shin * Math.cos(((leg.out + leg.bend) * Math.PI) / 180),
      ),
    );

  it('keeps a foot on the floor in every freeze pose', () => {
    for (const id of POSE_IDS) {
      const pose = FREEZE_POSES[id];
      expect(depth(pose) + bodyDrop(pose)).toBeCloseTo(SKELETON.thigh + SKELETON.shin, 6);
    }
    expect(bodyDrop(NEUTRAL)).toBeGreaterThanOrEqual(0);
  });

  it('makes every freeze pose clearly different from the others', () => {
    const angles = (pose: Pose) => [
      pose.armL.out,
      pose.armL.bend,
      pose.armR.out,
      pose.armR.bend,
      pose.legL.out,
      pose.legL.bend,
      pose.legR.out,
      pose.legR.bend,
    ];
    for (const a of POSE_IDS) {
      for (const b of POSE_IDS) {
        if (a === b) continue;
        // Summed over every joint: a pose differs in several limbs at once.
        const difference = angles(FREEZE_POSES[a]).reduce(
          (sum, x, i) => sum + Math.abs(x - (angles(FREEZE_POSES[b])[i] ?? 0)),
          0,
        );
        expect(difference, `${a} vs ${b}`).toBeGreaterThanOrEqual(90);
      }
    }
  });
});
