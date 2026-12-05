/**
 * Shared design tokens. Each game adds its own world palette on top of these.
 * Plain data, no browser APIs: vite.config.ts imports it for the manifest colors.
 */
export const theme = {
  colors: {
    /** Outlines and dark details. */
    ink: '#1d2440',
    paper: '#fff8ec',
    cloud: '#ffffff',
    sky: '#74cdf5',
    skyDeep: '#3a9fe0',
    sun: '#ffd23f',
    orange: '#ff9f43',
    coral: '#ff6b6b',
    berry: '#e8559a',
    grape: '#8c6cf0',
    mint: '#35d0a5',
    grass: '#7ccf5a',
    night: '#1c2453',
    stone: '#e9e1cf',
  },
  /** Sticker outlines: 4–6 px at 1×. */
  outline: { color: '#1d2440', width: 5 },
  radius: { small: 12, medium: 24, large: 36, round: 9999 },
  shadow: {
    /** The flat drop under a sticker or card. */
    sticker: '0 6px 0 rgba(29, 36, 64, 0.22)',
    pressed: '0 2px 0 rgba(29, 36, 64, 0.22)',
    soft: '0 12px 32px rgba(29, 36, 64, 0.18)',
  },
  /** Stars and confetti. No full-screen reds. */
  celebration: ['#ffd23f', '#ff6b6b', '#35d0a5', '#74cdf5', '#8c6cf0', '#ff9f43', '#e8559a'],
  /** Stacking layers inside a GameStage. */
  z: {
    game: 1,
    hud: 10,
    hint: 20,
    celebration: 30,
    overlay: 40,
    portrait: 100,
  },
  font: {
    /** Andika is bundled with the app and has every Romanian letter. */
    letters: "'Andika', 'Avenir Next', system-ui, sans-serif",
    /** Parent area text. */
    ui: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
  },
  /** Smallest touch target on the child's screens, in CSS px. */
  minTarget: 88,
  app: { themeColor: '#74cdf5', backgroundColor: '#74cdf5' },
} as const;

export type Theme = typeof theme;
