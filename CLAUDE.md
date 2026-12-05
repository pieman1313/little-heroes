# Little Heroes: notes for Claude Code sessions

Wordless tablet games for a 4-year-old, shipped as one offline PWA on GitHub Pages. The READMEs are the spec.

Before changing anything, read `README.md`, `docs/design-principles.md`, `docs/themes-and-art.md`, `docs/architecture.md`, and the README of the part you're building: `app/README.md` for the foundation, `games/<game-id>/README.md` for a game.

## Rules

- Work on a branch (`feature/foundation`, `feature/<game-id>`), never directly on `main`: `main` deploys to GitHub Pages.
- A game session changes only `games/<game-id>/`. If the shared kit truly needs a change, keep it small and backward compatible, and call it out in the pull request.
- All art is original SVG made in code. Never add characters, names, logos, music or sound clips from TV shows, films or games, or anything drawn to look like them. See `docs/themes-and-art.md`.
- Nothing personal in the repo: no child's name, photos or family details. Those are entered on the tablet and stay there.
- Nothing for the child to read, and no speech, recorded or synthesized, with one exception: English Words speaks English from clips generated in development and shipped with the app (see its README). Everywhere else: pictures, motion and sound effects only.
- No runtime network requests except to the app's own origin: no analytics, ads, font CDNs or external APIs.
- Before opening a pull request, `npm run lint`, `npm run typecheck`, `npm test`, `npm run test:e2e` and `npm run build` pass, and the pull request lists your README's acceptance criteria, checked.
- When you finish, set the **Status** line at the top of your README to Done, and update any doc your work changed.
