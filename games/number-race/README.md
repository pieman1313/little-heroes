# Number Race: "Pizza Rooftop Race"

**Status:** Done

A board game for two: spin, then hop your ninja along a straight track of numbered rooftops to the pizza.

- **Builds:** number sense (which numbers come next, which are bigger), recognizing the numerals 1–10 (later 20), counting on, taking turns, and losing gracefully.
- **World:** Pizza Rooftop Race: original ninja kids racing across city rooftops at sunset to a giant pizza. Mood borrowed from *Teenage Mutant Ninja Turtles*; follow the rules in [Themes and art](../../docs/themes-and-art.md).
- **Picture slot:** `players` (max 4): photos (him, a parent) offered as extra tokens on the pick screen.
- **Levels** (for `index.ts`): `['1–10, spinner 1–2, dots', '1–10, spinner 1–2', '1–10, spinner 1–3', '1–20, spinner 1–2', '1–20, spinner 1–3']`

## Why it's built this way

In studies by Siegler and Ramani (2008, 2009), preschoolers who played a few short sessions of a simple numbered race game got better at numbers. What made it work:

- the squares are numbered and laid out in **one straight line, left to right**, so bigger numbers are farther along;
- the spinner gives **1 or 2**, so moves are small;
- the child **says the number of each square as he lands on it** ("six, seven!"), rather than counting "one, two".

Keep all three. The app can't speak, so it makes every hop its own tap and shows each square's number big as the token lands; the adult prompts him to say it.

## How it plays

1. **Pick ninjas.** Each player taps a ninja from a row of four, plus any `players` photos and a robot-ninja for the computer. A big glowing ring shows whose pick it is.
2. **The board.** Rooftop squares in a straight row across the screen, numbered from 1 in big numerals, with a start platform on the left and a giant pizza on the last roof. Both tokens start on the platform.
3. **Spin.** The active player's spinner glows; he taps it. It spins for about 1.5 s (`tick`) and stops on a number, shown as dots and a numeral.
4. **Hop.** The active token pulses. Each tap on it makes it hop one square forward (`hop`), and the square's number pops up big for a moment. It takes exactly as many hops as the spin; extra taps do nothing.
5. The turn passes automatically: the ring moves and the other spinner glows.
6. **Finish.** The first token to reach the last square jumps onto the pizza; a spin that would go past it just lands on it. Both ninjas get a slice and munch happily, the winner on top (`Celebration size="big"`), then `AllDone`.

**Playing alone:** a player who picks the robot-ninja is the computer. It spins and hops on its own, at the same pace and with the same number pop-ups, so he can watch and say its numbers too.

## Levels

The race is luck, not skill, so levels don't change automatically: the parent sets them, and the game never calls `recordRound`.

| Level | Track | Spinner | Dots under numerals |
|---|---|---|---|
| 1 | 1–10 | 1–2 | Yes |
| 2 | 1–10 | 1–2 | No |
| 3 | 1–10 | 1–3 | No |
| 4 | 1–20 | 1–2 | No |
| 5 | 1–20 | 1–3 | No |

With 20 squares the track stays one straight line; the view scrolls to follow the active token and keeps both tokens in view when it can.

## Help without words

- First game: `HintHand` taps the spinner, then taps the token for each hop.
- Idle for 8 s: whatever is next (spinner or token) bounces, then `HintHand` shows it.

## Art

- Four original ninja kids with hoods, masks and sashes, in green, yellow, pink and teal (not the blue/red/orange/purple set), each with a different chest emblem so they're told apart without color. A friendly robot-ninja for the computer.
- Poses: idle, hop (squash and stretch), win (a flip), munch.
- Rooftops in two alternating colors, with numerals in a big, clear font (at least 64 px); at level 1, dice-style dots under each numeral.
- Spinner: a round dial in halves (1, 2) or thirds (1, 2, 3), with dots and numerals and a clear pointer.
- Background: a sunset city skyline; the pizza steams gently.

## Technical notes

- Keep the turn logic in a reducer, unit-tested without React: `picking → spinning → hopping(remaining) → nextTurn → finished`, including the computer player and reaching the end with hops to spare.
- Hops are arcs with squash and stretch via the Web Animations API (about 350 ms); the next hop waits until the token lands.
- The spinner uses the kit's seeded `random`, so tests are deterministic.
- Two tokens on the same square stand side by side.
- Remember the last picked ninjas with `useGameSettings`.

## Acceptance criteria

- [x] The track is one straight row, numbered and increasing left to right, at both lengths.
- [x] One tap = one hop; the number of hops equals the spin; extra taps do nothing.
- [x] Turns alternate automatically, and the active player is always obvious.
- [x] Reaching the pizza ends the game with both ninjas celebrating.
- [x] The robot-ninja plays its turns by itself.
- [x] Photo tokens from the `players` slot can be picked.
- [x] Unit tests for the reducer; an e2e test that plays a whole game with a fixed seed.

## Not in v1

- Three or four players.
- Tapping the spinner's dots to count them.

## How it was built

Choices made where the spec left room:

- **Code map:** `race.ts` is the reducer (`picking → ready → spinning → hopping → nextTurn → finished`) with the robot's moves (`nextRobotMove`) and the pacing; `layout.ts` places the track and moves the view; `motion.ts` has the hop arcs and the spinner's math; `Game.tsx` wires them to the kit; `art.tsx` holds every drawing.
- **One tap, one hop:** a tap while the token is still in the air waits and hops as soon as it lands, so quick taps are never lost; taps beyond the spin do nothing. The token's tap area reaches back over the square it hops from.
- **Spinner:** the dial turns under a fixed pointer and stops with the result upright under it, so the numeral and dots are easy to read. As he hops, the result's dots dim one by one.
- **Whose turn:** the big ring sits around the active player's spinner, the other spinner dims, and the active token has a glow under it.
- **Pick screen:** a picked token can't be picked by the other player. Whoever picks the robot-ninja is the computer, in either seat. The ninja each seat picked last time bounces gently as a suggestion.
- **Play again** keeps the same players and lets the other player start.
- **The end:** the winner flips on top of the pizza, the other ninja jumps to the rooftop next to it, and both munch a slice; then `AllDone`.
- **Hints:** the first race after opening the game shows the spinner tap, then the hops (the hand taps as many times as the spin). After 8 s idle, the next target bounces and the hand shows it, on the pick screen too.
- **Tests:** `race.test.ts`, `layout.test.ts` and `motion.test.ts`; `number-race.e2e.ts` plays a whole seeded race against the robot, checks the 20-rooftop track and photo tokens. The e2e test reads `data-phase`, `data-turn`, `data-square`, `data-at` and `data-spin`, never visible text.
