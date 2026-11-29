# GNOMON: Design Document

A calm, deep puzzle game for kxrnage.com. Lives at `kxrnage.com/gnomon/`.
Built overnight on 29 November 2026 from the owner's brief: deep but calming and focused,
beautiful, original, with daily puzzles for coming back.

## The idea

A gnomon is the part of a sundial that casts the shadow. You place standing stones in a small
garden so that, as the sun crosses the sky, each plant gets exactly the sun and shade it wants.

- **Shadows fall away from the sun.** Morning: the sun is in the east, shadows fall west.
  Noon: the sun is high over the far side, shadows are half as long (rounded up) and fall toward
  you. Evening: shadows fall east. A stone's shadow is as long as the stone is tall (1–3,
  shown by carved notches).
- **Plants want things.** Each flower shows three beads (morning, noon, evening): gold wants sun,
  blue wants shade, and a bead fills in when the flower has what it wants. Ferns want shade all
  day. Lichen only counts (shade exactly N times, any order). Moonflowers want lantern light
  at night.
- **Night.** Lanterns light their tile and two tiles each way; stones block the light.
- **Fixed things.** Ruins cast shadows but can't be moved; ponds take no stone.

Every garden has exactly one answer, checked by a solver. Placing and moving stones is free,
so you can experiment; the depth comes from reasoning about three (or four) times of day at
once, where one stone's shadow helps one plant and spoils another.

## Content

- **Five chapters of ten gardens**, each teaching one idea with a hand-made or hand-picked first
  garden and a one-line lesson, then climbing in difficulty:
  I First Light (single-time wishes), II High Sun (two-time wishes), III The Long Day (ruins,
  ponds, ferns), IV Lichen (counting), V Nightfall (lanterns, moonflowers). A chapter opens
  when six gardens of the one before are done.
- **Today's garden:** a new garden every day, the same for everyone, made in advance for
  1,131 days (29 Nov 2026 to the end of 2029). Gentle on Monday, hardest at the weekend.
  Streaks, best times, and a share line.

Gardens are made backwards (`src/engine/generate.ts`): stand the stones, see where every shadow
falls, plant a flower on every free tile wanting exactly what it gets, then pull flowers out one
at a time while the answer stays unique. `scripts/levels.ts` builds the chapters and dailies;
`scripts/verify.ts` re-checks every shipped garden.

## Look and sound

A diorama garden on a floating plinth, in an oblique view. Sandstone standing stones, grey
mossy ruins, ponds with lily pads, stone lanterns. Shadows sweep as the sun moves along its arc;
the sky runs from a peach dawn to a blue noon, an amber evening and a starry night. Each chapter
has its own palette. Fraunces (soft serif) and Inter.

Sound is synthesized: a slow generative score of soft chords and glassy notes in each chapter's
key, through a long reverb; birds in the morning, crickets at night; a thunk and a note when a
stone lands, a chime when a flower is content, a cascade when the garden is done.

## Tech

Vite + React + TypeScript; the garden on a canvas (`src/game/view.ts`); rules, solver and
generator are plain TypeScript (`src/engine/`). Saves in `kxrnage.gnomon.v1` (progress, best
times, daily history, gardens left half-done, settings). `?debug` exposes the view as
`window.__gv` for tests.
