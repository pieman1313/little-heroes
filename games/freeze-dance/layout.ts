import type { StageSize } from '@kit';

/** The hero drawing's box, in its own units; the hips sit at (130, 196), the soles at 288. */
export const HERO_BOX = { width: 260, height: 300, hipX: 130, hipY: 196, floor: 288 } as const;
/** How far the hero reaches either side of its middle at most (arms out), as a share of its box. */
const HERO_REACH = 0.42;

export interface Circle {
  /** Middle, in CSS px from the safe area's top-left corner. */
  x: number;
  y: number;
  /** Diameter. */
  size: number;
}

export interface HeroBox {
  /** Middle of the feet. */
  x: number;
  /** The floor line the feet stand on. */
  floor: number;
  width: number;
  height: number;
}

export interface Layout {
  hero: HeroBox;
  /** Where the hero waits beside the lightning button, as a move and a scale from `hero`. */
  waiting: { dx: number; scale: number };
  buddy: Circle;
  /** Copy the pose: the big silhouette's card. */
  card: Circle;
  /** The lightning button. */
  button: Circle;
  /** Slow and fast: the big cue in the middle, and where it settles at the top. */
  cue: Circle;
  badge: Circle;
  /** The glowing breath circle, behind the hero's chest. */
  breath: Circle;
}

/**
 * Where everything goes. The tablet stands 2–3 m away, so the hero is most of the screen's
 * height; on Copy the pose it moves right to make room for the silhouette card.
 */
export function layout(stage: StageSize, level: number): Layout {
  const { width: W, height: H } = stage;
  // Everything scales with a 4:3 box that fits: the height on any landscape tablet.
  const u = Math.max(1, Math.min(H, W * 0.75));
  const gap = 0.02 * u;
  const heroHeight = 0.72 * u;
  const heroWidth = (heroHeight * HERO_BOX.width) / HERO_BOX.height;
  const reach = HERO_REACH * heroWidth;
  const floor = H - 0.07 * u - ((HERO_BOX.height - HERO_BOX.floor) / HERO_BOX.height) * heroHeight;
  const buddySize = 0.2 * u;
  const cardSize = 0.46 * u;

  let heroX = W / 2;
  if (level === 2) {
    // [card] [hero] [buddy], centered as a group.
    const total = cardSize + gap + 2 * reach + gap + buddySize;
    const left = (W - total) / 2;
    heroX = left + cardSize + gap + reach;
  }
  const card: Circle = { x: heroX - reach - gap - cardSize / 2, y: H * 0.47, size: cardSize };
  const buddy: Circle = {
    x: heroX + reach + gap + buddySize / 2,
    y: floor - buddySize / 2,
    size: buddySize,
  };

  const buttonSize = Math.min(0.56 * u, 0.42 * W);
  const button: Circle = { x: W / 2, y: H / 2, size: buttonSize };
  // Waiting: smaller, to the left of the button.
  const scale = 0.62;
  const waitX = Math.max(reach * scale + gap, W / 2 - buttonSize / 2 - gap - reach * scale);

  const hipHeight = ((HERO_BOX.floor - HERO_BOX.hipY) / HERO_BOX.height) * heroHeight;
  const chest = floor - hipHeight - 0.2 * heroHeight;

  return {
    hero: { x: heroX, floor, width: heroWidth, height: heroHeight },
    waiting: { dx: waitX - heroX, scale },
    buddy,
    card,
    button,
    cue: { x: W / 2, y: H * 0.45, size: 0.5 * u },
    badge: { x: W / 2, y: 0.12 * u, size: 0.2 * u },
    breath: { x: heroX, y: chest, size: 0.86 * u },
  };
}

/** How far the hero reaches either side of its middle, in CSS px. */
export function heroReach(hero: HeroBox): number {
  return HERO_REACH * hero.width;
}
