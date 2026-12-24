# Dead Man's Hand Backlog

Target device (Jacob, Dec 20, 2026): **PC first.** Build, tune and sign off on the RTX laptop in a desktop browser (1920x1080, mouse and keyboard, controller where the game has one, 60 fps cap). The iPad mini is no longer the target or the release gate: keep touch play working where it exists, but never trade PC quality for it. Only Scrap Dome stays iPad mini first.

Stage: Vertical Slice → Alpha   Current version: 0.9.0

Jacob's verdict after a full round (Dec 12, 2026): "I liked it. We can really do something here."

~~Superseded Dec 20 by PC first (see top).~~ Target devices (Jacob, Dec 12 15:14): higher-end iOS (iPad Pro / iPad Air M-series, recent iPhone Pro). Test on a high-end iPad profile (1366x1024 at 2x, touch, Safari identity), aim for 60 fps there; 2048 px textures where they show; keep a cheap lighter fallback for older devices. Not the iPad mini.

Polish means (Jacob, Dec 12 15:52): check textures for breaks and lighting; check models for disconnected parts and accessories; smooth motion and gameplay; camera work and shaders consistent throughout. Ask "does it look like it's supposed to, and what is it supposed to look like?", compare with RDR2, Hard West, Desperados III and XCOM. Polished = finished and release-ready; say so when it isn't.


## Overhaul: First-Person Light-Gun Shooter (plan: docs/overhaul-plan.md, rev 3)
- [ ] 0.20.0 Full Steam on the test page: moving train, riders, film look, two guns, single breakables, new pickups (Dec 23, 2026). Next steps to 1.0 are in docs/finish-line.md
- [x] 0.21.0 Ragdolls, dynamite throws men, no stall on a shot, last stop starts at once (test page, Dec 23, 2026)
- [x] 0.21.1 Shared studio effects (jss-fx 0.2.0) on PC (test page, Dec 24, 2026)
- [ ] Measure jss-fx on phones and tablets, then turn it on there
- [ ] Hats that fly off as real props. Tried 24 Dec on branch claude/flying-hats: the hats fly well, but the models have no head under the hat and a made-up one looks like a swimming cap. Needs real hair for all six men, modelled in Blender. Not on the test page.
- [x] 0.23.0 The Boss and The Duel (test page, Dec 24, 2026). Working names
- [x] 0.22.0 Dead Eye, automatic (test page, Dec 24, 2026). Working name
- [x] 0.24.0 Weather (test page, Dec 24, 2026). Working name
- [x] 0.24.1 Speed fix: still scenery drawn in batches (test page, Dec 24, 2026)
- [x] 0.25.0 Jacob's 0.24.0 notes: arms, wrists and boss hand, walks round scenery, ragdoll with muscles, new breakables (test page, Dec 24, 2026). Working name
- [ ] Outlaw: a small dark patch shows through the back of his coat when he runs. Heavy pinkerton: his bullet belt stretches under the left arm. Needs a mesh fix in Blender
- [ ] More horseback sequences as stages are added (Jacob, Review 6: "this looks cool")
- [ ] Next look update: jss-look 0.7.0 (Showcase `studio/jss-look.js`; its session tested it in Steel Badge, not here). We run 0.6.3. The wear pattern moves a little, so compare pictures of every stage. Try `wear: { photos: true }`. jss-light still to come from its session
- [x] 0.26.0 Jacob's Review 6 notes (test page, Dec 24, 2026)
- [ ] Check frame time in steady play, once the laptop is quiet
- [ ] Light shafts, wind in cloth and a storm over the train (left out of 0.24.0)
- [x] 0.19.0 UI and menu design pass on the test page — Dec 23, 2026
- [x] Jacob signed off 0.19.0 and it went live — Dec 23, 2026
- [ ] Controller support for the light-gun game (menus and play): it has none yet — Dec 23, 2026
- [x] M1 Style Frame: proto/ (one saloon area, lock-on rings, Justice Shot, hat and head shots, cover and reload, breakable bottles and lamps, kill cam, Area Clear, demo bot). Still and clip in docs/style-frame/.
- [x] Jacob: approve the look (21 Dec 2026: approved; the shooter is now the main game, old game at classic/) (hero.jpg, the clip, or play proto/ on PC and iPad)
- [x] (proto 0.7.0) Rebuilt to Virtua Cop 2 timings measured frame by frame (docs/reference/virtua-cop-2-measured.md): two-handed aim, white hit flash and starburst, stagger-in-place multi-hit, colour-countdown sight, fast area turns
- [x] (proto 0.7.1) No red damage screen (Jacob: "don't do that"); smaller glass crack only
- [x] (proto 0.7.2) Blinking Justice Shot banner; balcony enemies come sooner
- [x] (proto 0.8.0) Easy and Normal modes, picked by shooting a plaque on the title
- [x] (proto 0.9.0) PC-first pass: desktop high tier (draw resolution up to 2x, 4096 shadow maps, 16x anisotropy), 60 fps cap on a fixed clock, touch-screen laptops count as PC, keys strip (R, E, N, H, Space with ?cover), 1440p HUD step. Measured 60 fps on the RTX at 1920x1080, 1920x1080 at 125% and 2560x1440. Arcade textures stay small on purpose (the approved look)
- [x] (proto 0.10.0) Longer stage: 3 Main Street stops after the saloon (Out The Batwings, Main Street, The Bank), cover props (wagon, hay, barrels, crates), outlaws join the cast. 6 areas, about 63 s of play (was 26 s). Men only aim when the player has a clear shot; a blocked man ducks away after 3 s so no area can stall. Boot warm-up draws the whole street (fixed a 137 ms hitch)
- [x] (proto 0.11.0) Smooth from the start: bullet rays test props nearest-first and stop at the first hit (was ~10 ms per shot in the saloon, the ray ran on through the walls into the bank, jail and store); clear-shot check 5x a second instead of every frame; shadows baked behind the loading screen (was a 35 ms first-frame stutter); saloon lamp shadow back to 1024 (4096 on a point light meant a 16384x8192 map). Clean textures: arcade look keeps full texture detail (2048 PC, 512 touch) so signs and windows read. Real swinging doors on the store, bank and sheriff's office; men step out of the dark doorway
- [x] (proto 0.12.0) Running townsfolk removed (Jacob hates them). 11 more outlaws across the six areas; young outlaw, old gunslinger and heavy Pinkerton join the cast (the last two borrow a pistol set, hips scaled to their height). Stage about 69 s
- [x] (proto 0.13.0) Townsfolk run by again but can't be hit (no penalty). Bodies stay 3 s, then a slower blink-out. Balcony: three upstairs room doors men come out of, barrels as cover, crates and lamps. Arcade camerawork: tracking stops that creep during the fight, reframing toward the action, banking into fast turns. More outlaws. Fixed: pistols flung around by reused men (a dropped gun's physics never stopped); a man stuck off-screen in recover stalling an area. Gun hold: chest-height stance, barrel turned ~12 deg so it reads, support hand under the grip, smaller closed hands (rigs have no fingers)
- [ ] Better buildings: the library has no western kit beyond our Meshy buildings. Options for Jacob: Synty POLYGON Western (paid), (not tt-3D: checked on Fab 20 Dec, its free Western Starter Pack is 3 characters, no buildings), Sketchfab CC-BY finds (the Sketchfab search key is invalid, needs renewing), or new Meshy buildings
- [ ] More stage: a Virtua Cop stage runs 3-4 minutes; next sets could be inside the bank, the jail, or the rooftops
- [ ] First-person hands and revolver viewmodel for mouse/touch play (none in the library; Meshy estimate 30 of 36 credits, and hands gripping guns are its weak spot; Blender build is the alternative). Light-gun mode stays hands-free, like Virtua Cop.
- [ ] Hats as real props (they are part of the character meshes, so a hat shot is a felt puff for now)
- [ ] Light gun check on Jacob's gun: button map, off-screen reload and hold-for-cover, calibration screen, Sinden border (?sinden)
- [ ] M2 Vertical Slice: Saloon Standoff, 3 chapters, branch, boss, duel, title and rank screens, Easy/Normal/Hard, replaces the live game as 1.0.0

## P1 (Fix Now)
- [x] (0.16.1) 30 fps (Jacob, 21 Dec 2026): the 60 fps lock is removed; 120 fps measured on the RTX
- [x] (0.16.0) Review 4 (21 Dec 2026): street doors fitted inside each building's own frame (no casing clash, bank scaled up for a full-height door); no man appears, jumps or vanishes in view (automated full-stage check); roof-leap, dynamite-from-the-doorway and run-in entrances; more cover in the saloon and street; townsfolk jog at a matched pace; Steel Badge's arcade hit spark replaces the white flash; HD textures on PC and clean street dirt
- [x] 0.16.3: runners fixed at the root (run clips carried 2+ m of forward travel per stride); screen shake cut to a small kick on your shots and dynamite only
- [x] Stage 2 Bank Vault: live with 0.19.0 — Dec 23, 2026
- [ ] Name for Stage 2: Bank Vault is a working title, Jacob to pick
- [x] Stage 3 The 4:10 Express: live with 0.19.0 — Dec 23, 2026. Next proposed: the jailbreak.
- [ ] Townsfolk runners return: cut in 0.16.3 because the model's own run clip lurches. Needs a townsperson on a Mixamo rig with a Mixamo run, watched at real speed before it ships
- [ ] Review 4 follow-ups: a mounted rider and a man out of the stagecoach need a rigged horse and a coach door (none in the library); the rooftop man is small on screen until he leaps; the bank's upper windows could take a window gunman like the saloon's
- [x] proto 0.15.0: Pinkerton (bad Mixamo rig) replaced by the Heavy in every wave.
- [ ] proto 0.14.0 grips: the Heavy's revolver handle sits outside his fist in close-ups; tune his grip. The Pinkerton's hand mesh has fused fingers (Mixamo finds only thumb and index), so his whole hand curls as a mitten. Rebuild tools: tools/mixamo/ (export_for_mixamo.py, build_outlaw.py), sources in Game Assets/Models/People/DMH Outlaws/.
- [x] Round pressure: reinforcements every 3 rounds from round 4, a countdown on the turn bar, and Ride Out at the horses (0.6.16) — Dec 13, Jacob ("Reinforcements")
- [x] Combat log of who did what (0.6.16) — Dec 13, Jacob ("a combat log would be helpful to know who is doing what")
- [x] Overwatch label ran past its button (0.6.16) — Dec 13, Jacob
- [x] (0.6.17) Camera 3: cinematic beats that close out each round and land on what changed (a wide look over the street at the round's end, the reinforcements' arrival, the vault blowing), after Star Wars Zero Company. 0.6.16 started it: the camera follows riders in — Dec 13, Jacob ("some additional camera work to close out rounds, focus on reinforcements")
- [x] Ragdoll 2 (0.6.5): a real physics ragdoll blended in on the hit (bones go limp toward the shot and settle on the ground), on top of 0.6.4's fall-from-where-he-is fix — Dec 12, Jacob ("the npc stood up straight when he was shot and then fell. can you improve the ragdoll physics")
- [ ] Gun holding, rest of the revolver men: retarget the pistol clips for young_outlaw, sheriff, pinkerton, deputy (tools/retarget/rt_ual.html) and check each in close-up — Dec 12
- [ ] Gun holding: revolvers onto recorded pistol clips (Quaternius Universal Animation Library in Game Assets has Pistol Idle, Aim Down/Neutral/Up, Shoot, Reload; CC0; Rigify DEF- bones, needs a bone-name map in tools/retarget), long guns checked again in close-up while firing — Dec 12, Jacob ("we have to fix gun holding")
- [x] Real Wild West gun sounds (0.6.4): recorded single-action revolver, lever-action rifle and side-by-side shotgun (cock, shot, distant, lever, break-open), replacing the Desert Eagle, Dragunov and SPAS-12 takes. None in Game Assets; source CC0/licensed recordings (Freesound CC0, a Sonniss GDC bundle) — Dec 12, Jacob ("we need some real wild west gun sounds")
- [x] Movement smoothness (0.6.4): walk/run/crouch-walk transitions, turning on the path, start and stop, foot sliding — Dec 12, Jacob ("the movement animations are not smooth at all")
- [ ] Performance pass across the game (frame time on the high-end iPad profile and the lighter setting: draw calls, shadows, bloom cost, texture memory, per-frame allocations) — Dec 12, Jacob ("a lot of this game needs to be optimized for performance")
- [ ] Revolver hold: in the aim pose the revolver can float clear of an open hand (IK on top of the Meshy 'Alert' clip). Fix with a retargeted Mixamo pistol aim and shoot clip (no pistol pack in Game Assets yet; needs Jacob's Adobe sign-in to download) — Dec 12, QA
- [ ] Jacob's iPad mini sign-off of 0.2.0: free camera feel (drag/pinch/twist), shot and kill cameras, new sounds — Dec 12, QA

## P2 (Jacob Asked)
- [ ] Revolver clips: download Mixamo's pistol pack (aim, shoot, reload) into Game Assets/Mixamo (needs Jacob's Adobe sign-in), then retarget with tools/retarget like the rifle clips in 0.6.1 — Dec 12
- [ ] Guns held and fired 2: retarget recorded aim, fire and reload clips onto the Meshy bodies (Mixamo pistol and Pro Rifle packs in Game Assets/Mixamo, as Major Invasion did) so the revolver arm and the long-gun holds come from real motion, not IK on top of crouch clips; check Fan Hammer, Both Barrels and reload in shot-camera close-ups — Dec 12, Jacob ("guns still look weird when held and fired")
- [ ] Blender pass on the Meshy assets (normals and smoothing, lumpy geometry, gun grip pivots, re-UV and 2048 re-bakes for the high-end target, proper roughness/metalness, LODs) via the jss-studio Blender MCP on Jacob's laptop — Dec 12, Jacob ("the assets seem to need some work in Blender")
  - Dec 13 trial (water trough, barrels, crates, hitching post, plus a survey of all 26 static models in background Blender): the geometry is split at every UV seam and smooth-shaded across hard edges, but Meshy's own normals hide that. Welding and re-creasing showed the lumps more, and relaxing the flat areas tore the barrels apart. With textures on, the props already read well, so geometry cleanup isn't the lever. The visible gain is texture resolution: props ship at 512 px (phone rule) from 1024 px masters. Next: 1024 px props on iPad and desktop only, which needs a per-device texture choice in the loader (see Graphics polish 2).
- [ ] Graphics polish 2: 2048 texture re-bakes for the high-end target (needs the Blender pass), true full-screen bloom limited to the sun and lanterns, peeling-paint texture (the library's Paint sets are flat colour), per-facade trim colours — Dec 12, Jacob ("polish up the graphics")
- [ ] Western music under the ambience (with a music volume setting): there is no western track in Game Assets (Audio/Music has only Holst and a Kevin MacLeod disco track), and the music sites (incompetech, OpenGameArt, Freesound, Wikimedia) are blocked from the cloud workspace and the laptop shell. Next step: Jacob drops a licensed western track into Game Assets/Audio/Music, or allows one of those hosts (Kevin MacLeod's westerns are CC BY 4.0) — Dec 12, Jacob ("just add some western music")
- [x] Movement 2: a recorded dynamite throw from standing (current one is the crouch throw sped up) and a slide into cover at the end of a run (Meshy or Mixamo clip) — Dec 12, Jacob ("other movements like throwing (dynamite) and running") — standing overhand throw 0.6.14, drop into cover with a dirt skid 0.6.15 (no slide clip in the library; revolver grip needs finger bones, see the Blender pass)
- [ ] Saloon piano: a public-domain ragtime recording (e.g. a Scott Joplin piano roll) drifting out of the saloon, louder the closer the camera is. Not in the Sonniss library; fetch through the built-in browser — Dec 12, Jacob ("saloon piano")
- [ ] More recorded sound: a real single-action revolver cock and cylinder spin, a lever-action rifle (the shots use Desert Eagle, Dragunov and SPAS-12 recordings), horse whinny, crows; next Sonniss bundle (March) or Freesound CC0 — Dec 12, Jacob ("per-gun heavy recorded shots")
- [ ] Idle animations 2: more recorded clips per character (look around, wipe brow, spin revolver, check rifle, spit) from Meshy's library so each man has 3+ of his own — Dec 12, Jacob ("several variations per character")
- [ ] Town 2: unique Meshy buildings for the new ends of the street (hotel, livery stable, barber, church at the far end) instead of re-used copies; unused Meshy props in the library (bar_counter, gunsmith_bench, vault_door) for interiors and the vault — Dec 12, Jacob ("start building it out and refining it")
- [ ] Graphics 2: wood and paint detail textures on the Meshy buildings (ambientCG Planks / Paint via triplanar), dust motes in the sunbeams, heat haze — Dec 12, Jacob ("wood and paint texture")

## Plan: More Mixamo Motion (Dec 13; 1 done in 0.8.12, 2-4 waiting on Jacob's pick)
Jacob asked why Knuckle Row's Mixamo animations aren't used here too. They already are, in a different way. Knuckle Row renders its fighters to sprites. Here the Mixamo clips are retargeted in the browser onto the eight Meshy rigs (tools/retarget/rt_mix.html) and played live in three.js from `assets/anim/<character>_<set>.json`. That has to stay: the free camera orbits, pinches and goes close for kill cams, so pre-rendered sprites can't work. It also means nothing gets uploaded to Mixamo's auto-rigger. We only download clips (FBX Binary, 30 fps, Without Skin, on Mixamo's stock character) into `Game Assets/Mixamo/Packs/<Set>`, then retarget them onto every body.

Already Mixamo: deaths (10, by direction), hit reactions (Pro Magic Pack for revolver men, rifle set for riflemen), the Pro Rifle Pack stances and moves for all long guns, the overhand dynamite throw, the drop into cover and the revolver overwatch kneel. Still Meshy or procedural: revolver men's walk, run and idle; every shot's recoil; Fan Hammer and Both Barrels; reloads (Meshy/Quaternius); idle variety; the poker opening; flip table; surrender (a procedural hunch).

Proposed, best value first. Each is one PATCH or MINOR, about one session:
1. [x] (0.8.12, Jacob picked it: drawn after the first shot; the kneel moves are still to do) **Revolver men in a fight (no download, in the library now).** Pistol Handgun Locomotion Pack: pistol idle, walk, run, stand to kneel, kneel to stand. Once a revolver man has fired, he walks and runs with the gun drawn, and goes in and out of cover on the recorded kneel. Before the first shot he stays holstered. This also covers the "Fallout-style two-handed revolver stance" item. Jacob's call: drawn after the first shot, or holstered as now.
2. **Firing and reloading (download).** Recorded shots and reloads for revolver and rifle: search terms "Shooting", "Pistol Shooting", "Rifle Firing", "Reloading", "Rifle Reload", standing and kneeling. These replace the procedural kick and the Meshy reloads, and give Fan Hammer and Both Barrels a real body behind them. It closes the open "guns still look weird when held and fired" item.
3. **Idle variety (download).** Three or more per man for Idle Animations 2: search "Looking Around", "Bored", "Weight Shift", "Rifle Idle" variants, "Wiping Sweat" (checked on Mixamo before downloading).
4. **Saloon moves (download).** Seated idle and "Sitting To Standing" for the poker opening and Draw!, a bartender idle, "Surrender" / "Kneeling" for lawmen who give up, a push or kick for Flip Table.

Weight: the clip sets are already 15 MB, and each death set is about 785 KB per body. New sets load in the background (as deaths do), with keys thinned to 15 fps on the low setting. Checks use tools/qa/clips.js contact sheets and hands.js close-ups, as in 0.8.8.

Not proposed: re-rigging the Meshy men through Mixamo's auto-rigger. The finger, knuckle and thumb fixes in 0.7.1 and 0.8.9 are tied to the current rigs.

## P3 (Polish And Ideas)
- [ ] Enemy turn: skip moves of lawmen the player can't see (XCOM 2 option) — if the turn still feels long

## Proposals: Gun Sound And Combat (Dec 12)
Researched for Jacob to pick from; nothing here is built yet. Ranked by how much each changes the feel for the effort. S = a session, M = 2 to 3 sessions, L = bigger.

1. **Gun Sound 2: Built Like RDR (M).** Each shot is assembled from layers: the hammer cock or lever first, a sharp close crack, the body of the boom, a distant take blended in by distance, then a tail that depends on where the shooter stands (slap-back between buildings, long roll in the open street, boxy room sound indoors). Lawmen far down the street are heard a beat after their muzzle flash. *Why:* RDR's audio director says every gunshot was "a composite of several elements, layered", with "slap back from an adjacent rock or cliff face" and echoes that travel ([Designing Sound interview](https://designingsound.org/2010/08/20/red-dead-redemption-exclusive-interview-with-audio-director-jeffrey-whitcher/)); PUBG blends close and distant samples by distance and delays the shot at the speed of sound ([PC Gamer](https://pcgamer.com/how-gunshot-sounds-work-in-playerunknowns-battlegrounds)). *For the player:* you can hear where a shot came from and how far away it is, and the town itself sounds like part of the fight. Needs real period-gun recordings (see P2).
2. **Near Misses You Can Hear And Feel (S).** Bullets that miss whiz past the target (crack and whiz when they pass close to the camera), smack wood, dirt or metal where they land, and a near miss shakes the target (−10 aim on his next shot, "Rattled"). *Why:* PUBG uses whiz and crack radii so you know a bullet passed close ([PC Gamer](https://pcgamer.com/how-gunshot-sounds-work-in-playerunknowns-battlegrounds)); XCOM's suppression gives missed fire a use. *For the player:* misses stop feeling wasted, and every shot sounds dangerous.
3. **Hit Chance You Can Trust (S).** Tap the % to see the breakdown (aim, cover, range, flanked, Dead Eye), and a quiet streak-breaker on Normal so 80% doesn't miss three times running. *Why:* Jake Solomon kept XCOM's itemised odds so players see why ([GameGene](https://gamegene.app/library/records/claims/fba1429f-f4c7-4c89-b20a-49ba60c4dbab)); XCOM 2 quietly tilts high odds because players feel 85% as "never misses" ([GameGene](https://gamegene.app/library/records/claims/b9b6c946-8b55-4e00-a77b-849a4b89510f)); joseki "show the odds as numbers the player can judge by" ([GameGene](https://gamegene.app/joseki/show-the-odds-to-judge-by)). *For the player:* fewer "that's not fair" moments.
4. **The Six-Shooter Economy (M).** The posters show six chambers. Single-action revolvers cock before every shot; reloading through the loading gate takes an action and loads three rounds (two actions for all six); **Fan The Hammer** empties every round left at one target, each at −20 aim, with a fast fanning sound. Rifles keep fast lever follow-ups; the double-barrel can fire both barrels at once. *Why:* period handling (single-action cocking, loading gate one round at a time, lever-fed tube magazines, double triggers) ([ModDB: Guns Of The Old West](https://www.moddb.com/games/blood-will-be-spilled/features/guns-of-the-old-west-part-1)). *For the player:* ammo becomes a real choice, and the guns feel like the period.
5. **Quickdraw Overwatch And Duels (S–M).** Overwatch becomes Quickdraw: the first lawman who steps out gets shot before he can fire, shown with a close duel camera. One lawman per job (the sheriff) can call a high-noon duel. *Why:* Call of Juarez: Gunslinger's duels and Desperados III's quick reactions are the genre's signature moments. *For the player:* defensive turns get their own cinematic payoff.
6. **Ricochet Shots (M–L).** Bounce a shot off a metal object (the bell, an iron sign, a lantern bracket, a stove pipe) to hit a man behind cover, with a ricochet sound and a traced line. *Why:* Hard West 2 lets you "line up a ricochet from a nearby object" to beat cover ([PC Gamer](https://pcgamer.com/in-a-tornado-of-turn-based-tactics-hard-west-2-went-unfairly-overlooked)). *For the player:* full cover stops being a wall; there's a clever answer.
7. **Dead Eye 2: Posse Showdown (M).** In Dead Eye, mark targets for every outlaw who still has an action (not just the one selected), then watch it play out together. *Why:* Desperados III's Showdown Mode is "the tool that allows you to coordinate simultaneous actions" ([Game Developer](https://gamedeveloper.com/design/designing-the-real-time-stealth-and-combat-of-i-desperados-iii-i-)). *For the player:* the big Dead Eye moment becomes a planned gang ambush.
8. **Wounds And Surrender (M).** Leg hits slow a man (−2 move) and arm hits shake his aim until the job ends; when the sheriff falls or the lawmen are outnumbered 2 to 1, the last ones may throw down their guns (no kill, smaller bounty, extra loot). *Why:* the 0.1.5 hit zones already know where every bullet lands; surrender gives the fight an ending that isn't a body count (RDR's lawmen and gang members surrender). *For the player:* each hit matters after it lands.
9. **Dynamite Arc And Cooking The Fuse (S).** Show the throw arc and where it bounces; hold to cook the fuse (shorter delay, enemies can't run); lit dynamite can be shot in mid-air in Dead Eye. *For the player:* dynamite is a skill shot, not a menu pick.
10. **Cover That Chips Away (M).** Half cover (barrels, crates, troughs) loses chunks to missed shots and drops to nothing after two or three; full cover only goes to dynamite. *Why:* XCOM 2's destructible cover keeps positions from being permanent. *For the player:* staying put has a cost; the street changes as the fight goes on.

## Proposals: Speed And Flow (Dec 12)
Shipped in 0.5.4: key-shot-only action cameras, double-speed off-screen lawmen, hold to fast-forward. Bigger ideas for Jacob to pick:
1. **Pace Setting (S).** Measured / Brisk in a settings menu: Brisk shortens holds and banners by a third. XCOM 2: War of the Chosen added "Zip Mode" for the same reason (general knowledge, not checked against a source page).
2. **One-Tap Move On Cover Tiles (S).** Tapping a tile with cover moves at once; open tiles still need a second tap to confirm. This saves a tap where most moves go, and keeps the safety check on risky tiles.
3. **Momentum Beyond Bravado (M).** A kill already refunds an action (Hard West 2's "Bravado", [PC Gamer](https://pcgamer.com/in-a-tornado-of-turn-based-tactics-hard-west-2-went-unfairly-overlooked)). Gears Tactics adds executions that give an action to the whole squad (general knowledge): a dynamite kill or a Dead Eye showdown with two kills could do the same for the posse.
4. **Group Lawmen Moves (M).** Lawmen who don't shoot move at the same time rather than one by one. Mutant Year Zero and XCOM let unseen enemy moves pass quickly (general knowledge).
5. **Planned Showdown (M).** Desperados III's Showdown Mode is "the tool that allows you to coordinate simultaneous actions" ([Game Developer](https://gamedeveloper.com/design/designing-the-real-time-stealth-and-combat-of-i-desperados-iii-i-)). Our Dead Eye Showdown does this for shots; a follow-up could let moves be queued too.

## Proposals (For Jacob To Pick, Not Built Yet)
Jacob asked "let's add more". Pick any; each is a MINOR version.
- **More Heists**
  - Train robbery: board a moving train car by car, uncouple the express car, blow the safe before the next station (moving cover, timer).
  - Stagecoach ambush: canyon road, the coach rolls through in turns, shoot the team or block the road, guards on the roof.
  - Jailbreak: spring a gang member from the Dry Creek jail at night; break the wall with dynamite or steal the keys, then ride out under fire.
- **More Posse Members** (each with his or her own gun and perk)
  - Knife thrower (silent kills, no Overwatch trigger), a Native tracker with a bow (shoots over cover), a doctor (heals, revives a downed man once), a dynamite expert (extra sticks, bigger blast), a scattergun brute (knock-back, kicks over cover).
- **Campaign Map With Bounty And Reputation**
  - A county map of towns and hideouts; jobs pay loot and raise the gang's bounty; high bounty brings stronger lawmen and bounty hunters; camp between jobs to heal the wounded, buy guns and recruit.
- **Escalating Lawmen With A Sheriff Boss**
  - Waves get tougher as the bounty climbs: deputies → Pinkerton squads → US Marshals with rifles → a sheriff boss with his own Dead Eye, a duel at high noon to finish him.
- **Weather And Time Of Day**
  - Dusk and night jobs (lantern light, muzzle flashes light the street), rain and mud (slower moves, quieter footsteps), dust storms (shorter sight lines).

## Done
- [x] Full controller play (Dec 20 controller pass, Jacob: "Confirm that all games have controller support and are fully mapped"): ground cursor with A to move/select/target, D-pad + X action bar (every action incl. dynamite aim, Plant Charge, Ride Out), LB lawmen, Back x2 End Turn, Start log, hold A fast-forward, title and end card on the Studio Pad Kit, PlayStation glyphs — 0.9.0
- [x] Showcase demo bot-played again (`auto: SHOWCASE` had slipped into a comment) and deaf to the pad — 0.9.0
- [ ] Controller sign-off on a real Xbox and PlayStation pad (feel of the stick cursor speed, whether D-pad down = sound is wanted) — Dec 20, QA
- [x] Bloom on for high-end devices; the move grid and other overlays are drawn after tone mapping so they stay crisp (`?nobloom` turns it off) — 0.6.3
- [x] Recenter button for the free camera (also the C key and right stick click) — 0.6.3
- [x] Gamepad on-screen prompts (A Target, X Fire, Y Dead Eye, B Cancel, RB Next Outlaw, R3 Recenter) — 0.6.3
- [x] 1024 px textures on the characters and guns (from the Meshy masters) — 0.6.2
- [x] Long guns use recorded Pro Rifle Pack motion (idle, aim, crouch, walk, run) on every rifle and shotgun carrier — 0.6.1
- [x] Graphics polish pass 1: weathered wood and tin detail, contact shadows, boardwalk, debris, edge-faded street wear, warm/cool light, dust haze, sun and lantern glow, film grade, hanging smoke, footfall dust, aged-paper posters and shot card; high/low device settings — 0.6.0
- [x] Flow quick wins: action camera only on key shots, off-screen lawmen at double speed, hold to fast-forward — 0.5.4
- [x] Performance: shader/effect warm-up removes first-shot and first-blast hitches; static town matrices — 0.5.2
- [x] Straight aim line; ricochet only as an explicit choice — 0.5.1
- [x] Proposals batch 3: Dead Eye Showdown (posse marks), wounds and surrender, half cover chips away, ricochet shots — 0.5.0
- [x] Proposals batch 2: chambers on the posters, Fan Hammer, Both Barrels, Quickdraw Overwatch, Gun Sound 2 (distance blend, tight/open echoes, late far shots) — 0.4.0 (sheriff duel moved to the sheriff boss proposal; three-round reloads left out: slower without better choices)
- [x] Proposals batch 1: near misses (whiz, impacts, Rattled), itemised hit chance and streak breaker, dynamite arc and blast count — 0.3.0 (cooking the fuse left out: no gameplay gain on touch)
- [x] Pale glow on characters removed (rim light off, metal maps turned down, softer team light); copied buildings' signs cover the old SHERIFF board — 0.2.2
- [x] Pace: back to a measured 0.1.7-like pace, keeping the smooth paths and camera variety ("too quick", "he wanted smoothness, not speed") — 0.2.1
- [x] Town filled in: gap buildings, repainted copies with their own signs, fences, back alleys, outhouses, water tower, desert out to the mesas; Meshy gunsmith bench, bar counter and vault door used — 0.2.1
- [x] "Weird ocean sounds": the rumbling wind loop replaced by a dry, filtered wind bed — 0.2.1
- [x] Listed in the Showcase gallery (card, art, offline list) — 0.2.1
- [x] Guns held right (revolver holstered until drawn, long guns two-handed) — 0.1.4 to 0.1.7
- [x] Movement: smooth curve through the tiles, quicker runs and walks, crouch-walk into nearby cover, ease into the cover crouch; quicker dynamite throw with a lit-fuse smoke trail — 0.2.0
- [x] Sound: per-gun recorded shots (close take, distant take, echo off the buildings), hammer cock / lever / pump before every shot, recorded reloads with falling brass; ambience: gusting wind, birds, creaking signs, horses at the rails, distant dogs — 0.2.0
- [x] Dynamic camera: rides along with moves, a different shot angle each time (over the shoulder push-in, side profile, low hero angle), slow-motion kill cut; lawmen shots sometimes get a camera too; tap to hurry any cinematic — 0.2.0
- [x] Idle life: each man shifts, glances down the street, checks his gun, each on his own timing — 0.2.0
- [x] Free camera any time and in Dead Eye: drag to pan, pinch to zoom, twist to turn; mouse drag / right-drag / wheel; WASD-QE; gamepad sticks and triggers, A marks the lawman in the middle of the screen — 0.2.0
- [x] Graphics: punchier light and contrast, saturated props, dry earth and burnt grass in the street, ruts, hoofprints and straw, grass tufts; the tall orange glow is gone; readable lawman tags (names only on the target); team-coloured light under every man; closer default camera — 0.2.0
- [x] Flow: quicker turns and banners, lawmen turn runs faster, shorter shot holds, click-to-move on desktop with hover preview, move preview says Move/Dash, cover and how many lawmen can see you there; move area drawn as clean borders with cover bars — 0.2.0
- [x] Town build-out: the street runs on at both ends (assay office, livery, hotel, barber), horses at more rails, lanterns, poker table, wagons, cacti and a telegraph line — 0.2.0
- [x] (0.6.18) Ragdoll arms and legs calmer; vault blast spares the gang; telegraph pole is cover; balance pass (+1 outlaw health, balance harness)
- [x] (0.6.19) Special attacks in slow motion on the target; better kill cam
- [x] (0.8.1) Fallout-style kill cam, guns fixed in the hands and shouldered, white cloth no longer glows, saloon on its own
- [x] (0.8.3) Music (title, each job, Dead Eye); Dead Eye keeps its colour; flipped table stays on its tile
- [x] (0.8.4) Bank town round the Gilded Spur (Jacob, Dec 13)
- [x] (0.8.5) Mixamo directional hit reactions on every body (deaths were already Mixamo)
- [x] (0.8.9) Thumbs down on the grip (Jacob: "finger down next to the rest on the handle")
- [x] (0.8.12) Saloon test: one run in three missed "The pot is $1,800 and taken" and "The carrier goes down" (reruns clean): find the flake — the draw's rig ended at 4 s but the marshal's shot lands at 9 s; the rig now holds until both marks drop
- [x] (0.8.12) Big frontal rifle hit reaction (Dir100) put the arm over the hat: Rifle Hit Front instead
- [x] (0.8.11) Shot while on overwatch: arms no longer fold over the head during the hit reaction
- [x] (0.8.10) Revolver kneel aim: the support hand wraps the gun hand instead of hanging open below it
- [x] (0.8.8) Mixamo rifle hit reactions (mixamo.com rifle Hit Reaction set, by direction, plus crouched)
- [x] (0.8.7) Rifle stance elbows: the aim code overrode the Mixamo arms at rest
- [x] (0.8.8) Mixamo pistol kneel for overwatch in cover (Pistol Handgun pack downloaded; its aimed walks and runs are filed in Game Assets, unused while revolvers holster at rest)
- [x] (0.8.12) Fan test: the fan waits on real-time timers, so its 0.45 s gap check depends on machine load — not so: wait() runs on the game clock, so the check is deterministic (gaps 0.53 s)
- [x] (0.8.2) Support-hand fingers wrap the fore-end; saloon exterior (front, porch, roof) on the title and walk-in
- [ ] Fallout-style two-handed revolver stance
- [x] (0.8.0) Saloon Standoff: indoor job at the Gilded Spur, job picker, poker opening with a Dead Eye draw, Flip Table, the marshal's pot and the front doors, men through the back door
- [ ] Saloon Standoff follow-ups: a balcony with stairs (high ground), a piano, swinging batwing doors, the lawmen flipping tables too
- [x] (0.7.1) Gun handling: hands close round guns (knuckle bones), guns seated in the fist, revolver shown in every pistol pose
- [x] (0.7.0) Unseen opening with Ambush +15 (early-round slaughter); portrait odds line clear of End Turn
- [x] (0.6.22) Recorded deaths played whole instead of the ragdoll; death clips no longer stand back up; steadier resolution at game start
- [x] (0.6.21) Sharper props and buildings on desktop (1024 px set in assets/models/hd); iPad needs GPU-compressed textures (KTX2) first
- [x] (0.6.20) Load polish (no stray blast, counted bar, fade-in); Quick Draw rename; honest fan odds; surrender cower and shootable; one man per tile; two-handed long guns; ragdoll limb limits; end-of-job camera
