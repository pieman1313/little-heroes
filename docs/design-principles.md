# Design principles

These apply to every game. They come from how 4-year-olds learn and how they handle a tablet.

## Wordless

He can't read yet, and the app has no voice, except in English Words, where hearing English is the point. Every game must make sense from pictures, motion and sound alone. English Words adds English speech on top, never text.

- **Show, don't tell.** The first time a game opens, and whenever he's idle for about 8 seconds, an animated hand (the kit's `HintHand`) demonstrates the next move.
- **Make the goal visible.** Empty outlines show where things go; whatever should be touched next gently pulses.
- **Sounds, not speech.** Pops, chimes, whooshes and a short fanfare carry all the feedback.
- **Pictures for navigation.** Big picture tiles and icons: a house for home, a circular arrow for play again. Text appears only in the parent area.
- **The adult is the voice.** Games are designed to be played together, with the adult naming numbers, letters and colors in their own language. In English Words, the game says the English word and the adult echoes it.

## Big targets, simple gestures

- Tap and drag only. No double-tap, pinch, swipe, multi-finger gestures, or long-press (except the deliberate hold on the home button).
- Touch targets of at least 88 × 88 CSS px, bigger where possible, with hit areas larger than the drawing.
- Follow only the first finger on the screen; ignore palms and extra fingers.
- Keep important things away from the screen edges, where hands rest and system gestures live.

## No losing, no timers

- A wrong move gets a friendly "boing" and the piece goes back. Never a buzzer, red cross, sad face or lost life.
- After two misses in a row, help: the right answer glows.
- No countdowns, no time pressure, no game-over screens. In Number Race someone reaches the pizza first, but everyone gets a slice.

## Grows with him

- Each game has levels, described for the parent in its `levels` list.
- Games that can measure how a round went use the kit's `useProgress`: up a level after 3 great rounds in a row, down after 2 hard rounds in a row. Each game defines what "great" and "hard" mean.
- He should succeed most of the time, but not every time.
- The parent can set any game's level by hand.

## Short, with a real ending

- A round lasts 2–5 minutes and ends with the kit's `AllDone` screen: a celebration, then play again or go home.
- No endless modes, streaks, daily rewards, or anything designed to keep him tapping.
- Screen-time guidance at this age is about an hour a day at most (AAP, WHO), ideally shared with an adult.

## Play together

- Prefer mechanics an adult can join: two-player turns, pointing and naming, dancing together.
- A game must work without an adult, and be better with one.

## Make it his

- His name (Letters of My Name, Drive the Road) and photos the parent adds on the tablet (family, his own toys) appear in the games through picture slots.
- These live only on the tablet. See [Architecture → Storage](architecture.md#storage).

## Safe

- Nothing flashes more than 3 times per second, and no full-screen red flashes (photosensitivity).
- No links out of the app, ads, purchases, accounts or analytics. No network requests at runtime except to the app's own origin.
- Camera or microphone only if a game truly needs it, only after the parent turns it on, processed in memory, never recorded or sent anywhere. No v1 game uses either.
- Respect `prefers-reduced-motion` with calmer, shorter animations.
