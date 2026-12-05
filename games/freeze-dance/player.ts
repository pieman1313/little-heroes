import { barSeconds, findLoop } from './loops';
import type { Music } from './sequencer';
import { resumePoint, segmentIndexAt, viewAt, type Plan, type View } from './timeline';

/** The clocks a round can follow. */
export interface TimeSource {
  /** The audio clock (`AudioContext.currentTime`), or null while audio isn't running. */
  audio(): number | null;
  /** Wall time, in seconds. */
  wall(): number;
}

/** How far ahead of the audio clock notes are scheduled, in seconds. */
export const LOOKAHEAD = 0.15;
/** A music stretch that starts at most this late still starts from its first bar. */
const GRACE = 0.25;
/** If the clocks slip against each other by more than this, the music starts over in step. */
const DRIFT = 0.03;
/** An audio clock that stands still for longer than this is treated as stopped. */
const STALL = 0.3;
/** Sound effects only play if their moment is this fresh: no late cracks after a hiccup. */
const SOUND_WINDOW = 0.3;

/**
 * The round's clock. While audio runs it follows the audio clock exactly, so the pictures
 * stay in step with the music; while it doesn't (no Web Audio, or a device that won't start
 * it), it follows wall time, so a round always goes on.
 */
export class RoundClock {
  private readonly source: TimeSource;
  private value = 0;
  private lastWall: number;
  private lastAudio: number | null;
  private stalled = 0;

  constructor(source: TimeSource) {
    this.source = source;
    this.lastWall = source.wall();
    this.lastAudio = source.audio();
  }

  /** Carries on from now, so the time spent paused doesn't count. */
  sync(): void {
    this.lastWall = this.source.wall();
    this.lastAudio = this.source.audio();
    this.stalled = 0;
  }

  /** The round's time, and the audio time it matches while the audio clock leads. */
  now(): { time: number; audio: number | null } {
    const wall = this.source.wall();
    const audio = this.source.audio();
    const wallStep = Math.max(0, wall - this.lastWall);
    let step = wallStep;
    let following = false;
    if (audio !== null && this.lastAudio !== null) {
      const audioStep = audio - this.lastAudio;
      if (audioStep > 0) {
        step = audioStep;
        following = true;
        this.stalled = 0;
      } else {
        this.stalled += wallStep;
        if (this.stalled < STALL) {
          step = 0;
          following = true;
        }
      }
    }
    this.value += step;
    this.lastWall = wall;
    this.lastAudio = audio;
    return { time: this.value, audio: following ? audio : null };
  }
}

export interface PlayerEvents {
  /** Called whenever what's on screen changes. */
  view(view: View): void;
  /** The freeze and thaw sounds, at the moment they happen. */
  sound(name: 'freeze' | 'thaw'): void;
  /** Which clock leads: the audio clock while sound runs, wall time while it doesn't. */
  clock?(clock: 'audio' | 'wall'): void;
}

/**
 * Plays a planned round: the music, the freezes and the cool-down, all from one clock.
 * The game calls `tick()` every few milliseconds while the round is on.
 */
export class RoundPlayer {
  readonly plan: Plan;
  private readonly clock: RoundClock;
  private readonly music: Music | null;
  private readonly events: PlayerEvents;
  private readonly leadIn: number;
  /** The round carries on from plan time `from` when the clock reaches `at`. */
  private cursor = { from: 0, at: 0 };
  private index = -2;
  private position = 0;
  private running = false;
  private playing: { stretch: number; offset: number } | null = null;
  private following: 'audio' | 'wall' | null = null;

  constructor(
    plan: Plan,
    time: TimeSource,
    music: Music | null,
    events: PlayerEvents,
    leadIn: number,
  ) {
    this.plan = plan;
    this.clock = new RoundClock(time);
    this.music = music;
    this.events = events;
    this.leadIn = leadIn;
  }

  /** Where the round is, in seconds: negative during the lead-in. */
  get time(): number {
    return this.position;
  }

  get isRunning(): boolean {
    return this.running;
  }

  /** Starts the round from the beginning, after the lead-in. */
  start(): void {
    this.begin(0);
  }

  /** Carries on after a pause: the dance starts over, a freeze goes on to the next dance. */
  resume(): void {
    this.begin(resumePoint(this.plan, this.position));
  }

  private begin(from: number): void {
    this.clock.sync();
    this.cursor = { from, at: this.clock.now().time + this.leadIn };
    this.position = from - this.leadIn;
    this.index = -2;
    this.running = true;
    this.tick();
  }

  /** Stops the music at once and holds the round where it is. */
  pause(): void {
    if (!this.running) return;
    this.tick();
    this.running = false;
    this.music?.stop();
    this.playing = null;
  }

  tick(): void {
    if (!this.running) return;
    const { time, audio } = this.clock.now();
    const following = audio === null ? 'wall' : 'audio';
    if (following !== this.following) {
      this.following = following;
      this.events.clock?.(following);
    }
    const t = this.cursor.from + (time - this.cursor.at);
    this.position = t;
    const index = time < this.cursor.at ? -1 : segmentIndexAt(this.plan, t);
    if (index !== this.index) {
      const entered = this.plan.segments[index];
      if (entered && t - entered.start < SOUND_WINDOW) {
        if (entered.kind === 'freeze') this.events.sound('freeze');
        if (entered.kind === 'thaw') this.events.sound('thaw');
      }
      this.index = index;
      this.events.view(viewAt(this.plan, index));
      if (index >= this.plan.segments.length) {
        this.running = false;
        return;
      }
    }
    this.schedule(t, audio);
  }

  /** Keeps the music playing exactly in the dance stretches, scheduled a little ahead. */
  private schedule(t: number, audio: number | null): void {
    const music = this.music;
    if (!music) return;
    if (audio === null) {
      // Nothing can be heard: keep quiet until the audio clock leads again.
      if (this.playing) music.stop();
      this.playing = null;
      return;
    }
    // Plan time + offset = audio time.
    const offset = audio - t;
    if (this.playing && Math.abs(this.playing.offset - offset) > DRIFT) {
      music.stop();
      this.playing = null;
    }
    const index = this.plan.music.findIndex((m) => m.end > t && m.start < t + LOOKAHEAD);
    const stretch = this.plan.music[index];
    const loop = stretch && findLoop(stretch.loop);
    if (stretch && loop && this.playing?.stretch !== index) {
      let start = stretch.start;
      let bar = stretch.bar;
      const late = t - stretch.start;
      if (late > GRACE) {
        // Joining mid-stretch (after the audio came back): pick up on the next bar.
        const bars = Math.ceil(late / barSeconds(loop));
        start = stretch.start + bars * barSeconds(loop);
        bar = (stretch.bar + bars) % loop.bars;
      } else if (late > 0) {
        start = t + 0.02;
      }
      if (start < stretch.end) {
        music.play(loop, {
          at: start + offset,
          bar,
          until: stretch.end + offset,
          fade: stretch.fade,
        });
        this.playing = { stretch: index, offset };
      }
    }
    music.pump(audio + LOOKAHEAD);
  }

  /** Stops everything for good. */
  dispose(): void {
    this.running = false;
    this.playing = null;
    this.music?.dispose();
  }
}
