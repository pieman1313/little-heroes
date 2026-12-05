# Foundation: app shell, shared kit, PWA and deployment

**Status:** Not started

Build this first. When it's merged, the app is live on GitHub Pages, installs on a tablet, works offline, and shows a placeholder tile for each game. The five game sessions build on it.

First read the root [README](../README.md), [design principles](../docs/design-principles.md), [themes and art](../docs/themes-and-art.md) and [architecture](../docs/architecture.md). Architecture is the contract this part implements: the folder layout, the game contract, the kit and storage. This file lists the work and how to check it.

## 1. Project setup

- Vite + React + TypeScript (strict) at the repo root, with path aliases `@kit` → `kit/` and `@app` → `app/`.
- npm scripts: `dev`, `build`, `preview`, `lint`, `format`, `typecheck`, `test` (Vitest) and `test:e2e` (Playwright).
- ESLint (typescript-eslint, react-hooks) and Prettier.
- Playwright: WebKit and Chromium projects, an iPad landscape viewport (1180 × 820) with `hasTouch: true`, test files matching `**/*.e2e.ts`, running against `vite preview`.
- Extend `.gitignore` for the tooling's output.

## 2. PWA

- `vite-plugin-pwa` with a generated service worker that precaches everything: JS, CSS, SVG, fonts, icons and `index.html`.
- Manifest: name "Little Heroes", short name "Heroes", an explicit `id`, `display: "standalone"`, `orientation: "landscape"`, `start_url` and `scope` inside the base path, and theme and background colors from the kit's `theme`.
- Icons: one original SVG emblem in the sticker style (for example a star on a shield), turned into 192 and 512 px PNGs, a 512 px maskable icon and a 180 px `apple-touch-icon` with `@vite-pwa/assets-generator`, plus the iOS meta tags it recommends.
- Updates: register the service worker in prompt mode and apply a waiting update only while the home screen is showing, or at the next launch. Never reload during a game, and never show a prompt.
- Ask for persistent storage on first launch.

## 3. Deployment

- `.github/workflows/ci.yml`: on pull requests, run lint, typecheck, unit tests, e2e tests and the build.
- `.github/workflows/deploy.yml`: on push to `main`, build with `base` set to `/${{ github.event.repository.name }}/` and deploy with `actions/configure-pages`, `actions/upload-pages-artifact` and `actions/deploy-pages`.
- Turn on Pages with the Actions source: `gh api -X POST repos/{owner}/{repo}/pages -f build_type=workflow` (or Settings → Pages → Source: GitHub Actions).
- Set the repo's website to https://pieman1313.github.io/little-heroes/.

## 4. Home screen (his menu)

- Full screen, colorful and wordless. One big tile per game in `order`, laid out 3 + 2 in landscape. Each tile is the game's `Tile` art on a rounded card that squishes and bounces when tapped.
- Tapping a tile plays a whoosh and opens the game. Games are lazy-loaded; if loading takes more than 300 ms, show a friendly animation.
- A small gear in the top-right corner opens the parent gate.
- Routes: `#/` for home, `#/play/<game-id>`, and `#/parent` with its subpages.

## 5. Parent gate

- Hold the gear for 2 seconds (a ring fills), then type the answer to a sum of two random numbers from 5 to 9 on a number pad. A wrong answer closes the gate.
- Parent-facing text is in English, kept in one strings file so it can be translated later.

## 6. Parent area

These are the only screens with text, sized for adults. Everything is saved to IndexedDB right away (see [Storage](../docs/architecture.md#storage)).

- **Child**: his name, with an upper-case preview that shows Romanian letters correctly, and a list of extra words (family names such as MAMA and TATA) to add and remove.
- **My Pictures**: add photos from the camera or gallery (`<input type="file" accept="image/*">`), crop to a square with a simple drag-to-position step, downscale to 800 px and store them; a grid with delete.
- **Games**: for each game, its levels (the `levels` descriptions, with the current one highlighted; tap one to set it, or reset) and its picture slots (choose photos from My Pictures, reorder, clear).
- **Sound**: master volume and music volume, each with a test sound.
- **Play time** (optional; do this last): minutes per day. When the time is used up, the home screen shows a sleeping hero instead of the tiles until the next day, or until a grown-up adds time.
- **About**: the app version (commit hash), storage used, and install instructions as plain text.
- On first launch, open the parent area at **Child** once, with a skip button.

## 7. The kit

Implement every export in [Architecture → The kit](../docs/architecture.md#the-kit), with unit tests for the logic: name normalization (including `Ş` → `Ș`), the progress rules, seeded shuffling and photo downscaling. Notes:

- **Sound effects** are synthesized with oscillators, noise and envelopes: short (under 400 ms), soft and pleasant. `boing` is friendly, never a buzzer. Volume comes from settings.
- **HintHand** is an SVG hand that taps (with a press-in) or drags along a path, loops twice, then fades out.
- **Celebration** uses CSS or Web Animations particles (stars, confetti) and never flashes more than 3 times per second.
- **AllDone** shows a big celebration, then two big buttons: a circular arrow (play again) and a house (home).
- **GameStage** applies the touch hardening from [Tablet details](../docs/architecture.md#tablet-details) and shows the portrait overlay.

## 8. Placeholder games

In each of the five game folders, add `index.ts`, `Tile.tsx` and `Game.tsx`: a simple themed tile (see [Themes and art](../docs/themes-and-art.md)), the `levels` list and picture slots from the game's README, and a "coming soon" screen with a sleeping hero and the home button. Leave each folder's README as it is.

## Acceptance criteria

- [ ] `npm run lint`, `npm run typecheck`, `npm test`, `npm run test:e2e` and `npm run build` pass locally and in CI.
- [ ] Merging to `main` deploys to https://pieman1313.github.io/little-heroes/.
- [ ] On an iPad (Safari → Add to Home Screen) and an Android tablet (Chrome → Install), the app opens full screen with its icon and works in airplane mode after the first launch.
- [ ] The home screen shows five tiles; each opens its placeholder, and holding the house button for 1 s goes back home.
- [ ] The parent gate, name, words, pictures, picture slots, levels and volume all work and survive closing and reopening the app.
- [ ] No runtime network requests other than to the app's own origin (check the Network panel).
- [ ] No pinch zoom, double-tap zoom, text selection, callouts or pull-to-refresh on the child's screens.
- [ ] An update deployed while a game is open is applied only after going back to the home screen.
- [ ] Unit tests cover the kit's logic; e2e tests cover home → game → home and the parent gate.
- [ ] [docs/architecture.md](../docs/architecture.md) matches what was built; update it wherever the implementation differs.
