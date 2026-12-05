# Themes and art

## Why the worlds are original

The games borrow the mood of five shows the player loves: *He-Man and the Masters of the Universe* (Netflix, 2021–22), *Batman*, *The Flash*, *Teenage Mutant Ninja Turtles* and *Spidey and His Amazing Friends*. Their characters, names, logos, music and designs belong to Mattel, DC, Nickelodeon and Marvel. This repo and the GitHub Pages site are public, so none of that can be in them.

Instead, each game gets an **original world** that borrows a show's genre and mood: the kind of hero, the setting, the colors, the energy. Ideas like a speedster, a caped night hero, ninjas who love pizza, a sword hero with a castle, or a team of hero friends are free to use. Specific characters and designs are not.

For the real heroes, the parent area has **My Pictures**: the parent photographs his own toys (or family) on the tablet and assigns the photos to a game's picture slots. They stay on the device and never touch this repo.

## The worlds

| Game | World | Mood borrowed from | Look and palette | Never use |
|---|---|---|---|---|
| Memory Pairs | Hero Friends | *Spidey and His Amazing Friends* | A sunny team of kid heroes, each with their own color, mask and emblem; bright primaries | Spiders, webs or web patterns, spider emblems, Marvel names or logos |
| Number Race | Pizza Rooftop Race | *Teenage Mutant Ninja Turtles* | Ninja kids racing across city rooftops at sunset to a giant pizza; warm oranges and purples, rooftop grays | Turtles or shells, a set of blue/red/orange/purple masks, a rat master, sewer lairs, TMNT names or logos |
| Drive the Road | Night City Drive | *Batman* | A caped night hero's sleek midnight-blue car on glowing roads under a big moon; navy, black, warm yellow | Bats or bat shapes, pointy-eared cowls, "Gotham", the Batmobile's shape, DC names or logos |
| Letters of My Name | Power Name | *He-Man and the Masters of the Universe* | A sunny fantasy kingdom, a young sword hero and a small friendly dragon; gold, sky blue, light stone | A skull-faced castle, armored green tigers, skeleton villains, "I have the power", He-Man's sword design, names or logos |
| Freeze Dance | Lightning Freeze | *The Flash* | A speedster kid dancing in streaks of lightning and freezing in ice crystals; electric blue, yellow, white | A red suit with a lightning bolt in a white circle, "Flash", S.T.A.R. Labs, DC names or logos |
| English Words | Hello Hero | The hero bases of all five shows | A bright, round hero HQ with a big window and a console, and a grown-up hero with a headset who speaks English; teal, coral, cream and gold | Any show's headquarters (the Batcave, Castle Grayskull, the turtles' lair, Spidey's WEB-Quarters, S.T.A.R. Labs), a signal shone into the sky, a "Captain" with a star emblem, any show's catchphrases or voices, faces on vehicles, word pictures that look like known characters (Simba, Thomas, Lightning McQueen, Baymax, WALL-E) |

The same goes for sound: no theme tunes, catchphrases or clips from any show. All music and sound effects are generated in code. English Words' voice is generated with an openly licensed text-to-speech model (Kokoro-82M, Apache-2.0). It is never a recording of a person, a show's voice, or one of the voices built into macOS.

## Art style

- **Original SVG, made in code**: React components or `.svg` files in the game's folder. No downloaded, traced or AI-generated images of existing characters.
- **Sticker style**: flat colors, thick dark outlines (4–6 px at 1×), rounded shapes, at most a soft highlight instead of gradients.
- **Chunky characters**: a big round head (about a third of the height), a small body, a simple mask across the eyes, a cape as one simple shape, an emblem on the chest. Two or three colors per hero plus the outline.
- **Readable at a glance**: every character and object is recognizable by shape as well as color (color-blind safe), and from 2–3 m away in Freeze Dance.
- **Friendly**: nobody fights and nothing is scary. Swords glow and point at the sky; ninjas jump and flip.
- **Shared tokens**: outline color and width, corner radii, shadows and the celebration palette live in the kit's `theme`; each world adds its own palette.

## Picture slots

Each game declares picture slots, for example Memory Pairs' card faces or Number Race's player tokens. When the parent assigns photos to a slot, the game shows them inside a rounded frame or a circle badge, so no cut-out is needed. When a slot is empty or has too few photos, the game fills in with its own art.
