import { describe, expect, it } from 'vitest';
import { random } from '@kit';
import { barSeconds, findLoop, LOOPS } from './loops';
import {
  FAST_TIMING,
  planRound,
  POSE_IDS,
  posesFor,
  resumePoint,
  segmentIndexAt,
  TIMING,
  viewAt,
  type Plan,
  type Segment,
} from './timeline';

const SEEDS = Array.from({ length: 200 }, (_, i) => i + 1);

function plan(seed: number, level = 1, timing = TIMING): Plan {
  return planRound(level, random(seed), timing);
}

const of = <K extends Segment['kind']>(p: Plan, kind: K) =>
  p.segments.filter((s): s is Segment & { kind: K } => s.kind === kind);

describe('planning a round', () => {
  it('has 6–8 freezes, each after dancing and before the ice cracks, then the cool-down', () => {
    for (const seed of SEEDS) {
      const p = plan(seed);
      expect(p.freezes).toBeGreaterThanOrEqual(6);
      expect(p.freezes).toBeLessThanOrEqual(8);
      const kinds = p.segments.map((s) => s.kind);
      const expected = [
        ...Array.from({ length: p.freezes }, () => ['dance', 'freeze', 'thaw']).flat(),
        ...Array.from({ length: 8 }, () => 'cooldown'),
      ];
      expect(kinds).toEqual(expected);
    }
  });

  it('freezes after a random 6–15 s of dancing and holds each freeze for 3–6 s', () => {
    const dances: number[] = [];
    const freezes: number[] = [];
    for (const seed of SEEDS) {
      const p = plan(seed);
      for (const s of of(p, 'dance')) dances.push(s.end - s.start);
      for (const s of of(p, 'freeze')) freezes.push(s.end - s.start);
    }
    expect(Math.min(...dances)).toBeGreaterThanOrEqual(6);
    expect(Math.max(...dances)).toBeLessThanOrEqual(15);
    expect(Math.min(...freezes)).toBeGreaterThanOrEqual(3);
    expect(Math.max(...freezes)).toBeLessThanOrEqual(6);
    // Spread over the whole range, not bunched up: nobody can guess when it stops.
    expect(Math.min(...dances)).toBeLessThan(7);
    expect(Math.max(...dances)).toBeGreaterThan(14);
    expect(new Set(dances).size).toBe(dances.length);
  });

  it('lays the segments end to end, from 0 to the end of the round', () => {
    for (const seed of SEEDS.slice(0, 20)) {
      const p = plan(seed);
      expect(p.segments[0]?.start).toBe(0);
      p.segments.forEach((s, i) => {
        expect(s.end).toBeGreaterThan(s.start);
        if (i > 0) expect(s.start).toBe(p.segments[i - 1]?.end);
      });
      expect(p.end).toBe(p.segments[p.segments.length - 1]?.end);
    }
  });

  it('lasts about 2–3 minutes', () => {
    const lengths = SEEDS.map((seed) => plan(seed).end);
    for (const length of lengths) {
      expect(length).toBeGreaterThan(80);
      expect(length).toBeLessThan(210);
    }
    const average = lengths.reduce((a, b) => a + b, 0) / lengths.length;
    expect(average).toBeGreaterThan(120);
    expect(average).toBeLessThan(180);
  });

  it('cools down with a stretch, three breaths in and out, and a rest', () => {
    const p = plan(1);
    const cooldown = of(p, 'cooldown');
    expect(cooldown.map((s) => `${s.breath}${s.count || ''}`)).toEqual([
      'stretch',
      'in1',
      'out1',
      'in2',
      'out2',
      'in3',
      'out3',
      'rest',
    ]);
    // A slow breath: one bar of the cool-down music each way.
    for (const s of cooldown) expect(s.end - s.start).toBeGreaterThanOrEqual(3);
    const total = (cooldown.at(-1)?.end ?? 0) - (cooldown[0]?.start ?? 0);
    expect(total).toBeGreaterThan(20);
    expect(total).toBeLessThan(40);
  });

  it('is the same round for the same seed, and a different one for another', () => {
    expect(plan(7)).toEqual(plan(7));
    expect(plan(7)).not.toEqual(plan(8));
  });

  it('runs the same round about ten times quicker with the fast timings', () => {
    for (const seed of SEEDS.slice(0, 20)) {
      const p = plan(seed, 1, FAST_TIMING);
      expect(p.freezes).toBeGreaterThanOrEqual(6);
      expect(p.end).toBeLessThan(20);
      for (const s of p.segments) expect(s.end - s.start).toBeGreaterThan(0.24);
    }
  });
});

describe('the music in a round', () => {
  it('plays during every dance and stops exactly when it freezes', () => {
    for (const seed of SEEDS.slice(0, 50)) {
      const p = plan(seed);
      const dances = of(p, 'dance');
      const dancing = p.music.slice(0, dances.length);
      dancing.forEach((m, i) => {
        expect(m.loop).toBe(dances[i]?.loop);
        expect(m.start).toBe(dances[i]?.start);
        expect(m.end).toBe(dances[i]?.end);
        expect(m.fade).toBeLessThanOrEqual(0.025);
      });
    }
  });

  it('is silent during every freeze and every thaw', () => {
    for (const seed of SEEDS.slice(0, 50)) {
      const p = plan(seed);
      for (const s of p.segments.filter((x) => x.kind === 'freeze' || x.kind === 'thaw')) {
        for (const m of p.music) {
          expect(m.end <= s.start || m.start >= s.end).toBe(true);
        }
      }
    }
  });

  it('plays the slow cool-down music through the stretch and breaths, then fades in the rest', () => {
    const p = plan(3);
    const calm = p.music[p.music.length - 1];
    const cooldown = of(p, 'cooldown');
    const rest = cooldown[cooldown.length - 1];
    expect(calm?.loop).toBe('breeze');
    expect(calm?.start).toBe(cooldown[0]?.start);
    expect(calm?.end).toBe(rest?.start);
    expect(calm?.fade).toBeCloseTo((rest?.end ?? 0) - (rest?.start ?? 0), 9);
  });

  it('picks up a loop on the bar after the one a freeze cut off', () => {
    let checked = 0;
    for (const seed of SEEDS) {
      const p = plan(seed);
      const seen = new Map<string, { bar: number; seconds: number }>();
      for (const m of p.music.slice(0, -1)) {
        const loop = findLoop(m.loop);
        if (!loop) throw new Error(m.loop);
        const before = seen.get(m.loop);
        if (before) {
          const played = Math.ceil(before.seconds / barSeconds(loop));
          expect(m.bar).toBe((before.bar + played) % loop.bars);
          checked++;
        } else {
          expect(m.bar).toBe(0);
        }
        seen.set(m.loop, { bar: m.bar, seconds: m.end - m.start });
      }
    }
    expect(checked).toBeGreaterThan(100);
  });

  it('never plays the same loop twice in a row, and uses them all', () => {
    const used = new Set<string>();
    for (const seed of SEEDS) {
      const loops = of(plan(seed), 'dance').map((s) => s.loop);
      loops.forEach((loop, i) => i > 0 && expect(loop).not.toBe(loops[i - 1]));
      for (const loop of loops) used.add(loop);
    }
    expect([...used].sort()).toEqual(LOOPS.map((l) => l.id).sort());
  });
});

describe('levels', () => {
  it('Classic freeze and Copy the pose have no tempo cues', () => {
    for (const level of [1, 2]) {
      for (const s of of(plan(5, level), 'dance')) expect(s.tempo).toBeNull();
    }
  });

  it('Slow and fast switches between slow and fast music at every freeze', () => {
    for (const seed of SEEDS.slice(0, 50)) {
      const dances = of(plan(seed, 3), 'dance');
      dances.forEach((s, i) => {
        expect(s.tempo).not.toBeNull();
        if (i > 0) expect(s.tempo).not.toBe(dances[i - 1]?.tempo);
        expect(findLoop(s.loop)?.feel).toBe(s.tempo);
      });
    }
    const firsts = new Set(SEEDS.map((seed) => of(plan(seed, 3), 'dance')[0]?.tempo));
    expect(firsts).toEqual(new Set(['slow', 'fast']));
  });

  it('strikes every one of the six poses before any comes back, never one twice in a row', () => {
    for (const seed of SEEDS) {
      const poses = of(plan(seed, 2), 'freeze').map((s) => s.pose);
      expect(new Set(poses.slice(0, 6)).size).toBe(6);
      poses.forEach((pose, i) => i > 0 && expect(pose).not.toBe(poses[i - 1]));
    }
    expect(posesFor(20, random(3)).every((pose) => POSE_IDS.includes(pose))).toBe(true);
  });
});

describe('what shows when', () => {
  const p = plan(11, 3);
  const at = (t: number) => viewAt(p, segmentIndexAt(p, t));
  const first = of(p, 'freeze')[0];
  const lastThaw = of(p, 'thaw').at(-1);

  it('shows the intro before the first beat, then the dance', () => {
    expect(at(-0.1).phase).toBe('intro');
    expect(at(-0.1).tempo).toBe(of(p, 'dance')[0]?.tempo);
    expect(at(0).phase).toBe('dance');
    expect(at(0).loop).toBe(of(p, 'dance')[0]?.loop);
  });

  it('freezes in a pose, then cracks the ice with the next tempo cue showing', () => {
    if (!first) throw new Error('no freeze');
    const view = at(first.start + 0.01);
    expect(view).toMatchObject({ phase: 'freeze', freeze: 1, pose: first.pose });
    const thaw = at(first.end + 0.01);
    expect(thaw).toMatchObject({ phase: 'thaw', freeze: 1, pose: first.pose });
    expect(thaw.tempo).toBe(of(p, 'dance')[1]?.tempo);
    expect(at(first.start - 0.01)).toMatchObject({ phase: 'dance', freeze: 0, pose: null });
  });

  it('counts the breaths of the cool-down and ends with done', () => {
    const breaths = of(p, 'cooldown');
    const third = breaths.find((s) => s.breath === 'in' && s.count === 3);
    if (!third) throw new Error('no third breath');
    expect(at(third.start + 0.1)).toMatchObject({ phase: 'cooldown', breath: 'in', breaths: 3 });
    expect(at(third.start + 0.1).seconds).toBeCloseTo(third.end - third.start);
    expect(at(p.end).phase).toBe('done');
    expect(at(p.end + 100)).toMatchObject({ phase: 'done', freeze: p.freezes });
  });

  it('carries on after a pause: a dance over again, a freeze on to the next dance', () => {
    const dances = of(p, 'dance');
    const second = dances[1];
    if (!first || !second || !lastThaw) throw new Error('short round');
    expect(resumePoint(p, -0.2)).toBe(0);
    expect(resumePoint(p, 3)).toBe(0);
    expect(resumePoint(p, second.start + 2)).toBe(second.start);
    expect(resumePoint(p, first.start + 0.5)).toBe(second.start);
    expect(resumePoint(p, first.end + 0.1)).toBe(second.start);
    const cooldown = of(p, 'cooldown');
    expect(resumePoint(p, lastThaw.start + 0.1)).toBe(cooldown[0]?.start);
    expect(resumePoint(p, (cooldown[4]?.start ?? 0) + 0.5)).toBe(cooldown[0]?.start);
    expect(resumePoint(p, p.end + 1)).toBe(p.end);
  });
});
