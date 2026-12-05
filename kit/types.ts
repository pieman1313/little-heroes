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
  /** Home-screen picture, recognizable without words. */
  Tile: ComponentType;
  pictureSlots?: PictureSlot[];
  /** Each game is its own chunk: `() => import('./Game')`. */
  load: () => Promise<{ default: ComponentType<GameProps> }>;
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
