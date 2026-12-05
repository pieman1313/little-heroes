# Little Heroes

Wordless, superhero-flavored tablet games for a 4-year-old. One installable web app (PWA) with six games, hosted on GitHub Pages and working fully offline.

Every game targets a skill that matters at this age, needs no reading (and only the English game talks), and runs entirely on the tablet: no accounts, ads, tracking or network calls.

**Live app:** https://pieman1313.github.io/little-heroes/ (once the foundation is merged)

## The games

| # | Game | World (mood borrowed from) | What it builds |
|---|---|---|---|
| 1 | [Memory Pairs](games/memory-pairs/README.md) | Hero Friends (*Spidey and His Amazing Friends*) | Working memory, focus |
| 2 | [Number Race](games/number-race/README.md) | Pizza Rooftop Race (*Teenage Mutant Ninja Turtles*) | Numbers 1–10, counting on, taking turns |
| 3 | [Drive the Road](games/drive-the-road/README.md) | Night City Drive (*Batman*) | Pre-writing strokes, then the letters of his name |
| 4 | [Letters of My Name](games/letters-of-my-name/README.md) | Power Name (*He-Man and the Masters of the Universe*, Netflix 2021–22) | Letter recognition, recognizing his own name |
| 5 | [Freeze Dance](games/freeze-dance/README.md) | Lightning Freeze (*The Flash*) | Self-control, listening, moving his body |
| 6 | [English Words](games/english-words/README.md) | Hello Hero (the hero bases of all five shows) | First English words by ear, understanding before speaking |

The worlds are original: they borrow each show's kind of hero, setting and mood, never its characters, names, logos, music or look. See [Themes and art](docs/themes-and-art.md).

## How it fits together

- **One app, six games.** He opens one icon and sees one big picture tile per game. Why one app and not five: [Architecture → One app or five?](docs/architecture.md#one-app-or-five)
- **Foundation first.** The [foundation](app/README.md) builds the app shell, the shared kit, the parent area, offline support and deployment. Each game is then a self-contained folder in `games/`, built in its own session and pull request.
- **Personal things stay on the tablet.** The child's name and any photos (family, his own toys) are entered in the parent area on the device and never leave it. Nothing personal belongs in this repo.

## Build order

1. **Foundation**: build [app/README.md](app/README.md). Once it's merged, the app is live, installable, and shows a placeholder tile for each game.
2. **Games**: one session per game, in any order or in parallel. Each follows its own README and changes only its own folder.

Each part's README starts with its status.

## For each build session

Read these first, in order:

1. This README
2. [docs/design-principles.md](docs/design-principles.md): the rules every game follows
3. [docs/themes-and-art.md](docs/themes-and-art.md): the art style, and what we may and may not draw
4. [docs/architecture.md](docs/architecture.md): the stack, folder layout, game contract and shared kit
5. The README of the part you're building

Then work on a `feature/<name>` branch, stay inside your folder, and open a pull request when your README's acceptance criteria are met. CI must pass; merging to `main` deploys.

## Development

Once the foundation is in:

```bash
npm install
npm run dev          # local dev server; #/dev/kit shows every kit component
npm run lint         # ESLint and the Prettier check (npm run format fixes formatting)
npm run typecheck    # TypeScript
npm test             # unit tests (Vitest)
npm run test:e2e     # end-to-end tests (Playwright, on a production build)
npm run build        # production build
npm run icons        # regenerate the app icons from public/icon.svg
```

The first `npm run test:e2e` on a machine needs the test browsers: `npx playwright install chromium webkit`.

## Using it on a tablet

[docs/install-on-tablet.md](docs/install-on-tablet.md) covers installing on an iPad or Android tablet, keeping him inside the app, and updates.
