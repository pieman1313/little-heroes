# Letters of My Name: "Power Name"

**Status:** Done

Drag glowing letter stones into the slots on the hero's sword to spell his name. When the name is complete, the sword powers up.

- **Builds:** recognizing letter shapes, starting with the ones that matter most to him (his name); left-to-right order; the idea that letters make a word; recognizing his own name.
- **World:** Power Name: a sunny fantasy kingdom with a castle, a young sword hero and a small, friendly dragon. Mood borrowed from *He-Man and the Masters of the Universe* (Netflix, 2021–22); follow the rules in [Themes and art](../../docs/themes-and-art.md).
- **Picture slot:** `portrait` (max 3): a photo shown in the golden frame at the end, for example his.
- **Levels** (for `index.ts`): `['Any order, clear outlines', 'Left to right', 'Left to right, 2 extra letters', 'Faint outlines, look-alike letters', 'From memory']`

## How it plays

1. The hero stands in front of the castle holding a big sword. Along the blade is a row of empty slots, one per letter of the word, each with a faint outline of its letter.
2. Letter stones lie on the grass below: big, round, glowing stones, each carrying one letter.
3. He drags a stone to a slot:
   - **Right letter**: it snaps in (`snap`), the slot glows, and a spark runs up the blade.
   - **Wrong letter**: the stone wobbles and floats back to where it was (`boing`). Nothing else happens.
4. When every slot is full, the letters light up one by one from left to right, as if being read. The hero raises the sword to the sky, soft lightning crackles around it (`fanfare`), and the dragon does a happy loop.
5. Finish card: the word in big gold letters on a banner, with a `portrait` photo in a golden frame if there is one. Then the next word, or `AllDone` after 3 words.

### Which words

- The first word of every round is his name (`useProfile().childName`).
- The others come from `useProfile().words` (MAMA, TATA, a sibling's or pet's name), picked at random.
- With no name set, the game shows a small gear-and-pencil picture at the start as a hint for a grown-up, and plays with MAMA, TATA and ANA meanwhile.

## Levels

| Level | Slot outlines | Order | Stones |
|---|---|---|---|
| 1 | Clear | Any order | Only the word's letters |
| 2 | Clear | Left to right: only the next slot accepts, and it pulses | Only the word's letters |
| 3 | Clear | Left to right | The word's letters plus 2 extra, clearly different letters |
| 4 | Faint | Left to right | The word's letters plus 3 extra letters, including look-alikes (S/Ș, A/Ă/Â, I/Î, T/Ț, E/F, O/Q, M/N) |
| 5 | None: the word shows for 3 s at the start, then hides | Left to right | The word's letters plus 3 extra letters |

Rate each word, and the round by the average, for `useProgress`:

- **great**: no wrong drops
- **hard**: 4 or more wrong drops, or help shown twice
- **ok**: anything else

## Letters

- Upper case only, in a literacy-friendly font with full Romanian support (for example Andika, from `@fontsource/andika`), bundled with the app.
- Ă Â Î Ș Ț are letters of their own: the Ș stone fits only an Ș slot. Words come from the kit's normalized profile, so Ș and Ț are always the comma-below letters.
- Repeated letters (A-N-A): at level 1 any matching stone fits any matching empty slot; from level 2 only the next slot is open, which sorts it out.
- Hyphens and spaces (ANA-MARIA) show as fixed decorations between slots, not as stones.
- Words of up to 12 letters must fit in landscape at 1024 × 768: if needed, the blade grows longer and the slots shrink, but never below 72 px.

## Help without words

- First time: `HintHand` drags the first stone into its slot.
- After two wrong drops in a row: the right slot for the stone he's holding glows (from level 2: the right stone for the open slot glows).
- Idle for 8 s: the next stone to place bounces, then `HintHand` shows the move.

## Art

- Castle: friendly and light, with round towers, pennants and a drawbridge; no skull face.
- Hero: an original young sword hero with a simple tunic and cape, holding a big golden sword whose blade carries the slots. Raises it high at the end.
- Dragon: small, round and friendly; sits on a tower and cheers.
- Stones: round and gem-like, 88–110 px, with the letter in dark ink; they glow softly and float a little while waiting.
- The power-up: a few slow, soft lightning bolts and a golden glow around the sword; no fast flashing.

## Technical notes

- Drag with pointer capture; a stone snaps in when its center comes within about 60% of a slot's size from the slot's center.
- Scatter the stones on the grass without overlaps, within easy reach, and not directly under their own slot.
- Turn each word into letter units from the normalized profile (one unit per letter, separators marked).
- Keep the state in a reducer, unit-tested without React: `placing → complete → finishCard → next`.

## Acceptance criteria

- [x] Builds his name from the profile at every level, with Romanian letters and repeated letters.
- [x] Wrong drops float back gently and right drops snap in; nothing punishing.
- [x] Levels as in the table; levels change through `useProgress`, and the parent can set one.
- [x] Words of up to 12 letters fit at 1024 × 768.
- [x] The finish card shows the word, and the `portrait` photo when set.
- [x] Unit tests for word splitting, slot matching and the level rules; e2e tests that complete a name at levels 1 and 2.

## Notes from the build

Choices this spec left open, so later changes stay consistent:

- **Long words.** A word with more than 12 letters plays the whole parts that fit (`ANA-MARIA POPESCU` plays as `ANA-MARIA`); a single part longer than 12 letters plays whole, with smaller slots. Up to 12 letters with up to two separators fit at 1024 × 768 with slots of at least 72 px. When the whole scene doesn't fit, the blade stays on screen and the hilt and hero reach past the left edge.
- **Too few extra words.** MAMA and TATA fill in (then ANA), so a round never repeats a word.
- **Extra stones.** Level 3: plain letters that look like none of the word's letters. Level 4: up to two look-alikes of the word's letters, the rest clearly different. Level 5: any letters not in the word.
- **Drops.** A drop near the blade that no slot takes is a wrong drop: `boing`, and the stone floats home. A drop away from the blade just floats home and isn't counted. A stone can be caught again while it floats home.
- **Help that counts toward `hard`:** the glow after two wrong drops in a row (once per streak) and each idle hint. The first-time hint doesn't count.
- **The power-up.** Each letter lights up with a rising bell note (synthesized with `getAudio()`), then the hero raises the sword and the kit's big `Celebration` plays the fanfare while the dragon loops.
- **Finish card.** A big round arrow button appears after 1.2 s and goes on to the next word; when he's idle on the card, the hand taps it. With several portraits, the words take turns.

## Not in v1

- Lower-case letters.
- A letter hunt: finding his letters hidden around the castle.
- Letter sounds.
