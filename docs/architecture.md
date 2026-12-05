# Architecture

## One app or five?

One app. All five games ship inside one installable PWA whose home screen is a menu of picture tiles.

- **Separate repos wouldn't separate anything.** Every GitHub Pages project site of an account is served from the same origin (`https://pieman1313.github.io/<repo>/`). Five repos would still be five apps on one origin, told apart only by their path. One repo is simpler to build, test and deploy.
- **One install, one setup.** The child's name and photos are entered once and every game uses them. Separate home-screen apps can't reliably share that data on an iPad.
- **One home screen for him.** He gets one icon and his own picture menu, and can switch games without a grown-up.
- **Offline as a whole.** One service worker precaches everything, so every game works on a plane or in the car.
- **Still built independently.** Each game is a self-contained folder that the app discovers on its own, so sessions can build games in parallel without touching shared files.

## Stack

| Concern | Choice |
|---|---|
| Build | Vite, TypeScript (strict), React |
| PWA | `vite-plugin-pwa` (Workbox, generated service worker); icons generated from one SVG with `@vite-pwa/assets-generator` |
| Rendering | DOM and inline SVG, animated with CSS transforms and the Web Animations API. No game engine, no canvas library. |
| Input | Pointer Events with pointer capture |
| Sound | Web Audio API. All sound effects and music are synthesized in code; no audio files. |
| Storage | IndexedDB through `idb-keyval` |
| Routing | Hash routes (`#/`, `#/play/<game-id>`, `#/parent/...`), so deep links work offline and on GitHub Pages without server rewrites |
| Fonts | Bundled from npm (`@fontsource/*`); no font CDNs |
| Tests | Vitest for logic; Playwright (WebKit and Chromium, iPad landscape viewport, touch) end to end |
| Quality | ESLint, Prettier, `tsc --noEmit` |
| CI/CD | GitHub Actions: checks on every pull request; build and deploy to GitHub Pages on every push to `main` |

Use current stable versions. Keep dependencies few: everything ships to a child's tablet.

## Folder layout

```
little-heroes/
├── index.html
├── vite.config.ts
├── package.json
├── app/                     # shell: home screen, routing, parent area, PWA registration
├── kit/                     # shared building blocks for games (import from '@kit')
├── games/
│   ├── memory-pairs/
│   │   ├── README.md        # the spec
│   │   ├── index.ts         # GameModule export: the only file the app imports
│   │   ├── Game.tsx         # the game screen, lazy-loaded
│   │   ├── Tile.tsx         # home-screen tile art
│   │   ├── *.test.ts        # unit tests
│   │   └── *.e2e.ts         # Playwright tests
│   ├── number-race/
│   ├── drive-the-road/
│   ├── letters-of-my-name/
│   └── freeze-dance/
├── public/                  # icons and other static files
├── docs/
└── .github/workflows/
```

## The game contract

The app finds games with `import.meta.glob('/games/*/index.ts', { eager: true })`. A folder with an `index.ts` becomes a tile; there's no shared registry to edit.

```ts
// games/memory-pairs/index.ts
import type { GameModule } from '@kit';
import { Tile } from './Tile';

const game: GameModule = {
  id: 'memory-pairs',                  // same as the folder name
  order: 1,                            // position on the home screen
  title: 'Memory Pairs',               // parent-facing only
  levels: ['3 pairs, peek first', '4 pairs', '6 pairs', '8 pairs', '10 pairs, look-alikes'],
  Tile,                                // home-screen picture, recognizable without words
  pictureSlots: [{ id: 'cards', label: 'Card pictures', max: 10 }],
  load: () => import('./Game'),        // each game is its own chunk
};

export default game;
```

```ts
// kit/types.ts (owned by the foundation)
export interface GameModule {
  id: string;
  order: number;
  title: string;
  levels: string[];                    // parent-facing description of each level, easiest first
  Tile: React.ComponentType;
  pictureSlots?: PictureSlot[];
  load: () => Promise<{ default: React.ComponentType<GameProps> }>;
}

export interface PictureSlot {
  id: string;
  label: string;                       // shown in the parent area
  max: number;
}

export interface GameProps {
  exit: () => void;                    // back to the home screen
}
```

Until a game is built, the foundation leaves a placeholder (`index.ts`, `Tile.tsx`, `Game.tsx`) in its folder that shows a "coming soon" picture. The game's session replaces it.

## The kit

Everything games share lives in `kit/` and is imported from `@kit`. The foundation builds it; games use it rather than re-implementing it.

| Export | What it does |
|---|---|
| `GameStage` | Full-screen stage for a game: landscape layout, safe-area padding, touch hardening, and a "turn the tablet" picture in portrait |
| `HomeButton` | House button in the top-left corner. It exits after a 1-second hold (a ring fills up), so stray taps don't end the game. |
| `HintHand` | Animated hand that demonstrates a tap, or a drag along a path, twice, then fades; any touch hides it |
| `Celebration` | Stars or confetti burst with a matching sound; `size="small"` or `"big"` |
| `AllDone` | End-of-round screen: a big celebration, then a play-again button and a home button |
| `sfx.play(name)` | Synthesized sound effects: `tap`, `pop`, `flip`, `match`, `snap`, `boing`, `whoosh`, `hop`, `tick`, `chime`, `fanfare`, `freeze`, `thaw` |
| `getAudio()` | The shared, unlocked `AudioContext` with master and music gain nodes, for games that make their own sound |
| `useProfile()` | `{ childName, words }`: the child's name and extra words (family names) from the parent area, normalized as described below |
| `usePictures(gameId, slotId)` | Object URLs of the photos assigned to a picture slot; `[]` when there are none |
| `useProgress(gameId, levelCount)` | `{ level, setLevel, recordRound(result) }`, where `result` is `'great' \| 'ok' \| 'hard'`. Up after 3 great rounds in a row, down after 2 hard ones; persisted. |
| `useGameSettings(gameId, defaults)` | A small persisted settings object for a game |
| `useIdle(ms, onIdle)` | Calls back after `ms` without a touch |
| `useWakeLock(active)` | Keeps the screen on while `active` (Screen Wake Lock API, where available) |
| `useReducedMotion()` | `true` when calmer animations are preferred |
| `random(seed?)`, `shuffle(items, rng)` | Seedable randomness; a `seed` URL parameter fixes it for tests |
| `theme` | Shared tokens: outline color and width, radii, shadows, celebration palette, z-index layers |

### Names and Romanian letters

`useProfile()` returns names ready to use:

- Upper-cased with Romanian rules (`toLocaleUpperCase('ro-RO')`) and NFC-normalized.
- Cedilla `Ş`/`Ţ` (which some keyboards produce) becomes the correct comma-below `Ș`/`Ț` (U+0218, U+021A).
- Spaces and hyphens are kept as separators; each game decides how to show them.
- `Ă Â Î Ș Ț` are letters of their own, not decorated variants: a game that matches letters treats `Ș` and `S` as different.

## Storage

Everything personal stays in the tablet's IndexedDB, under these keys:

| Key | Contents |
|---|---|
| `profile` | `{ childName: string, words: string[] }` |
| `pictures` | `{ id, blob, createdAt }[]`: photos cropped square, downscaled to 800 px and re-encoded as JPEG or WebP |
| `slots:<gameId>:<slotId>` | Ids of the pictures assigned to a slot, in order |
| `progress:<gameId>` | `{ level, recent }`: the current level and the last few round results |
| `settings` | `{ volume, musicVolume, dailyMinutes? }` |
| `game:<gameId>:<key>` | Anything else a game needs to remember; keep it small |

On first launch the app asks for persistent storage (`navigator.storage.persist()`). On an iPad, apps added to the Home Screen aren't subject to Safari's 7-day data clean-up, but deleting the app deletes its data.

## Offline and updates

- The service worker precaches the whole app (every game, font and icon), so after the first launch everything works offline.
- Updates never interrupt play. When a new version is waiting, the app applies it only while the home screen is showing, or at the next launch. The child never sees an update prompt.

## Tablet details

- Game surfaces use `touch-action: none`, everything else `touch-action: manipulation`. No overscroll bounce or pull-to-refresh, no text selection, callouts or context menus, and iOS `gesturestart` (pinch) is prevented.
- Drags follow one pointer (`pointerId` plus `setPointerCapture`) and ignore any others.
- Design for landscape from 1024 × 768 to 1366 × 1024 CSS px (iPads) and common Android tablets. iPadOS ignores the manifest's orientation lock, so in portrait `GameStage` shows a "turn the tablet" picture.
- Respect the safe-area insets.
- Audio unlocks on the first tap (iOS requires a user gesture). Where supported, the kit sets `navigator.audioSession.type = 'playback'` so sound still plays when the iPad is in silent mode.
- Animate only `transform` and `opacity`, and aim for 60 fps on an entry-level iPad.

## Testing

- Unit tests (Vitest) sit next to the code as `*.test.ts`. Keep game logic in plain TypeScript (reducers, pure functions) so it's testable without React.
- End-to-end tests (Playwright) sit in each game's folder as `*.e2e.ts` and run on WebKit and Chromium with an iPad landscape viewport and touch.
- Randomness goes through the kit's seedable `random`, so tests fix it with a `seed` URL parameter.
- Before a pull request: `npm run lint`, `npm run typecheck`, `npm test`, `npm run test:e2e`, `npm run build`.

## Deployment

- GitHub Pages with the "GitHub Actions" source. The deploy workflow builds with Vite's `base` set to `/<repository name>/` and publishes `dist/`.
- Live at https://pieman1313.github.io/little-heroes/.
- Pull requests run the checks only; every merge to `main` deploys.

## Working in parallel

- One session and one branch per part: `feature/foundation` first, then `feature/<game-id>`.
- A game session changes only its own folder; the app picks the game up automatically.
- If a game needs something the kit lacks, solve it inside the game folder first. If it's truly shared, keep the kit change small and backward compatible, update the kit table above, and say so in the pull request.
