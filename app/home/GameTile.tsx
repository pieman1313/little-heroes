import { useRef } from 'react';
import { sfx, useReducedMotion, type GameModule } from '@kit';

interface GameTileProps {
  game: GameModule;
  /** True once a tile has been chosen: other taps are ignored. */
  locked: boolean;
  onChoose: (game: GameModule) => void;
}

const SQUISH = 'scale(0.93, 0.88) translateY(6px)';

/** One big picture card on the home screen. It squishes on touch and bounces when tapped. */
export function GameTile({ game, locked, onChoose }: GameTileProps) {
  const card = useRef<HTMLButtonElement>(null);
  const chosen = useRef(false);
  const reduced = useReducedMotion();
  const { Tile } = game;

  const squish = () => {
    if (locked) return;
    // Start fetching the game while the card bounces.
    void game.load().catch(() => {});
    card.current?.animate([{ transform: 'none' }, { transform: SQUISH }], {
      duration: reduced ? 1 : 110,
      easing: 'ease-out',
      fill: 'forwards',
    });
  };

  const relax = () => {
    card.current?.animate([{ transform: SQUISH }, { transform: 'none' }], {
      duration: 160,
      easing: 'ease-out',
      fill: 'forwards',
    });
  };

  // A touch that ends without a tap (the finger slid off) lets the card spring back.
  const release = () =>
    window.setTimeout(() => {
      if (!chosen.current) relax();
    }, 80);

  const choose = () => {
    const element = card.current;
    if (locked || chosen.current || !element) return;
    chosen.current = true;
    sfx.play('whoosh');
    const bounce = element.animate(
      reduced
        ? [{ transform: SQUISH }, { transform: 'none' }]
        : [
            { transform: SQUISH },
            { transform: 'scale(1.08, 1.05)', offset: 0.45 },
            { transform: 'scale(0.97, 1.01)', offset: 0.75 },
            { transform: 'none' },
          ],
      { duration: reduced ? 120 : 320, easing: 'ease-out', fill: 'forwards' },
    );
    onChoose(game);
    void bounce.finished.catch(() => {});
  };

  return (
    <button
      ref={card}
      type="button"
      className="home__tile"
      aria-label={game.title}
      data-game={game.id}
      onPointerDown={(event) => event.isPrimary && squish()}
      onPointerUp={release}
      onPointerLeave={relax}
      onPointerCancel={relax}
      onClick={choose}
    >
      <span className="home__tile-art">
        <Tile />
      </span>
    </button>
  );
}
