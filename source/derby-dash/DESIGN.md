# DERBY DASH — Design Document

Owner: Kxrnage (direction). Build: code only, plus the owner's 18 horse paintings (used as portraits).
Lives at `kxrnage.com/derby-dash/`, replacing the old Phaser prototype.

## 1. Pitch

A horse racing and betting game that plays like a night at the track on television. You
follow one season on a fictional racing circuit: a roster of horses you come to know, six
venues with their own look and sound, race days building to the Derby. Study the form,
read the tote board, bet, then watch it unfold live: the bugle, the bell, the call, the
roar down the stretch, the photo. The odds are honest pari-mutuel odds from a real race
model, so studying the horses pays.

Everything is original: circuit, venues, horses, people, races, graphics and sound.
Play money only.

## 2. Decisions (questionnaire, Nov 2026)

| # | Topic | Choice |
|---|---|---|
| 1 | Core | **Betting game**: study the field, bet, watch, done properly |
| 2 | Race view | **Broadcast camera** following the pack **plus a mini-map** of the oval |
| 3 | Horse art | Horses drawn in code with a real gallop; the owner's 18 paintings are the portraits of 18 star horses |
| 4 | Look | **Several venues**, each with its own look and time of day |
| 5 | Progression | **A season**: race days across venues building to the Derby; later days bring bigger purses and limits |
| 6 | Horses | **Persistent roster** of named horses with form, histories and rivalries; room for random fields and expansions |
| 7 | Bets | Win / Place / Show **plus Exacta and Trifecta** |
| 8 | Form info | Simple by default, **detailed on tap** |
| 9 | During the race | **Just watch** |
| 10 | Presentation | **Full broadcast**, as immersive as possible: commentary, crowd, hooves, ambience, camera, photo finish, replay |
| 11 | Race length | **Condensed**: about 30–45 s |
| 12 | Phone | **Portrait** |
| 13 | Sound | **Synthesized**: bugle, bell, crowd, hooves, ambience; no music in races |
| 14 | Broke | **Bailout loan**; the season continues |
| 15 | Extras | **Records and a hall of fame** |
| 16 | Name | Keep **Derby Dash** |
| 17 | References | None: make it our own, at a AAA standard |

Later, maybe: an off-season "simulcast" channel of random races that don't touch the season.

## 3. The circuit

**The Crown Circuit**, six venues, twelve race days, one season.

| Venue | Look and time | Surfaces | Sound |
|---|---|---|---|
| **Bellwater Park** | home track; bright afternoon, white grandstand with green roofs, infield lake and fountain, flags | dirt, turf | big friendly crowd, gulls over the lake |
| **Sable Ridge** | early morning in the mountains, mist, pines, cool blue light | dirt | birdsong, wind, a thinner crowd |
| **Copper Mesa** | desert at golden hour, red mesas, saguaros, a huge sun | dirt | warm wind, cicadas |
| **Kingsmere** | country turf course, overcast, hedgerows, old stone stand, rolling hills; often rain | turf | murmuring crowd, rain |
| **Harbor Lights** | night racing under floodlights by the sea, city skyline, lighthouse | dirt | surf, foghorn, a loud late crowd |
| **Crown Point** | the Derby venue: a grand clubhouse under a golden crown, twilight, packed stands | dirt, turf | the biggest crowd of the season, fireworks after the Derby |

Calendar: days 1–6 visit the venues in order; days 7–11 visit Bellwater, Sable Ridge,
Copper Mesa, Kingsmere and Harbor Lights again; day 12 is **Derby Day** at Crown Point.
Each day has a card of six races, rising in class through the card and through the season.
Table limits rise with the season (max bet $200 on day 1 up to $2,000 on Derby Day).

Race classes: Maiden, Claiming, Allowance, Stakes, Graded Stakes (G3, G2, G1). Derby
preps (graded stakes for three-year-olds) award **Derby points**; the top 14 three-year-olds
by points run in the **Crown Derby** (10 furlongs on dirt), the last race of the season.

## 4. The roster

About 150 horses, persistent through the season. Each has a name, age, sex, coat colour and
markings, owner silks, trainer, regular jockey, attributes, a running style, a form cycle,
and a history of past races (generated for the seasons before, then real as you play).

- **Stars:** the 18 painted horses. Twelve are the three-year-old classic crop, the Derby
  contenders; six are older champions who headline the stakes. Their track sprites wear
  the coat and silks from their paintings.
- **Everyone else:** drawn in the same style by code, portraits included.
- Horses race every two or three race days, so you see them again; rivalries come from
  horses who keep finishing close together.
- Expansion: the roster is data. New seasons age horses (some retire, two-year-olds
  graduate) and can add new names; random "open" fields are possible for special cards.

Hidden attributes: cruising speed, stamina, finishing kick, early speed, consistency,
surface and wet-track aptitude, best distance, gate reliability. Players see them through
form: finishing positions, beaten lengths, **Dash Figures** (speed figures), running lines
(position at each call), trainer and jockey records, and notes ("first time on turf",
"blocked in the stretch last time", "drops in class").

People: about 16 jockeys and 14 trainers, original names, each with a small skill edge
and specialties.

## 5. The race model

A 2D simulation along the oval: each runner has a distance along the course and a lane
(1 = rail). Every tick (1/30 s of race time):

- **Pace:** each runner wants a speed set by running style and race phase (break, early,
  middle, turn for home, stretch); front-runners go early, closers save it for the stretch.
- **Energy:** stamina drains faster above cruising speed and when racing wide; running
  on empty means fading. Drafting behind another horse saves energy.
- **Ground:** wide trips on turns cover more distance (lane width × turn angle).
- **Traffic:** a horse with a runner just ahead in its lane is checked unless it can switch
  lanes; closers swing wide in the stretch to find room.
- **Variance:** daily form (consistency), break quality, rare stumbles; a seeded random
  stream so every race can be replayed exactly. On the day, each field's cruising speeds
  are pulled 25% toward the field's average: fields finish closer than they look on paper.

Calibration (scripts/season.ts and margin checks over several simulated seasons): final
times close to real ones (6f about 1:09, a mile 1:35, 10f 2:01 at stakes level); median
winning margin about 1.8 lengths, about 10% of races won by 5 lengths or more, photo
finishes about 12%; favourites win about a third of the time; the model's chances match
outcomes bin by bin.

Real race times (a mile in about 1:36) are condensed for the broadcast: the race is
simulated in real seconds and the clock speeds up and slows down (see the broadcast), so
every race lasts about 30–45 s.

## 6. Odds and money

- **True chances:** before each race, the same model runs 400 times with different seeds;
  win, place and show chances come from those runs.
- **The public:** bettors are good but biased: they overbet favourites, last-out winners,
  star names and top jockeys. Public money builds through the countdown to post, so the
  tote board moves.
- **Pari-mutuel pools:** Win, Place, Show, Exacta and Trifecta pools with takeout (16 % on
  win/place/show, 20 % on exotics); payouts per $2, rounded down to the dime; the player's
  own bets go into the pools too. Every horse gets at least 0.6% of the public's win money,
  and exotic pools spread 10% of their money evenly over all combinations (wheels and
  boxes), so a wild trifecta pays tens of thousands, not millions.
- **True chances run off the main thread:** the Monte Carlo runs in a web worker, the
  whole card opening in the background as soon as the race day starts.
- **Morning line:** the track handicapper's line, printed in the program.
- Odds shown the American way (5-2, 9-5, 30-1); payouts as "$2 pays".

Bets: Win, Place, Show; Exacta and Trifecta, straight or boxed. Minimum $2.

Bankroll starts at $1,000. When it can't cover a minimum bet, the **bailout desk** lends
$500 (up to three times a season); loans are repaid from winnings at 25 %, and net worth
(bankroll minus debt) is the season score.

## 7. The broadcast

**Race screen (portrait):** the broadcast on top (about half the screen), the race call
under it, then the mini-map of the oval and your horses' live positions.

- **Camera:** in the infield looking out, so the inside rail is nearest and the runners
  go left to right with the venue behind them: the grandstand and crowd along the home
  stretch, each venue's landscape elsewhere around the oval. Depth: wider lanes are
  farther away (smaller, higher). The camera holds on the starting gate, then tracks the
  leaders, framing the field down the backstretch and tightening on the first four or five
  in the stretch; a real zoom pulls the whole picture toward the middle of the frame.
- **The race clock:** a little faster than real time out of the gate, quick down the
  backstretch (whatever it takes to fit 30–45 s), about 1.5× through the stretch, real
  time in the last 70 metres and slow motion at the wire.
- **The scene per venue:** sky (sun, moon, stars, clouds), weather (rain, fog), distant
  landscape in parallax layers, trees and floodlights around the oval, the grandstand
  (pre-rendered, with frames of the crowd on its feet for the stretch run), the far rail,
  the track (harrowed dirt with hoof marks and puddles when wet, or mown turf), the inside
  rail with furlong poles and the winning post, and the infield (with the turf course
  inside a dirt race, or the dirt course beyond a turf race).
- **Horses:** pixel-art sprites drawn in code: a 12-frame gallop (legs by IK, head nod,
  tail), coats and markings, jockeys in silks, saddlecloth numbers in the standard colours;
  shadows by the venue's light; dirt, turf clods or spray kicked up behind; number tags
  overhead, with a gold ring on the player's horses.
- **Moments:** the bugle while the field stands in the gate, the bell and the doors, the
  break; fractions as the leader passes each quarter; the stretch run with the crowd
  building; the wire; a **photo finish** (sepia, strip line on the wire, verdict); the
  gallop-out; a slow-motion **replay** of the stretch from the results.
- **The call:** text commentary written from race events (break, early leader, the half,
  moves, traffic, the stretch duel, the finish), with an optional spoken caller using the
  device's voice.

**Sound (Web Audio, synthesized):** an original bugle fanfare, gate clang and bell,
hoofbeats triggered by the sprites' footfalls on screen (panned, louder up close), a crowd
that murmurs and swells from the far turn to a roar at the wire, venue ambience (birds,
gulls, wind, cicadas, surf, foghorn, crickets) and rain, ticket printing, a chime and the
register for a winner, a torn ticket for a loser.

## 8. Screens

1. **Title**: logo over a live scene of the season's next venue.
2. **Season**: calendar of race days, bankroll and debt, Derby points leaders, news.
3. **Race card**: today's six races; post times, class, distance, surface, purse, field.
4. **Program**: the field; post position, saddlecloth, silks, name, jockey, trainer,
   morning line, live odds, form figures; tap a horse for its **detail** (portrait, past
   performances with Dash Figures, records by surface and distance, notes).
5. **Bet slip**: bet type, horses (or combinations), amount chips, confirm; the tote
   board with live odds and pools; your tickets.
6. **Race**: the broadcast.
7. **Results**: order, margins, payouts, your tickets; replay.
8. **Day end** and **season end**: profit, best hits, records; the hall of fame.
9. **Settings**: volumes, race caller voice, reduced motion; **How to bet** guide.

**Desktop** (a window at least 980 px wide and wider than tall) gets its own widescreen
layout; phones and portrait tablets keep the portrait one:

- **Title:** the live race fills the screen, the logo and menu on the left.
- **Race day:** the venue across the top, the card as a two-column grid, money, the next
  race and the Derby points table in a sidebar.
- **Program:** the field as a table (style, record, last and best Dash Figure, odds), with
  the bet slip always open in a sidebar above your tickets and Go to post.
- **Race:** the broadcast fills the screen with a sidebar for the call (with the last few
  lines), the running order with gaps in lengths, the mini-map and your horses. The camera
  shows more of the track on wider screens rather than bigger horses.
- **Results:** every finisher and the payouts beside your tickets; horse pages open as
  dialogs; the other pages sit in a centred column.

Fonts: Barlow Condensed (scoreboard, numbers, headings), Inter (text).

## 9. Records and hall of fame

Biggest payout, longest-odds winner, best day, best season (net worth), most trifectas,
Derby winners by season, and the season's champions (horse of the year, top jockey).
Saved locally (`kxrnage.derby.save.v1`, settings in `kxrnage.derby.settings.v1`).

## 10. Tech

- Source `source/derby-dash/` (Vite + React + TypeScript); builds into `/derby-dash/` at
  launch. Menus in React; the broadcast on one canvas with its own loop.
- The engine is plain TypeScript (no DOM): roster, season, race model, odds, pools,
  payouts, commentary. Scripts check it: model calibration (favourites win about a third
  of the time), payout invariants, every race on the calendar running cleanly.
- The owner's paintings: originals moved to `source/derby-dash/art/originals/`; cleaned,
  cropped and resized portraits are generated into `public/portraits/`.
- Development views: `?lab` (every sprite galloping; `&strip=N`, `&frame=N`),
  `?broadcast&day=N&race=N&seed=N` (one race on the broadcast; `&t=S` holds a moment,
  `&weather=rain&going=sloppy`, `&zoom=2.4` for wide stills, `&og` for the share image),
  `?debug` (exposes `window.__dd.simDay()` to fast-forward race days).
- Performance: the broadcast canvas renders at up to 2× device pixels; with the grandstand
  pre-rendered it holds 60 fps on a 4× throttled CPU in a software renderer.
