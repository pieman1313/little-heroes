import {
  useEffect,
  useEffectEvent,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
} from 'react';
import {
  Celebration,
  HintHand,
  sfx,
  useIdle,
  useReducedMotion,
  useStageSize,
  type Point,
} from '@kit';
import { CHEVRON, COLORS, GarageArt, StarArt } from './art';
import { CarArt } from './Car';
import type { Engine } from './engine';
import { layoutShape, pathAlong } from './layout';
import { measureStrokes } from './measure';
import { expectedMs, shapeOutcome, type ShapeOutcome } from './rating';
import type { Shape } from './rounds';
import {
  canGrab,
  clamp,
  distance,
  drive,
  headingAt,
  isFinished,
  nearestInWindow,
  pointAt,
  rulesFor,
  START,
  type DriveState,
} from './track';

/** `play`: driving a road; `hop`: the car jumps to the next road's start; then the garage. */
type Phase = 'play' | 'hop' | 'arrive' | 'done';

interface Pose {
  x: number;
  y: number;
  angle: number;
  scale: number;
  opacity: number;
}

/** A scripted car movement: a hop to the next road, or into the garage. */
interface Motion {
  start: number;
  duration: number;
  from: Pose;
  to: Pose;
  /** How much bigger the car gets mid-way, as if it jumped. */
  lift: number;
  onEnd: () => void;
}

/** The car catches up with the finger with this time constant, in ms: fast enough to show no lag. */
const FOLLOW_MS = 20;
const TURN_MS = 55;
const HOP_MS = 650;
const DOOR_MS = 450;
const PARK_MS = 850;
/** How long the celebration plays before the next shape. */
const CHEER_MS = 1900;
const BOUNCE_MS = 420;
/** How much of the road the hint hand shows, in px. */
const HINT_REACH = 460;

type RoadState = 'waiting' | 'done' | 'active';
const DRAW_ORDER: Record<RoadState, number> = { waiting: 0, done: 1, active: 2 };

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
/** The signed turn from angle `a` to angle `b`, in degrees, the short way round. */
const turn = (a: number, b: number) => ((((b - a) % 360) + 540) % 360) - 180;

export interface DriveProps {
  shape: Shape;
  roadWidth: number;
  /** A photo from the parent, shown inside the garage when the door opens. */
  picture?: string;
  engine: RefObject<Engine | null>;
  /** Show the hint hand soon after the shape appears. */
  hintOnStart: boolean;
  onDone: (outcome: ShapeOutcome) => void;
}

/** Where the finger left the road: a soft light there until the finger is back at the car. */
interface ExitMark {
  at: Point;
  key: number;
  /** The finger is back: the light fades away. */
  back: boolean;
}

/**
 * One shape: its roads, the car and the garage. He drags the car along each road in turn; when
 * the last one is done, the car drives into the garage and `onDone` gets the shape's rating.
 */
export function Drive({ shape, roadWidth, picture, engine, hintOnStart, onDone }: DriveProps) {
  const stage = useStageSize();
  const reduced = useReducedMotion();
  const clipId = useId();
  const measured = useMemo(() => measureStrokes(shape.strokes), [shape]);
  const layout = useMemo(
    () => layoutShape(measured, stage, roadWidth),
    [measured, stage, roadWidth],
  );
  const rules = useMemo(() => rulesFor(roadWidth), [roadWidth]);
  const { fit, tracks, garage } = layout;
  const span = roadWidth * 0.2;
  const carScale = layout.carLength / 100;

  const [stroke, setStroke] = useState(0);
  const [phase, setPhase] = useState<Phase>('play');
  const [dragging, setDragging] = useState(false);
  const [offRoad, setOffRoad] = useState(false);
  const [collected, setCollected] = useState<ReadonlySet<string>>(() => new Set());
  const [hint, setHint] = useState<{ key: number; path: Point[] } | null>(null);
  const [exit, setExit] = useState<ExitMark | null>(null);
  const [garageOpen, setGarageOpen] = useState(false);
  const [parked, setParked] = useState(false);

  const surface = useRef<SVGSVGElement>(null);
  const surfaceBox = useRef<DOMRect | null>(null);
  const car = useRef<SVGGElement>(null);
  const trail = useRef<SVGPathElement>(null);
  /** Where the finger has taken the car on the current road. */
  const state = useRef<DriveState>(START);
  /** Where the car is drawn: it follows `state` smoothly. */
  const pose = useRef<Pose & { progress: number }>({
    progress: 0,
    x: 0,
    y: 0,
    angle: 0,
    scale: 1,
    opacity: 1,
  });
  const placed = useRef(false);
  /** When a tap missed the car: it bounces to show where to start. */
  const bouncedAt = useRef(-Infinity);
  /** The latest exit mark, so a fading one doesn't remove a newer one. */
  const exitKey = useRef(0);
  const pointer = useRef<number | null>(null);
  const motion = useRef<Motion | null>(null);
  const finishing = useRef(false);
  const taken = useRef(new Set<string>());
  const stats = useRef({ departures: 0, startedAt: 0, hopMs: 0, misses: 0 });
  const timers = useRef<number[]>([]);
  const fitScale = useRef(fit.scale);

  const later = (action: () => void, ms: number) => {
    timers.current.push(window.setTimeout(action, ms));
  };

  // ---- Every frame: move the car, grow the gold trail, collect stars, hum ---------------------

  const paintTrail = (progress: number) => {
    const path = trail.current;
    if (!path) return;
    if (progress < 0.5) {
      path.style.visibility = 'hidden';
      return;
    }
    path.style.visibility = 'visible';
    path.style.strokeDasharray = `${progress / fit.scale} ${(measured[stroke]?.length ?? 0) + 10}`;
  };

  const collectStars = (progress: number) => {
    let found = false;
    for (const star of layout.stars[stroke] ?? []) {
      if (progress >= star.distance && !taken.current.has(star.key)) {
        taken.current.add(star.key);
        found = true;
      }
    }
    if (found) {
      sfx.play('pop');
      setCollected(new Set(taken.current));
    }
  };

  /** The road is done: hop to the next one, or drive into the garage. */
  const completeStroke = (now: number) => {
    const p = pose.current;
    const here: Pose = { x: p.x, y: p.y, angle: p.angle, scale: 1, opacity: 1 };
    stats.current.departures += state.current.departures;
    state.current = START;
    setExit(null);
    const next = tracks[stroke + 1];
    if (next) {
      const start = pointAt(next, 0);
      const far = distance(start, here) > 4;
      const duration = far ? (reduced ? 320 : HOP_MS) : 220;
      sfx.play('match');
      if (far) later(() => sfx.play('hop'), 120);
      p.progress = 0;
      setStroke(stroke + 1);
      setPhase('hop');
      motion.current = {
        start: now,
        duration,
        from: here,
        to: { ...start, angle: headingAt(next, 0, span), scale: 1, opacity: 1 },
        lift: far && !reduced ? 0.3 : 0,
        onEnd: () => {
          stats.current.hopMs += duration;
          setPhase('play');
        },
      };
      return;
    }
    const elapsed = now - stats.current.startedAt - stats.current.hopMs;
    const outcome = shapeOutcome(
      stats.current.departures,
      elapsed,
      expectedMs(tracks.map((track) => track.length)),
    );
    setPhase('arrive');
    setGarageOpen(true);
    sfx.play('whoosh');
    later(
      () => {
        const door = { x: garage.at.x, y: garage.at.y + garage.size * 0.14 };
        motion.current = {
          start: performance.now(),
          duration: reduced ? 450 : PARK_MS,
          from: here,
          to: {
            ...door,
            angle: (Math.atan2(door.y - here.y, door.x - here.x) * 180) / Math.PI,
            scale: 0.45,
            opacity: 0,
          },
          lift: 0,
          onEnd: () => {
            setParked(true);
            setPhase('done');
            sfx.play('fanfare');
            later(() => onDone(outcome), CHEER_MS);
          },
        };
      },
      reduced ? 200 : DOOR_MS,
    );
  };

  const frame = useEffectEvent((now: number, dt: number) => {
    const element = car.current;
    const track = tracks[stroke];
    if (!element || !track) return;
    const p = pose.current;
    if (!placed.current) {
      placed.current = true;
      Object.assign(p, pointAt(track, 0), { angle: headingAt(track, 0, span) });
    }
    let speed = 0;
    const scripted = motion.current;
    if (scripted) {
      const t = scripted.duration > 0 ? clamp((now - scripted.start) / scripted.duration, 0, 1) : 1;
      const e = ease(t);
      p.x = lerp(scripted.from.x, scripted.to.x, e);
      p.y = lerp(scripted.from.y, scripted.to.y, e);
      p.angle = scripted.from.angle + turn(scripted.from.angle, scripted.to.angle) * e;
      p.scale =
        lerp(scripted.from.scale, scripted.to.scale, e) *
        (1 + scripted.lift * Math.sin(Math.PI * t));
      p.opacity = lerp(scripted.from.opacity, scripted.to.opacity, e);
      if (t >= 1) {
        motion.current = null;
        scripted.onEnd();
      }
    } else if (phase === 'play') {
      const target = state.current.progress;
      const before = p.progress;
      p.progress =
        Math.abs(target - p.progress) < 0.5
          ? target
          : p.progress + (target - p.progress) * (1 - Math.exp(-dt / FOLLOW_MS));
      Object.assign(p, pointAt(track, p.progress));
      const steer = dt > 0 ? 1 - Math.exp(-dt / TURN_MS) : 1;
      p.angle += turn(p.angle, headingAt(track, p.progress, span)) * steer;
      speed = dt > 0 ? ((p.progress - before) * 1000) / dt : 0;
      paintTrail(p.progress);
      collectStars(p.progress);
      if (finishing.current && p.progress >= track.length - 0.5) {
        finishing.current = false;
        completeStroke(now);
      }
    }
    const bounce = (now - bouncedAt.current) / BOUNCE_MS;
    const swell =
      bounce >= 0 && bounce < 1 ? 1 + (reduced ? 0.06 : 0.2) * Math.sin(Math.PI * bounce) : 1;
    element.setAttribute(
      'transform',
      `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${p.angle.toFixed(1)}) scale(${(p.scale * swell * carScale).toFixed(3)})`,
    );
    element.style.opacity = String(p.opacity);
    // For tests: how far the finger has taken the car, and where the car is drawn (stage px).
    element.dataset.progress = String(Math.round(state.current.progress));
    element.dataset.x = p.x.toFixed(0);
    element.dataset.y = p.y.toFixed(0);
    engine.current?.update(dragging && !offRoad && phase === 'play', speed);
  });

  // Place the car before the first paint, then keep it moving every frame.
  useLayoutEffect(() => frame(performance.now(), 0), []);
  useEffect(() => {
    let id = 0;
    let last = performance.now();
    const loop = (now: number) => {
      frame(now, clamp(now - last, 0, 64));
      last = now;
      id = requestAnimationFrame(loop);
    };
    id = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(id);
  }, []);

  // A new stage size (the tablet turned, a split view): keep the car where it was on the road.
  useLayoutEffect(() => {
    const ratio = fit.scale / fitScale.current;
    fitScale.current = fit.scale;
    if (ratio === 1 || !Number.isFinite(ratio)) return;
    state.current = { ...state.current, progress: state.current.progress * ratio };
    pose.current.progress *= ratio;
  }, [fit.scale]);

  // The engine goes quiet by itself: every frame outside a drive tells it so, and the game
  // switches it off when it closes.
  useEffect(() => {
    const pending = timers.current;
    return () => {
      for (const id of pending) window.clearTimeout(id);
    };
  }, []);

  // Off the road, the car calls the finger back: a gentle bounce now and then, while its glow
  // pulses and its hazard lights blink.
  useEffect(() => {
    if (!offRoad || phase !== 'play') return;
    const bounce = () => {
      bouncedAt.current = performance.now();
    };
    bounce();
    const id = window.setInterval(bounce, 1400);
    return () => window.clearInterval(id);
  }, [offRoad, phase]);

  // ---- Hints -------------------------------------------------------------------------------

  const showHint = () => {
    const track = tracks[stroke];
    if (!track || phase !== 'play' || pointer.current !== null) return;
    const from = state.current.progress;
    setHint({ key: performance.now(), path: pathAlong(track, from, from + HINT_REACH, 40) });
  };
  const showFirstHint = useEffectEvent(showHint);
  useEffect(() => {
    if (!hintOnStart) return;
    const id = window.setTimeout(showFirstHint, 900);
    return () => window.clearTimeout(id);
  }, [hintOnStart]);
  useIdle(8000, showHint, phase === 'play' && !dragging);

  // ---- One finger drives -------------------------------------------------------------------

  const toLocal = (clientX: number, clientY: number): Point => {
    const box = surfaceBox.current ?? surface.current?.getBoundingClientRect();
    if (!box?.width || !box.height) return { x: clientX, y: clientY };
    return {
      x: ((clientX - box.left) * stage.width) / box.width,
      y: ((clientY - box.top) * stage.height) / box.height,
    };
  };

  const release = () => {
    const id = pointer.current;
    if (id === null) return;
    pointer.current = null;
    surfaceBox.current = null;
    try {
      surface.current?.releasePointerCapture(id);
    } catch {
      // It wasn't captured.
    }
    setDragging(false);
  };

  /** The finger just left the road: light up the road's edge where it went off. */
  const leftTheRoad = (before: DriveState, finger: Point) => {
    const track = tracks[stroke];
    if (!track) return;
    const near = nearestInWindow(
      track,
      finger,
      before.progress - rules.behind,
      before.progress + rules.ahead,
    );
    const on = track.points[near.index] ?? finger;
    const away = Math.max(1, distance(on, finger));
    const edge = roadWidth / 2;
    exitKey.current = performance.now();
    setExit({
      at: {
        x: on.x + ((finger.x - on.x) / away) * edge,
        y: on.y + ((finger.y - on.y) / away) * edge,
      },
      key: exitKey.current,
      back: false,
    });
    sfx.play('boing', 0.4);
  };

  /** The finger is back at the car: the light where it left fades away. */
  const backOnTheRoad = () => {
    const key = exitKey.current;
    setExit((mark) => (mark?.key === key ? { ...mark, back: true } : mark));
    later(() => setExit((mark) => (mark?.key === key ? null : mark)), 700);
  };

  const follow = (finger: Point) => {
    const track = tracks[stroke];
    if (!track) return;
    const before = state.current;
    const next = drive(before, track, rules, finger);
    state.current = next;
    if (next.onRoad !== before.onRoad) {
      setOffRoad(!next.onRoad);
      if (next.onRoad) backOnTheRoad();
      else leftTheRoad(before, finger);
    }
    if (next.onRoad && isFinished(next, track, rules)) {
      state.current = { ...next, progress: track.length };
      finishing.current = true;
      release();
    }
  };

  const missed = () => {
    bouncedAt.current = performance.now();
    stats.current.misses += 1;
    if (stats.current.misses >= 2) {
      stats.current.misses = 0;
      showHint();
    }
  };

  const onPointerDown = (event: ReactPointerEvent<SVGSVGElement>) => {
    if (pointer.current !== null || phase !== 'play' || finishing.current) return;
    const track = tracks[stroke];
    if (!track) return;
    surfaceBox.current = event.currentTarget.getBoundingClientRect();
    const finger = toLocal(event.clientX, event.clientY);
    if (!canGrab(state.current, track, rules, finger)) {
      surfaceBox.current = null;
      missed();
      return;
    }
    pointer.current = event.pointerId;
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // A pointer that's already gone: follow it while it stays on the stage.
    }
    stats.current.misses = 0;
    if (!stats.current.startedAt) stats.current.startedAt = performance.now();
    if (!state.current.onRoad) backOnTheRoad();
    state.current = { ...state.current, onRoad: true };
    setDragging(true);
    setOffRoad(false);
    setHint(null);
    follow(finger);
  };

  const onPointerMove = (event: ReactPointerEvent<SVGSVGElement>) => {
    if (event.pointerId !== pointer.current) return;
    const native = event.nativeEvent;
    const coalesced =
      typeof native.getCoalescedEvents === 'function' ? native.getCoalescedEvents() : [];
    for (const move of coalesced.length > 0 ? coalesced : [native]) {
      follow(toLocal(move.clientX, move.clientY));
      if (pointer.current === null) break;
    }
  };

  const onPointerEnd = (event: ReactPointerEvent<SVGSVGElement>) => {
    if (event.pointerId === pointer.current) release();
  };

  // ---- Drawing -----------------------------------------------------------------------------

  const finished = phase === 'arrive' || phase === 'done';
  const roadStates: RoadState[] = tracks.map((_, i) =>
    finished || i < stroke ? 'done' : i === stroke ? 'active' : 'waiting',
  );
  const drawOrder = roadStates
    .map((_, i) => i)
    .sort((a, b) => DRAW_ORDER[roadStates[a]!] - DRAW_ORDER[roadStates[b]!]);
  const activePath = useMemo(() => {
    const track = tracks[stroke];
    if (!track) return '';
    return pathAlong(track, 0, track.length, 24)
      .map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`)
      .join(' ');
  }, [tracks, stroke]);
  const fitTransform = `translate(${fit.x} ${fit.y}) scale(${fit.scale})`;
  /** px to the shape's own units, for stroke widths inside the fitted group. */
  const u = (px: number) => px / fit.scale;
  const nextStart = phase === 'hop' ? pointAt(tracks[stroke] ?? tracks[0]!, 0) : null;
  const carState = parked
    ? 'parked'
    : phase !== 'play'
      ? 'moving'
      : offRoad
        ? 'stopped'
        : dragging
          ? 'driving'
          : 'waiting';

  return (
    <div
      className="dtr-drive"
      data-testid="drive"
      data-shape={shape.id}
      data-phase={phase}
      data-stroke={stroke}
      data-strokes={tracks.length}
    >
      <svg
        ref={surface}
        className="dtr-surface"
        data-testid="drive-surface"
        viewBox={`0 0 ${stage.width} ${stage.height}`}
        width="100%"
        height="100%"
        aria-hidden="true"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        onLostPointerCapture={onPointerEnd}
      >
        <g transform={fitTransform} fill="none" strokeLinecap="round" strokeLinejoin="round">
          {/* The finished shape glows, like a finished drawing. */}
          {phase === 'done' &&
            shape.strokes.map((d, i) => (
              <path
                key={`glow-${i}`}
                className="dtr-finished-glow"
                d={d}
                stroke={COLORS.goldGlow}
                strokeWidth={u(roadWidth + 70)}
              />
            ))}
          {drawOrder.map((i) => {
            const d = shape.strokes[i];
            const road = roadStates[i];
            return (
              <g
                key={i}
                data-road={i}
                data-state={road}
                data-path={road === 'active' ? activePath : undefined}
                opacity={road === 'waiting' ? 0.55 : 1}
              >
                {road === 'active' && (
                  <path
                    d={d}
                    stroke={COLORS.glow}
                    strokeOpacity={0.3}
                    strokeWidth={u(roadWidth + 36)}
                  />
                )}
                <path d={d} stroke={COLORS.roadEdge} strokeWidth={u(roadWidth + 10)} />
                <path
                  d={d}
                  stroke={road === 'waiting' ? COLORS.roadWaiting : COLORS.road}
                  strokeWidth={u(roadWidth)}
                />
                {road === 'active' && (
                  <path
                    d={d}
                    stroke={COLORS.dashes}
                    strokeOpacity={0.75}
                    strokeWidth={u(4)}
                    strokeLinecap="butt"
                    strokeDasharray={`${u(14)} ${u(20)}`}
                  />
                )}
              </g>
            );
          })}
        </g>

        {phase === 'play' && (
          <g fill="none" strokeLinecap="round" strokeLinejoin="round">
            {(layout.chevrons[stroke] ?? []).map((chevron, i) => (
              <g
                key={i}
                className="dtr-chevron"
                style={{ animationDelay: `${(i * 0.14).toFixed(2)}s` }}
                transform={`translate(${chevron.at.x} ${chevron.at.y}) rotate(${chevron.angle}) scale(${roadWidth / 70})`}
              >
                <path d={CHEVRON} stroke={COLORS.roadEdge} strokeWidth={9} />
                <path d={CHEVRON} stroke="#ffffff" strokeWidth={5} />
              </g>
            ))}
          </g>
        )}

        <g transform={fitTransform} fill="none" strokeLinecap="round" strokeLinejoin="round">
          {shape.strokes.map((d, i) =>
            roadStates[i] === 'done' ? (
              <g key={`gold-${i}`}>
                <path d={d} stroke={COLORS.gold} strokeWidth={u(roadWidth)} />
                <path d={d} stroke={COLORS.goldLight} strokeWidth={u(roadWidth * 0.3)} />
              </g>
            ) : null,
          )}
          {roadStates[stroke] === 'active' && (
            <path
              key={`trail-${stroke}`}
              ref={trail}
              d={shape.strokes[stroke]}
              stroke={COLORS.gold}
              strokeWidth={u(roadWidth * 0.8)}
              style={{ visibility: 'hidden', strokeDasharray: '0 1' }}
            />
          )}
        </g>

        {exit && (
          <circle
            key={exit.key}
            data-testid="exit-glow"
            data-back={exit.back}
            className={exit.back ? 'dtr-exit dtr-exit--back' : 'dtr-exit'}
            cx={exit.at.x}
            cy={exit.at.y}
            r={roadWidth * 0.42}
            fill={COLORS.halo}
          />
        )}

        <g>
          {layout.stars.flat().map((star) => (
            <g
              key={star.key}
              data-star={star.key}
              data-collected={collected.has(star.key)}
              transform={`translate(${star.at.x} ${star.at.y}) scale(${roadWidth / 105})`}
            >
              <g className={collected.has(star.key) ? 'dtr-star dtr-star--taken' : 'dtr-star'}>
                <StarArt />
              </g>
            </g>
          ))}
        </g>

        <g
          data-testid="garage"
          data-open={garageOpen}
          transform={`translate(${garage.at.x} ${garage.at.y}) scale(${garage.size / 100})`}
        >
          <GarageArt open={garageOpen} picture={picture} clipId={clipId} />
        </g>

        {nextStart && (
          <circle
            className="dtr-beacon"
            cx={nextStart.x}
            cy={nextStart.y}
            r={rules.grab}
            fill={COLORS.halo}
          />
        )}

        <g ref={car} data-testid="car" data-state={carState} data-on-road={!offRoad}>
          {phase === 'play' && (!dragging || offRoad) && (
            <circle className="dtr-halo" r={rules.grab / carScale} fill={COLORS.halo} />
          )}
          <CarArt beams={!parked} hazards={offRoad && phase === 'play'} />
        </g>
      </svg>
      {hint && (
        <HintHand key={hint.key} gesture="drag" path={hint.path} onDone={() => setHint(null)} />
      )}
      {phase === 'done' && <Celebration size="small" sound={false} at={garage.at} />}
    </div>
  );
}
