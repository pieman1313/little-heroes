import './kit.css';
import { useEffect, useRef, useState } from 'react';
import { Celebration } from './Celebration';
import { AgainIcon, HappyStar, HouseIcon } from './icons';
import { sfx } from './sfx';

export interface AllDoneProps {
  onPlayAgain: () => void;
  /** Pass the game's `exit`. */
  onHome: () => void;
}

/** How long the celebration plays before the buttons appear, so stray taps can't hit them. */
const BUTTONS_AFTER_MS = 1400;

/**
 * The end-of-round screen: a big celebration, then two big buttons, a circular arrow
 * (play again) and a house (home). Render it on top of the game when a round ends.
 */
export function AllDone({ onPlayAgain, onHome }: AllDoneProps) {
  const [ready, setReady] = useState(false);
  const chosen = useRef(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setReady(true), BUTTONS_AFTER_MS);
    return () => window.clearTimeout(timer);
  }, []);

  const choose = (action: () => void) => () => {
    if (chosen.current) return;
    chosen.current = true;
    sfx.play('tap');
    action();
  };

  return (
    <div className="lh-alldone" data-testid="all-done">
      <Celebration size="big" />
      <div className="lh-alldone__star">
        <svg viewBox="0 0 200 200" aria-hidden="true">
          <HappyStar />
        </svg>
      </div>
      <div className="lh-alldone__buttons" data-ready={ready}>
        <button
          type="button"
          className="lh-big-button"
          aria-label="Play again"
          onClick={choose(onPlayAgain)}
        >
          <svg viewBox="0 0 100 100" aria-hidden="true">
            <AgainIcon />
          </svg>
        </button>
        <button
          type="button"
          className="lh-big-button"
          aria-label="Go home"
          onClick={choose(onHome)}
        >
          <svg viewBox="0 0 100 100" aria-hidden="true">
            <HouseIcon />
          </svg>
        </button>
      </div>
    </div>
  );
}
