import { memo, type CSSProperties, type PointerEvent, type Ref } from 'react';
import { CardBack } from './CardBack';
import type { Face } from './deal';
import { Hero } from './Hero';

/** What a turned-over card shows: a hero friend, or a photo inside the card's frame. */
export function FaceArt({ face }: { face: Face }) {
  if (face.kind === 'photo') {
    return <img className="mp-photo" src={face.src} alt="" draggable={false} decoding="sync" />;
  }
  return (
    <div className="mp-face-hero" style={{ '--mp-tint': face.look.suit } as CSSProperties}>
      <Hero look={face.look} />
    </div>
  );
}

export interface CardProps {
  index: number;
  face: Face;
  x: number;
  y: number;
  size: number;
  up: boolean;
  matched: boolean;
  /** While set, the card glows for a moment; a new value glows again. */
  glow: number | null;
  /** The hero on the face waves (a pair was just found). */
  cheer: boolean;
  /** Delay of the deal-in pop, in ms. */
  dealDelay: number;
  onTap: (card: number, event: PointerEvent<HTMLDivElement>) => void;
  ref?: Ref<HTMLDivElement>;
}

/**
 * One card: the team badge on the back, a hero or a photo on the face. It flips with a
 * CSS 3D turn. Tests read `data-face` and `data-up`; nothing on it is text.
 */
export const Card = memo(function Card({
  index,
  face,
  x,
  y,
  size,
  up,
  matched,
  glow,
  cheer,
  dealDelay,
  onTap,
  ref,
}: CardProps) {
  const style = {
    left: x,
    top: y,
    width: size,
    height: size,
    '--mp-radius': `${Math.round(Math.min(28, size * 0.14))}px`,
    '--mp-deal-delay': `${dealDelay}ms`,
  } as CSSProperties;

  return (
    <div
      ref={ref}
      className="mp-card"
      data-card={index}
      data-face={face.key}
      data-up={up}
      data-matched={matched}
      data-cheer={cheer}
      style={style}
      onPointerDown={(event) => onTap(index, event)}
    >
      {glow !== null && <div key={glow} className="mp-card__glow" data-testid="glow" />}
      <div className="mp-card__pop">
        <div className="mp-card__inner">
          <div className="mp-card__side mp-card__back">
            <CardBack />
          </div>
          <div className="mp-card__side mp-card__face">
            <FaceArt face={face} />
          </div>
        </div>
      </div>
    </div>
  );
});
