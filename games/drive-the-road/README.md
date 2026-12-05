# Drive the Road: "Night City Drive"

**Status:** Not started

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
4. If his finger leaves the road, the car stops and blinks its hazard lights. Nothing is lost: it carries on when his finger comes back to the car.
5. At the end, the garage door rolls up, the car drives in (`fanfare`), and the shape he drove lights up in gold, like a finished drawing. If the parent added `garage` photos, one appears inside the garage.
6. Shapes with several strokes (cross, square, letters) are several roads: when one is done, the next one's start lights up. Strokes always follow standard handwriting order and direction.
7. A round is 4–6 shapes from the current level, then `AllDone`.

## Levels

Pre-writing strokes in the order children usually master them, then letters:

| Level | Shapes | Road width |
|---|---|---|
| 1 | Horizontal line (left → right), vertical line (top → bottom) | Very wide (about 120 px) |
| 2 | Waves, hills, a C-curve | Wide |
| 3 | Circle (start at the top and go anticlockwise, like a C), cross (+) | Wide |
| 4 | Square, diagonals (↘ ↙), X | Medium |
| 5 | Triangle, zigzag (mountains) | Medium |
| 6 | The letters of his name (`useProfile().childName`), one letter per shape | Medium |
| 7 | His whole name letter by letter, then words from `useProfile().words` | Narrow (about 70 px) |

Rate each shape, and the round by the average, for `useProgress`:

- **great**: the finger left the road fewer than 2 times
- **hard**: it left the road 6 or more times, or the shape took more than 3 × its expected time
- **ok**: anything else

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

- [ ] The car moves only along the road and only forward; tapping elsewhere or dragging across can't skip ahead.
- [ ] Leaving the road pauses without any penalty; coming back to the car carries on.
- [ ] Each next stroke of a multi-stroke shape lights up at the right start, in handwriting order.
- [ ] A–Z and Ă Â Î Ș Ț all exist and look right in the debug view; his name from the profile works, diacritics included.
- [ ] Levels and rating as specified; the parent can set the level.
- [ ] The car keeps up with the finger on an iPad, with no visible lag.
- [ ] Unit tests for the nearest-point search and the progress rules; an e2e test that drags along a level 1 road with simulated touch.

## Not in v1

- Lower-case letters and digits.
- Free drawing.
