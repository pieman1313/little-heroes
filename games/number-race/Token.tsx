import { useEffectEvent, useLayoutEffect, useRef } from 'react';
import { sfx } from '@kit';
import { TokenArt, tokenColor, type Pose } from './art';
import {
  CALM_HOP_MS,
  HOP_MS,
  LEAP_MS,
  arc,
  flip,
  landing,
  slide,
  squashAndStretch,
} from './motion';
import type { TokenId } from './race';

export interface TokenProps {
  player: number;
  token: TokenId;
  photos: readonly string[];
  /** The square in the race. */
  square: number;
  /** The square it's drawn on: the race's, or by the pizza at the end. Changes are hops. */
  displaySquare: number;
  /** Feet position on the track, in px. */
  spot: { x: number; y: number };
  width: number;
  height: number;
  hopHeight: number;
  pose: Pose;
  /** Whose turn it is: a glow under the token. */
  active: boolean;
  /** Waiting for taps: taps make it hop. */
  hoppable: boolean;
  /** Pulses to say "tap me". */
  pulsing: boolean;
  calm: boolean;
  onTap: () => void;
  /** The token touched down on `square` after a hop. */
  onLanded: (square: number) => void;
}

/**
 * A token on the track. Its resting position follows the race at once; each change is shown
 * as an animation from where it was (a hop arc, a long leap, or a short side step), and
 * `onLanded` fires when a hop touches down.
 */
export function Token(props: TokenProps) {
  const { player, token, photos, square, displaySquare, spot, width, height, pose, calm } = props;
  const { active, hoppable, pulsing } = props;
  const hop = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const flipper = useRef<HTMLDivElement>(null);
  const last = useRef<{ x: number; y: number; square: number } | null>(null);
  const landed = useEffectEvent((at: number) => props.onLanded(at));
  const hopHeight = useEffectEvent(() => props.hopHeight);

  useLayoutEffect(() => {
    const previous = last.current;
    last.current = { x: spot.x, y: spot.y, square: displaySquare };
    const hopEl = hop.current;
    const bodyEl = body.current;
    if (!previous || !hopEl || !bodyEl) return;
    const from = { dx: previous.x - spot.x, dy: previous.y - spot.y };
    if (previous.square !== displaySquare) {
      const leap = Math.abs(displaySquare - previous.square) > 1;
      const duration = leap ? LEAP_MS : calm ? CALM_HOP_MS : HOP_MS;
      const rise = leap ? height * 1.4 : calm ? hopHeight() * 0.4 : hopHeight();
      sfx.play('hop');
      const flight = arc(hopEl, from, rise, duration);
      const stretch = calm ? null : squashAndStretch(bodyEl, duration);
      flight.finished
        .then(() => {
          if (!calm) landing(bodyEl);
          landed(displaySquare);
        })
        .catch(() => {});
      // If the board changes mid-hop (a resize, leaving the game), land at once.
      return () => {
        flight.finish();
        stretch?.finish();
      };
    }
    if (from.dx !== 0 || from.dy !== 0) slide(hopEl, from);
  }, [spot.x, spot.y, displaySquare, calm, height]);

  // The winner flips onto the pizza.
  useLayoutEffect(() => {
    if (pose !== 'win' || !flipper.current) return;
    const animation = flip(flipper.current, calm);
    return () => animation.cancel();
  }, [pose, calm]);

  return (
    <button
      type="button"
      className="nr-token"
      aria-label={`Player ${player + 1}`}
      aria-disabled={!hoppable}
      data-token-player={player}
      data-token={token}
      data-at={square}
      data-active={active}
      data-hoppable={hoppable}
      data-pulsing={pulsing}
      data-pose={pose}
      style={{
        width,
        height,
        transform: `translate(${spot.x - width / 2}px, ${spot.y - height}px)`,
        ['--nr-token-color' as string]: tokenColor(token),
      }}
      onPointerDown={(event) => {
        if (event.isPrimary && hoppable) props.onTap();
      }}
      onClick={(event) => {
        // Keyboard presses (no pointer) hop too.
        if (event.detail === 0 && hoppable) props.onTap();
      }}
    >
      <span className="nr-token__glow" />
      <div ref={hop} className="nr-token__hop">
        <div ref={flipper} className="nr-token__flip">
          <div ref={body} className="nr-token__body">
            <div className="nr-token__pulse">
              <TokenArt token={token} photos={photos} pose={pose} />
            </div>
          </div>
        </div>
      </div>
    </button>
  );
}
