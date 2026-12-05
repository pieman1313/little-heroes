import type { ComponentType } from 'react';

/** What each `games/<id>/index.ts` exports as its default. */
export interface GameModule {
  /** Same as the folder name. */
  id: string;
  /** Position on the home screen. */
  order: number;
  /** Parent-facing only. */
  title: string;
  /** Parent-facing description of each level, easiest first. */
  levels: string[];
  /**
   * Parent-facing: how the game is played, for a grown-up seeing it for the first time. A few
   * short items in plain English, shown as a list on the game's page in the parent area.
   * Every game has one, a placeholder too.
   */
  howToPlay: string[];
  /**
   * How the level changes. Leave it out for the usual rule: up after 3 great rounds in a row,
   * down after 2 hard ones, through `useProgress`. Give `{ upAfter, downAfter }` for other
   * streaks (and pass the same rule to `useProgress`), or `'manual'` when only the parent area
   * sets the level and the game never records rounds. The parent area explains it.
   */
  levelChange?: 'manual' | Partial<LevelRule>;
  /**
   * Parent-facing: how the game uses the shared settings, one short sentence each. The parent
   * area shows them on the game's page, and on the Child and Sound pages.
   */
  uses?: GameUses;
  /** Home-screen picture, recognizable without words. */
  Tile: ComponentType;
  pictureSlots?: PictureSlot[];
  /** Each game is its own chunk: `() => import('./Game')`. */
  load: () => Promise<{ default: ComponentType<GameProps> }>;
  /**
   * The game's own settings for grown-ups, shown on its page in the parent area, below its
   * level: `() => import('./ParentPanel')`. It loads only when that page opens. Render
   * `<section className="card">` blocks and use the parent area's classes (`button`,
   * `button--primary`, `muted`, `toggle`, `field`, `chips`).
   */
  parentPanel?: () => Promise<{ default: ComponentType }>;
}

/** When a level changes by itself: after this many great (up) or hard (down) rounds in a row. */
export interface LevelRule {
  upAfter: number;
  downAfter: number;
}

/** How a game uses the shared settings, each as a short parent-facing sentence. */
export interface GameUses {
  /** The child's name, from the Child page. */
  name?: string;
  /** The extra words, from the Child page. */
  words?: string;
  /** The music volume, from the Sound page. */
  music?: string;
}

export interface PictureSlot {
  id: string;
  /** Shown in the parent area. */
  label: string;
  max: number;
}

export interface GameProps {
  /** Back to the home screen. */
  exit: () => void;
}

/** How a round went, for `useProgress().recordRound`. */
export type RoundResult = 'great' | 'ok' | 'hard';

/** A position in CSS px. */
export interface Point {
  x: number;
  y: number;
}
