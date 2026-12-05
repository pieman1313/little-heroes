# Freeze Dance: "Lightning Freeze"

**Status:** Done

Music plays and the speedster hero dances, and so does he. When the music stops, everyone freezes.

- **Builds:** self-control (stopping on a signal and holding still), listening, moving his whole body, copying poses, rhythm. Freeze games are a classic way preschool programs practice this kind of self-control.
- **World:** Lightning Freeze: a speedster kid who dances in streaks of lightning and freezes in ice crystals. Mood borrowed from *The Flash*; follow the rules in [Themes and art](../../docs/themes-and-art.md).
- **Picture slot:** `buddy` (max 3): a photo that bounces next to the hero as a dance buddy.
- **Levels** (for `index.ts`): `['Classic freeze', 'Copy the pose', 'Slow and fast']`

The tablet is the DJ. It stands on a table or the floor while he dances in front of it, so everything must be readable from 2–3 m away.

## How it plays

1. A big lightning button fills the middle of the screen. He taps it, which also unlocks audio and keeps the screen awake.
2. **Dance.** Music starts, the hero dances with lightning trails, and the background pulses gently with the beat.
3. **Freeze.** After a random 6–15 s, the music stops instantly. The hero skids to a stop in a frozen pose, ice crystals grow in from the edges, and everything turns icy blue (`freeze`, then silence). The whole screen changes, so he can see it from across the room.
4. After 3–6 s, the ice cracks (`thaw`), the music comes back, and the dancing goes on.
5. A round has 6–8 freezes (about 2–3 minutes), then a **cool-down**: slow, soft music while the hero stretches and takes three slow breaths with a glowing circle that grows (breathe in) and shrinks (breathe out). Then `AllDone`.

Nothing checks whether he moved. The fun is in freezing, and the adult can play along and get "caught".

## Levels

There's no score to measure, so levels don't change on their own: the parent sets them, and the game never calls `recordRound`.

| Level | Mode | What changes |
|---|---|---|
| 1 | Classic freeze | The hero freezes in a fun pose |
| 2 | Copy the pose | At each freeze the hero strikes one of 6 clear poses (arms up, star, one leg, crouch, flexing arms, statue), shown as a big silhouette, and he copies it |
| 3 | Slow and fast | Between freezes the music switches between slow (a big snail cue, slow tempo) and fast (a big lightning cue, fast tempo), and he dances to match |

## Music

- Generated in code with Web Audio: no audio files, no existing songs. A small step sequencer plays kick, snare and hi-hat (oscillators and noise with envelopes), a bass line, and a catchy melody on a major pentatonic scale.
- At least 4 original loops with different feels, at about 100 BPM (slow), 120 BPM and 140 BPM (fast). Each dance stretch picks one.
- The stop must be instant and clean: ramp the music gain to 0 in about 20 ms and stop scheduling notes. Restart on the next bar.
- Use the kit's shared audio context and its music gain (the parent's music volume). The kit sets the iPad's audio session so music plays in silent mode where that's supported.

## Art

- The hero: an original speedster kid in an electric-blue suit with yellow details, goggles and a double-chevron (≫) emblem. The dance is a loop of a few poses tweened with CSS or Web Animations, with speed lines and soft lightning trails.
- Freeze poses: 6 distinct poses that are easy to copy, each also drawn as a big silhouette.
- Ice: crystals growing in from the edges and a frosty overlay that cracks apart at the thaw.
- Background: an open stage under a night sky, pulsing gently with the beat. **Nothing flashes more than 3 times per second**: no strobe, no full-screen red flashes.
- Cues for Slow and fast: a big snail and a big lightning bolt in the middle of the screen.

## Technical notes

- Keep the screen awake during a round with the kit's `useWakeLock`.
- Drive the timeline (dance → freeze → thaw → dance …) from the audio clock (`AudioContext.currentTime`) so visuals and sound stay in sync. Randomness comes from the kit's seeded `random`.
- If the app goes to the background (`visibilitychange`), pause everything; on return, show the lightning button to resume.
- With reduced motion: smaller dance moves, no trails, a simple frost fade.
- Add a dev-only `fast` URL parameter that shortens all timings, for tests.

## Acceptance criteria

- [x] Music starts on the first tap on an iPad and an Android tablet. (Checked in Playwright's WebKit and Chromium, not yet on a physical tablet.)
- [x] Freezes come at random 6–15 s intervals, the music stops instantly, and a freeze is obvious from across a room.
- [x] A round ends with the cool-down, then `AllDone`.
- [x] All three levels work, and the parent can set the level.
- [x] Nothing flashes more than 3 times per second.
- [x] The screen stays on during a round.
- [x] Unit tests for the timeline and the sequencer's scheduling; an e2e test that plays a round with a fixed seed and the `fast` parameter.

## How it's built

Where this spec left a choice open, the game does this:

- **The round.** 6–8 freezes, each after a random 6–15 s of dancing and lasting a random 3–6 s, then the ice cracks for 0.9 s before the music comes back. After the last freeze comes the cool-down: a stretch, three breaths in and out of one bar each of the 72 BPM cool-down music (about 3.3 s each way), and a rest while the last notes fade, about 27 s in all. A round lasts 1½–3½ minutes, 2⅓ on average.
- **One clock.** The whole round is planned when it starts, from one seeded generator (`timeline.ts`), and played from the audio clock (`player.ts`). Each freeze's stop is scheduled on the audio clock at the very moment the screen freezes and ramps the music to silence in 20 ms. Where Web Audio isn't running (no sound device, or a browser that won't start it), the round follows wall time in silence rather than hanging; if the audio clock slips (an interruption), the music picks up again on the next bar.
- **The music.** Six original loops in `loops.ts`, two each at 100, 120 and 140 BPM: Stroll (laid back, G) and Wobble (off-beat, A) are slow; Bounce (four on the floor, C) and Skip (a shuffle, F) are in the middle; Zoom (a galloping bass, D) and Rocket (an oom-pah, E) are fast. Breeze plays the cool-down: a soft heartbeat, long bass notes and a music-box lullaby. Each dance stretch picks a loop, never the same twice in a row; a loop picks up on the bar after the one a freeze cut off. The sequencer (`sequencer.ts`) schedules 150 ms ahead every 25 ms, and skips notes it's too late for after a hiccup instead of playing them all at once.
- **Poses.** The hero is a skeleton of turning joints (`poses.ts`). The statue is a hero's statue: hands on hips, standing tall. At every level the freezes go through all six poses in a shuffled order before any comes back, never the same one twice in a row; the silhouette on Copy the pose is the same drawing in one flat color, on a big white disc left of the hero (who moves right to make room).
- **Slow and fast.** Stretches alternate between slow (100 BPM) and fast (140 BPM), starting with either. The next stretch's snail or lightning bolt pops up big in the middle while the ice cracks, then settles at the top of the screen. The hero's dance matches: big slow waves, or running on the spot.
- **The dance buddy.** One photo at a time from the `buddy` slot, the next one each stretch, in a round frame; without photos, a little cloud with a lightning tail. It bounces on the beat and freezes too.
- **Pausing.** When the app is hidden, the music stops at once and the lightning button comes back. Tapping it dances the interrupted stretch again, goes on to the next one after a freeze, or starts the cool-down over.
- **Hints.** The hand shows the tap on the lightning button 1.5 s after the button appears, then after every 8 idle seconds.
- **Flashing.** The only repeating light change is the soft glow behind the hero pulsing once a beat (at most 2.3 times a second); each lightning trail glows once every two beats. A freeze turns the screen icy over a quarter of a second, at most once every 9 seconds.
- **Reduced motion.** Dance moves at 40 % of their size, no lightning trails, no skid or shiver, and the ice fades in and out instead of growing and falling away.
- **For tests and development.** `?fast` plays the same round about ten times quicker (0.6–1.5 s of dancing, 0.3–0.6 s frozen). The screen's state is on the game's root as `data-phase` (`ready`, `intro`, `dance`, `freeze`, `thaw`, `cooldown`, `paused`, `done`), `data-freeze`, `data-freezes`, `data-pose`, `data-loop`, `data-bpm`, `data-tempo`, `data-breath`, `data-breaths`, `data-ice` and `data-clock` (`audio` or `wall`). In development builds, `#/play/freeze-dance?debug=poses` shows every pose and dance move as the hero and as a silhouette.

Code: `timeline.ts` plans a round and says what shows when; `player.ts` plays it from the audio clock; `loops.ts` and `sequencer.ts` make the music; `poses.ts` and `layout.ts` hold the hero's joints and the screen's layout. Each has unit tests, the sequencer's against the fake audio context in `testing.ts`. `Hero.tsx` draws the hero and moves its joints with the Web Animations API, `art.tsx` draws everything else, and `Game.tsx` wires it all to the kit. `freeze-dance.e2e.ts` plays seeded rounds at every level, pauses one, and sets the level from the parent area.

## Not in v1

- A camera "freeze check" (motion detection on the device, parent opt-in, nothing recorded).
- Opposites, led by the adult: move slowly when the music is fast, and fast when it's slow.
- Songs a parent adds from the tablet, stored on the device.
