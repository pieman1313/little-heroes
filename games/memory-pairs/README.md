# Memory Pairs: "Hero Friends"

**Status:** Not started

Flip cards to find matching pairs, and gather a team of hero friends.

- **Builds:** working memory, focus and visual attention, plus a first taste of strategy ("I saw that one over there").
- **World:** Hero Friends, a sunny team of original kid heroes. Mood borrowed from *Spidey and His Amazing Friends*; follow the rules in [Themes and art](../../docs/themes-and-art.md).
- **Picture slot:** `cards` (max 10): photos (family, his toys) used as card faces.
- **Levels** (for `index.ts`): `['3 pairs, peek first', '4 pairs', '6 pairs', '8 pairs', '10 pairs, look-alikes']`

## How it plays

1. Cards lie face down in a grid over a bright city-park background. Every back shows the team badge.
2. He taps a card: it flips over (`flip`) and shows a hero.
3. He taps a second card:
   - **Match**: both cards jump, the hero waves (`match`), and the pair flies down to the **team line-up** along the bottom of the screen, where the heroes stand and wave now and then.
   - **No match**: after a short look (about 1.2 s), both cards flip back with a soft `whoosh`. No negative sound.
4. When the last pair is found, the whole line-up jumps and cheers (`Celebration size="big"`), then `AllDone`.

While two cards are face up, more taps are ignored. Tapping a face-up card does nothing.

## Levels

| Level | Pairs | Grid (landscape) | Extra |
|---|---|---|---|
| 1 | 3 | 2 × 3 | All cards show face up for 3 s at the start, then flip down |
| 2 | 4 | 2 × 4 | |
| 3 | 6 | 3 × 4 | |
| 4 | 8 | 4 × 4 | |
| 5 | 10 | 4 × 5 | Some heroes look alike except for one detail (emblem or mask color) |

Rate each round for `useProgress`, counting a turn as two flips:

- **great**: turns ≤ 2 × pairs
- **hard**: turns > 3.5 × pairs
- **ok**: anything else

## Help without words

- First time ever: `HintHand` taps one card, then another.
- After 4 non-matching turns in a row: when he flips a card whose partner has already been seen, the partner gently glows for a moment.
- Idle for 8 s: `HintHand` taps a face-down card.

## Art

- 12 original hero friends in the sticker style, so each round picks a random set. Each has a unique mix of main color, mask shape and chest emblem (star, moon, leaf, drop, bolt, heart, snowflake, flame, gear, flower, cloud, sun), so no two are told apart by color alone.
- Each hero has a front pose for the card face and a small wave animation for the line-up.
- Card back: the team badge (a rounded shield with a star), the same on every card.
- Background: a daytime city park with a few rooftops, calm so the cards stand out.
- Cards as large as the grid allows, never smaller than 120 px, with 16–24 px gaps.

## Picture slot

- If the parent assigned photos to `cards`, use them first (filling the card inside its rounded frame), then fill the remaining pairs with heroes.
- In the line-up, show photos as circle badges.

## Technical notes

- Keep the rules in a reducer, unit-tested without React: `idle → oneUp → twoUp → resolving → idle`, and `won` at the end.
- Deal with the kit's seeded `shuffle`, and choose which heroes appear at random each round.
- Flip with CSS 3D (`rotateY` and `backface-visibility: hidden`), about 300 ms. Matched cards fly to the line-up with the Web Animations API.
- Compute the card size from the stage size and the grid; it must work from 1024 × 768 to 1366 × 1024.
- Load all card faces (photos and SVG) before dealing, so a flip never shows a blank.

## Acceptance criteria

- [ ] Plays start to finish without words; a first-time player gets it from the hint hand.
- [ ] Never more than two cards face up; fast tapping can't break the state.
- [ ] Levels 1–5 as specified; levels change through `useProgress`, and the parent can set one.
- [ ] Photos from the `cards` slot appear on cards when assigned, and heroes fill the rest.
- [ ] Flips and fly-outs are smooth on an iPad.
- [ ] Unit tests for the reducer, the rating and the deal; an e2e test that finds every pair at level 1 with a fixed seed.

## Not in v1

- Two players taking turns, each with their own line-up.
- Matching different pictures of the same thing (hero ↔ emblem, photo ↔ silhouette).
