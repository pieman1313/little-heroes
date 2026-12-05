import type { CSSProperties } from 'react';
import { HoldButton } from './HoldButton';
import { HouseIcon } from './icons';
import { sfx } from './sfx';

export interface HomeButtonProps {
  /** Called after a 1-second hold. Pass the game's `exit`. */
  onExit: () => void;
  className?: string;
  style?: CSSProperties;
}

/**
 * The house button in the top-left corner. It exits only after a 1-second hold (a ring
 * fills up), so stray taps never end a game.
 */
export function HomeButton({ onExit, className, style }: HomeButtonProps) {
  return (
    <HoldButton
      label="Home"
      holdMs={1000}
      className={className ? `lh-home-button ${className}` : 'lh-home-button'}
      style={style}
      onComplete={() => {
        sfx.play('whoosh');
        onExit();
      }}
    >
      <HouseIcon />
    </HoldButton>
  );
}
