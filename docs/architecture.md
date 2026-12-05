# Architecture

## One app or five?

One app. All the games ship inside one installable PWA whose home screen is a menu of picture tiles.

- **Separate repos wouldn't separate anything.** Every GitHub Pages project site of an account is served from the same origin (`https://pieman1313.github.io/<repo>/`). Five repos would still be five apps on one origin, told apart only by their path. One repo is simpler to build, test and deploy.
- **One install, one setup.** The child's name and photos are entered once and every game uses them. Separate home-screen apps can't reliably share that data on an iPad.
- **One home screen for him.** He gets one icon and his own picture menu, and can switch games without a grown-up.
- **Offline as a whole.** One service worker precaches everything, so every game works on a plane or in the car.
- **Still built independently.** Each game is a self-contained folder that the app discovers on its own, so sessions can build games in parallel without touching shared files.

## Stack

| Concern | Choice |
|---|---|
| Build | Vite 8, TypeScript 6 (strict), React 19. TypeScript stays on 6.0 until typescript-eslint supports 7. |
| PWA | `vite-plugin-pwa` (Workbox, generated service worker); icons generated from `public/icon.svg` with `@vite-pwa/assets-generator` (`npm run icons`; the PNGs are committed) |
| Rendering | DOM and inline SVG, animated with CSS transforms and the Web Animations API. No game engine, no canvas library. |
| Input | Pointer Events with pointer capture |
| Sound | Web Audio API. All sound effects and music are synthesized in code; no audio files, except English Words' MP3 voice clips, precached like everything else. |
| Storage | IndexedDB through `idb-keyval` |
| Routing | Hash routes (`#/`, `#/play/<game-id>`, `#/parent/...`), so deep links work offline and on GitHub Pages without server rewrites |
| Fonts | Bundled from npm (`@fontsource/*`); no font CDNs. The app ships Andika (`theme.font.letters`), Latin and Latin Extended subsets only, which has every Romanian letter. |
| Tests | Vitest for logic; Playwright (WebKit and Chromium, iPad landscape viewport, touch) end to end |
| Quality | ESLint (typescript-eslint, react-hooks), Prettier (checked by `npm run lint`), `tsc -b` |
| CI/CD | GitHub Actions: checks on every pull request; build and deploy to GitHub Pages on every push to `main` |

Use current stable versions. Keep dependencies few: everything ships to a child's tablet.

## Folder layout

```
little-heroes/
├── index.html
├── vite.config.ts           # also the Vitest config
├── playwright.config.ts
├── pwa-assets.config.ts     # `npm run icons`
├── package.json
├── app/                     # shell: home screen, routing, parent area, PWA registration
│   ├── home/                # his menu, the gear and the parent gate
│   ├── play/                # opens a game: lazy loading, loading star, errors
│   ├── parent/              # the grown-ups' pages
│   ├── strings.ts           # every parent-facing text, for translation
│   └── *.e2e.ts             # the app's own Playwright tests
├── kit/                     # shared building blocks for games (import from '@kit')
├── e2e/helpers.ts           # Playwright helpers for every test: openApp, holdHome, …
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
│   ├── freeze-dance/
│   └── english-words/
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
  howToPlay: [                         // parent-facing: shown on the game's page under Games
    'Tap two cards to turn them over. A matching pair joins the team along the bottom.',
    'Hold the house in the top-left corner for a second to go back to the games.',
  ],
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
  howToPlay: string[];                 // parent-facing: how it's played, a few short items
  levelChange?: 'manual' | Partial<LevelRule>; // see below; left out: up after 3 great, down after 2 hard
  uses?: GameUses;                     // parent-facing: how it uses the name, words, music
  Tile: React.ComponentType;
  pictureSlots?: PictureSlot[];
  load: () => Promise<{ default: React.ComponentType<GameProps> }>;
  parentPanel?: () => Promise<{ default: React.ComponentType }>; // its own grown-up settings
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

Until a game is built, the foundation leaves a placeholder (`index.ts`, `Tile.tsx`, `Game.tsx`) in its folder that shows a "coming soon" picture: the world's tile behind the kit's `SleepingHero`, and the home button. The game's session replaces it. `app/games.test.ts` checks every folder against this contract (id matches the folder, unique slot ids, at least one level…), so a mistake fails `npm test` instead of showing up on the tablet.

`levelChange` tells the parent area how the level moves, so a game's page can explain it: leave it out for the usual rule (up after 3 great rounds in a row, down after 2 hard ones), give `{ upAfter, downAfter }` for other streaks (and pass the same rule to `useProgress`), or `'manual'` when only the parent sets the level. `uses` says, in one short sentence each, how the game uses the shared settings: `name` and `words` (Child page) and `music` (Sound page). The game's page shows them with their current values, along with the volume and play time that every game uses, and the Child and Sound pages list the games that use them.

`parentPanel` is for settings only this game has (English Words' word groups, for example): a component loaded when the game's page in the parent area opens, shown below the level. It renders `<section className="card">` blocks with the parent area's classes (`button`, `button--primary`, `muted`, `toggle`, `field`, `chips`) and keeps its data with `useGameSettings`.

`howToPlay` (required, a placeholder's too) is for a grown-up seeing the game for the first time (a parent, a grandparent): a few short items in plain English about what the child does, what the grown-up can do along, how help appears and how the game ends. The parent area lists it on the game's page under Games, with a note that every game is left by holding the house; text never appears on the child's screens.

Each tile is an `<svg>` that fills its card (about 1.4 : 1 landscape); the placeholder tiles use a `0 0 280 200` viewBox with `preserveAspectRatio="xMidYMid slice"`.

## The kit

Everything games share lives in `kit/` and is imported from `@kit`. The foundation builds it; games use it rather than re-implementing it.

| Export | What it does |
|---|---|
| `GameStage` | Full-screen stage for a game: landscape layout, safe-area padding, touch hardening, and a "turn the tablet" picture in portrait. `background` is a CSS background that bleeds to the screen edges; children are laid out inside the safe area. |
| `useStageSize()` | Inside a `GameStage`: the safe area's `{ width, height }` in CSS px, updated on resize, for sizing cards, tracks and roads |
| `HomeButton` | House button in the top-left corner: `<HomeButton onExit={exit} />`. It exits after a 1-second hold (a ring fills up), so stray taps don't end the game; a quick tap only makes it wiggle, a hint that it wants a hold. |
| `HintHand` | Animated hand that demonstrates a tap (`gesture="tap" at={target}`), or a drag along a path (`gesture="drag" path={[from, …, to]}`), twice, then fades; any touch hides it. Targets are points in the container's CSS px, elements or refs. Mount it to show a hint, with a new `key` to show another; `onDone` fires when it's gone. |
| `Celebration` | Stars or confetti burst with a matching sound (`chime` or `fanfare`); `size="small"` or `"big"`, optional `at` (origin), `sound`, `onDone`. Give it a new `key` to celebrate again. |
| `AllDone` | End-of-round screen: a big celebration, then a play-again button and a home button (`onPlayAgain`, `onHome`), which appear after 1.4 s so stray taps can't hit them |
| `SleepingHero` | A little hero asleep on a cloud (`color`, `accent`), for resting screens: the placeholders and used-up play time |
| `sfx.play(name, volume?)` | Synthesized sound effects, each under 400 ms: `tap`, `pop`, `flip`, `match`, `snap`, `boing`, `whoosh`, `hop`, `tick`, `chime`, `fanfare`, `freeze`, `thaw` (`SFX_NAMES`). `volume` (0–1) scales it below the parent's volume. |
| `getAudio()` | `{ ctx, master, music }`: the shared `AudioContext` with master and music gain nodes, for games that make their own sound. Connect effects to `master` and music to `music`. The app unlocks it on the first tap and pauses it while the app is hidden. |
| `useProfile()` | `{ childName, words }`: the child's name and extra words (family names) from the parent area, normalized as described below |
| `normalizeName(text)`, `normalizeWords(list)` | The same normalization, for a game's own words (MAMA, TATA, ANA) |
| `usePictures(gameId, slotId)` | Object URLs of the photos assigned to a picture slot; `[]` when there are none |
| `useProgress(gameId, levelCount, rule?)` | `{ level, setLevel, recordRound(result, note?) }`, where `result` is `'great' \| 'ok' \| 'hard'`. Up after 3 great rounds in a row, down after 2 hard ones (or `rule`'s `{ upAfter, downAfter }`); persisted. `level` is 1-based: 1 is `levels[0]`. `note` is a short parent-facing sentence about the round ("Left the road 3 times, mostly on the circle."), shown on the game's page. |
| `averageResult(results)` | Rates a round from the ratings of its parts (shapes, words): the rounded average |
| `useGameSettings(gameId, defaults)` | A small persisted settings object for a game: `const [settings, update] = useGameSettings(id, { … })`. `defaults` must be plain JSON; `update(patch)` saves at once. |
| `useIdle(ms, onIdle, active?)` | Calls back after `ms` without a touch, and again every `ms` while it stays idle; paused while the app is hidden or `active` is false |
| `useWakeLock(active)` | Keeps the screen on while `active` (Screen Wake Lock API, where available) |
| `useReducedMotion()` | `true` when calmer animations are preferred |
| `random(seed?)`, `shuffle(items, rng?)`, `randomInt(min, max, rng?)`, `pick(items, rng?)` | Seedable randomness. `random(seed)` always gives the same sequence. With a `seed` URL parameter (`#/play/<id>?seed=4`), each `random()` call hands out a generator derived from it in call order, so a test that opens the same page with the same seed sees the same game every time. |
| `urlParam(name)` | A URL parameter from the hash route's query (`#/play/<id>?debug=letters`) or the page's query string |
| `theme` | Shared tokens: colors, outline color and width, radii, shadows, celebration palette, z-index layers, fonts (`theme.font.letters` is Andika) and the smallest touch target (`minTarget`, 88 px) |

The types `GameModule`, `GameProps`, `PictureSlot`, `RoundResult` and `Point` come from `@kit` too. In development, `npm run dev` and open `#/dev/kit` to see and hear every component.

### Names and Romanian letters

`useProfile()` returns names ready to use:

- Upper-cased with Romanian rules (`toLocaleUpperCase('ro-RO')`) and NFC-normalized.
- Cedilla `Ş`/`Ţ` (which some keyboards produce) becomes the correct comma-below `Ș`/`Ț` (U+0218, U+021A).
- Spaces and hyphens are kept as single separators; each game decides how to show them. Anything else that isn't a letter (digits, punctuation, emoji) is dropped.
- `Ă Â Î Ș Ț` are letters of their own, not decorated variants: a game that matches letters treats `Ș` and `S` as different.

## Storage

Everything personal stays in the tablet's IndexedDB, under these keys:

| Key | Contents |
|---|---|
| `profile` | `{ childName: string, words: string[] }`: the name as the grown-up typed it and the extra words, normalized (games read both through `useProfile`) |
| `pictures` | `{ id, bytes, type, createdAt }[]`, newest first: photos cropped square, downscaled to at most 800 px and re-encoded as JPEG. The bytes are an `ArrayBuffer`, not a `Blob`, because WebKit can't store Blobs in IndexedDB in private browsing (or in Playwright's WebKit). |
| `slots:<gameId>:<slotId>` | Ids of the pictures assigned to a slot, in order |
| `progress:<gameId>` | `{ level, recent, note? }`: the current level (1-based), the round results since it last changed, and the game's note on the last round |
| `settings` | `{ volume, musicVolume, dailyMinutes? }`: volumes from 0 to 1; no play-time limit when `dailyMinutes` is unset |
| `playtime` | `{ day, usedMs, bonusMinutes }`: today's play (counted while a game is open and the app is visible) and the minutes a grown-up added |
| `app` | `{ welcomed }`: the first-launch welcome has been shown |
| `game:<gameId>:<key>` | Anything else a game needs to remember; keep it small. `useGameSettings` uses `game:<gameId>:settings`. |

The database is `little-heroes` with one object store, `kv` (through `idb-keyval`). The app loads every key into memory before its first screen, so the kit's hooks read synchronously, and every change is saved to IndexedDB right away.

On first launch the app asks for persistent storage (`navigator.storage.persist()`). On an iPad, apps added to the Home Screen aren't subject to Safari's 7-day data clean-up, but deleting the app deletes its data.

## Offline and updates

- The service worker precaches the whole app (every game, font and icon), so after the first launch everything works offline. The first install takes control of the page at once (`clientsClaim`), so even the first session can go offline.
- Updates never interrupt play. The service worker is registered in prompt mode (`app/pwa.ts`): a new version downloads in the background and waits. The app looks for one every hour and when it comes back to the foreground. A waiting version is applied once the home screen has been showing for 1.5 s, never during a game, in the parent area or while the parent gate is open (`app/updatePolicy.ts`), or else at the next launch. The child never sees an update prompt.

## Tablet details

- Game surfaces use `touch-action: none`, everything else `touch-action: manipulation`. No overscroll bounce or pull-to-refresh, no text selection, callouts or context menus, and iOS `gesturestart` (pinch) is prevented. `GameStage` sets the CSS on its surface and, while one is mounted, prevents `gesturestart`, multi-finger `touchmove`, `contextmenu`, `selectstart`, `dragstart` and `dblclick` on the document; the viewport meta tag turns off zoom.
- Drags follow one pointer (`pointerId` plus `setPointerCapture`) and ignore any others.
- Design for landscape from 1024 × 768 to 1366 × 1024 CSS px (iPads) and common Android tablets. iPadOS ignores the manifest's orientation lock, so in portrait `GameStage` shows a "turn the tablet" picture.
- Respect the safe-area insets.
- Audio unlocks on the first tap (iOS requires a user gesture). Where supported, the kit sets `navigator.audioSession.type = 'playback'` so sound still plays when the iPad is in silent mode.
- Animate only `transform` and `opacity`, and aim for 60 fps on an entry-level iPad.

## Testing

- Unit tests (Vitest) sit next to the code as `*.test.ts`. Keep game logic in plain TypeScript (reducers, pure functions) so it's testable without React.
- End-to-end tests (Playwright) sit in each game's folder as `*.e2e.ts` and run on WebKit and Chromium with an iPad landscape viewport and touch. They run against a production build served by `vite preview` under `/little-heroes/`, like GitHub Pages. `e2e/helpers.ts` has what most tests need: `openApp(page, '#/play/<id>?seed=1', storage)` opens the app past the first-launch welcome with optional stored values (for example a `profile`), `holdHome(page)` leaves a game, `openParentArea(page)` passes the gate, and `seedStorage`/`readStorage` reach IndexedDB directly.
- Every test starts with empty storage, which is a first launch: the app opens the parent area at Child. `openApp` skips that.
- Each `npm run test:e2e` builds and serves its own copy on ports 4173 and 4174 and never reuses a running server, which could be another worktree's build. To run two worktrees' suites at the same time, give one `E2E_PORT=4273`.
- The app's own e2e tests open every game and only wait for its house button, so they pass whether a game is built or still a placeholder.
- The kit's buttons have accessible names (never shown) for tests to find: `Home` (HomeButton), `Play again` and `Go home` (AllDone). Each home-screen tile is a button named after its game's `title`.
- Randomness goes through the kit's seedable `random`, so tests fix it with a `seed` URL parameter.
- Before a pull request: `npm run lint`, `npm run typecheck`, `npm test`, `npm run test:e2e`, `npm run build`.

## Deployment

- GitHub Pages with the "GitHub Actions" source. The deploy workflow builds with `BASE_PATH=/<repository name>/`, which `vite.config.ts` uses as Vite's `base` and as the manifest's `id`, `start_url` and `scope`, and publishes `dist/`. CI and deploy use the Node version in `.nvmrc`.
- The parent area's About page shows the build's commit hash.
- Live at https://pieman1313.github.io/little-heroes/.
- Pull requests run the checks only; every merge to `main` deploys.

## Working in parallel

- One session and one branch per part: `feature/foundation` first, then `feature/<game-id>`.
- A game session changes only its own folder; the app picks the game up automatically.
- If a game needs something the kit lacks, solve it inside the game folder first. If it's truly shared, keep the kit change small and backward compatible, update the kit table above, and say so in the pull request.
