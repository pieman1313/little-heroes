import { describe, expect, it } from 'vitest';
import { random } from '@kit';
import { barSeconds, findLoop, type Loop } from './loops';
import { LOOKAHEAD, RoundClock, RoundPlayer, type TimeSource } from './player';
import type { Music, PlayOptions } from './sequencer';
import { planRound, TIMING, type Plan, type View } from './timeline';

/** Wall and audio clocks a test moves by hand. */
class FakeTime implements TimeSource {
  wallNow = 100;
  audioNow: number | null = 50;
  audio() {
    return this.audioNow;
  }
  wall() {
    return this.wallNow;
  }
  /** Moves both clocks on (the audio one only while it runs). */
  advance(seconds: number, audioRuns = true) {
    this.wallNow += seconds;
    if (this.audioNow !== null && audioRuns) this.audioNow += seconds;
  }
}

class FakeMusic implements Music {
  readonly plays: { loop: string; options: PlayOptions }[] = [];
  stops = 0;
  pumpedTo = 0;
  disposed = false;
  play(loop: Loop, options: PlayOptions) {
    this.plays.push({ loop: loop.id, options });
  }
  stop() {
    this.stops++;
  }
  pump(horizon: number) {
    this.pumpedTo = horizon;
  }
  dispose() {
    this.disposed = true;
  }
}

function setup(plan: Plan = planRound(1, random(21))) {
  const time = new FakeTime();
  const music = new FakeMusic();
  const views: View[] = [];
  const sounds: string[] = [];
  const player = new RoundPlayer(
    plan,
    time,
    music,
    { view: (v) => views.push(v), sound: (s) => sounds.push(s) },
    TIMING.leadIn,
  );
  /** Ticks every 25 ms, as the game does, for `seconds`. */
  const run = (seconds: number, audioRuns = true) => {
    for (let t = 0; t < seconds; t += 0.025) {
      time.advance(0.025, audioRuns);
      player.tick();
    }
  };
  const phases = () => views.map((v) => v.phase);
  return { plan, time, music, views, sounds, player, run, phases };
}

describe('the round clock', () => {
  it('follows the audio clock while it runs', () => {
    const time = new FakeTime();
    const clock = new RoundClock(time);
    time.wallNow += 0.5;
    time.audioNow = 50.375;
    expect(clock.now()).toEqual({ time: 0.375, audio: 50.375 });
  });

  it('follows wall time while audio is off, and the audio clock again once it runs', () => {
    const time = new FakeTime();
    time.audioNow = null;
    const clock = new RoundClock(time);
    time.advance(1);
    expect(clock.now()).toEqual({ time: 1, audio: null });
    time.audioNow = 7;
    time.advance(0.5);
    expect(clock.now()).toEqual({ time: 1.5, audio: null });
    time.wallNow += 0.5;
    time.audioNow = 7.75;
    expect(clock.now()).toEqual({ time: 1.75, audio: 7.75 });
  });

  it('waits for an audio clock that pauses for a moment, then goes on without it', () => {
    const time = new FakeTime();
    const clock = new RoundClock(time);
    time.advance(0.1, false);
    expect(clock.now()).toEqual({ time: 0, audio: 50 });
    for (let i = 0; i < 10; i++) {
      time.advance(0.05, false);
      clock.now();
    }
    expect(clock.now().audio).toBeNull();
    expect(clock.now().time).toBeGreaterThan(0.2);
  });

  it("doesn't count the time spent paused", () => {
    const time = new FakeTime();
    const clock = new RoundClock(time);
    time.advance(2);
    expect(clock.now().time).toBe(2);
    time.wallNow += 60;
    clock.sync();
    time.advance(0.5);
    expect(clock.now().time).toBe(2.5);
  });
});

describe('playing a round', () => {
  it('shows the intro, then dances with the music from the first beat', () => {
    const { plan, music, player, run, views, time } = setup();
    player.start();
    expect(views.map((v) => v.phase)).toEqual(['intro']);
    run(TIMING.leadIn - LOOKAHEAD + 0.05);
    // The music is scheduled just ahead, on the audio clock, from the first beat.
    expect(music.plays).toHaveLength(1);
    const first = music.plays[0];
    const startAudio = 50 + TIMING.leadIn;
    expect(first?.loop).toBe(plan.music[0]?.loop);
    expect(first?.options.at).toBeCloseTo(startAudio, 9);
    expect(first?.options.until).toBeCloseTo(startAudio + (plan.music[0]?.end ?? 0), 9);
    expect(first?.options.bar).toBe(0);
    run(0.2);
    expect(views.at(-1)?.phase).toBe('dance');
    expect(music.pumpedTo).toBeCloseTo((time.audioNow ?? 0) + LOOKAHEAD, 9);
  });

  it('plays a whole round: every freeze and thaw with its sound, the cool-down, then done', () => {
    const { plan, music, player, run, phases, sounds } = setup();
    player.start();
    run(plan.end + TIMING.leadIn + 1);
    const changes = phases().filter((p, i, all) => i === 0 || p !== all[i - 1]);
    expect(changes).toEqual([
      'intro',
      ...Array.from({ length: plan.freezes }, () => ['dance', 'freeze', 'thaw']).flat(),
      'cooldown',
      'done',
    ]);
    expect(sounds).toEqual(Array.from({ length: plan.freezes }, () => ['freeze', 'thaw']).flat());
    // Every dance stretch, then the cool-down, each stopping where the plan says.
    expect(music.plays.map((p) => p.loop)).toEqual(plan.music.map((m) => m.loop));
    const offset = 50 + TIMING.leadIn;
    music.plays.forEach((p, i) => {
      expect(p.options.until - offset).toBeCloseTo(plan.music[i]?.end ?? 0, 6);
    });
    expect(player.isRunning).toBe(false);
  });

  it('stops the music at once when paused, and dances the same stretch again on resume', () => {
    const { plan, music, player, run, views } = setup();
    const second = plan.segments.filter((s) => s.kind === 'dance')[1];
    if (!second) throw new Error('short round');
    player.start();
    run(TIMING.leadIn + second.start + 2);
    expect(views.at(-1)).toMatchObject({ phase: 'dance', dance: 1 });
    const plays = music.plays.length;
    player.pause();
    expect(music.stops).toBe(1);
    run(5);
    expect(music.plays).toHaveLength(plays);

    player.resume();
    expect(views.at(-1)?.phase).toBe('intro');
    run(TIMING.leadIn + 0.1);
    expect(views.at(-1)).toMatchObject({ phase: 'dance', dance: 1 });
    expect(music.plays.at(-1)?.options.bar).toBe(plan.music[1]?.bar);
  });

  it('goes on to the next dance after a pause during a freeze', () => {
    const { plan, player, run, views, sounds } = setup();
    const freeze = plan.segments.find((s) => s.kind === 'freeze');
    if (!freeze) throw new Error('no freeze');
    player.start();
    run(TIMING.leadIn + freeze.start + 0.5);
    expect(views.at(-1)?.phase).toBe('freeze');
    player.pause();
    player.resume();
    run(TIMING.leadIn + 0.1);
    expect(views.at(-1)).toMatchObject({ phase: 'dance', dance: 1 });
    // No thaw sound for a thaw that was skipped.
    expect(sounds).toEqual(['freeze']);
  });

  it('goes on in silence by wall time when audio never starts', () => {
    const { plan, time, music, player, run, phases } = setup();
    time.audioNow = null;
    player.start();
    run(plan.end + TIMING.leadIn + 1);
    expect(phases().at(-1)).toBe('done');
    expect(music.plays).toHaveLength(0);
  });

  it('starts the music from the first bar if audio comes up just after the beat', () => {
    const { music, time, player, run } = setup();
    time.audioNow = null;
    player.start();
    run(TIMING.leadIn + 0.1);
    expect(music.plays).toHaveLength(0);
    time.audioNow = 3;
    run(0.1);
    expect(music.plays).toHaveLength(1);
    expect(music.plays[0]?.options.bar).toBe(0);
    expect(music.plays[0]?.options.at).toBeLessThan(3.2);
  });

  it('picks the music up on the next bar if the clocks slip apart mid-dance', () => {
    const { plan, music, time, player, run } = setup();
    player.start();
    run(TIMING.leadIn + 3);
    expect(music.plays).toHaveLength(1);
    // The audio clock stands still for a second (an interruption), then runs on.
    run(1, false);
    run(0.1);
    expect(music.stops).toBeGreaterThanOrEqual(1);
    const [first, restart] = music.plays;
    expect(music.plays).toHaveLength(2);
    expect(restart?.loop).toBe(first?.loop);
    expect(restart?.options.at).toBeGreaterThan(time.audioNow ?? 0);
    // It starts on a bar line of the stretch's own grid (moved by the slip), on the next bar.
    const loop = findLoop(plan.music[0]?.loop ?? '');
    if (!loop || !first || !restart) throw new Error('no loop');
    const slip =
      (time.audioNow ?? 0) - player.time - (first.options.at - (plan.music[0]?.start ?? 0));
    const bars = (restart.options.at - slip - first.options.at) / barSeconds(loop);
    expect(bars).toBeGreaterThanOrEqual(1);
    expect(Math.abs(bars - Math.round(bars))).toBeLessThan(1e-6);
    expect(restart.options.bar).toBe(Math.round(bars) % loop.bars);
  });

  it('stops everything when the game closes', () => {
    const { music, player, run } = setup();
    player.start();
    run(2);
    player.dispose();
    expect(music.disposed).toBe(true);
    expect(player.isRunning).toBe(false);
  });
});
