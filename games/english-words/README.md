# English Words: "Hello Hero"

**Status:** Done

A friendly hero who speaks only English asks for things ("Where's the cat?"), and he finds them among big pictures. Each round brings a few new words, older words come back in later rounds, and every word he meets goes into a Word Book.

- **Builds:** understanding his first English words by ear before he says them (animals, colors, food, toys, numbers, things that go, his family), picking out a word inside a short sentence, and his first everyday phrases ("Hello!", "Where's the…?", "Yes!", "Bye-bye!"). Nothing asks him to speak.
- **World:** Hello Hero, a bright hero headquarters where a grown-up hero runs the big console and speaks only English. The mood comes from the hero bases all five of his shows have: a headquarters, gadgets, a call for help. Follow the rules in [Themes and art](../../docs/themes-and-art.md).
- **Picture slots:** `mommy`, `daddy`, `grandma`, `grandpa`, `brother`, `sister` (max 2 each). These photos become words of their own ("Where's Grandma?"). Both photos in a slot count as that word, for example two grandmothers.
- **Levels** (for `index.ts`): `['Two pictures, one word', 'Three pictures, a short question', 'Four pictures, look-alikes', 'Colors and things: the red car', 'Numbers and things: three ducks']`

This is the only game that talks. It is the one exception to the no-speech rule, and only for English (see [The voice](#the-voice)). Everything else follows the [design principles](../../docs/design-principles.md): nothing to read, big targets, no losing, a short round, and better with a grown-up.

## Why it's built this way

- **Understanding comes first.** Young children starting a second language often listen for weeks or months before they say anything. This is called the silent, or non-verbal, period. So he only listens and taps.
- **Hearing English is the point.** One clear, consistent English voice says every word many times. A grown-up can't repeat a word hundreds of times in the same voice, and can't easily sound like a native speaker. In a preregistered study, Dutch 5-year-olds had seven sessions of English words. They learned about as well from a tablet app alone as from a robot tutor with the same tablet (Vogt et al., 2019).
- **Finding a word, not only hearing it.** Every call makes him pick the word out of several pictures, which is a small act of remembering. Spacing that remembering out over time helps preschoolers learn new words and keep them (Leonard, Haebig and colleagues). So words come back in later rounds.
- **The word comes last, then on its own.** He hears "Where's the **cat**?", then "**Cat.**" Short, fixed sentences with the word at the end, then the word alone, make it easy to pick out.
- **Better with a grown-up.** Three-year-olds learned more words from video when a parent talked about it with them (Strouse, O'Doherty & Troseth, 2013). In this game the grown-up echoes the word, points and cheers.

## How it plays

1. **Hello.** The game opens at HQ. The hero waves and says "Hello!". There are two buttons: a big round play button, and the Word Book (a book with a star on it). The very first time, `HintHand` taps play.
2. **Meet the new words.** There are 0–4 new words per round (see [Choosing the words](#choosing-the-words)). Each one appears big in the middle with a little bounce, and the hero says "Look! … Cat! … Cat." He taps the picture to go on (`pop`). If he's idle for 8 s, `HintHand` taps it.
3. **Ten finds.** For each find, 2–4 picture cards slide in, dimmed, while the hero asks for one ("Where's the cat?"). When she finishes, the cards brighten and he taps one:
   - **Right:** the card pops (`chime`) and the picture flies into the next of ten sticker spaces along the bottom (`pop`). The hero cheers and says the word again: "Yes! … Cat."
   - **Wrong:** the card wiggles with a soft `boing`, and the hero asks again. Nothing else happens.
   - Tapping the big **ear button** next to the hero, or the hero herself, makes her ask again.
4. **Recap.** The words found this round grow into a big grid, each one once. The hero names them in turn as each one pulses, and tapping one says it again. Then she waves "Bye-bye!", the big `Celebration` plays, and `AllDone` appears. Play again starts the next round with its own new words.

A round takes about 3 minutes. Taps while the hero is talking are ignored, not counted.

## The voice

- There is one voice, the hero's: a warm, clear American English voice that sounds the same on every tablet.
- Every line is a short audio clip **generated once during development with an openly licensed text-to-speech model** and shipped inside the app. So it works offline and sounds the same everywhere. No person is recorded, and nothing is generated on the tablet.
- The lines are fixed, listed in `lines.ts` and built from the word list:

| Line | Example | Used in |
|---|---|---|
| Word, excited | "Cat!" | Meet, level 1 |
| Word, calm | "Cat." | Meet, level 1, after a find, recap, Word Book |
| Question | "Where's the cat?", "Where's red?", "Where's three?", "Where's Grandma?", "Where's your brother?" | Levels 2–5 |
| Color question | "Where's the red car?" | Level 4 |
| Number question | "Show me three ducks!" | Level 5 |
| Praise | "Yes!", "Great!", "Well done!", "You found it!", "Hooray!", "Good job!" | After a find, picked at random |
| Other | "Hello!", "Look!", "Bye-bye!" | Start, meet, end |

That makes about 290 clips: MP3, mono, 24 kHz, 32–48 kbps, under 2 MB in all. MP3 is the safest format, because AAC is missing from some open-source browser builds, which can include Playwright's test browsers. The silent fallback below keeps tests running either way.

**Making the clips.**

- A dev-only tool in `voice/tools/` has its own `package.json`, so the app and CI never install it.
- It runs [kokoro-js](https://www.npmjs.com/package/kokoro-js) with the Kokoro-82M model (Apache-2.0) and its `af_heart` voice, at a slightly slow speed of about 0.9.
- It trims silence, evens out loudness, encodes MP3 (with a pure-JS encoder such as `lamejs`, or with ffmpeg) and writes `voice/clips/<line-id>.mp3` plus `voice/clips/manifest.json` (line id → text and duration in ms).
- Run it on a Mac whenever lines change, and commit the clips. The first run downloads the model from Hugging Face.
- Credit the model in `voice/README.md`.

**Never use** macOS `say` voices: Apple's license allows them only for personal, non-commercial use, and this repo is public. Also never use recordings of anyone, or clips from shows.

**Playing the clips.**

- Load the URLs with `import.meta.glob('./voice/clips/*.mp3', { query: '?url', import: 'default', eager: true })`.
- Fetch and `decodeAudioData` the round's clips before it starts.
- Play them through `getAudio().master`, so the parent's volume applies and iPad silent mode doesn't mute them, as with every sound effect.
- Play one clip at a time: a new one fades the old one out in 20 ms. The hero's mouth moves while a clip plays.

If a clip fails to load or decode, carry on silently for its duration from the manifest, so a round can never get stuck. If the parent's volume is 0, the ear button shows a small crossed-out speaker so a grown-up notices.

## Choosing the words

Words come in groups. New words come in this order:

| # | Group | Words |
|---|---|---|
| 1 | Pets and farm | cat, dog, fish, duck, cow, pig, horse, sheep |
| 2 | Colors | red, blue, yellow, green, orange, purple, pink, brown, black, white |
| 3 | Food | apple, banana, pizza, cake, egg, milk, cheese, carrot |
| 4 | Toys | ball, teddy, doll, kite, drum, robot, balloon, book |
| 5 | Numbers | one, two, three, four, five |
| 6 | Things that go | car, bus, train, plane, boat, bike, tractor, rocket |
| 7 | Zoo | lion, tiger, elephant, monkey, giraffe, zebra, bear, crocodile |
| 8 | Sky and nature | sun, moon, star, cloud, rainbow, tree, flower, snowman |
| – | Family | Mommy, Daddy, Grandma, Grandpa, brother, sister. Only words whose slot has a photo, and only once at least two slots have one. They come right after group 1, or next if photos are added later. |

That's 63 words, plus family. A few sound almost the same in Romanian (banana, pizza, robot, tractor, tiger, zebra, elephant, crocodile), which gives him early wins. "Orange" is only a color, because the fruit would clash with it.

`words.ts` holds each word's id, group, spoken text, plural (for the number questions) and picture, plus the `apart` pairs below.

**What the game remembers about each word.** Every word sits in a box from 0 to 5:

- Box 0 means not met yet. Met words are in boxes 1–5, and boxes 4 and 5 count as **known**.
- Right on the first try moves the word up a box. Any wrong tap sends it back to box 1.
- A word is due once it hasn't been asked for 1, 2, 4, 8 or 16 rounds (boxes 1 to 5).

**Building a round's ten calls** (`round.ts`, a pure function):

1. **New words.** The first round ever meets 4 words. After that, a round meets 2 new words while fewer than 6 words are in boxes 1–2, and none otherwise. They come from the first group that's turned on and not finished.
2. Each new word is asked twice, not in a row, the first time straight after the meet.
3. Then come due words, most overdue and lowest box first. Then the met words asked longest ago, until there are ten calls.
4. The same word is never asked twice in a row. The right card's place is random, but never the same place three times in a row.

**Choosing the other cards in a call:**

- Prefer words he has met, so he tells apart words he has heard. Until enough are met, use any word from a group that's turned on.
- Never put two words that rhyme or sound almost the same in one call. These are the `apart` pairs: car–star, train–plane, moon–balloon, bike–kite, kite–white, ball–doll, blue–two, one–sun and three–tree (to Romanian ears, *th* often sounds like *t*). Also keep teddy and bear apart, because they look alike.
- Never put two colors that color-blind eyes mix up in one call: red and green, red and brown, green and brown, or blue and purple. About 1 boy in 12 has some color-vision deficiency.
- Family calls use only family photos, filled in with other pictures if there are too few. Never show two photos from the same slot in one call.

## Levels

| Level | Cards | What the hero says | The other cards |
|---|---|---|---|
| 1 | 2 | The word twice: "Cat! … Cat." | One other word he has met |
| 2 | 3 | "Where's the cat?" | Two others |
| 3 | 4 | "Where's the cat?" | Three others, at least two from the same group once he has met enough (cat with dog and cow) |
| 4 | 4 | Half the calls: "Where's the red car?" | The same thing in another color, another thing in the same color, and one that differs in both. The other calls play as level 3. |
| 5 | 4 | Half the calls: "Show me three ducks!" | The same number of something else, another number of the same thing, and one that differs in both. The other calls play as level 4. |

- **Colors:** car, ball, balloon, kite, boat and fish come in red, blue, yellow, green, orange, purple and pink. Level 4 uses only colors he has met. With fewer than 3 met, those calls play as level 3.
- **Numbers:** one to five ducks, apples, balls, cars, stars or cats. Level 5 uses only numbers he has met. With fewer than 3 met, those calls play as level 4.
- **Color and number cards:** a color word's card shows a paint splash in that color. A number word's card shows dots in a dice pattern with the numeral underneath.

Rate each round for `useProgress`:

- **great**: at most one wrong tap in the whole round, and no help
- **hard**: wrong taps in 4 or more calls, or help in 3 or more calls
- **ok**: anything else

Help means the glow after two misses and the idle hand. The first-time hand doesn't count.

## Help without words

- The very first time: `HintHand` taps play. Then, in the first call, it taps the right card once the question has played.
- After a wrong tap, the hero asks again. Hearing it again is the main help.
- After two wrong taps in a row, the right card glows and the hero says the word on its own.
- Idle for 8 s: the hero asks again and the ear button pulses. After 8 s more, `HintHand` taps the right card.

## The Word Book

- It opens from the book button on the first screen. Each group has a page, and each word on it has a sticker space:
  - a sticker for a word he has met;
  - a soft outline for a word he hasn't met yet;
  - a small gold star on a word he knows.
- Tapping a sticker makes the hero say the word. That's all: no quiz and no score.
- Big arrow buttons turn the pages, with no swiping. A back button returns to the first screen.
- Family stickers show the photo in a circle badge.

## For the grown-up

These go on this game's page in the parent area, using the foundation's per-game settings and progress notes:

- **Word groups:** turn groups on or off. All are on to start, and at least one stays on.
- **Start the words over:** forget which words he has met, after asking for confirmation.
- **Progress:** how many words he has met and knows, and which words he's learning now.
- **Shared settings used:** volume (voice and sound effects), play time, and the family picture slots. There's no music, so the music volume isn't used.

### How to play (for `index.ts`)

```ts
howToPlay: [
  'A friendly hero asks for something in English, like “Where’s the cat?”, and your child taps the matching picture. This is the only game that talks, and the hero only ever speaks English.',
  'A right pick flies into the row of stickers and the hero says the word again. A wrong pick wiggles and she asks again, with no penalty; after two misses in a row, the right picture glows. Tapping the big ear button, or the hero, asks again.',
  'New words come a couple at a time: the hero shows each one big and says it twice, and your child taps it to go on. Words keep coming back in later rounds until they stick.',
  'Play along in English: say the word with the hero, point and cheer. There’s no need to make your child say it: children starting a new language often listen for weeks before they speak.',
  'Add photos under Mommy, Daddy, Grandma, Grandpa, Brother and Sister below, and the hero will ask for them too (“Where’s Grandma?”).',
  'The levels go from two pictures to four, then colors (“Where’s the red car?”) and numbers (“Show me three ducks!”).',
  'A round is ten finds. Then the hero names the words again, and a celebration offers play again or home. The book on the first screen collects every word met so far, with a gold star for words known well: tap one to hear it.',
],
```

## Art

- **HQ:** a round, bright control room. It has a big window over soft green hills, a console with chunky buttons and a little radar, and a stand for the Word Book. Keep the sun, clouds, stars and every other word out of the background. Palette: teal, coral and cream, with gold for stars.
- **The hero:** an original grown-up hero in the sticker style. She wears a teal suit, a coral cape, a mask and a headset microphone, with a speech-bubble emblem on her chest. Her poses are wave, ask (hand to ear), point, cheer and thumbs up. Her mouth opens and closes while she talks. She has no name and never says one.
- **Word pictures:**
  - One component per word in a `0 0 200 200` viewBox, in the sticker style, recognizable by shape at 120 px.
  - Car, ball, balloon, kite, boat and fish take a `color`.
  - Draw the plain, everyday thing. Vehicles have no faces, and nothing looks like a known character: no Simba-like lion, Thomas-like train, Lightning McQueen-like car, or Baymax or WALL-E robot.
- **Cards:** white rounded cards as big as the layout allows, never under 200 px. A photo fills its card inside the rounded frame.
- **The ear button:** at least 120 px, with an ear and sound waves, next to the hero.
- **Tile:** the hero waving, with a big speech bubble that holds a cat and a ball.

## Technical notes

- **Plain TypeScript with unit tests**, no React:
  - `words.ts`: the words, groups and `apart` pairs.
  - `lines.ts`: every line's id and text, built from the words.
  - `scheduler.ts`: boxes and due words.
  - `round.ts`: a round's calls and cards, from the scheduler, the level and the kit's seeded `random`.
  - A reducer for the game: `start → meet → asking → choosing → found → next`, then `recap → done`.
- **Storage:** keep word progress with `useGameSettings`: a `words` field (`{ [wordId]: { box, lastRound } }`) next to `rounds` and `hintShown`.
- **Layout** comes from `useStageSize()`:
  - the hero and the ear button in the left third;
  - the cards on the right (two side by side, three in a row, four in a 2 × 2 grid);
  - the sticker strip along the bottom.

  It must work from 1024 × 768 to 1366 × 1024.
- **Changes outside this folder**, called out in the pull request:
  - add `mp3` to Workbox's `globPatterns` in `vite.config.ts`, so the clips are precached;
  - add `english-words` to the game list in `app/games.test.ts`.
- **Debug view:** `#/play/english-words?debug=words` shows every picture with a button for each of its lines, to check the pictures by eye and the pronunciation by ear.
- **Reduced motion:** no flights or wiggles; stickers fade in.
- **Test helpers:**
  - Each card carries `data-word`, and the stage carries the current answer as `data-target`, so e2e tests can play without listening.
  - A dev-only `fast` URL parameter shortens pauses and animations.

## Acceptance criteria

- [ ] With no network (airplane mode), the hero's lines play from the bundled clips on an iPad and an Android tablet, at the parent's volume, and on the iPad in silent mode. **Needs a real tablet.** Built for it: all 288 clips are in the service worker's precache, and they play through `getAudio().master`, so the parent's volume applies and the kit's `playback` audio session covers silent mode. Checked so far: every clip decodes in Chromium, and the e2e tests play rounds in Playwright's WebKit and Chromium. Not checked: airplane mode, sound from real speakers, iPad silent mode.
- [x] Every line in `lines.ts` has a clip whose text matches the manifest (a unit test), and the debug view plays each one. (The debug view loads and decodes all 288 in Chromium; nobody has listened to every clip yet.)
- [x] A round goes: new words met, ten finds, the recap, then `AllDone`, in about 3 minutes. (The e2e test plays one with `fast`. At normal speed the hero's lines and pauses add up to 75–85 s, so a child who answers each call within 3 s finishes in about 2 minutes; misses, idle moments and a grown-up joining in make it longer.)
- [x] Taps while the hero talks are ignored. A wrong tap wiggles and she asks again. Two misses in a row make the right card glow. Nothing sounds or looks negative.
- [x] Levels work as in the table, change through `useProgress`, and the parent can set one.
- [x] New words come no faster than specified, due words come back, and progress survives closing the app.
- [x] No call ever shows an `apart` pair, or two colors color-blind eyes confuse. (A unit test checks 300 random rounds.)
- [x] Family words appear only when they have photos, and they always show as photos. (Unit tests; not yet tried with real photos on a tablet.)
- [x] The Word Book shows met words, outlines for the rest and gold stars for known words, and the hero says a word when it's tapped.
- [x] There are unit tests for the scheduler, the round builder, the reducer and the lines. Two e2e tests use a fixed seed: one plays a level 1 round through to `AllDone`, and one opens the Word Book and taps a sticker.

## How it's built

Where this spec left a choice open, the game does this:

- **A round's order.** The new words come first: each one is met, then asked straight away. The rest are mixed: the new words' second asks, the due words and the fill-ins, never the same word twice in a row (counting from the last first ask).
- **New words.** Four whenever fewer than four words from the groups that are on have been met: the first round, or after the grown-up turns groups off or starts the words over. After that, two while fewer than six are in boxes 1–2. A group with one word left runs on into the next one.
- **Boxes.** A word moves at most one box per round. Meeting it puts it in box 1. Right on the first try every time it was asked moves it up one; any wrong tap sends it back to box 1; finding it only after the idle hand leaves it where it was. Every ask, a fill-in's too, counts as asking it. The round counter goes up when a round starts, and the words are saved after every meet and every find, so leaving mid-round keeps what happened.
- **The other cards.** Things go with things, colors with colors, numbers with numbers, photos with photos; met words first, then any word from a group that's on. Family calls fill up with things when there are too few photos.
- **Levels 4 and 5.** Level 4: five color calls, from colors he has met, each showing the asked thing in another color, another thing in the asked color, and a third thing in a third color. Level 5: five number calls the same way, then half of the rest as color calls (two), then word calls. The new words' asks always come first, so a round with new words has fewer color and number calls. With the colors or numbers group turned off, there are no color or number calls.
- **After a find.** Praise (never the same one twice in a row), then the word on its own: for a color call the color ("Yes! … Red."), for a number call the number. Then a pause of about a second, for the grown-up to say the word too, before the next cards come.
- **Help.** After two wrong taps the right card glows (a slow gold ring) and she says the word on its own; a third wrong tap says it again. Idle for 8 s: she asks again and the ear button pulses; 8 s more and the hand taps the right card (counted as help); then the same again. On a new word, 8 idle seconds bring the hand to the picture.
- **The first time.** The hand taps play once she has said hello, then the first new word once she has said it, then the right card in the first call. `hintShown` is saved when that last hand appears. On the first screen, every 8 idle seconds bring the hand back to play.
- **The recap.** The words found, each once (a color call's word shows as its paint splash, a number call's as its dots). She names each one as it pulses, then waits 2.6 s, when tapping a word says it again, then waves bye-bye and `AllDone` appears with its big celebration.
- **The first screen.** She says hello once each time the game opens, not every time the first screen comes back from the Word Book.
- **The voice.** Each line's time comes from the clock and the clip's length, not from the audio itself, so a clip that won't load or decode within 6 s, or audio that's still locked, is simply silent for its length (from the manifest) and a round never gets stuck. A round's clips are fetched and decoded before it starts. Her mouth moves while a clip plays and closes in the pauses between lines. The clips are loaded with `import.meta.glob(…, { query: '?no-inline' })` instead of `'?url'`, because `?url` inlines clips under 4 KB into the game's code as base64 (128 of them, making the chunk 724 KB instead of 107 KB); now every clip is its own precached file.
- **Volume 0.** The ear button shows a small crossed-out speaker. The game reads the volume with the kit's `useSettings`, imported from `@kit/settings` (read only; the kit is unchanged).
- **The Word Book.** Pages in the order new words come; the family page only when a family slot has a photo, with only those slots. A word not met yet is a dashed outline (a circle for family) and does nothing when tapped; a known word has a gold star on its corner. The big arrows sit under the page with a dot for each page between them, and the back button is where the ear button is in a round.
- **For the grown-up.** The panel on the game's page has a switch per group with how many of its words are met (Family too; at least one of the eight other groups stays on), the progress (words met, known, being learned, rounds), and Start the words over, which asks first and clears the words and the round count (the level, the groups and the photos stay).
- **Layout.** The left column is 29 % of the width (240–420 px) with the hero standing on the ear button (120–150 px); cards are 200–400 px; the ten sticker spaces are 60–104 px. Unit tests check every layout from 1024 × 724 to 1366 × 1024.
- **Reduced motion.** No flights, wiggles, pops, waves or blinks: cards and stickers fade in.
- **For tests and development.** `?fast` makes everything about ten times quicker except the idle waits. The round's state is on `data-testid="ew-stage"` as `data-phase` (`start`, `meet`, `asking`, `choosing`, `found`, `next`, `recap`, `done`), `data-call`, `data-target`, `data-ready` (a new word can be tapped), `data-found` (stickers landed) and `data-level`; each card has `data-word` and `data-look`. The game's root (`data-testid="ew-game"`) has `data-screen` and `data-said`, the last line she started. In development builds only, `#/play/english-words?debug=words` shows every picture with a button for each of its lines.

Code: `words.ts` holds the words, groups and `apart` pairs; `lines.ts` builds every line from them; `scheduler.ts` keeps the boxes; `round.ts` builds a round's calls and cards; `state.ts` is the round's reducer and rating; `layout.ts` places everything. Each has unit tests, and `lines.test.ts` checks every clip against `lines.ts` and the manifest. `voice.ts` loads and plays the clips; `pictures.tsx` draws the word pictures, `Hero.tsx` the hero, `hq.tsx` the headquarters and the buttons; `RoundView.tsx`, `WordBook.tsx` and `Game.tsx` put it together; `ParentPanel.tsx` is the grown-up's panel. The clips and the tool that makes them are in `voice/` ([voice/README.md](voice/README.md)).

## Not in v1

- Speaking practice with a microphone or speech recognition: it's unreliable with small children, and the app uses no microphone.
- Body parts and actions ("Touch your nose!", "Jump!").
- More groups (clothes, home, weather, feelings) and describing words like big and small.
- His own words: photos of his things with a word a grown-up types. The bundled voice can't say new words.
- Saying his name.
- Romanian translations, or other languages.
- Songs and rhymes.
