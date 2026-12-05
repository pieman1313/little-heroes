import { theme } from '@kit';

/** The twelve chest emblems. Every hero has their own, so no two are told apart by color alone. */
export const EMBLEMS = [
  'star',
  'moon',
  'leaf',
  'drop',
  'bolt',
  'heart',
  'snowflake',
  'flame',
  'gear',
  'flower',
  'cloud',
  'sun',
] as const;
export type Emblem = (typeof EMBLEMS)[number];

export const MASKS = ['band', 'wings', 'goggles', 'visor'] as const;
export type MaskShape = (typeof MASKS)[number];

export const HAIRS = ['tuft', 'spiky', 'puffs', 'curly', 'bob', 'bun'] as const;
export type HairStyle = (typeof HAIRS)[number];

/** Everything a hero friend's picture is drawn from. */
export interface HeroLook {
  /** Main suit color. */
  suit: string;
  /** Cape and boots. */
  accent: string;
  mask: MaskShape;
  maskColor: string;
  emblem: Emblem;
  emblemColor: string;
  skin: string;
  hair: HairStyle;
  hairColor: string;
}

export interface Hero extends HeroLook {
  /** Named after the hero's emblem. */
  id: Emblem;
}

const { cloud, sky, skyDeep, sun, orange, coral, berry, grape, mint, grass } = theme.colors;

/** Hero Friends' own colors, on top of the kit's. */
export const palette = {
  teal: '#1fb5b0',
  pink: '#ff8fc7',
  lime: '#b5e04a',
  navy: '#2b4fa8',
  /** The dark mask of a look-alike. */
  dusk: '#26306b',
  park: '#9fdcff',
  meadow: '#8fd16a',
} as const;
const { teal, pink, lime, navy } = palette;

const skin = ['#f9d4b4', '#e8b48a', '#c98d5e', '#9a6440', '#6e4428'] as const;
const hair = {
  black: '#231a15',
  brown: '#5b3a26',
  dark: '#3b2418',
  auburn: '#a4532b',
  blond: '#e9b949',
} as const;

/**
 * The team: twelve original kid heroes. Each has a unique mix of suit color, mask shape and
 * chest emblem; masks, capes and boots share the accent color.
 */
export const HEROES: readonly Hero[] = [
  {
    id: 'star',
    suit: sun,
    accent: grape,
    mask: 'band',
    maskColor: grape,
    emblem: 'star',
    emblemColor: coral,
    skin: skin[0],
    hair: 'tuft',
    hairColor: hair.brown,
  },
  {
    id: 'moon',
    suit: grape,
    accent: mint,
    mask: 'goggles',
    maskColor: mint,
    emblem: 'moon',
    emblemColor: sun,
    skin: skin[3],
    hair: 'puffs',
    hairColor: hair.black,
  },
  {
    id: 'leaf',
    suit: grass,
    accent: orange,
    mask: 'wings',
    maskColor: orange,
    emblem: 'leaf',
    emblemColor: cloud,
    skin: skin[1],
    hair: 'spiky',
    hairColor: hair.blond,
  },
  {
    id: 'drop',
    suit: sky,
    accent: navy,
    mask: 'visor',
    maskColor: navy,
    emblem: 'drop',
    emblemColor: cloud,
    skin: skin[0],
    hair: 'bob',
    hairColor: hair.black,
  },
  {
    id: 'bolt',
    suit: mint,
    accent: coral,
    mask: 'band',
    maskColor: coral,
    emblem: 'bolt',
    emblemColor: sun,
    skin: skin[4],
    hair: 'curly',
    hairColor: hair.black,
  },
  {
    id: 'heart',
    suit: berry,
    accent: sun,
    mask: 'goggles',
    maskColor: sun,
    emblem: 'heart',
    emblemColor: cloud,
    skin: skin[2],
    hair: 'bun',
    hairColor: hair.dark,
  },
  {
    id: 'snowflake',
    suit: skyDeep,
    accent: cloud,
    mask: 'wings',
    maskColor: cloud,
    emblem: 'snowflake',
    emblemColor: cloud,
    skin: skin[1],
    hair: 'tuft',
    hairColor: hair.auburn,
  },
  {
    id: 'flame',
    suit: orange,
    accent: skyDeep,
    mask: 'visor',
    maskColor: skyDeep,
    emblem: 'flame',
    emblemColor: sun,
    skin: skin[3],
    hair: 'spiky',
    hairColor: hair.black,
  },
  {
    id: 'gear',
    suit: teal,
    accent: berry,
    mask: 'goggles',
    maskColor: berry,
    emblem: 'gear',
    emblemColor: cloud,
    skin: skin[0],
    hair: 'curly',
    hairColor: hair.auburn,
  },
  {
    id: 'flower',
    suit: pink,
    accent: grass,
    mask: 'wings',
    maskColor: grass,
    emblem: 'flower',
    emblemColor: sun,
    skin: skin[4],
    hair: 'puffs',
    hairColor: hair.black,
  },
  {
    id: 'cloud',
    suit: lime,
    accent: navy,
    mask: 'visor',
    maskColor: navy,
    emblem: 'cloud',
    emblemColor: cloud,
    skin: skin[1],
    hair: 'bun',
    hairColor: hair.blond,
  },
  {
    id: 'sun',
    suit: coral,
    accent: mint,
    mask: 'band',
    maskColor: mint,
    emblem: 'sun',
    emblemColor: sun,
    skin: skin[2],
    hair: 'bob',
    hairColor: hair.dark,
  },
];

/** A look-alike keeps everything but one detail: the chest emblem or the mask's color. */
export type TwinDetail = 'emblem' | 'mask';

/** The look-alike's emblem: always a clearly different shape. */
const TWIN_EMBLEM: Record<Emblem, Emblem> = {
  star: 'heart',
  moon: 'star',
  leaf: 'flower',
  drop: 'leaf',
  bolt: 'star',
  heart: 'moon',
  snowflake: 'sun',
  flame: 'drop',
  gear: 'flower',
  flower: 'gear',
  cloud: 'moon',
  sun: 'snowflake',
};

/** Relative luminance (0–1) of a `#rrggbb` color. */
export function luminance(hex: string): number {
  const value = Number.parseInt(hex.slice(1), 16);
  const channel = (byte: number) => {
    const c = byte / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return (
    0.2126 * channel((value >> 16) & 255) +
    0.7152 * channel((value >> 8) & 255) +
    0.0722 * channel(value & 255)
  );
}

/** WCAG contrast ratio of two `#rrggbb` colors, from 1 to 21. */
export function contrast(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (light + 0.05) / (dark + 0.05);
}

/** The two masks a look-alike can switch to: whichever stands out more from the original. */
const TWIN_MASKS = [palette.dusk, cloud] as const;

/**
 * A look-alike of `hero`. A mask look-alike swaps a light mask for a dark one or the other
 * way round, so the difference shows in lightness too, not only in hue.
 */
export function twinLook(hero: HeroLook, detail: TwinDetail): HeroLook {
  if (detail === 'emblem') return { ...hero, emblem: TWIN_EMBLEM[hero.emblem] };
  const [dark, light] = TWIN_MASKS;
  const maskColor =
    contrast(hero.maskColor, dark) >= contrast(hero.maskColor, light) ? dark : light;
  return { ...hero, maskColor };
}
