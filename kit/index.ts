// The shared kit. Games import everything from '@kit'.

export type {
  GameModule,
  GameProps,
  GameUses,
  LevelRule,
  PictureSlot,
  Point,
  RoundResult,
} from './types';

export { GameStage, useStageSize, type GameStageProps, type StageSize } from './GameStage';
export { HomeButton, type HomeButtonProps } from './HomeButton';
export { HintHand, type HintHandProps, type HintTarget } from './HintHand';
export { Celebration, type CelebrationProps } from './Celebration';
export { AllDone, type AllDoneProps } from './AllDone';
export { SleepingHero, type SleepingHeroProps } from './SleepingHero';

export { sfx, SFX_NAMES, type SfxName } from './sfx';
export { getAudio, type AudioKit } from './audio';

export { useProfile, type Profile } from './profile';
export { normalizeName, normalizeWords } from './names';
export { usePictures } from './pictures';
export { useProgress, type Progress } from './useProgress';
export { averageResult, DEFAULT_RULE } from './progress';
export { useGameSettings } from './useGameSettings';
export { useIdle } from './useIdle';
export { useWakeLock } from './useWakeLock';
export { useReducedMotion } from './useReducedMotion';

export { random, shuffle, randomInt, pick, type Rng } from './random';
export { urlParam } from './url';
export { theme, type Theme } from './theme';
