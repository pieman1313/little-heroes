/**
 * Number Race's turn logic: a plain reducer with no React, timers or randomness, so it can be
 * tested on its own. The screen feeds it taps, the spinner's result and animation events.
 *
 *   picking → ready → spinning → hopping(remaining) → nextTurn → ready → … → finished
 *
 * - `ready`: the active player's spinner glows, waiting for a tap.
 * - `spinning`: the spinner turns for about 1.5 s and stops on the number it was given.
 * - `hopping`: one tap, one hop. A tap while the token is in the air waits for the landing.
 *   A spin that would go past the pizza just lands on it, so the hops can run out early.
 * - `nextTurn`: the last hop has landed; the ring moves to the other player.
 * - `finished`: someone reached the pizza.
 */

export const GAME_ID = 'number-race';
export const PLAYER_COUNT = 2;

export const NINJAS = ['green', 'yellow', 'pink', 'teal'] as const;
export type NinjaId = (typeof NINJAS)[number];
/** A photo from the `players` picture slot, by its position in the slot. */
export type PhotoToken = `photo:${number}`;
export type TokenId = NinjaId | 'robot' | PhotoToken;

export const ROBOT = 'robot' satisfies TokenId;

export function photoToken(index: number): PhotoToken {
  return `photo:${index}`;
}

/** The slot position of a photo token, or null for a ninja or the robot. */
export function photoIndex(token: TokenId): number | null {
  if (!token.startsWith('photo:')) return null;
  const index = Number(token.slice('photo:'.length));
  return Number.isInteger(index) && index >= 0 ? index : null;
}

/** Everything on the pick screen, in order: the four ninjas, any photos, then the robot. */
export function tokenChoices(photoCount: number): TokenId[] {
  return [...NINJAS, ...Array.from({ length: photoCount }, (_, i) => photoToken(i)), ROBOT];
}

/** Whether a stored value names a token that can be picked now. */
export function isTokenId(value: unknown, photoCount: number): value is TokenId {
  return typeof value === 'string' && tokenChoices(photoCount).includes(value as TokenId);
}

export interface RaceConfig {
  /** Rooftops on the track; the last one holds the pizza. */
  squares: number;
  /** The spinner gives 1 to this. */
  spinnerMax: number;
}

export interface LevelConfig extends RaceConfig {
  /** Dice-style dots under each rooftop's numeral. */
  dots: boolean;
}

/** One per level, easiest first; `index.ts` describes them for the parent. */
export const LEVELS: readonly LevelConfig[] = [
  { squares: 10, spinnerMax: 2, dots: true },
  { squares: 10, spinnerMax: 2, dots: false },
  { squares: 10, spinnerMax: 3, dots: false },
  { squares: 20, spinnerMax: 2, dots: false },
  { squares: 20, spinnerMax: 3, dots: false },
];

/** The settings for a 1-based level, clamped to the levels there are. */
export function levelConfig(level: number): LevelConfig {
  const index = Number.isFinite(level) ? Math.round(level) - 1 : 0;
  return LEVELS[Math.min(LEVELS.length - 1, Math.max(0, index))] as LevelConfig;
}

export interface Player {
  token: TokenId;
  /** The robot-ninja: the computer plays this player's turns. */
  robot: boolean;
  /** 0 is the start platform; `config.squares` is the pizza. */
  square: number;
  /** What this player's spinner shows: its latest spin, or null before the first. */
  lastSpin: number | null;
}

export type Phase =
  | { name: 'picking' }
  | { name: 'ready' }
  | { name: 'spinning'; spin: number }
  | {
      name: 'hopping';
      spin: number;
      /** Hops this turn: the spin, or fewer when the pizza is closer. */
      hops: number;
      /** Hops not started yet. */
      remaining: number;
      /** The token is in the air: the next hop waits for the landing. */
      airborne: boolean;
      /** Taps that arrived in the air, each starting a hop when the token lands. */
      queued: number;
    }
  | { name: 'nextTurn' }
  | { name: 'finished'; winner: number };

export interface RaceState {
  config: RaceConfig;
  /** Tokens picked so far, in seat order: seat 0 picks first. */
  picks: TokenId[];
  /** Filled in when the race starts, from `picks`. */
  players: Player[];
  /** Whose turn it is. */
  active: number;
  /** Who started this race; the other player starts the next one. */
  starter: number;
  phase: Phase;
  /** Turns started in this race. */
  turn: number;
  /** Races started since the game opened. */
  race: number;
}

export type RaceAction =
  | { type: 'pick'; token: TokenId }
  | { type: 'start' }
  | { type: 'spin'; player: number; value: number }
  | { type: 'spun'; player: number }
  | { type: 'hop'; player: number }
  | { type: 'landed'; player: number; square: number }
  | { type: 'turnPassed' }
  | { type: 'playAgain'; config?: RaceConfig };

export function initialRace(config: RaceConfig): RaceState {
  return {
    config: { squares: config.squares, spinnerMax: config.spinnerMax },
    picks: [],
    players: [],
    active: 0,
    starter: 0,
    phase: { name: 'picking' },
    turn: 0,
    race: 0,
  };
}

/** Whose pick it is on the pick screen, or null once every seat is taken. */
export function picker(state: RaceState): number | null {
  return state.phase.name === 'picking' && state.picks.length < PLAYER_COUNT
    ? state.picks.length
    : null;
}

function withPlayer(state: RaceState, index: number, change: Partial<Player>): Player[] {
  return state.players.map((player, i) => (i === index ? { ...player, ...change } : player));
}

/** Starts one hop: the token leaves the ground and its square goes up by one. */
function takeOff(
  state: RaceState,
  phase: Extract<Phase, { name: 'hopping' }>,
  queued: number,
): RaceState {
  const player = state.players[state.active] as Player;
  return {
    ...state,
    players: withPlayer(state, state.active, { square: player.square + 1 }),
    phase: { ...phase, remaining: phase.remaining - 1, airborne: true, queued },
  };
}

export function raceReducer(state: RaceState, action: RaceAction): RaceState {
  const { phase } = state;
  switch (action.type) {
    case 'pick': {
      if (picker(state) === null || state.picks.includes(action.token)) return state;
      return { ...state, picks: [...state.picks, action.token] };
    }

    case 'start': {
      if (phase.name !== 'picking' || state.picks.length < PLAYER_COUNT) return state;
      return {
        ...state,
        players: state.picks.map((token) => ({
          token,
          robot: token === ROBOT,
          square: 0,
          lastSpin: null,
        })),
        active: state.starter,
        phase: { name: 'ready' },
        turn: 1,
      };
    }

    case 'spin': {
      if (phase.name !== 'ready' || action.player !== state.active) return state;
      const max = state.config.spinnerMax;
      const spin = Math.min(max, Math.max(1, Math.round(action.value) || 1));
      return {
        ...state,
        players: withPlayer(state, state.active, { lastSpin: spin }),
        phase: { name: 'spinning', spin },
      };
    }

    case 'spun': {
      if (phase.name !== 'spinning' || action.player !== state.active) return state;
      const player = state.players[state.active] as Player;
      const hops = Math.min(phase.spin, state.config.squares - player.square);
      if (hops <= 0) return { ...state, phase: { name: 'nextTurn' } };
      return {
        ...state,
        phase: {
          name: 'hopping',
          spin: phase.spin,
          hops,
          remaining: hops,
          airborne: false,
          queued: 0,
        },
      };
    }

    case 'hop': {
      if (phase.name !== 'hopping' || action.player !== state.active) return state;
      if (phase.airborne) {
        // Mid-air: the tap waits for the landing, but never beyond the hops that are left.
        if (phase.queued >= phase.remaining) return state;
        return { ...state, phase: { ...phase, queued: phase.queued + 1 } };
      }
      if (phase.remaining <= 0) return state;
      return takeOff(state, phase, 0);
    }

    case 'landed': {
      if (phase.name !== 'hopping' || !phase.airborne || action.player !== state.active) {
        return state;
      }
      const player = state.players[state.active] as Player;
      if (action.square !== player.square) return state;
      if (player.square >= state.config.squares) {
        return { ...state, phase: { name: 'finished', winner: state.active } };
      }
      if (phase.queued > 0 && phase.remaining > 0) return takeOff(state, phase, phase.queued - 1);
      if (phase.remaining <= 0) return { ...state, phase: { name: 'nextTurn' } };
      return { ...state, phase: { ...phase, airborne: false, queued: 0 } };
    }

    case 'turnPassed': {
      if (phase.name !== 'nextTurn') return state;
      return {
        ...state,
        active: (state.active + 1) % PLAYER_COUNT,
        phase: { name: 'ready' },
        turn: state.turn + 1,
      };
    }

    case 'playAgain': {
      if (state.players.length < PLAYER_COUNT) return state;
      const starter = (state.starter + 1) % PLAYER_COUNT;
      return {
        ...state,
        config: action.config
          ? { squares: action.config.squares, spinnerMax: action.config.spinnerMax }
          : state.config,
        players: state.players.map((player) => ({ ...player, square: 0, lastSpin: null })),
        active: starter,
        starter,
        phase: { name: 'ready' },
        turn: 1,
        race: state.race + 1,
      };
    }
  }
}

/** The move the screen waits for from a person, for hints; null while nothing is up to them. */
export type ExpectedMove =
  | { kind: 'pick'; seat: number }
  | { kind: 'spin'; player: number }
  | { kind: 'hop'; player: number };

export function expectedMove(state: RaceState): ExpectedMove | null {
  const { phase } = state;
  if (phase.name === 'picking') {
    const seat = picker(state);
    return seat === null ? null : { kind: 'pick', seat };
  }
  if (state.players[state.active]?.robot !== false) return null;
  if (phase.name === 'ready') return { kind: 'spin', player: state.active };
  if (phase.name === 'hopping' && phase.remaining > phase.queued) {
    return { kind: 'hop', player: state.active };
  }
  return null;
}

/** How long things take, in ms. The robot-ninja plays at a person's pace. */
export const PACE = {
  /** The robot looks at its spinner for a moment before spinning. */
  robotSpinMs: 1000,
  /** The robot's pause before each hop, so he can say each number with it. */
  robotHopMs: 600,
  /** After the last hop lands, before the next player's spinner glows. */
  turnPassMs: 1000,
  /** After the second pick, before the race starts. */
  startMs: 900,
  /** From reaching the pizza to the end-of-round screen. */
  finaleMs: 3600,
};

export interface RobotMove {
  move: 'spin' | 'hop';
  player: number;
  /** Wait this long before making the move. */
  delay: number;
}

/** What the robot-ninja does next, or null when it isn't its move. */
export function nextRobotMove(state: RaceState): RobotMove | null {
  const { phase } = state;
  if (state.players[state.active]?.robot !== true) return null;
  if (phase.name === 'ready')
    return { move: 'spin', player: state.active, delay: PACE.robotSpinMs };
  if (phase.name === 'hopping' && !phase.airborne && phase.remaining > 0) {
    return { move: 'hop', player: state.active, delay: PACE.robotHopMs };
  }
  return null;
}
