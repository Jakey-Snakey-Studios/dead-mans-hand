# Stage 4: The Ridge Road (Working Name)

Built 24 December 2026, first on the test page as 0.29.0 (25 December). Filmed from start to finish with the bot: all five stops clear, no errors, falls and the closing shot checked frame by frame. Not checked: by hand, with sound, on Easy, on phones or with a light gun.

**Story.** Your gang has the gold on a coach and the law wants it back. You ride on its tail, facing back, so they come to you.

## The Stops

Road numbers are metres from the middle of your coach: x is negative back down the road, and the player's right is -z. Yard numbers are from the yard's own centre. "Tall" is a 1.8 m man against the picture's height.

| Area | Stop | Camera | Who And Where | Tall |
|---|---|---|---|---|
| 13 | The Way Station | (0.3, 1.6, 1.5), on foot. Arrives from your loaded coach, across the yard, to the store | 8 men: 3 out of the store's door, 2 round its right corner, 1 round its left, 1 behind the hay, 1 behind the crates with a lit stick. 4.3 to 6.7 m | 33 to 48% |
| 14 | The Open Road | (-2.2, 2.45, 0.6). Opens beside the team, slides back along the coach | 6 riders on both sides and in the middle, 4.4 to 6.3 m | 34 to 50% |
| 15 | The Law Wagon | (-2.2, 2.2, -0.75). Rises to look far down the road, where the wagon comes up | 3 men on the wagon at 5.8 m, 2 riders beside it at 5.4 and 6.2 m | 35 to 43% |
| 16 | The Narrows | (-2.0, 2.75, 0). Looks up at the rock as it closes in | 6 riders, 3 at a time, at 3.5, 5.7 and 8.0 m | 57, 35, 25% |
| 17 | The Marshal | (-2.3, 1.95, 0.2). Leans low off the coach to watch him ride in | Boss (12 hits) at 4.4 to 5.0 m, riders 7 and 13 s later at 6 m | 45 to 51% |

- Every resting mark is within 68% of the way from the middle of the picture to its edge.
- One Winchester (on a barrel by the coach) and one tonic (left barrels), both in the yard. None on the road.
- **Narrows.** Two timber gates come past, 55 m apart, each with two bundles. Time drops to 45% while a loaded gate is over the riders. One shot sets off both bundles and takes every rider within 4.4 m.
- **The Marshal** is `pinkerton_heavy`. `sharpshooter` was ruled out: her files have no pistol stance, walk or run, and her hands have no finger bones.

## The Code (All In `next/main.js`)

| Piece | What It Does |
|---|---|
| `ORG` | Middle of the running line and how far back a loose horse is let go. Train values unless a ridge stop is up |
| `YARD`, `ROAD` | The two sets, at x 300, z 0 and z 120. `setAir` shows only the one in use |
| `yardLay`, `roadLay`, `dressRidge` | What stands where. Each road piece lists its stretches: `road`, `narrow`, `top` |
| `layRidge` | Slides the country. Pieces join or leave behind the camera, so scenery changes without a pop |
| `ridgeArrive`, `resetRidge`, `updateRidge` | Start of a stop, start over, every frame |
| `enter: 'deck'`, `updateWagon` | A man glued to the wagon: `deck: [forward, up, side]`, `up` = when he may shoot, `back` = where he waits. Shot, he goes off the side and is left on the road |
| `file` | Nose-to-tail places; the next man moves up |
| `blowCharge`, `updateGates` | The hung dynamite and the slow time |
| `swapSide`, `show`, `followShow` | The Marshal's change of side and his arrival. He can't be hit until the camera is back |
| `inRange`, `closeIn` | Nobody mounted aims from beyond 9.4 m; a rider with no clear line edges in and never vanishes |
| `SKY.day` | Full morning: the dawn picture turned and brightened, sun behind the coach |

The Duel keeps its slow ending through its own `duel` flag, and still gets its Stage Clear stamp because the next stop starts a stage. `tools/qa/zones.js` now counts ridge stops as outdoors and runs to area 17.

**Changed for the train too:** a horse that runs off only clears its old rider if he is still on that horse. Horse speed, lean and the closing rules are used on the ridge only.

## Changed After The First Look

- The road was a flat strip with hard edges: now ruts and soft edges are drawn into the desert itself (`roadIn`).
- The hills came out as a blue band like sea: the day sky has its own sandstone hills in haze (`dayK`).
- More cactus, stones and scrub. The shrub model is four plants with 8,000 triangles, so each spot keeps one.
- The road stood empty for 7 seconds: riderless horses leave sooner, there are five horses, and the next rider comes when one is left.
- Riders start 60 m back, inside the haze. The blue oil barrel in the yard is gone. A closing shot after The Marshal (`last`).

## Still Worth Watching

1. **Daylight.** Exposure was set for night. Sky, sun and fog are guesses and may blow out.
2. **Men on the wagon.** Their feet are set at 1.2 m by measurement, on a footboard that is narrow. They may float or stand in the bench.
3. **Falling off the wagon.** He is thrown sideways. The wagon has no physics, so a limb can pass through it.
4. **Wheels do not turn** on either coach or wagon: each is one mesh. Dust hides part of it.
5. **The gate's window.** About 2 seconds at the slow speed. It may be short for Jakey.
6. **Riders appear** about 50 m back in the haze. At full morning that may show.
7. **The third man in the Narrows** is only 25% tall until he moves up.
8. **Frame time.** The Narrows draws 26 rocks of 5,000 triangles, plus their shadows.
9. **Load.** One more deputy, two more horses and about 120 more props than before.
10. **The Marshal** shares a face with the Heavy at the other stops.
