# Freeze Dance: "Lightning Freeze"

**Status:** Not started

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

- [ ] Music starts on the first tap on an iPad and an Android tablet.
- [ ] Freezes come at random 6–15 s intervals, the music stops instantly, and a freeze is obvious from across a room.
- [ ] A round ends with the cool-down, then `AllDone`.
- [ ] All three levels work, and the parent can set the level.
- [ ] Nothing flashes more than 3 times per second.
- [ ] The screen stays on during a round.
- [ ] Unit tests for the timeline and the sequencer's scheduling; an e2e test that plays a round with a fixed seed and the `fast` parameter.

## Not in v1

- A camera "freeze check" (motion detection on the device, parent opt-in, nothing recorded).
- Opposites, led by the adult: move slowly when the music is fast, and fast when it's slow.
- Songs a parent adds from the tablet, stored on the device.
