# SHATTER — Design Document

## 1. Pitch

Drag to aim, let go, and a volley of glowing marbles ricochets through a stained-glass window. Every hit rings a
note in the window's key. Every broken pane bursts into tinkling shards that drift down and pile up like glitter.
Break the last pane and time slows while the whole window rings out a chord.

No timer, no lives, no reflexes. A window takes a couple of minutes. A chapel is five windows, about a quarter of an
hour. The journey goes on for as long as you like.

Who it's for: a little sister who loved breaking bricks in the old Shatter, and a player who wants arcade fun that
is stimulating but calm ("low cortisol").

## 2. The old Shatter, and what changes

The old Shatter was a neon brick breaker: a paddle, 60 bricks, three generic power-ups (multi, wide, life), three
lives. Nothing escalated, there was no big payoff, and it made no sound worth remembering.

| Old | New |
| --- | --- |
| Paddle and lives: reflexes, and losing hurts | Aim and release, at your own pace; nothing to lose |
| Generic power-ups | Charms that change *how* glass breaks, stacking into chain reactions |
| Same thing all game | Marbles multiply, combos climb the scale, every window ends in a finale |
| Silent | Every hit is a note; each volley plays a little tune |
| Bricks | Stained-glass pictures to collect |

Kept: breaking things, bright colors, the name.

## 3. Principles (from the research)

1. **One input.** Aim and release. No reflex test, no timer.
2. **Gentle failure.** If the glass reaches the line, the window slides back up. Nothing broken comes back.
3. **Rewards at three sizes.** Constant small ones (every hit a note and a sparkle), frequent medium ones (a pane
   bursts), rare big ones (chain reactions, the finale). Peggle's "Extreme Fever" is the model for the finale.
4. **Chain reactions you set up.** The best moment in the genre is when marbles slip above the glass and go wild
   (Holedown). Charms add more ways to start cascades.
5. **Sound answers everything.** Your shots make the music (Tetris Effect, Lumines). The notes are always in key.
6. **Visible growth in minutes.** More marbles, new charms each window (Ball x Pit, Vampire Survivors).
7. **Juice.** Flash, crack, shard physics, glitter, a little shake, slow motion at the end ("Juice it or lose it").

## 4. The turn

1. **Aim.** Touch and drag anywhere (or move the mouse). A dotted guide runs from the launcher to the first thing
   the marble will hit, with a short ghost of the bounce after it. Let go (or click) to throw. Dragging down below
   the launcher cancels. The angle is kept at least 8° above flat.
2. **Volley.** The marbles leave one after another along the line, all at the same speed, and bounce perfectly off
   the walls, the ceiling and the glass. Marbles have no gravity; shards and glitter do.
3. **Glow.** Each marble glows for 4 hits on glass. Then it fades, lets go, and falls straight through the glass
   (the Lantern charm adds more glow). Without this, marbles that slip above the glass rattle against the ceiling
   and clear a whole window in one throw; with it, that moment is still the best in the game, just not the end of it.
4. **Landing.** A marble that comes back down to the floor stops there. The first one to land decides where the
   launcher goes next; the others roll over to it.
5. **The glass slides down one step**, and the music moves to the next chord.

Long volleys speed up on their own (from 4 seconds in, up to 3× by 10 seconds). The button at the bottom right
speeds up at once; pressed again, it calls every marble home.

**The line.** A dotted line (the sill) sits above the floor. If the glass reaches it, the whole window slides back
up to the top with a whoosh. Panes you broke stay broken. The only cost is the window's **Clean** bonus. The game
never ends on you.

## 5. The glass

Each window is a picture in stained glass. Pictures are authored as small pixel maps (11 wide, up to 12 tall). They
are turned into glass by cutting the window into Voronoi cells around a jittered grid (one cell per pixel), relaxing
it once so the pieces look hand-cut. Each cell takes its pixel's color, and empty pixels are holes. Dark lead lines
run between the panes.

**Strength** is 1 to 6 hits, shown by small glowing studs in the middle of the pane (no numbers). Each hit pops a
stud and cracks the glass from the point of impact.

**Special panes** come in gradually:

| Pane | Inside it | When it breaks | From |
| --- | --- | --- | --- |
| Seed | a golden marble | +1 marble for the rest of the chapel | chapel 1 |
| Sunburst | a star | 2 damage to the panes around it | chapel 1, window 3 |
| Prism | a rainbow | throws out 6 rainbow sparks (extra marbles for this volley) | chapel 2 |
| Bell | a bell | 1 damage to every pane of the same color | chapel 3 |

**Rose windows.** Every chapel ends in a round rose window: a center pane and rings of 6, 12, 18 and 24 pieces, with
symmetrical colors, made procedurally.

## 6. Chapels

A chapel is five windows: four pictures and a rose window. Each chapel has its own key, chord progression, palette
and backdrop. A chapel is one **run**: you start it with the base marbles and no charms, and you grow from there.

| # | Chapel | Key and chords | Mood |
| --- | --- | --- | --- |
| 1 | Morning | C major: I, vi, IV, V | warm dawn |
| 2 | Garden | G major: I, IV, vi, V | green and gold |
| 3 | Sea | D minor: i, VI, III, VII | blue, gentle |
| 4 | Night | A minor: i, iv, VII, III | violet, starry |
| 5 | Star | E major: I, iii, IV, iv | silver and rose |

After chapel 5 they cycle with harder glass and new palettes.

Difficulty rises slowly. Each window has an average strength (1, 1.6, 2, 2.4 and 2.9 through a chapel, plus 0.55
per chapel, up to 5), and each pane rolls near it. The step down each volley grows from 0.6 of a pane to 1.1. Each
window has 2 golden seeds. Base marbles: 8 in chapel 1, +2 per chapel to 16.

## 7. Charms

Before the first window of a chapel (except the very first window of the game, which starts straight away), and
after each window, pick one of three charms. Picking one you have raises its
level (up to 3). Charms last until the end of the chapel.

| Charm | Level 1 | Level 2 | Level 3 |
| --- | --- | --- | --- |
| **Twin** | a marble that breaks a pane splits in two, 1 time in 3 | 2 in 3 | every time |
| **Diamond** | marbles go straight through panes they break | ... and hit 1 in 4 times for double | 1 in 2 |
| **Kinship** | a broken pane sends a spark to the nearest pane of its color | 2 sparks | 3 sparks |
| **Prism** | the first marble bursts into 5 rainbow sparks on its first hit | first 2 marbles | 7 sparks each |
| **Iron** | every 4th marble hits twice as hard | every 3rd | every 2nd |
| **Glass Rain** | a broken pane drops a falling piece that cracks the glass below | 2 pieces | 3 pieces |
| **Springs** | half the marbles bounce off the floor once | all of them | twice |
| **Firecracker** | 1 in 4 broken panes burst, cracking their neighbors | 1 in 2 | 3 in 4 |
| **Big Marbles** | marbles are bigger | bigger | biggest |
| **Great Bell** | every 40 hits in a volley, the bell cracks 6 panes | every 30 | every 20 |
| **Golden** | the last marble of each volley is gold (3× damage) | the last 2 | the last 3 |
| **Handful** | +3 marbles | +3 more | +3 more |
| **Lantern** | marbles glow for 2 more hits | 4 more | 6 more |
| **Starsight** | the guide shows 2 bounces | 3 | 4 |

Kinship, Firecracker and Glass Rain can set each other off, which is where the big cascades come from.

## 8. Music

- **The chord.** Each chapel has a 4-chord progression with extended voicings (added 9ths and 7ths). Each volley
  moves to the next chord. A soft pad holds the chord underneath and breathes.
- **A hit** that cracks a pane plays a glassy bell on a chord tone picked by the pane's height (higher glass, higher
  note). The window is tuned like a harp, so random hits sound like wind chimes.
- **A break** climbs a ladder: the first break of a volley sounds the chord's root, the next a step up the chord,
  and so on over two octaves, then wraps (Peggle's rising pitch). A tinkle of tiny shard notes rides on top.
- **The finale** is a strum of the whole chord across four octaves over a low root, and the glitter is counted with
  quick rising notes.
- **The sliding back up** is a soft falling whoosh, never an alarm.
- Everything plays through a cathedral reverb and a gentle compressor. Voices are capped so a hundred marbles still
  sound like music, not noise.

## 9. Glitter and the gallery

Glitter is the score. Hits are worth 10, breaks 50 plus 10 for each break before it in the same volley, seeds and
special panes 100. Finishing a window adds a bonus, doubled when it is Clean. The shards that fall really do pile up
in a heap on the floor, so a good window leaves a big heap.

Finished windows go into the **gallery**, grouped by chapel, with a mark for Clean ones. Total glitter unlocks marble
styles (pearl, ruby, sapphire, emerald, gold, rainbow, starry). They're cosmetic only.

## 10. Feel

- Hit: the pane flashes, a stud pops, a crack spreads, and sparkles fly.
- Break: the pane splits into shards (a fan from the point of impact) that fly, spin, glint and fall, a soft glow,
  and a tiny shake.
- Combo words at 10, 25, 50 and 100 breaks in one volley: "Sparkly!", "Dazzling!", "Brilliant!", "Radiant!".
- When only a few panes are left, they shimmer so they're easy to find.
- Finale: a short freeze, then slow motion and a slight zoom, a white bloom, the strum, light floods the chapel,
  the marbles fly home in gold, and the heap of glitter sparkles left to right as it's counted.
- A setting turns off the shake and flashes.

## 11. Presentation

- A portrait field 360 × 640 units, scaled to fit the screen, with the HUD above it and the charm bar below it.
- A dark chapel interior (deep indigo and violet) where the glass glows like it has the sun behind it, throwing
  colored light shafts down into the room, with dust drifting in the light.
- The font is Fredoka: rounded, friendly and easy for a kid to read. Few words, big buttons.
- The title is drawn in glass.

## 12. Onboarding

The first window teaches by doing, with one line at a time:
1. Before the first throw: a hand shows "Drag to aim, let go to throw".
2. After the first volley: "Break all the glass to finish the window."
3. The first time the glass gets near the line: "Don't let the glass touch the dotted line!"
4. The first seed: "Golden seeds give you more marbles."
5. The first charm pick explains charms in one sentence.

## 13. Tech

- Vite + React + TypeScript, like the other games. Canvas 2D for the game, React for the screens.
- `src/engine` holds a deterministic simulation: marbles move at a fixed step (1/240 s) with continuous collision
  against the walls and the convex panes (edges and corners), using a grid for the broadphase. Charm effects and
  special panes live here too. It sends events (hit, break, seed, spark, land, slip, clear) to the game.
- `src/game` runs the loop, input, time scaling and effects, and turns events into pictures and sound. Each pane is
  drawn once into its own small sprite and redrawn only when it cracks.
- `src/game/music.ts` is a Web Audio synthesizer: FM bells, a pad, a tinkle generator and a generated reverb.
- `scripts/sim.ts` plays whole chapels with bots, headless, to tune the difficulty.
- Saves live in localStorage under `kxrnage.shatter.v1`: the chapel and window you're on, your marbles and charms at
  the start of that window, glitter, the gallery, the marble style and the settings.

## 14. Balance

`npx tsx scripts/sim.ts <chapels> <bot> <runs>` plays chapels headless. Three bots: `random` (aims anywhere, like a
small child), `human` (aims by what the aiming line shows: through gaps, at low glass and seeds, with a wobble) and
`smart` (tries 14 angles on copies of the world and keeps the best; an expert who can see the future).

With the glow and the strengths above, windows take about 5 to 12 throws for the human bot and 4 to 11 for the
random one, and the glass reaches the line now and then (0 to 0.5 times a window, more in later chapels). The smart
bot clears most windows in 2 or 3 throws, which is what finding the gaps feels like.

## 15. Status

- [x] Engine and balance sim
- [x] Renderer, effects, music
- [x] Screens, saves, charm picks, gallery
- [x] Tested on phones (iPhone SE, iPhone 13) and desktop; launch assets (icons, share image, manifest)
