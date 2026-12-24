# Dead Man's Hand: Assessment And Finish Plan

23 December 2026. Assessed: 0.19.0 (live). Jacob's bar: "is it the best we can do?" The benchmark is Red Dead Redemption 2 for look, bodies and the train robbery, and Virtua Cop 2, Time Crisis and Lethal Enforcers II for the shooting.

## The Honest Answer

0.19.0 is a good arcade shooter with strong stage design. It was not the best we can do. The studio already had the parts to go much further: full-detail materials were being thrown away at load, three of four music tracks were never played, and the train never left the station.

## Assessment

Scores are Claude's own, out of 10, from reading the code and watching bot captures. "Bot" means nobody has judged feel with a mouse or a light gun.

| Area | 0.19.0 | What Holds It Back | What The Best Do |
|---|---|---|---|
| Shooting rules | 8 | Fair rings, disarms, multi-hit and hat shots are all in. One extra gun, the Winchester. No automatic slow-motion reward | Dead Eye (RDR2), Justice Shot (Virtua Cop 2) |
| Stage design | 7 | 10 stops, varied entrances. No boss, no branch, no duel | A boss per stage and route choices (Lethal Enforcers II, Virtua Cop 2) |
| Light and surfaces | 4 | Shine and bump detail stripped from every model; one flat fill light | One strong warm key, haze, dark shadows with detail in them (RDR2) |
| Shadows | 2 | Men had a dark blob underfoot and no shadow | Every man casts one |
| Bodies and hits | 6 | 10 recorded deaths and a flinch. No physics, so the same fall repeats | Euphoria reactions: the body answers where it was hit |
| Clipping | 5 | Nothing kept men apart, so they walked through each other and through kneeling men | No overlap |
| The train | 3 | Parked for all three stops | A moving train, riders alongside, steam and speed |
| Sound | 6 | Recorded guns are good. One music track for the whole game; no train sound | Music that follows the scene |
| Menus | 8 | Wanted posters fit the world. No controller support | |
| Characters | 6 | Six bodies, hats part of the mesh, so a hat shot is only a puff | Hats fly off |

## 0.20.0: Done On This Branch

- Moving train, riders on horseback, braking finale, recorded steam-train and horse sounds.
- Film look on PC: full surface detail, real shadows, moonlight, the studio's shared picture finish. `?arcade` shows the old look.
- Men steer round each other, wait for an occupied spot, and run off when disarmed.
- Bodies melt into the ground.
- A music track per stage.
- Two more guns, picked up by shooting them: a double-barrelled Coach Gun that fires a spread, and Dynamite that you throw where you aim. The Winchester stays. Working names.
- Everything on the bars and shelves is its own object with its own break: wine and whiskey bottles, mugs, jugs, candles, brass, vases. Real scanned or modelled props, one shot each, and a running score for hitting several in a row.
- Pickups are the real gun or bottle, lit and slowly turning, instead of a flat icon.
- Photographed night and dawn skies; the train now runs from night into dawn.
- A layered dynamite blast.

### Checked Before It Went To The Test Page

A bot played all 12 stops from start to finish, on the RTX 4060, muted.

- No page errors. Twelve stops cleared and the game loops back to the title.
- About 10,000 steps checked for men standing inside each other (closer than 0.42 m on the same floor): none.
- Every bottle and pickup is set down on what is really under it when the game loads.
- Frame time at 1920x1080 is about 7 to 10 ms (100+ fps). The bank lobby is the slowest stop, at about 10 ms.

Faults found and fixed on the way: a gun pickup that hid the last man in the Express Car and stalled the bot there, sky showing through the bank wall, a black hill at the Water Stop, white cash registers, blocky flecks on steel and planks, horses running through each other, riders hanging upright when shot, bottles floating.

Not judged yet: how it feels with a mouse or a light gun, the sound mix by ear, and phones or tablets.

## Road To 1.0

Each step ships to the test page, gets watched in motion, then waits for Jacob's word before it goes live.

1. **0.21 Bodies.** (Ragdolls done in 0.21.0. Hats wait on real hair for all six men, made in Blender; the flying code is on branch claude/flying-hats.) Physics ragdoll on death with Rapier (Apache 2.0, bundled), blended from the recorded death; wounds that stay on the body; hats as real props that fly off.
2. **0.22 Dead Eye.** (Done in 0.22.0, on the test page. The player fires the shots; near ones find their man.) Automatic, no extra button: a run of head shots and disarms fills it, time slows, every man is marked, the shots land.
3. **0.23 Bosses And The Duel.** (Done in 0.23.0, on the test page: one villain who returns, instead of a different boss per stage.) One boss per stage with a weak point, and a one-trigger quick-draw duel to end the game.
4. **0.24 Atmosphere.** (Mist, dust, indoor haze and wind built in 0.24.0, on the test page. Light shafts, moving cloth and the storm are not done.) Fog banks, light shafts, dust and coal smoke lit by the lamps, wind in cloth, a distant storm over the train.
5. **0.25 Steady Hands.** (Built in 0.25.0, from Jacob's notes on 0.24.0: gun poses, planned walks, stronger ragdolls, new breakables.)
6. **0.26 Controls.** Controller support in menus and play; the X-Gunner light gun set-up check.
7. **1.0.** Full-game review with Jacob, 100+ fps at 1920x1080 all the way through, credits, live.

## Shared Effects Settings (jss-fx)

The settings live in `next/main.js`; `lib/jss-fx.js` is a copy of the studio file and is never edited here.

| Setting | Value |
|---|---|
| Smoke tint, night | .42 / .34 / .32 |
| Smoke tint, dawn | .80 / .64 / .54 |
| Smoke tint, indoors | .62 / .50 / .40 |
| Explosion | size .8, smoke .8 |
| Speed | `FXRATE` 1.25, so smoke clears sooner |
| Train drift | the train's speed x .9 / `FXRATE`, backwards |
| Muzzle flash | the game's size x .8, pointed at the player |
| Lamp flame | .13 m |
| Sheets loaded | boom_a, boom_b, burst, smoke, cloud, fire, flame |
| Where | PC only. Phones and tablets keep the old effects until measured. `?fx=1` and `?fx=0` switch them |
| Muzzle light | half a meter ahead of the gun, strength 5, decay 1 |

Cost at 1080p by the card's own timer, three blasts in The Lobby at 6 and 7 m, typical and worst 5%: 0.08 to 0.15 ms and 0.14 to 0.43 ms. 0.3.0 and 0.4.2 cost the same; the copy measured second always reads a little slower, even against itself. Screen cover peaks at 6.7 screens (limit 12). Earlier figures here of 1.6 to 3.3 ms came from a test that paused between frames, which lets the card slow down: do not use that method.

### Weather

`airOf()` in `next/main.js` holds the settings. All use the `cloud` sheet and drift with `wx`/`wz`.

| Where | Puffs | Size | Strength | Wind | Color |
|---|---|---|---|---|---|
| Night, outdoors | 11, 8 to 22 m away | 4.5 to 8 m | .50 | .55 m/s | .42 / .50 / .68 |
| Dawn, train stopped | 16, 9 to 26 m away | 5 to 9 m | .36 | 1.6 m/s | .95 / .66 / .44 |
| Indoors, under the ceiling | 6, 4 to 10 m away | 3 to 4.5 m | .075 | .1 m/s | indoor tint x 1.5 |

- Dawn puffs must fade at the true ground (`gy: 0`): the engine stop looks down on them, and a lower value shows a straight cut line.
- The `wisp` sheet is too thin and dark for mist, even at five times the strength.
- Distance fog: night .018, dawn .019.
- Cost at 1080p: 0.2 to 0.9 ms in the worst 5% at six stops (one of six water stop runs read 2.1; the other five read 0.7 to 1.0).

## Open-Source Tools Chosen

| Tool | Licence | Use |
|---|---|---|
| rapier3d-compat | Apache 2.0 | Ragdolls, falling props |
| three-mesh-bvh | MIT | Faster, exact bullet and sight rays |
| N8AO | CC0 | Better contact shadows, if the shared look needs it |
| three.quarks 0.15.6 | MIT | Smoke and dust; newer versions need a newer three.js |

Not used: realism-effects (unmaintained for our version), takram atmosphere (planet scale), light-gun-game by ckeisc (no licence shown, so its code can't be copied).
