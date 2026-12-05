# Drive the Road: "Night City Drive"

**Status:** Done

Steer the hero's car along glowing roads with a finger. The roads are handwriting strokes: lines, curves, a circle, a cross, a square, a triangle, then the letters of his name.

- **Builds:** pencil control before the pencil: smooth finger movement, staying on a path, starting in the right place and going the right way (top to bottom, left to right), and the shapes of the letters in his name.
- **World:** Night City Drive: a caped night hero's sleek car on glowing roads under a big moon. Mood borrowed from *Batman*; follow the rules in [Themes and art](../../docs/themes-and-art.md).
- **Picture slot:** `garage` (max 6): photos, one of which appears inside the garage when the car arrives.
- **Levels** (for `index.ts`): `['Straight lines', 'Waves and curves', 'Circle and cross', 'Square, diagonals, X', 'Triangle and zigzag', 'Letters of his name', 'Whole name and words']`

Tracing on a tablet adds to crayons, play-dough and scissors; it doesn't replace them.

## How it plays

1. A city at night. A wide, glowing road shows the shape to trace, with chevrons pointing the way. The car waits at the start with its headlights on, and the start pulses; the hero's garage (a door with a moon emblem) waits at the end.
2. He puts a finger on the car and drags. The car follows his finger **along the road only**, turning to face where it's going, with a soft engine hum that rises with speed.
3. Stars sit along the road; the car collects them as it passes (`pop`).
4. If his finger leaves the road, the car stops and blinks its hazard lights, a soft light shows on the road's edge where the finger went off, and the car's glow pulses and it bounces now and then to call the finger back (one gentle `boing`, nothing red or flashing). Nothing is lost: it carries on when his finger comes back to the car, and the light fades away.
5. At the end, the garage door rolls up, the car drives in (`fanfare`), and the shape he drove lights up in gold, like a finished drawing. If the parent added `garage` photos, one appears inside the garage.
6. Shapes with several strokes (cross, square, letters) are several roads: when one is done, the next one's start lights up. Strokes always follow standard handwriting order and direction.
7. A round is 4–5 shapes (fewer at the low levels, so he moves up sooner), then `AllDone`. Rounds mix shapes: from level 2 they start with a shape from an earlier level, levels 1–4 end with a first try at the next level's easiest shape, and no shape comes twice in a row.

## Levels

Pre-writing strokes in the order children usually master them, then letters:

| Level | Shapes | A round | Road width |
|---|---|---|---|
| 1 | Line down (top → bottom), line across (left → right), two lines across, three lines down, a corner (down, then across), steps | 3 of its shapes, then a first wave | Very wide (120 px) |
| 2 | Waves, hills, a C-curve, a cup (down, round, up) | A line from level 1, 2 of its shapes, then a first circle | Wide (104 px) |
| 3 | Circle (start at the top and go anticlockwise, like a C), cross (+), two circles side by side | An earlier shape, 2 of its shapes, then a first slant | Wide (104 px) |
| 4 | Slants (↘ ↙), square, X, a wide rectangle | An earlier shape, 3 of its shapes, then a first V | Medium (88 px) |
| 5 | A V, zigzag (mountains), triangle | 2 earlier shapes, then 3 of its shapes | Medium (88 px) |
| 6 | The letters of his name (`useProfile().childName`), one letter per shape | 4–6 letters | Medium (88 px) |
| 7 | His whole name letter by letter, then words from `useProfile().words` | The name, then a word at a time | Narrow (70 px) |

Each level takes turns with its own shapes from round to round (the easiest first), so all of them come round. The level names the parent sees are in `levels.ts`.

Rate each shape, and the round by the average, for `useProgress`:

- **great**: the finger left the road fewer than 2 times
- **hard**: it left the road 6 or more times, or the shape took more than 3 × its expected time
- **ok**: anything else

The level goes up after **2** great rounds in a row, sooner than the usual 3, and down after 2 hard ones: `LEVEL_CHANGE` in `levels.ts`, passed to `useProgress` and declared as `levelChange` in `index.ts` so the parent area can explain it.

With no name set, levels 6–7 use the words list; if that's empty too, they use A, M, T and O.

## Letter paths

- Write an upper-case stroke alphabet in `letters.ts`: A–Z plus Ă Â Î Ș Ț, each as **ordered single-line strokes** (SVG path data in a 100 × 100 box with a shared baseline and cap height), drawn in the direction letters are taught: top to bottom, left to right, and curves anticlockwise where that's how they're taught.
- Romanian marks are their own short last stroke: the breve on Ă, the circumflex on Â and Î, the comma below Ș and Ț.
- Names come from the kit's normalized profile, so Ș and Ț are always the comma-below letters.
- Add a dev-only view (`#/play/drive-the-road?debug=letters`) that draws every letter with numbered stroke starts and arrows, to check them by eye.

## Art

- Night-city skyline silhouettes with warm yellow windows and a big moon: calm and dark, so the road glows.
- The road: a wide band with a soft glow, a dashed center line and direction chevrons; finished parts turn gold.
- The car: original, low and sleek, midnight blue with a yellow moon emblem and big headlights, seen from above at a slight angle so it can turn. No bat shapes.
- The garage: a rounded door with the moon emblem that rolls up at the end.

## Technical notes

- Draw roads as SVG paths in a normalized viewBox scaled to the stage.
- Sample each path every ~2 px of length (`getPointAtLength`) once, for fast nearest-point lookup.
- Progress is a distance along the path that only moves forward. On each pointer move, find the nearest sample **within a window just ahead of the current progress**, so he can't jump to the end or cut across. If the finger is farther from the road than its tolerance (half the road width plus a little slack), the car stops.
- Move the car toward that progress smoothly with `requestAnimationFrame`, rotated along the path's direction.
- Use pointer capture and follow one pointer; a drag must start near the car.
- Engine hum: a quiet oscillator on the kit's audio context, its pitch rising with speed.

## Acceptance criteria

- [x] The car moves only along the road and only forward; tapping elsewhere or dragging across can't skip ahead.
- [x] Leaving the road pauses without any penalty; coming back to the car carries on.
- [x] Each next stroke of a multi-stroke shape lights up at the right start, in handwriting order.
- [x] A–Z and Ă Â Î Ș Ț all exist and look right in the debug view; his name from the profile works, diacritics included.
- [x] Levels and rating as specified; the parent can set the level.
- [x] The car keeps up with the finger on an iPad, with no visible lag.
- [x] Unit tests for the nearest-point search and the progress rules; an e2e test that drags along a level 1 road with simulated touch.

## How it's built

Where this spec left a choice open, the game does this:

- **Rounds.** Short at the low levels so he moves up sooner: 4 shapes at levels 1–3, 5 at levels 4–5 (see the level table). Earlier shapes come first, to warm up; the next level's easiest shape comes last. A round never has the same shape twice, and as its first and last shapes come from different levels, no shape comes twice in a row across rounds either.
- **Level 6.** His name letter by letter, in order. A short name is driven again until there are at least 4 letters (ANA → ANAANA); a long one 6 letters per round, carrying on where the last round stopped.
- **Level 7.** His whole name, then each word in turn: a round takes whole words until it has at least 4 letters (ANA and MAMA, then TATA).
- **Other letters.** A letter with a mark the alphabet doesn't have (É, Ü) is driven as its base letter; spaces, hyphens and other alphabets are skipped.
- **Road widths.** 120, 104, 104, 88, 88, 88 and 70 px for levels 1–7.
- **Stroke order.** The square: down the left side, across the top, down the right side, across the bottom. T: the stem, then the bar. B: the stem, then each bump as its own road. M and N: the stem, then the rest in one road. Letters stand between a cap line at y = 25 and a baseline at y = 75; breves and circumflexes sit above, commas below, far enough apart that the roads don't merge.
- **Rating.** The expected time is the roads' length at 160 px a second, plus 1.2 s per road, counted from his first touch and leaving out the car's hops. A shape that stayed on the road but took more than 3 × that time is `hard`: `hard` wins over `great`.
- **Off the road.** The car stops with blinking hazard lights (under 1.5 blinks a second), one gentle `boing` plays, and a soft warm light breathes on the road's edge where the finger went off. The car's glow pulses and it bounces every 1.4 s to call the finger back. Lifting the finger keeps all that until he touches the car again; then the light fades away.
- **For grown-ups.** Each shape reports how often the finger left the road and whether it took more than 3 × its expected time; the round's note sums that up in plain English, such as "Left the road 3 times, mostly on the circle." or "All 4 shapes driven cleanly." (`notes.ts`), and goes to `recordRound`, so the game's page in the parent area shows it. `uses` in `index.ts` says how the game uses the name and the extra words.
- **The garage.** It sits straight past the end of the last road when there's room, otherwise beside it, always clear of every road and of the home button.
- **Hints.** The hand demonstrates the start of the road when a round begins, after 8 idle seconds, and after two taps that miss the car (the car also bounces).
- **Debug views** (development builds only): `#/play/drive-the-road?debug=letters` and `?debug=shapes` show each stroke in its own color with a numbered start and direction arrows, over the road as wide as the game draws it.

Code: `letters.ts` and `shapes.ts` hold the strokes; `levels.ts` names the levels; `rounds.ts` deals the rounds; `track.ts` (nearest-point search, forward-only progress, the off-road tolerance), `layout.ts` (fitting, stars, chevrons, the garage), `rating.ts` and `notes.ts` are plain TypeScript with unit tests; `measure.ts` samples the paths with `getPointAtLength`; `Drive.tsx` drives one shape and `Game.tsx` runs the round. The e2e test reads the active road's points from its `data-path` attribute.

## Not in v1

- Lower-case letters and digits.
- Free drawing.
