# Dead Man's Hand: Improvement Plan And The Next Four Stages

24 December 2026. The four new stages are a plan: nothing in them is built. Every name is a working name; Jacob picks.

Jacob, 24 Dec: "ask if the levels are the best they can be, or if we are just building off of flawed plans" and "work out a solid plan for improvement for dead man's hand and the next several stages". Review 6: more horseback ("this looks cool").

## Were The Plans Flawed?

Partly. The places are good. The staging was not: stops were written as lists of doors and floor marks, and nobody checked them from the player's eye. Measured on 24 Dec, that gave three faults that polish could never fix:

1. **Men too far away.** The middle man filled 15 to 30% of the picture's height at most stops. Our own rule is close and big.
2. **Men outside the picture.** At The Floor and Out The Batwings, two thirds to three quarters of the time a man aiming at you was hidden or past the edge.
3. **The same view three times.** Out The Batwings, Main Street and The Bank all looked at the bank door.

0.28.0 moves the marks and the cameras. The full table is in `stop-review.md`. From now on a stage starts with the camera, not with the doors.

## Finish The First Three Stages (To 1.0)

| Step | What | Done When |
|---|---|---|
| 0.28 | Staging pass, guns in hand, fewer pickups, storm, controller | Watched in motion, 100+ fps, on the test page |
| 0.29 | **A new face per stage.** Today the same six men fill every stop. Each stage gets one enemy that changes what you do | Each is taught alone, then mixed in |
| 0.30 | **A choice of road.** One fork per stage, picked by shooting a sign: the cellar or the balcony, the front door or the roof, the car or the running board | Both roads end at the same boss |
| 0.31 | **Reasons to replay.** Powered rounds, a mid-stage boss, Top 10 with initials, a medal for no hits taken | Works with one trigger |
| 0.32 | The better revolver, real light-gun check, touch check | Checked on the real devices |
| 1.0 | Full review with Jacob, then the public release | His word |

**New faces for the first three stages:** Saloon, the *Card Sharp*, who flips a table and shoots round it (shoot the lamp above him). Bank, the *Shield Man*, behind a strongbox lid with only his feet and hat showing. Train, the *Coupler*, who hangs off the car side and swings in and out.

## Rules For Every New Stage

1. **Close.** The middle man fills at least 35% of the picture's height. Nobody aims from beyond 9 m, except riders closing in.
2. **Camera first.** Lay the rail with plain blocks, photograph every stop, then dress only what the pictures show.
3. **The middle 60% of each picture stays clear**, and every man who aims is inside it.
4. **No view twice.** Two stops in a row never face the same wall or door.
5. **Men come from somewhere real:** a door that opens first, a ladder, a saddle, a wagon bed.
6. **One new enemy, one set piece and one boss a stage.**
7. **One gun and one tonic at most per stop**, never in front of a man.
8. **One trigger.** Specials happen by themselves or by being shot.
9. **Machine checks before anyone looks:** `tools/qa/zones.js` for size, edges, hidden men, circling and gaps. Then watch it at real speed.
10. **Real assets only**, credits recorded, under 10 ms a frame at 1080p on the RTX.

## The Road Ahead

The duel beside the engine ends the train job. Your man gets away with the gold, and the law wants it back.

| | Stage | Place And Hour | The New Thing | Set Piece | Ends With |
|---|---|---|---|---|---|
| 4 | **The Ridge Road** | canyon road, full morning | you are riding too | the bridge | the shotgun coach |
| 5 | **Silver Creek Mine** | tunnels, lamp light | light you can shoot out | the runaway ore cart | the Powder Man |
| 6 | **Boot Hill** | chapel and graves, thunderstorm | lightning shows who is there | the bell tower | the Undertaker |
| 7 | **Fort Garrison** | log fort at sunset, then the open plain | the crank gun | the gate, then the last ride | the Colonel |

The mood swings each time: bright and fast, tight and dark, strange and wet, then wide and golden.

### Stage 4: The Ridge Road

**Cues.** The coach chase in *Stagecoach* (1939); the horseback stages of *Sunset Riders* and *Lethal Enforcers II*; the coach robberies in *Red Dead Redemption 2*.

**Feel.** Speed. The first stage where nothing stands still.

| Stop | What Happens |
|---|---|
| The Livery | On foot, short: men burst out of the stalls. You take a horse |
| The Open Road | From the saddle: riders pull up on both sides, 3 to 5 m off, close enough to see their faces |
| The Coach | Alongside the stagecoach. Men lean out of both doors and lie on the roof |
| The Bridge | **Set piece:** the bridge ahead is wired. Shoot the fuse as you gallop at it |
| The Driver's Box | Boss, from the coach roof |

- **New enemy, the Lasso Rider:** a rope circles, and you shoot it before he throws.
- **Boss, the shotgun messenger:** two barrels, and he must reload. That is when you shoot.
- **Have:** horses with riders, the sliding world from the train, stagecoach, covered wagon, boulders, cactus.
- **Missing:** canyon walls (try `rock_face_02`), a trestle bridge, a livery interior.
- **Main risk:** motion sickness. The camera takes a third of the horse's bounce, and the horizon stays level.

### Stage 5: Silver Creek Mine

**Cues.** The mine cart chase in *Indiana Jones And The Temple Of Doom*; the mine in *Uncharted 4*; the coal-black faces of *There Will Be Blood*.

**Feel.** Close walls. Lamps are the only safety, and they break.

| Stop | What Happens |
|---|---|
| The Headframe | Daylight, men on the timber stairs, then the lift goes down |
| The Gallery | Lamps in a row. Each one that breaks leaves a dark patch that somebody uses |
| The Powder Store | Crates of dynamite behind them and beside you |
| The Ore Cart | **Set piece:** a runaway ride, men in the cart on the next track |
| The Deep Chamber | Boss, by a lake of lamp light |

- **New enemy, the Lamp Man:** a light on his hat. Easy to hit, and it blinds you for a moment when he looks straight at you.
- **Boss, the Powder Man:** throws bundles from behind a cart. Shoot them in his hand.
- **Have:** `modular_caves`, rails and ties, lanterns, crates, dynamite, layered blasts.
- **Missing:** an ore cart, timber props, a lift cage, a headframe.
- **Main risk:** too dark to be fair. Nobody fires without a lamp, a muzzle flash or eye-shine on him.

### Stage 6: Boot Hill

**Cues.** The graveyard duel in *The Good, The Bad And The Ugly*; the storm and mud of *Unforgiven*; the church fight in *Desperado*.

**Feel.** Strange and quiet between thunderclaps. This stage is men only: no ghosts.

| Stop | What Happens |
|---|---|
| The Gate | Rain, iron gate, two lanterns. Men behind the stones |
| The Open Graves | They climb out of graves they dug themselves |
| The Chapel | Doors bang open, pews fly, glass breaks inward |
| The Bell Tower | **Set piece:** shoot the rope, and the bell comes down through the floors |
| The Mausoleum | Boss |

- **New enemy, the Mourner:** stands still with a wreath until lightning shows the gun.
- **Boss, the Undertaker:** hides behind coffins he stands up as cover. The wood splinters away.
- **Have:** `tombstones_1` and `_2`, `wooden_coffins`, `ruined_cottage`, `crypt_of_kings`, the storm and thunder from 0.28.0.
- **Missing:** a chapel interior, pews, a bell.
- **Main risk:** rain costs frame time. Measure it before dressing the stage.

### Stage 7: Fort Garrison

**Cues.** The fort assaults in *Red Dead Redemption*; the machine gun in *The Wild Bunch*; the last charge in *Butch Cassidy And The Sundance Kid*.

**Feel.** The big one. Everything you have learned, at once.

| Stop | What Happens |
|---|---|
| The Palisade | Under the wall, men on the walkway just above you |
| The Gate | **Set piece:** a crank gun on a wagon. For fifteen seconds it is yours |
| The Barracks | Room to room, bunks and doorways, 3 m fights |
| The Powder Yard | The Card Sharp, Shield Man and Lamp Man together |
| The Last Ride | On horseback again, sunset, the Colonel's riders thinning out until it is just him |

- **New enemy, the Bugler:** harmless, but his call brings three more. Shoot the horn.
- **Boss, the Colonel:** a chase, then a duel from the saddle. Three rounds, as in The Duel.
- **Have:** `modular_fort_01`, `cannon_01`, `palisade`, riders, the duel rules.
- **Missing:** a crank gun, bunks, soldiers' coats.
- **Main risk:** size. Build it last, from parts proven in Stages 4 to 6.

## Build Order

1. Finish 0.28 to 0.31 on the first three stages. New stages copy whatever staging we get right here.
2. **Stage 4 first.** It reuses the riders and the sliding world, and it is what Jacob asked for more of.
3. Style frame of one stop, then the rail in plain blocks, then dressing. The style frame goes to the test page before the other stops are built.
4. Stage 6, because the storm is already made. Then Stage 5, then Stage 7.

"Have" means the file is in the library or the game. None of them has been tried in these scenes yet.

## For Jacob To Pick, When He Likes

- **Stage names:** the working names above, or: *Rider's Ridge* / *Hell Bent*; *The Deep Vein* / *Lights Out*; *Last Rites* / *Six Feet Down*; *The Garrison* / *Dead Man's Ride*.
- **First new stage:** The Ridge Road is recommended.
