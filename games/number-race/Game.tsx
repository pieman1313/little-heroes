import './number-race.css';
import { useEffect, useMemo, useReducer, useRef, useState } from 'react';
import {
  AllDone,
  GameStage,
  HintHand,
  HomeButton,
  random,
  randomInt,
  sfx,
  useGameSettings,
  useIdle,
  usePictures,
  useProgress,
  useReducedMotion,
  useStageSize,
  useWakeLock,
  type GameProps,
} from '@kit';
import { Backdrop, WORLD } from './art';
import { Board, type FinaleStep } from './Board';
import { nudge } from './motion';
import { PickScreen } from './PickScreen';
import {
  GAME_ID,
  LEVELS,
  PACE,
  PLAYER_COUNT,
  expectedMove,
  initialRace,
  isTokenId,
  levelConfig,
  nextRobotMove,
  picker,
  raceReducer,
  tokenChoices,
  type ExpectedMove,
  type TokenId,
} from './race';

/** Sky above, rooftops below: what shows under the safe-area insets. */
const STAGE_BACKGROUND = `linear-gradient(${WORLD.skyTop} 0 40%, ${WORLD.roofB} 40%)`;

/** How long the "this one" bounce plays before the hint hand comes in. */
const NUDGE_MS = 650;
/** From reaching the pizza to munching. */
const MUNCH_AFTER_MS = 950;

interface Hint {
  key: number;
  move: ExpectedMove;
  at: Element;
  loops: number;
}

function sameMove(a: ExpectedMove, b: ExpectedMove | null): boolean {
  if (!b || a.kind !== b.kind) return false;
  return a.kind === 'pick'
    ? b.kind === 'pick' && a.seat === b.seat
    : 'player' in b && a.player === b.player;
}

/** The element a hint points at: a choice, a spinner or a token. */
function hintTarget(root: Element | null, move: ExpectedMove): Element | null {
  if (!root) return null;
  switch (move.kind) {
    case 'pick':
      return (
        root.querySelector('[data-suggested="true"]') ??
        root.querySelector('[data-choice][data-taken="false"]')
      );
    case 'spin':
      return root.querySelector(`[data-spinner="${move.player}"] .nr-spinner__face-plate`);
    case 'hop':
      return root.querySelector(`[data-token-player="${move.player}"] .nr-token__pulse`);
  }
}

/** Number Race: spin, then hop your ninja along the numbered rooftops to the pizza. */
export default function Game({ exit }: GameProps) {
  return (
    <GameStage background={STAGE_BACKGROUND}>
      <Race exit={exit} />
      <HomeButton onExit={exit} />
    </GameStage>
  );
}

function Race({ exit }: { exit: () => void }) {
  const stage = useStageSize();
  const calm = useReducedMotion();
  const { level } = useProgress(GAME_ID, LEVELS.length);
  const levelSettings = levelConfig(level);
  const photos = usePictures(GAME_ID, 'players');
  const [settings, saveSettings] = useGameSettings<{ picks: string[] }>(GAME_ID, { picks: [] });
  // One generator for the whole game, so a `seed` URL parameter replays the same spins.
  const [rng] = useState(() => random());
  const [state, dispatch] = useReducer(raceReducer, levelSettings, initialRace);
  const [finale, setFinale] = useState({ race: -1, step: 0 });
  const [hint, setHint] = useState<Hint | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const hints = useRef({ count: 0, spin: false, hop: false });

  const { phase } = state;
  const expected = useMemo(() => expectedMove(state), [state]);
  const seat = picker(state);
  const choices = tokenChoices(photos.length);
  const remembered = seat === null ? undefined : settings.picks[seat];
  const suggestion =
    isTokenId(remembered, photos.length) && !state.picks.includes(remembered) ? remembered : null;

  // 0: racing, 1: the winner jumps onto the pizza, 2: everyone munches, 3: all done.
  const finaleStep = phase.name !== 'finished' ? 0 : finale.race === state.race ? finale.step : 1;
  const finaleView: FinaleStep = finaleStep === 0 ? 'none' : finaleStep === 1 ? 'jump' : 'munch';

  useWakeLock(phase.name !== 'finished');

  // Both seats taken: remember the picks and start the race.
  useEffect(() => {
    if (phase.name !== 'picking' || state.picks.length < PLAYER_COUNT) return;
    const picks = state.picks;
    const timer = window.setTimeout(() => {
      saveSettings({ picks });
      dispatch({ type: 'start' });
    }, PACE.startMs);
    return () => window.clearTimeout(timer);
  }, [phase, state.picks, saveSettings]);

  // The robot-ninja plays its turns by itself, at a person's pace.
  useEffect(() => {
    const move = nextRobotMove(state);
    if (!move) return;
    const timer = window.setTimeout(() => {
      dispatch(
        move.move === 'spin'
          ? {
              type: 'spin',
              player: move.player,
              value: randomInt(1, state.config.spinnerMax, rng),
            }
          : { type: 'hop', player: move.player },
      );
    }, move.delay);
    return () => window.clearTimeout(timer);
  }, [state, rng]);

  // After the last hop lands, the ring moves to the other player.
  useEffect(() => {
    if (phase.name !== 'nextTurn') return;
    const whoosh = window.setTimeout(() => sfx.play('whoosh', 0.35), PACE.turnPassMs * 0.35);
    const pass = window.setTimeout(() => dispatch({ type: 'turnPassed' }), PACE.turnPassMs);
    return () => {
      window.clearTimeout(whoosh);
      window.clearTimeout(pass);
    };
  }, [phase]);

  // At the pizza: a flip, then munching, then the end-of-round screen.
  useEffect(() => {
    if (phase.name !== 'finished') return;
    const race = state.race;
    const munch = window.setTimeout(() => setFinale({ race, step: 2 }), MUNCH_AFTER_MS);
    const done = window.setTimeout(() => setFinale({ race, step: 3 }), PACE.finaleMs);
    return () => {
      window.clearTimeout(munch);
      window.clearTimeout(done);
    };
  }, [phase, state.race]);

  // The first race after opening: the hand shows the spinner tap, then the hops.
  useEffect(() => {
    if (state.race !== 0 || !expected || expected.kind === 'pick') return;
    const kind = expected.kind;
    if (hints.current[kind]) return;
    const loops = phase.name === 'hopping' ? Math.max(1, phase.remaining) : 2;
    const timer = window.setTimeout(
      () => {
        const at = hintTarget(root.current, expected);
        if (!at) return;
        hints.current[kind] = true;
        hints.current.count += 1;
        setHint({ key: hints.current.count, move: expected, at, loops });
      },
      kind === 'spin' ? 900 : 500,
    );
    return () => window.clearTimeout(timer);
  }, [expected, phase, state.race]);

  // Idle for 8 s: whatever is next bounces, then the hand shows it.
  const hintShowing = hint !== null && sameMove(hint.move, expected);
  useIdle(
    8000,
    () => {
      if (!expected) return;
      const at = hintTarget(root.current, expected);
      if (!at) return;
      nudge(at, calm);
      window.setTimeout(() => {
        hints.current.count += 1;
        setHint({ key: hints.current.count, move: expected, at, loops: 2 });
      }, NUDGE_MS);
    },
    expected !== null && !hintShowing,
  );

  const pick = (token: TokenId) => {
    if (seat === null || state.picks.includes(token)) return;
    sfx.play('pop');
    dispatch({ type: 'pick', token });
  };

  const spin = (player: number) => {
    if (phase.name !== 'ready' || player !== state.active) return;
    dispatch({ type: 'spin', player, value: randomInt(1, state.config.spinnerMax, rng) });
  };

  return (
    <div
      ref={root}
      className="nr-race"
      data-testid="number-race"
      data-phase={phase.name}
      data-turn={seat ?? state.active}
      data-squares={state.config.squares}
      data-spinner-max={state.config.spinnerMax}
      data-hops={phase.name === 'hopping' ? phase.hops : undefined}
      data-remaining={phase.name === 'hopping' ? phase.remaining : undefined}
      data-winner={phase.name === 'finished' ? phase.winner : undefined}
      data-finale={finaleView}
    >
      <Backdrop />
      <div className="nr-safe">
        {phase.name === 'picking' ? (
          <PickScreen
            choices={choices}
            picks={state.picks}
            seat={seat}
            suggestion={suggestion}
            photos={photos}
            stage={stage}
            calm={calm}
            onPick={pick}
          />
        ) : (
          <Board
            state={state}
            dots={levelSettings.dots}
            photos={photos}
            stage={stage}
            calm={calm}
            finale={finaleView}
            onSpin={spin}
            onSpun={(player) => dispatch({ type: 'spun', player })}
            onHop={(player) => dispatch({ type: 'hop', player })}
            onLanded={(player, square) => dispatch({ type: 'landed', player, square })}
          />
        )}
        {hint && hintShowing && (
          <HintHand
            key={hint.key}
            gesture="tap"
            at={hint.at}
            loops={hint.loops}
            onDone={() => setHint(null)}
          />
        )}
      </div>
      {finaleStep === 3 && (
        <AllDone
          onPlayAgain={() => dispatch({ type: 'playAgain', config: levelConfig(level) })}
          onHome={exit}
        />
      )}
    </div>
  );
}
