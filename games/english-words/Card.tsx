import { memo, useEffect, useRef, type CSSProperties, type PointerEvent } from 'react';
import { theme } from '@kit';
import type { Box } from './layout';
import { ART, Counted, Dots, Splash } from './pictures';
import type { CardFace } from './round';
import { COLOR_HEX, word, type FamilySlot } from './words';

/** Object URLs of each family slot's photos. */
export type FamilyPhotos = Readonly<Record<FamilySlot, readonly string[]>>;

/** Someone whose photo is missing (it was deleted mid-game): a friendly silhouette. */
function Person() {
  return (
    <g stroke={theme.colors.ink} strokeWidth={6} strokeLinejoin="round">
      <circle cx="100" cy="74" r="36" fill="#ffd9c0" />
      <path d="M40 182 C40 132 66 116 100 116 C134 116 160 132 160 182 Z" fill="#74cdf5" />
    </g>
  );
}

/** A word's own picture, or a colored thing, or a counted group, in a 200 × 200 drawing. */
function Drawing({ face }: { face: CardFace }) {
  if (face.kind === 'colored') {
    const Art = ART[face.thing];
    return Art ? <Art color={COLOR_HEX[face.color]} /> : null;
  }
  if (face.kind === 'count') {
    const number = word(face.number).picture;
    return <Counted thing={face.thing} n={number.kind === 'number' ? number.n : 1} />;
  }
  const picture = word(face.word).picture;
  if (picture.kind === 'color') return <Splash hex={picture.hex} />;
  if (picture.kind === 'number') return <Dots n={picture.n} />;
  if (picture.kind === 'photo') return <Person />;
  const Art = ART[face.word];
  return Art ? <Art /> : null;
}

/**
 * What a card or sticker shows. Family words are photos: filling the card's rounded frame, or
 * in a circle badge (`badge`) on stickers.
 */
export function FaceArt({
  face,
  photos,
  badge = false,
}: {
  face: CardFace;
  photos: FamilyPhotos;
  badge?: boolean;
}) {
  if (face.kind === 'word') {
    const picture = word(face.word).picture;
    if (picture.kind === 'photo') {
      const list = photos[picture.slot];
      const src = list[face.photo ?? 0] ?? list[0];
      if (src) {
        return (
          <img
            className={badge ? 'ew-photo ew-photo--badge' : 'ew-photo'}
            src={src}
            alt=""
            draggable={false}
          />
        );
      }
    }
  }
  return (
    <svg className="ew-art" viewBox="0 0 200 200" aria-hidden="true">
      <Drawing face={face} />
    </svg>
  );
}

/** How a call's card looks right now. */
export type CardLook =
  /** Dimmed while the hero talks. */
  | 'dim'
  /** Bright: a tap counts. */
  | 'live'
  /** The right one, just found: it pops while its picture flies off. */
  | 'right'
  /** Another card, after the right one was found. */
  | 'rest'
  /** Leaving for the next call. */
  | 'out';

export interface CardViewProps {
  index: number;
  cardKey: string;
  face: CardFace;
  box: Box;
  photos: FamilyPhotos;
  look: CardLook;
  glow: boolean;
  /** Each new value wiggles the card once (0: never). */
  wiggle: number;
  /** Delay of the slide-in, in ms. */
  delay: number;
  calm: boolean;
  onTap: (index: number, event: PointerEvent<HTMLDivElement>) => void;
}

const WIGGLE: Keyframe[] = [
  { transform: 'rotate(0deg)' },
  { transform: 'rotate(-7deg)', offset: 0.2 },
  { transform: 'rotate(6deg)', offset: 0.45 },
  { transform: 'rotate(-4deg)', offset: 0.7 },
  { transform: 'rotate(0deg)' },
];

/**
 * One picture card. Its own box never moves (so a tap always lands); the slide-in, wiggle and
 * pop play on inner layers. Tests find it by `data-word`.
 */
export const CardView = memo(function CardView({
  index,
  cardKey,
  face,
  box,
  photos,
  look,
  glow,
  wiggle,
  delay,
  calm,
  onTap,
}: CardViewProps) {
  const wobble = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (wiggle > 0 && !calm)
      wobble.current?.animate(WIGGLE, { duration: 460, easing: 'ease-in-out' });
  }, [wiggle, calm]);
  const style = {
    left: box.x,
    top: box.y,
    width: box.w,
    height: box.h,
    '--ew-delay': `${delay}ms`,
    '--ew-radius': `${Math.round(Math.min(32, box.w * 0.12))}px`,
  } as CSSProperties;
  return (
    <div
      className="ew-card"
      data-word={cardKey}
      data-index={index}
      data-look={look}
      style={style}
      onPointerDown={(event) => onTap(index, event)}
    >
      <div className="ew-card__in">
        <div ref={wobble} className="ew-card__wobble">
          <div className="ew-card__face">
            {glow && <div className="ew-card__glow" data-testid="glow" />}
            <FaceArt face={face} photos={photos} />
          </div>
        </div>
      </div>
    </div>
  );
});

/** A sticker: the picture on a small white card, or a family photo in a circle badge. */
export function Sticker({ face, photos }: { face: CardFace; photos: FamilyPhotos }) {
  const photo = face.kind === 'word' && word(face.word).picture.kind === 'photo';
  return (
    <div className={photo ? 'ew-sticker ew-sticker--badge' : 'ew-sticker'}>
      <FaceArt face={face} photos={photos} badge={photo} />
    </div>
  );
}
