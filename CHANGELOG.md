# Dead Man's Hand Changelog

## Live — 2026-12-25 · 0.29.1 Goes Public
- The public game moves from 0.19.0 to 0.29.1, on Jacob's word. It carries everything listed as Test Page from 0.20.0 to 0.29.1.

## 0.29.1 — 2026-12-25 · Wheels And Faces (Test Page)
- The coach's and the law wagon's wheels turn at ground speed. Each was one mesh: the loose pieces that lie inside a wheel are lifted out at load and hung on their hub (`hangWheels`; `tools/qa/pieces.mjs` lists a model's pieces).
- Two faces from our own library, given the gunmen's skeleton with `tools/rig/rerig.py`: The Marshal (`marshal.glb`, from the unused railroad agent) and a gunwoman (`gunwoman.glb`, working name Sharpshooter) in The Open Road and The Narrows.
- Brief hitches: the muzzle light joined the scene on the first shot and rebuilt every gun's shader; broken glass, clay and felt, the three other guns, the ridge and two lamp shadows were first drawn in play. All are drawn once behind the loading card.
- Code review faults: the Boss's entrance shot waits until his doorway is clear; the road slides under the coach on phones and tablets; the crosshair shows on a tablet with a controller; the right stick scrolls How To Play, What's New and Credits.

## 0.29.0 — 2026-12-25 · The Ridge Road (Test Page)
- Stage 4, five stops, all working names: The Way Station (on foot), The Open Road, The Law Wagon, The Narrows and The Marshal. More horseback, as asked in Review 6 ("this looks cool"). Staging in `docs/ridge-road.md`.
- New here: full daylight, a country that slides past your coach, men on a moving wagon, riders in single file who move up, dynamite hung on two gates (time slows while a loaded gate is over the riders), and a mounted boss who changes sides.
- The road is worn into the desert (ruts, soft edges), the horizon is sandstone hills in haze, and the next rider comes as soon as only one is left, so the road is never empty for long.
- A closing shot of the coach running free, then the results.
- Fixed: starting over in the middle of a ride could leave a man tied to a hidden horse, so a later stop never cleared.

## 0.28.0 — 2026-12-24 · Gun In Hand (Test Page)
- "Lets see the high caliber revolver like we do for the rest of the guns" (Jacob). The gun you hold is on screen, low on the right, and its barrel points at the crosshair: revolver, Winchester, Coach Gun and dynamite. Spring recoil, a flash and smoke at the real muzzle, a tip-up reload. The revolver is a new 1847 Colt Walker, and its cylinder turns and its hammer drops with each shot. Hidden with the light gun's border on.
- "NPC running in circles" (Jacob). A man only counted as arrived within 5 cm of his mark, while personal space kept him 0.7 m from anyone on it. Now a corner is rounded off, a taken mark is close enough from beside it, and a man who makes no headway stops.
- "Too many powerups in the wrong places" (Jacob). Eleven down to seven, one gun and one tonic at most per stop, and a gun in use is never replaced.
- Every stop measured from the player's eye (`tools/qa/zones.js`, results in `docs/stop-review.md`). Men come closer at eight stops. The Floor looks at the batwings. Main Street has its own side, facing the sheriff's office. The Bank and The Lobby stand further back, so nobody is past the edge.
- The vault wall and door are painted steel (ambientCG PaintedMetal004, recolored) instead of a smear.
- A distant storm with recorded thunder over the train, moonlight through the windows, curtains that move, and men thrown by blasts who land like people.
- Camera: smoother moves between stops, the view no longer leans hard into turns, and no man starts to aim until the camera has settled. Each boss gets a short look as he arrives, and the last shot of The Duel draws back past the engine.
- Main Street's stagecoach no longer carries a real company's name.
- Controller: sticks aim, right trigger or A fires, X reloads, Start pauses.
- Plan for the first three stages and the next four: `docs/next-stages.md`.

## 0.27.4 — 2026-12-24 · Deaths That Look Acted (Test Page)
- "We need to fix the rag doll deaths, they don't look natural" (Jacob). The recorded fall used to play for 0.13 seconds before he turned into a loose puppet. The physics bodies now follow the whole recorded fall (a powered ragdoll): full hold while he staggers, a light hold on the way down, none once he is flat or something solid is in his way.
- The shot knocks the part it hits, and that limb stops obeying for a moment, instead of the whole upper body being shoved like a board. Head shots no longer switch every muscle off at once.
- The falls had their travel over the ground taken out, so the planted foot now holds still and the body moves over it.
- The fall suits the side the shot came from and whether he was crouched. The standing staggers run quicker, sooner still for a head shot.
- Some of the recorded actors kick a leg up to a metre high as they land; ours goes slack instead. "Death From The Back" is dropped: he ended hunched up.
- Blasts, riders and phones (no physics) keep what they had, apart from the better choice of fall.

## 0.27.3 — 2026-12-24 · Pistols Held Right On The Move (Test Page)
- "All holding pistol wrong" (Jacob). Standing men aimed properly, but the recorded walks and runs hold the pistol up beside the face. Walking men now carry it in both hands in front of the chest, barrel ahead and about 10 degrees down, coming round to you as they turn your way (`carryGun`).
- Measured in play, every man: walking, the barrel sat 5 to 15 degrees above level and the hands up to 27 cm apart; now 6 to 10 below level and 13 to 21 cm.

## 0.27.2 — 2026-12-24 · Clean Coats And Look Engine 0.7.0 (Test Page)
- The men had small blue patches on their clothes where cloth folds over. The inside face was lit as if it still pointed away from you, so the moon behind them turned it blue. It is now lit as the side you see.
- Shared look engine 0.6.3 to 0.7.0, with `photos` on: no fake chips on photo textures. Compared at all 13 stops: no visible change to the scenery.

## 0.27.1 — 2026-12-24 · Sancreek (Test Page)
- Titles, scores, warnings and posters are set in Sancreek in place of Rye (Jacob's pick from four side by side). Small text stays Zilla Slab.
- No more black flicker behind the title while the game settles its resolution: it resized after drawing, which wiped the frame.
- The capital C is redrawn in our copy of the font: the original is so close to its G that Clear read as Glear.

## 0.27.0 — 2026-12-24 · Menus, Warnings And Loading (Test Page)
- Loading screen: a bar that counts every file, prop, man and horse as it arrives, then each warm-up step. If a file can't be fetched: a plain message and a Try Again button, in place of the raw error.
- Warnings (Reload, Hit!, Boom!, Too Soon!) are bigger and sit on a dark band edged in the danger colour. On Easy the prompt says Reloading, because the gun does it by itself.
- Menus fade in. Opened from the keyboard, a sheet puts the focus on its first button and Back returns it to where you were.
- How To Play covers the Dead Man's Hand and The Duel, which were never explained. It sits in two columns on PC so nothing needs scrolling.
- Wording: a boss head hit reads Headshot like every other; multi-hits read X2, matching the combo counter; the green bottle gives back a star.

## 0.26.0 — 2026-12-24 · Review 6 Notes (Test Page)
From Jacob's notes in Visual Editor Review 6.
- **"Mangled arm" (The Duel).** Between draws his free hand hung palm up with the elbow turned in. Elbows now point back, the palm faces his thigh, he stands square to you and keeps his eyes on you.
- **"Feet pointed up".** A standing foot that carries weight now lies flat, on every man, whichever clip is playing (`feet` in `lib/jss-pose.js`).
- **"This guy always clips" (Out The Batwings).** The dynamite man was wedged between the crates and the barrels. The crates stand a metre nearer and he has room to swing his arm.
- **"Clip, have him run out a little further" (The Bank).** The boss fights 0.8 m further out, so his gun arm stays clear of the open door.
- **"Looks off" (the bar).** A solid plank top covers the counters, whose own top was smeared up close. The rusty mug is gone from the front.
- **"More detail on walls and ceilings".** Saloon and bank: posts, braces, ceiling joists, mouldings, skirting, and frames round the side window and door. Boards run on unbroken between wall sections. Paintings of the time by Moran, Remington, Eakins and Russell; shoot one and it falls off its nail. A shelf of bottles in the saloon.
- Moonlight no longer slips into the saloon over the front wall; the hanging lamp is a little brighter to make up for it.

## 0.25.1 — 2026-12-24 · Review 6 Fixes (Test Page)
Faults found by watching ten bursts frame by frame for Visual Editor Review 6.
- **Dynamite throw.** The clip was a goalkeeper's throw with a 3.5 m run-up: the man slid out of cover toward us, then jumped back. Hips and legs now stay planted and only the upper body throws. He holds the lit bundle first, and the thrown one is the same model as on the crates (it was a plain red tube).
- **Doors.** An open door waits while anyone stands or lies in its swing. Men who turn toward the hinge go round the end of the open door, not through it.
- **Closer, bigger men.** The Duel's camera is lower and 3.4 m from the boss. Saloon men come right up to the bar. The Express Car's camera stands 1.3 m further in. The men on the roof in The Riders stop where their heads stay in the picture.
- **Dropped guns** lie on their side, and beside the moving train they stay with the ground (one hovered along with us).
- **Coats and light.** The boss, the Pinkertons and the old gunslinger wear matte cloth, not plastic. The blue patch on the bank counter is gone.

## 0.25.0 — 2026-12-24 · Steady Hands (Test Page)
Working name. From Jacob's notes on 0.24.0.
- **Arms, hands and wrists** (`lib/jss-pose.js`). The old aim turned the arms bone by bone, which wrung the elbows and bent the wrists. Men now stand in a pistol stance recorded on their own skeleton: fingers closed, gun fixed in the palm, left hand supporting. The aim turns the back first and the shoulder last. Every gunman, the boss included.
- **Walks planned around the scenery** (`lib/jss-nav.js`). A floor map is built from what really stands in each place. 17 of 80 men used to touch something on the way; now none do. The boss's dashes and the sidesteps use the same map, and men stand on porches instead of in them.
- **Bodies with muscles** (`lib/jss-ragdoll.js`, still on Rapier, open source). 15 parts, hands and feet included. A shot man holds, folds, then goes limp, and puts his arms out when he falls on his face. His limbs no longer pass through each other. Dense props are thinned for the physics at load: three men falling at once cost about 2 ms on a typical frame and 5 ms at worst in our processor test (one prop used to stall a frame by over 300 ms).
- **Bodies in the express car** stay where they fall. They used to slide off down the car as if they lay on the ground outside.
- **Torn clothes.** Bits of the outlaw's coat and the old gunslinger's poncho were tied to the arm and tore into dark shards when he aimed. They now move with the body. Cloth that folds over is also lit the right way round on every man, which was where the black marks came from.
- **Doorways.** The dark behind a door is a flat panel, and it cut men in half on the way through. They now walk into the dark in one piece.
- **Blasts** no longer burn the man beside them pure white, and the flying wood is torn strips of board, not spikes.
- **Breakables** (`assets/models/hd/bar_set.glb`). "Whiskey" was three low-poly bottles in one, the mugs were twice real size, and the glass looked like black plastic. Now: eight single old bottles with see-through glass and a drink line, tin and enamel mugs near real size, and shadows on the counter. The glow on pickups is softer.
- **Checked** by a full bot run of all 13 stops: no errors, nobody through scenery or each other, no body through a floor. **Not checked:** frame time on the graphics card, because the laptop was in use.

## 0.24.1 — 2026-12-24 · Lighter Scenery (Test Page)
- **Still scenery is drawn in batches on PC** (`lib/still.js`): up to 40% fewer draws at the stops measured (608 to 371 in The Lobby). A small gain, up to about 0.4 ms a frame. A piece that gets shot or moves goes back to being drawn on its own. `?nostill` turns it off.
- **Lights that add nothing to a spot are skipped** when shading it. Same picture.
- `lib/jss-look.js` 0.6.3: softer close-up scuffs. `lib/jss-fx.js` 0.4.2: no loose side fireballs on small blasts.
- **Correction to 0.24.0: the lobby blast miss was the test's fault.** By the card's own timer, three blasts there cost about 0.1 ms on a typical frame and at most 0.4 ms, inside the 2 ms limit. The same version measured against itself showed the same gap.

## 0.24.0 — 2026-12-24 · Weather (Test Page)
Working name. The fourth step of the road to 1.0.
- **Weather on PC.** Blue ground mist in the town and at the water stop, blown dust at the engine and in the duel, thin smoke under the ceilings indoors, thicker distance haze outdoors, and a recorded wind. None while the train moves. `?noair` turns it off, `?air=2` doubles it.
- **Fixes from watching every stop of 0.23.0:** the vault door hangs on its hinges; blasts close to the camera no longer white out the screen; splinters are real planks and never fill the view; the boss flinches once, not twice; no thrower's arm across the screen at the bank; Reload and Dead Man's Hand sit clear of the men; no old body in the duel.
- **Muzzle flash light** no longer burns the shooter's white sleeves, and the vault lamp is softer.
- `lib/jss-fx.js` 0.4.0.
- **Known miss: frame time.** The aim is 10 ms a frame at 1080p. Corrected in 0.25.0: by the card's own timer all 13 stops take about 4.5 to 7 ms on a typical frame, so this was the test, not the game. Our stop-by-stop test read over it at Behind The Bar (12.1), The Back Office (11.4), The Vault (10.7), Main Street (10.5) and The Riders (10.1). That test pauses between frames, which lets the graphics card slow down, so it reads high: the card's own timer plus processor time gives about 5.5 to 7 ms at the four stops checked so far. Neither figure is from steady play; that check is still to do. The speed fix follows in 0.24.1.
- **Known miss: blasts in The Lobby.** Three at once cost 2.6 to 3.3 ms in the worst 5% of frames, over the 2 ms limit (same pausing test).

## 0.23.0 — 2026-12-24 · The Boss (Test Page)
Working name. The third step of the road to 1.0.
- **One villain for the whole game.** He comes out when the rest are down at The Bank (12 health) and The Vault (16), with two men behind him. Body 1, head 2, gun hand 2, or 3 while he draws, which also stops his shot; dynamite 3. Every few hits he runs to a new spot. Beaten, he gets away.
- **The Duel, a new last stop.** Three rounds beside the engine. Wait for "Draw!" (1.7 to 4.2 s, never the same), then beat his draw: 1.15, 0.95 and 0.8 s on Normal, 2.06, 1.70 and 1.43 s on Easy. Too soon or too slow costs a star and the round starts again. Your time shows after each hit.
- **The boss model** is our own unused gang boss at full size, given the gunmen's 52-bone skeleton by `tools/rig/rerig.py`, so he plays their clips and holds a gun.

## 0.22.0 — 2026-12-24 · Dead Eye (Test Page)
Working name. The second step of the road to 1.0.
- **Automatic slow motion, no button.** A head shot or a disarm deals a card; a hit on you takes one back. Five cards (aces, eights and a queen) complete the hand. The next time two men a bullet can reach are in view, one of them drawing, time slows to a fifth for 3.4 s: each gets a red cross, rounds are free, and a shot near a marked man finds him. A bot run set it off four times in the whole game.
- **New muzzle flash on PC**, from the shared effects. It won side by side: a hot burst, where ours was a flat pale tongue.
- `lib/jss-fx.js` 0.3.0: a blast beside the moving train drifts back through the engine's own `drift`.

## 0.21.1 — 2026-12-24 · New Blasts (Test Page)
- **The studio's shared effects on PC** (`lib/jss-fx.js` 0.2.0): dynamite, gun smoke, dust, hoof dust, engine smoke and small flames in the lamps. Old blast and smoke pictures come out while it is on. Blasts beside the moving train are left behind with the desert.
- Cost at 1080p with three blasts in half a second: worst 5% of frames 0.5 to 1.0 ms for the effects, whole frame 7.9 to 8.7 ms typical, worst 5% 8.5 to 10.4 ms (the old effects: 9.1 to 11.4 ms).
- Phones and tablets keep the old effects until they are measured there. `?fx=1` and `?fx=0` switch them.
- Muzzle flashes are unchanged.

## 0.21.0 — 2026-12-23 · Dead Weight (Test Page)
Working title. The first step of the road to 1.0.
- **Ragdolls on PC** (`lib/jss-ragdoll.js`, on Rapier). A shot man plays a beat of his recorded fall, then his own weight takes over. Riders drop from the saddle and are carried off with the ground. Shoot a falling man again and he jerks. Phones and tablets keep the recorded falls; `?noragdoll` turns it off.
- **Dynamite throws men** up and over, arms and legs loose, instead of a stagger.
- **No more stall when you shoot.** A shot near the train could freeze the game for 25 to 33 ms while every triangle was tested. Now no game step in a full bot run takes over 12 ms (three-mesh-bvh).
- The last stop opens with two men on you instead of 2.5 empty seconds.
- The crates no longer say 1926. The white jugs no longer glare beside a lamp.

## 0.20.0 — 2026-12-23 · Full Steam (Test Page)
Jacob: "Is it the best we can do? Train, clipping, etc." The assessment, scores and road to 1.0 are in `docs/finish-line.md`.
- **The train moves.** She pulls out with you aboard, the desert and rails run past, and she brakes to a stop for the last fight. Recorded steam-train sounds.
- **Riders.** A new roof stop: men on horseback chase the train at dawn. Stop name is a working title.
- **Film look on PC.** Full surface detail, real shadows from every man, moonlight outside, dawn on the train, photographed skies, the studio's shared picture finish (`lib/jss-look.js` 0.6.2). `?arcade` shows the old look; phones and tablets keep it.
- **Two more guns** (Jacob: "other weapons other than the winchester?"): the Coach Gun, a wide blast with 8 shells, and Dynamite, 3 sticks thrown where you aim. Still one trigger.
- **Single targets** (Jacob: "individual bottles and items not groups of them"): every bottle, mug, jug, candle, brass and vase is its own model with its own break, and a quick run of them scores more.
- **Pickups** (Jacob: "make the powerup look better"): the real item floats, turns and glints in a warm pool of light, and swings to your hand when shot.
- **Clipping.** Men steer round each other, wait for a spot to clear before using it, and run off when disarmed.
- **Bodies melt** into the ground.
- A layered dynamite blast, and a music track per stage.

## 0.19.0 — 2026-12-23 · Wanted Posters (Live)
Design pass on every screen. 0.17.0 to 0.19.0 went live together on 23 Dec 2026, with Stage 2 and Stage 3.
- **Title.** Easy and Normal are two wanted posters: shoot the one you want. The faces are the game's own outlaw portraits, redrawn as engravings. It used to start whichever half of the screen you shot, so a stray click began a game.
- **Clean attract mode.** The score, lives and key hints no longer show through the title.
- **Pause.** Esc, P, or a Pause button on phones and iPads; also when you leave the window. The clock, sounds and music all stop. There was no pause before.
- **Settings.** Music, Sound, Crosshair and Light Gun Border, remembered.
- **HUD.** Bigger lives, score and cylinder that grow with the screen. "Reload" says how to do it. The unused red damage layer is deleted.
- **Results.** Printed on a poster with the rank stamped on it. It reads All Stages Clear, since it comes after Stage 3.
- How To Play, Settings, What's New and Credits each have their own screen, over the title and over the pause screen.
- The title and its buttons fit in a short browser window.
- Arrow keys, Enter and Esc work in every menu (`jss-menu.js`).

## 0.18.1 — 2026-12-22 · Stage 3 Named
Jacob named Stage 3 "The 4:10 Express". The stage card on the test page now reads Stage 3 · The 4:10 Express.

## 0.18.0 — 2026-12-22 · Stage 3: Train Robbery (Live)
Working title "Train Robbery": the name is Jacob's call.
- After the vault, the camera walks into the strongroom, the screen dips to black, and Stage 3 opens at a desert water stop at night, where the gang has the express held. Three stops: The Water Stop (beside the train, men climb onto the car roofs, come through the gaps between the cars, round the engine and up from behind a boulder and crates), The Express Car (inside: coin crates and mail to hide behind, men through the end doorway), and The Engine (up on the express car roof looking down the train: men climb into the tender and come out on the ground either side). Stage Clear now stamps at the end of every stage, not only the last.
- Real models: a scanned steam engine and tender (Liberty Express No. 14) and a weathered wooden boxcar from Sketchfab (CC BY, credited on the title screen); cordwood stacks, boulders, crates, a barrel and gravel, plank and floor surfaces. Jacob: "it doesn't match the texture style of the train cars, fix in blender": the engine was weathered in Blender (an occlusion bake drives faded paint, dust, rust and grime) so it sits with the worn cars. The first engine (a flat low-poly model) and the fallen log were replaced.
- Checked by script: no route through a prop, every end spot inside the frame, and the pop-in audit clean (men climb, walk in from out of frame, or rise from cover).
- Test link that starts at the train: /dead-mans-hand/next/?from=8 (shoot to start).

## 0.17.2 — 2026-12-22 · Bank Vault Polish (Live)
Jacob: "Nice flow and design. make a graphics and gameplay pass on it to polish and keep going"
- Graphics: the counter front is a deep mahogany instead of red; four wall lamps and a glow on the pressed-tin ceiling warm the lobby; a woven rug in the back office; the chandelier hangs over the lobby floor.
- Gameplay: more to shoot. The oil lamps on the counter and the four wall lamps go dark when shot, the clock over the vault shatters, and the frosted windows break out to the night street. A Winchester lies on the coin crates and a doctor's tonic on the gold in the strongroom.
- Rechecked after the changes: every route clear, every end spot inside the frame, the pop-in audit clean, and a 60 fps recording with no snaps, flicker or off-screen shooters.

## 0.16.4 — 2026-12-22 · Your Crosshair On The Menu
Jacob: "i cant see the mouse on the menu". The game hides the system pointer and draws its own crosshair, but on the title screen the demo bot playing behind it was driving that crosshair, so your mouse had nothing to show. Now the crosshair follows your mouse on the menu (the bot aims unseen), the Easy or Normal plaque you point at lights up, and shooting it starts the game with your aim where you clicked. Same fix on the test page (0.17.1).

## 0.17.0 — 2026-12-22 · Stage 2: Bank Vault (Test Page Only)
Working title "Bank Vault": the name is Jacob's call.
- After the street, the camera walks up the bank steps, the screen dips to black, and Stage 2 opens inside Dry Creek Savings. Three stops: The Lobby (a brass teller cage with three windows, a raised tellers' platform, a dark side hall through an arch), The Back Office (coin crates to hide behind, office doors either side of the vault), and The Vault (the gang blows the round steel door, men come out through the smoke, rise from behind the gold and stand behind the iron gate by the safe). Stage Clear and the results card follow the vault.
- Every man comes in a way you can see: through an office door that swings open, out of the hall, out of the vault doorway, or up from behind cover tall enough to hide him completely. Checked by script: no route walks through a prop; every man's final spot is inside the frame; the pop-in audit finds no pop-ins, jumps or vanishes; a 60 fps recording of the whole stage shows no snaps or flicker, and nobody aims from off screen.
- New props and surfaces from Poly Haven (CC0): chandeliers, cash registers, oil lamps, cabinets, a desk, benches, a wall clock, an iron gate, strongboxes and gold crates; marble floor, panelled walls, painted plaster, stone. The vault door is built in the game: painted steel, brass bolts, a spoked wheel and locking bolts round the rim.
- Measured on the RTX 4060 at 1920x1080, uncapped: 200 to 550 fps in the bank, median frame 1.7 to 3.6 ms.
- Test link that starts at the bank: /dead-mans-hand/next/?from=5 (shoot to start).

## 0.16.3 — 2026-12-22 · Runners Fixed, Less Shake
Jacob: "The broken runners are still there, this is the third time you've been told about them. the screenshake is too much"
- Runners: recorded the demo frame by frame at 60 fps and logged every running man each frame. The cause: every gunman's run clip still carried its forward travel in the hip bone. On these rigs the hip's Y axis points forward, not up, so the old in-place fix pinned the wrong two channels. Each half-second stride, the body surged 2.1 to 2.45 m ahead of where the game had the man, then snapped back, twice a second, on top of the game moving him (the flashing, too-fast runner, sometimes vanishing behind cover). The fix keeps only the hips channel that points up in the world: the body now stays on the man's real position (36 snaps in the recording before, 0 after), and walks and runs get back their natural up-and-down bob. Crouch heights are unchanged.
- The townsfolk runner is cut. Her model's own run swings both arms straight out and reads as a lurch close up. Townsfolk come back with a proper run (backlog).
- Screen shake cut right down. Your revolver shot: a small kick (about 0.5 degrees, gone in 0.05 s), no shake. Rifle shot: about 0.7 degrees, no shake. Dynamite: half the old sway (at most about 1 cm, gone in 0.2 s). Nothing else shakes the view: not hits, enemy fire, bullets into your cover or a man landing. The sway is now smooth and the same at any frame rate; it used to be a fresh random jolt every frame, which was harsher on fast screens.

## 0.16.2 — 2026-12-21 · Resolution Follows The Screen
With the frame lock gone, the automatic resolution setting now works from real time instead of frame counts, and its target follows the screen: it lowers resolution only when frames run 25% past the screen's own refresh or past 10 ms (100 fps), whichever is longer, so a 60 Hz screen is never read as a slow graphics chip. Checked that the game keeps the same timing at 60 and 144 frames a second: over the first 21 s every man settled and aimed within 0.2 s of the other run, and the stops changed at the same moments.

## 0.16.1 — 2026-12-21 · No Frame Lock
Jacob: "30 fps??!?" The game was locked to 60 fps. On the 165 Hz laptop screen that gave about 55, and any frame that missed its slot dropped to 30. The lock is gone: the game draws on every screen refresh, and every motion is timed by the real frame time. Measured in headless Edge on the RTX 4060 at 1920x1080 with a 120 Hz screen simulated: 120 fps, about 6 ms per frame, the same on every stop. The stalls seen in testing were the GPU being shared with another test running at the same time, not the game.

## 0.16.0 — 2026-12-21 · Review 4 Fixes
Jacob: "door texture collision with building, npc runners are broken and run too fast and flash in place, some npcs still appear out of nowhere, need to get more creative with the spawns and run ins. you can add more things for npcs to hide behind. we just changed the white flash with an impact mark on hit, do that here like we are doing it in steel badge." Plus: "do a hard pass on the assets and environment."
- Street doors: each building already has its own door frame, and the painted casing we had laid over it fought that frame (the pale band over the bank door, flickering edges). The casings are gone. Each door is measured to its building's real opening and sits inside it. The bank, which had a door too short for a man and a broken transom pane above it, is 15% larger, and its door now takes in the transom.
- Nobody appears out of nowhere. An automated check runs a whole stage and flags any man who is visible on the frame he appears, any man who jumps position, and any man who vanishes in view; it now finds none. The fixes: men walk in along the porch and through the batwings instead of popping up in the doorway; the window gunman comes up from under the sill and smashes the pane; risers and dynamite throwers crouch fully behind cover; the man pool is large enough that nobody still on screen (a body blinking out, a townswoman running off) is pulled into the next area; and a man with no clear shot steps into the open instead of vanishing.
- New run-ins: a gunman comes over the sheriff's office roof, down the slope and leaps to the street; a man walks out of the bank with a lit stick of dynamite; men run in off the street and out of the saloon's side door.
- More cover: two new crate stacks on Main Street, and crates and barrels in the saloon, each placed so the man behind it is hidden until he rises.
- Townsfolk runners: they jog at 2.5 m/s (was 3.2) with their run played at the speed they cover ground, turn the way they run from the first frame, and come and go off screen (the townswoman runs in off the street through the batwings and out the side door). The bank runner, who passed 3 m from the camera and crossed the screen in 1 s, is gone.
- Hits: the white body flash is gone. Every hit throws an arcade hit spark like Steel Badge's: a jagged yellow-white starburst with orange spikes, sized to read at any distance, a warm halo, hot sparks and a little blood mist.
- Asset pass: on PC, buildings and street props load their 1024 px textures (were 512 px) so brick, planks and signs stay sharp. The street dirt lost its red blotches (the colour boost no longer applies to tiled ground and walls).
- Checked at 1920x1080 in headless Edge on the RTX 4060 (muted): stills and frame strips of each fix, the full-stage pop-in check, frame times under 7 ms. Not yet watched in real-time motion by a person.

## Back To Showcase — 2026-12-21
The shooter's title screen has the studio's Back To Showcase button in the top-right corner, like every other game. Pressing it doesn't fire a shot, and it hides once you're playing.

## Main Game Swap — 2026-12-21
The light-gun shooter is now the main Dead Man's Hand: the game's own link and the Showcase card open it. The old squad-tactics game (0.9.1, The Dry Creek Bank Job) is unchanged and still playable at /dead-mans-hand/classic/.

## Overhaul Prototype (proto/) 0.15.2 — 2026-12-21 · Bigger Targets
Lock-on rings and targets are bigger and easier to read on a 1080p PC screen. The camera sits a little tighter (field of view 52 to 47), so men stand larger in the frame. The rings are larger with heavier lines that scale with the screen, and close men's rings are capped so they stay on screen. The dynamite marker is larger, and so is the crosshair. Far men keep a fair hit area: the body never counts as smaller than about 2% of the screen height.

## Overhaul Prototype (proto/) 0.15.1 — 2026-12-20 · Review 3 Fixes
Men no longer run or walk in place: each run and walk animation now plays at the speed the man really covers ground, so feet stop sliding. The saloon ambush starts once the camera has stopped, so he no longer runs behind the post mid-swing. On Main Street the men who rise by the crates stand beside the stack instead of inside it, and the runner no longer passes behind the crates and through them. Open street doors show a dim lamp-lit room instead of a black hole, and the bank door sits in front of the building's own frame, so the light band at the top is gone. Townsfolk lanes and one rising man moved so nobody walks through anybody.

## Overhaul Prototype (proto/) 0.15.0 — 2026-12-20 · Review 2 Fixes
Dead men stay down: the death animations' last frame snapped back to standing, so men got up and blinked out on their feet (the flicker). The Balcony stop is gone, so nobody appears upstairs out of nowhere; the stage runs Behind The Bar, The Floor, Out The Batwings, Main Street, The Bank. The badly rigged Pinkerton is replaced by the Heavy. The street doors are real panelled doors with frames and handles. Main Street is fuller: a stagecoach, crates, hay, a second horse and a back row of buildings, all from models already loaded. Men coming out of the bank stop in the clear lane between the porch benches and rails. A man hit while throwing dynamite gets his pistol back.

## Overhaul Prototype (proto/) 0.14.0 — 2026-12-20 · Real Hands
Every outlaw is re-rigged through Mixamo's auto-rigger, so their hands have real fingers. Gun hands close round the revolver's handle, the support hand cups under it, and fingers move in the hit, death and react animations. All seven outlaws went through one Blender clean-up so they match on screen: the rougher four were smoothed up to the same detail as the rest, with smooth shading and the same texture size. The dynamite throw is now Mixamo's overhand throw.

## Overhaul Prototype (proto/) 0.13.0 — 2026-12-20 · Camera And Balcony
The camera moves like an arcade rail shooter: it creeps forward during fights, leans toward the action and banks into fast turns. Outlaws upstairs come out of hotel-room doors. Townsfolk run by and can't be hit. Bodies linger a little longer. More outlaws. Pistols no longer fly around; men hold their guns in a clearer shooter's stance.

## Overhaul Prototype (proto/) 0.12.0 — 2026-12-20 · More Outlaws
No more running townsfolk. Eleven more outlaws across the stage, with three new faces: the young outlaw, the old gunslinger and the heavy Pinkerton.

## Overhaul Prototype (proto/) 0.11.0 — 2026-12-20 · Smooth And Clean
The saloon now plays as smoothly as the street: shots no longer cost a 10 ms hitch indoors, and the fight starts without a stutter. Textures stay simple but sharp, so the BANK, STORE and SHERIFF signs read. Men come out of the street buildings through real doors that swing open.

## Overhaul Prototype (proto/) 0.10.0 — 2026-12-20 · Main Street
The stage carries on out through the batwing doors and down Main Street to the bank: 3 new stops, about 63 s of play instead of 26. Outlaws join the cast. Every shooter is shootable (no aiming from behind cover). No mid-stage hitch on the first look at the street.

## Overhaul Prototype (proto/) 0.9.0 — 2026-12-20 · PC First
Desktop high tier: full draw resolution up to 2x, 4096 shadow maps, 16x texture filtering. 60 fps cap on a fixed clock. Keys strip on mouse devices (R reload, E/N pick Easy or Normal on the title, H hides it). HUD steps up at 2560x1440. Touch play unchanged. 60 fps measured on the RTX at 1080p, 1080p at 125% and 1440p.

## Overhaul Prototype (proto/) 0.8.0 — 2026-12-20 · Easy And Normal
Shoot a plaque on the title to pick. Easy: slower sight (2.6 s), one shooter at a time, bigger hit areas, slower dynamite, automatic reload.




## 0.9.1 — 2026-12-20 · Hidden Pointer
Mouse pointer hides once a controller or light gun is used; moving the mouse brings it back.

## 0.9.0 — 2026-12-20 · Full Controller Play
Jacob: "Confirm that all games have controller support and are fully mapped." Before this, a pad could look around, target and fire, but could not move an outlaw, use most actions, end the turn or get past the title. Now a whole job plays on an Xbox or PlayStation controller, console-tactics style:
- **Ground cursor.** The left stick pans the camera and the tile in the middle of the screen gets white corners, with the move path drawn to it as the mouse hover shows it. **A** acts on it like a tap: an outlaw selects him, a lawman becomes the target (A again on him fires), an empty tile in reach previews the move and **A** moves there (the game's own move and dash rules), and in dynamite aim it picks the spot.
- **Action bar.** **D-pad left/right** moves a white frame along the bar and **X** uses it: Shoot (the default, so X still fires), Fan Hammer / Both Barrels, Quick Draw, Reload, Hunker, Dynamite (then aim with the cursor; A again or X throws), Dead Eye, and the job button when it shows (Plant Charge, Grab The Money / The Pot, Ride Out, Walk Out, Flip Table). The frame goes back to Shoot after each action.
- **LB** cycles the lawmen (the ones he has a shot at first), **RB** the outlaws (as before), **Y** Dead Eye (as before); in Dead Eye **A** marks the lawman under the cursor or the current target, **X** fires.
- **B** backs out: Dead Eye, then dynamite aim, then the open log, then the action pick.
- **Back** ends the turn: the button reads "End Turn? Press Again" for 2 seconds so one bump can't throw a turn away.
- **Start** opens or folds the job log; **D-pad up** switches Ricochet on/off when it is offered; **D-pad down** sound on/off; **R3** recenter; **LT/RT** zoom and the right stick turns and tilts (as before).
- **Tap A** skips a camera beat; **hold A** fast-forwards the lawmen turn or a cinematic, the same as holding a finger or Space.
- **Menus** use the Studio Pad Kit (jss-pad.js): pick the job, Ride In / Walk In, Changes and Close on the title, Ride Again on the end card; **Start** also rides in from the title and rides again from the end card.
- The on-screen controller help (shown only while the pad is in use) lists the whole map; hints in the name panel and Dead Eye panel say "Press A To Go", "A Again Or X To Throw" and so on. PlayStation pads show ✕ ○ □ △ / L1 R1 / Share Options.
- A touch, click or key hands control straight back (the cursor and frame hide).
- Fixed: the Showcase demo (`#showcase`) sat on the first Outlaw Turn, because the setting that hands the outlaws to the bot had slipped into a code comment. The bot plays it again, and the demo ignores any pad.

## 0.8.15 — 2026-12-18 · iPad Screen Fit
- On the iPad played from the Home Screen, the game no longer runs past the bottom of the screen. The Home Screen fix from Dec 16 (stretch to the full screen height, made for the iPhone's black strip) now runs on phones only; on the iPad it pushed the bottom controls off the screen and made the HUD jump. Same fix as Crumple Zone 0.9.19, which Jacob confirmed on the iPad.

## 0.8.14 (Dec 16, 2026)
- Fills the whole iPhone screen when played from the Home Screen. It had no Home Screen fit at all, so iOS left a black strip along the bottom; it now gets the studio's fit like every other game.
- The Turn Your Phone card clears promptly after you turn the phone, and looks again once the turn settles, so it can't hang around when iOS reports the old screen size for a moment.

## 0.8.13 (Dec 13, 2026)
- Pacing pass. Fixed pauses trimmed: the callout before a shot (outlaw 0.70 to 0.42 s, since the player already saw the odds; lawman 0.70 to 0.56 s), the gun coming up (0.65 to 0.52 s), the hold after a hit or miss (0.65 to 0.48 s; kills keep 1.0 s for the kill camera), the Lawmen Turn banner (1.4 to 0.95 s), each lawman's look (0.55 to 0.38 s, and 0.30 to 0.16 s after), the end of their turn (0.5 to 0.3 s) and the round's wide shot (1.9 to 1.4 s).
- Measured with new tools/qa/pace.js (bots play both sides, real seconds per turn) and tools/qa/pace-shot.js (one shot start to finish): a shot went from 2.4-2.7 s to 1.9-2.2 s; a lawmen turn from about 15 s to about 8 s on average; a round from 26-36 s to 21-26 s. A real-speed video of a lawmen turn (phone landscape) shows each callout up about a second before its result.

## 0.8.12 (Dec 13, 2026)
- Revolver men keep the gun drawn once they have fired (Jacob picked item 1 of the Mixamo plan in BACKLOG.md). Before their first shot they stay holstered as before. After it, their idle, walk and run are the recorded Mixamo Pistol Idle, Pistol Walk and Pistol Run (Pistol Handgun Locomotion Pack, already in Game Assets), retargeted onto the five revolver bodies with tools/retarget/rt_mix.html into `<body>_mpistol.json` (about 153 KB each, up from 89 KB).
- The recorded support hand hung open beside the gun hand, as on the overwatch kneel before 0.8.10. The same two-hand grip now applies to the drawn idle, walk and run: the left hand wraps the gun hand (7.7 cm apart on Cole, the Kid, the Sheriff and Agent Voss, checked in close-ups).
- The hand-on-holster idle gesture is skipped once the gun is out.
- Not in this pass: the pack's stand-to-kneel and kneel-to-stand. Going into cover already uses the recorded drop.
- Tests: mechanics 98/99 (the known fan-timing check, 0.43 s against 0.45 s); saloon 27/27.

## 0.8.12 (Dec 13, 2026)
- Rifle and shotgun men hit hard from the front no longer play Mixamo's Rifle Hit Dir100: it ducks the head into the raised arms, and on our men (hats, bigger heads) the left arm went over the hat and the gun swung down. This was the frame in Jacob's "arm broken" screenshot (Agent Brand). They play Rifle Hit Front instead, checked close up on Brand, Elias and Mae.
- Sweep over three full AI fights (main street twice, saloon once): no elbow within 13.5 cm of a head (the closest is Mae's rifle run at port).
- Saloon test flake fixed: the opening draw was rigged to hit for a fixed 4 s, but the marshal's shot lands about 9 s in, so it rolled real dice and missed about one run in five. The rig now holds until both marks are down (8/8 and 3/3 clean).

## 0.8.11 (Dec 13, 2026)
- Hit while aiming (overwatch): the aim kept both arms pinned to the shouldered pose in mid-air while the recorded hit reaction threw his body, so an arm folded over his head (Jacob: "arm broken", Agent Brand in Dead Eye; elbow 9 cm from the head). A hit now drops the aim fast (0.14 s) for the reaction and setIdle raises it again if he is still on watch. Elbow now stays 20-25 cm clear on Brand and Elias.

## 0.8.10 (Dec 13, 2026)
- Revolver overwatch kneel (Mixamo Pistol Kneeling Idle): the recorded support hand was made for a bigger hand, and on our men it hung open 12-17 cm off the gun hand. New gripTwoHand pulls the left wrist in beside the right one (7 cm, a little under it) with the arm IK, so the hands are 8 cm apart on all four revolver men.
- With the left hand on the gun hand it closes fully, about its Z axis (about X it only splayed the fingers sideways; checked both ways and both signs on Cole, the Kid, the Sheriff and the Pinkerton).
- Only this clip is changed; the one-hand aim and the riflemen are as they were.
- Tests: mechanics 99/99; saloon 27/27 twice.

## 0.8.9 (Dec 13, 2026)
- Jacob circled Cole's gun hand in the overwatch kneel: "finger down next to the rest on the handle". The thumb: the hands are modelled flat with the thumb standing straight up off the palm, and only the four fingers had a joint (the knuckle bone), so on the gun it stuck up above the hammer on every man.
- Every hand now gets a thumb bone at load. The thumb is found on each body's mesh: its tip is the vertex furthest out past the palm on the thumb side, and the thumb is every vertex within a thumb's length of the tip along the surface (UV-seam duplicates joined), softened over the root. A fixed box worked on Cole but tore on the deputy, the heavy, the sheriff and Elias, where the thumbs sit differently.
- When a hand holds the gun the thumb folds down beside the fingers (the support hand too, mirrored). Checked close up from his right and his left on all eight men, kneeling and aiming: thumbs down, no tearing.
- Tests: mechanics 99/99; saloon 27/27 (one run of three missed 2 pot checks; two reruns clean).

## 0.8.8 (Dec 13, 2026)
- Downloaded from mixamo.com through Jacob's signed-in Edge (Game Assets/Mixamo/Packs: Rifle Hit Reactions, Pistol Handgun Locomotion Pack, Pistol Extras): Hit Reaction While Holding A Rifle at Direction 0, 50 and 100, Left Reaction To Front Hit Holding A Rifle, Hit Reaction From Rifle Crouched, the Pistol/Handgun Locomotion Pack (20 clips), Pistol Kneeling Idle and the pistol hit reaction. Retargeted onto all eight bodies with the new tools/retarget/rt_mix.html.
- Riflemen (rifle and shotgun men) now react with the rifle clips, chosen by where the shot came from, measured by where each clip throws the head: front (big hits straight back), from his left, from his right or behind. Hit in cover, they flinch kneeling and stay down. Played at 1.3x so they finish before he settles (about 1.8 s). Mirrored clips were not used: Mixamo's Mirror swaps the rifle into the left hand.
- Revolver men on overwatch in cover kneel with both hands on the revolver (Pistol Kneeling Idle), in place of the cover crouch with a gun arm grafted on and the free hand clawing at the air.
- The rest of the pistol pack is aimed-gun walking and running; revolver men holster at rest, so those are filed for later, not shipped.
- New tools/qa/clips.js: side and front contact sheet of any named clips on one man.
- Tests: mechanics 99/99, saloon 27/27.

## 0.8.7 (Dec 13, 2026)
- Jacob circled the riflemen's arms in idle, aiming and crouch ("elbows", "broken"). Cause: the aim code pulled every long gun's right arm to a scripted low-ready by the hip and turned the hand to point the barrel 30 degrees down across the body, at full weight, every frame, on top of the recorded Mixamo clip (Pro Rifle Pack). So idle and aiming looked identical and the elbows bent wrong. The support-hand fix was not the cause (same pose with it off). Now riflemen with the recorded clips hold the gun as recorded at rest, in a crouch and walking; the scripted shoulder pose only blends in as they aim. Checked side and front on Mae and Elias.
- Tried the rifle arms on the Magic-pack reactions again: the rifle still swings down and back as the body bends, so riflemen stay off them.
- Tests: saloon 27/27; mechanics 98/99 (the known fan-timing check).

## 0.8.6 (Dec 13, 2026)
- Jacob on 0.8.5 ("all the wrong way", "elbows"): the reactions are the Pro Magic Pack's spell-casting ones; with the rifle arms grafted on, the riflemen's elbows bent the wrong way round the gun as the body reeled. Riflemen go back to their 0.8.4 reaction; revolver men (holstered, empty hands when hit) keep the directional Mixamo reactions. The Pro Rifle Pack in Game Assets has stances, moves, turns, jumps and deaths but no hit reactions: rifle (and pistol) hit reactions and pistol stances need new clips from mixamo.com.

## 0.8.5 (Dec 13, 2026)
- Hit reactions from Mixamo (Jacob: "death animations and reactions"): the eight Standing React Large/Small From Front/Back/Left/Right clips (Pro Magic Pack, already in Game Assets) retargeted onto all eight bodies with tools/retarget/rt_react.html. A wounded man plays the one for the side the shot came from; crits, 4+ damage, shotguns and the lever rifle get the large stagger. The large ones from behind and from the right stagger 1-1.5 m off the tile, so those directions always use the small one (the procedural jolt still adds weight). Riflemen keep their rifle-holding arms and reel under them; revolver men are holstered at rest, so their hands fly free. Head shots from the front still snap the head back. The clips' last key (a snap back to the first frame) is cut.
- The deaths were already Mixamo (Pro Rifle Pack, ten clips, chosen by direction, zone and crouch).
- Tests: saloon 27/27; mechanics 98/99 (the known fan-timing check).

## 0.8.4 (Dec 13, 2026)
- The Saloon Standoff's Gilded Spur now stands in the bank town (Jacob: "put this model in the town from the bank heist ... as surrounding scenery"). The town is built and dressed exactly as in the Bank Job, then turned a quarter so the town saloon's street front lines up with the Spur's front doors and Main Street runs past them: the Assay Office on one side, the Bank on the other, the water tower behind, the stagecoach, wagon and horses in the street. The town saloon and anything standing where the Spur stands is taken away (grass and loose boards inside its floor too; the boardwalk has a gap there). Scenery only: none of it is cover, on the grid or a ricochet. Its matrices are frozen; a frame costs about what the Bank Job's does.
- Tests: saloon 27/27.

## 0.8.3 (Dec 13, 2026)
From Jacob's notes on 0.8.2 ("no colour?", "we really need music", the table flip).
- Music, licensed from Pixabay Music (free for games; credited in CREDITS.md), level-matched with ffmpeg: Tales from the West (Luis_Humano) on the title, How to Robe a Bank (TwoWingbeats) for the Bank Job, American Frontier Old West Standoff (vjgalaxy) for the Saloon Standoff, Western Duel (Music_For_Videos) under Dead Eye. Streamed rather than decoded whole (iPad memory), crossfaded, and the job's tune picks up where it left off after Dead Eye. The sound button mutes it with the rest.
- Dead Eye keeps its colour: the filter was 85% sepia at half saturation; now it only warms and hardens the picture.
- Flip Table: the table used to slide 0.45 m toward the side it shields and then swing its top out past the tile edge, so it landed half on the next tile. It now works out where the toppled table's middle ends up and sets it down 0.2 m off its own tile's centre. New saloon check: the flipped table's middle stays on its tile.
- Tests: saloon 27/27; mechanics 98/99. The one miss (fanned shots 0.43 s apart against a 0.45 s floor) shows on the 0.8.2 build too on this machine today: the test steps frames but the fan waits on real-time timers, so it depends on machine load. Not a change in the game.

## 0.8.2 (Dec 13, 2026)
The two items left open in 0.8.1, plus what turned up while looking at them.
- Support hand: close-ups showed the left hand open and 6-8 cm under the rifle. Two causes: the line from grip to muzzle runs through the middle of the gun's box, well below a rifle's barrel (the stock drops), and the rigs' left palms face along the hand bone's X axis, not Z, so the "curl" was fanning the fingers sideways. Now the underside of each long gun is measured once (32 rays up along it), the palm goes 4 mm under the wood, palm up with the fingers across and a little forward, thumb along the near side, and the fingers close up round the far side (Fallout 4's rifle support grip). Checked from three sides on Mae, Elias, the deputy and the heavy, aiming and at rest.
- The Gilded Spur from outside: the town's saloon model, stretched over the room with its false front and porch to the street (the front doors' side, the horse at the rail). The title shows it at street level; on Walk In the camera swings round off the front as the roof and walls fade away, then cuts to the card table. In play the outside is hidden (the cutaway room as before).
- Card-table shot: a white haze covered the top right third. Found by switching lights and objects off one at a time: the bar mirror was a full-metal, near-perfect mirror that turned every lamp into a blooming highlight. It is old silvered glass now; the see-through bottle glass (an extra render pass on iPad) is plain tinted glass. The back bar, the cabinet and the bartender show again. The lamps fall off more gently (no blown-out men under a lamp).
- Desert floor and mesas round the saloon (its ground ended in a hard edge against the sky); the shelf bottles sit on the cabinet.
- Tests: mechanics 99/99 (the palm check now measures against the wood itself), saloon 26/26. `tools/qa/hands.js` gained close-ups of the support hand (from the left, the front and below).

## 0.8.1 (Dec 13, 2026)
Jacob's playtest of 0.8.0: "what a mess", guns crooked and moving in hands, parts in slow motion, textures a mess, the saloon dropped in the middle of the town; "look at Fallout 4 slow-motion kill cams".
- Kill cam after Fallout 4's VATS kill cam, measured frame by frame from two YouTube recordings (a hard cut to one still framing of the victim, about 2.4 s, slow motion only on the kill, a hard cut back; a multi-shot attack first cuts over the shooter's shoulder). Ours now: action cameras cut in and out instead of gliding; special shots only ease time to 0.65-0.7 (they ran at 0.38); the kill drops to 0.4 for 1.8 s so the whole stagger and fall play slow (it used to end before he fell); the camera is back on the table about 2.5 s after the kill; the lawmen's kills play at full speed.
- Guns: rifles and shotguns were re-aimed at the left hand every frame and turned 32-75 degrees inside the fist during one clip. Now the gun is lined up in the right fist once and never turns again (0 degrees, measured for every man); the left hand reaches to the fore-end and lies along the barrel (1.5 cm under it on every long gun); when aiming the long gun is shouldered (the recorded rifle clip held it at the chest).
- Characters: near-white cloth (shirts, sleeves) was at full white and blew out in the sun; only the near-white texels are pulled down to about 75% (real white cloth).
- Saloon Standoff: the Gilded Spur is its own place, with no bank street around it (a horse at the rail outside the front doors); no fly-in over the roofless room, it opens on the card table; the Dead Eye draw starts on Marshal Crowe; two chairs, three stools, a crate stack and a barrel taken out; lamps 15% brighter, their glow softer.
- New look tools: `tools/qa/sheet.js` (contact sheet of the game playing at real speed, with time, slow-motion factor and camera beat on each frame) and `tools/qa/hands.js` (close-ups of every man's gun hand across a clip, and how far the gun turns in the hand).
- Tests: mechanics 99/99 (the fan and kill cam checks rewritten to the new timing, a new check that the kill cam is short), saloon 26/26.

## 0.8.0 (Dec 13, 2026)
- New job: Saloon Standoff (Jacob picked it as the next pass). A job picker on the title screen loads it (`?job=saloon`); each job builds its own place.
  - The room: the Gilded Spur, a 14 x 10 tile room in Main Street with the town's main buildings outside. Built from free Poly Haven assets: dark wood plank floor, plank walls with dark panelling below a rail, round tables, chairs, bar stools, a back-bar cabinet, bottles, a mirror and a grandfather clock, plus the game's own bar counter, poker table, lanterns, barrels and crates. No Meshy credits spent.
  - Cutaway walls: a wall between the camera and the room drops to the rail but keeps casting its shadow, so the room stays lamp-lit with the low sun coming in through the front doors.
  - Story: only the eight animated characters exist, so the rival boss is a crooked lawman: Marshal Crowe (12 health) deals the card game, with his deputy and two Pinkertons.
  - Opening: the last hand (a camera on the card table), then "Draw!": a free Dead Eye. Mark up to 3 of his men, each mark by the outlaw selected when it was made; they fire first, then the marshal's side answers. Cancel to hold fire and play a normal turn instead.
  - Flip Table (new action, 1 action point): tip an adjacent table over, away from you. It becomes full cover on its own tile and breaks after three hits.
  - Objective: drop the marshal, grab his $1,800 pot from the card table, and the man holding it walks out the front doors. If he goes down, the pot drops on his tile and anyone can pick it up.
  - Pressure: from round 3, every 3 rounds, two of the marshal's men come in through the back door.
- Tests: `tools/qa/saloon.js` (26 checks: the room, the draw, flipping and breaking tables, the pot and the carrier rule, the back door, the win). The bank job's mechanics test still passes 98/98. The bot harness can play the saloon (`batch(n, { q: '&job=saloon' })`) and counts its win card. Bots won 3 of 8 (the bank job is 4 to 5 of 10).
- The bot outlaws only flip a table when they stand in the open, and in the draw each one marks his own best shot.

## 0.7.1 (Dec 13, 2026)
- Gun handling pass (Jacob: "we need to fix all the gun handling still?"). A new audit (`tools/qa/grip.js`, plus close-up contact sheets of every man in every pose) found three things:
  - Open hands: no rig has finger bones (the hands are modelled flat and skinned to the wrist), so every gun sat against a flat palm. Each hand now gets a knuckle bone at load: the finger vertices past the knuckle line move onto it, blended over the end of the palm, and it curls the fingers round the grip. The gun hand closes whenever the gun is in it; the left hand closes on a rifle's or shotgun's fore-end and cups under a two-handed revolver. The rigs don't agree on which way a hand closes, so each hand works it out the first time it holds the gun.
  - Floating revolvers: the gun hung 7 cm off the wrist bone, beside the hand on most bodies. Every gun now sits in the fist: grip in the palm, barrel along the knuckles, top of the gun on the thumb side. Long guns line up on the left palm instead of the wrist.
  - Empty-handed pistol poses: the revolver only showed when aiming, so the cover crouch, crouch walk and reload played with an empty hand. It now shows in every recorded pistol pose.
- Fixed along the way: copied bodies share their skin data, so the first knuckle pass broke the posse riders (they failed to spawn). Knuckles are now added right after each copy.
- Mechanics test: 98 checks (new: every gun hand closed, long guns within 3 cm of the left palm on the fore-end, revolver in hand in cover and reloading).

## 0.7.0 (Dec 13, 2026)
- Unseen opening (Jacob: "I got slaughtered", in rounds 1-3): the starting lines are only about 11 m apart, so the law's first turn was a full return volley and the bot gang had lost about 2 of 4 men by round 3. Now the gang starts unseen. The law keeps watch and does nothing until the alarm goes up: a gang member fires, dynamite or the vault goes off, a gang member ends a move in the open (no cover from that lawman) within 6 tiles and in his sight, the posse rides in, or the law's round-2 turn comes (word reaches the sheriff). The log and an "Alerted" tag show it.
- Ambush +15 on shots at a lawman who hasn't been alerted (the whole first volley, Fan included); it shows in the odds breakdown.
- Round 1 banner: "Unseen: Shots From Hiding +15". `?noambush` turns all of it off for comparison.
- Bot games (10): 5 won (3-4 before). The bot opens fire on its first turn so it barely uses the opening; a player who gets into cover first gains more.
- Portrait: the odds line wraps and sits left of End Turn instead of running under it.
- Mechanics test: 95 checks (7 new: Ambush, spotted in the open, unseen past 6 tiles, the law holds still and hurts nobody while unaware, alarm by round 2).

## 0.6.22 (Dec 13, 2026)
- Deaths (Jacob: "the ragdoll are not working, can we motion capture anything? use animations?"): every death now plays its recorded Mixamo fall (front, back, left, right, head shots, from a crouch) start to finish, held on the last frame. The physics ragdoll that took over once the knees went is off (still there behind `?ragdoll`). Falls are paced up to 1.3x instead of 1.9x so the whole fall reads, and the blood pools under where his body lands.
- Fixed in the recordings: 6 of the 10 death clips (on all 8 bodies) ended on a copy of their first frame, a loop closure from the retarget, so a man fell, lay down and stood back up. Each death is now cut at its last frame with the hips down.
- Black flicker at the start of a game (Jacob): the auto-resolution judged the first, always-slow seconds, dropped the resolution, then climbed back, and each change resizes the drawing surface (a black frame on iPad Safari). It now waits 5 s after the game starts and only climbs back after 3 good checks in a row. Not reproducible in the test browser, so this needs a look on the iPad.
- Balance check after Jacob's "I got slaughtered this round": 10 bot games won 4 (same as 0.6.18), the law hits 52% at average odds of 50 and the gang 68% at 64, so the odds are honest. 3 of the 6 losses ended in round 4, the first posse round.
- Mechanics test: 88 checks; the ragdoll checks run only with `?ragdoll`, replaced by checks that each recorded fall plays to its end, he ends on the ground, nothing sinks into it and the body lies still.

## 0.6.21 (Dec 13, 2026)
- Sharper town on desktop (Jacob, after the Meshy cleanup trial): 19 buildings and street props (bank, saloon, store, sheriff's office, stagecoach, wagon, horse, trough, barrels, crates and the rest) now have a second copy in `assets/models/hd`, built from the 1024 px Meshy masters with the same geometry and compression (`gltf-transform meshopt`). On the high setting with a mouse they load instead of the 512 px set: brick courses, wood grain and ironwork read clearly. Texture memory goes from about 280 MB to 510 MB, fine on a desktop card. iPad and phones keep the 512 px set: the iPad is already near its budget (about 280 MB against the studio's 250 MB figure). `?hdtex` forces the sharp set, `?nohd` turns it off.
- Left out: bar counter, gunsmith bench and vault door (the game's copies differ slightly from the masters).
- Meshy Blender cleanup trial (no change shipped): welding and re-creasing the geometry, or relaxing its lumpy areas, looked worse than Meshy's own shading; with textures on, the props already read well. Notes on the backlog.

## 0.6.20 (Dec 13, 2026)
- Load (Jacob: "There is an explosion when I load the game, and it takes a few seconds before it appears"): the start-up effect warm-up fired a real dynamite blast in the middle of the street and left a scorch mark there all game. Every warm-up effect is now taken away again before the first frame. The loading bar counts the downloads ("Loading The Town · 57%", then "Getting Ready" and "Ready") and the town fades in whole over 1.2 s instead of drawing in piece by piece behind the title.
- Overwatch is now Quick Draw everywhere: the button, tags, tips and combat log (Jacob).
- Fan The Hammer (Jacob: "How do you miss all 5 shots at a 70% rating"): the 70% on screen was the straight shot; each fanned shot was really 50%. Now each fanned shot is −15 (not −20), the Fan button shows that per-shot figure, the callout and log say "% Each", and after two misses in a row the next fanned shot gets +20.
- Surrender (Jacob): a lawman who gives up drops his gun, crouches and folds over (cowering, out of the fight), keeps his tile, and can still be targeted and shot. Shooting him takes back the $300 he was worth. The bot never shoots one.
- One man to a tile (Jacob: "2 characters in the same tile"): surrendered men counted as gone, so others could walk onto them; they now hold their tile. Riders also claim their tile the moment it's chosen. The balance harness counts shared tiles every game: 0 in 9 games.
- Long guns (Jacob: "posse is holding his rifle wrong", "throw his dynamite with his rifle in the same hand", "looked like he held a rifle, but didn't have one"): the rifle or shotgun is turned each frame so the barrel runs through the left hand, so every body holds it two-handed (the Pinkerton rig carried it upside down in one hand). A man sets the long gun down for a dynamite throw and picks it up after. A surrendered rifleman no longer goes back to the empty rifle stance.
- Ragdolls (Jacob: "arms and legs bent out of shape"): knees are held to their bending plane (no buckling out sideways) and no arm or leg folds tighter than 62% of its length.
- End of the job (Jacob: "no sweeping camera cinematic to show completion"): a slow high circle over the winners (the gang, or the law), with the end card coming up over it at 3.4 s.
- Mechanics test: 88 checks, adding knees bending sideways, limbs folding, and surrender (cowers, holds his tile, can still be shot).

## 0.6.19 (Dec 13, 2026)
- Special attacks (Jacob: "slow down the action shots on the special attacks to get all the shots clearly out and the camera on the target properly"): Fan The Hammer, Both Barrels, Dead Eye and Quickdraw show the outlaw bringing his gun up, then cut to a close shot of the target from the shooter's side (side-on or a high close angle when his cover blocks that) and run in slow motion. Fanned shots are spaced 0.7 to 0.8 s apart in real time, so each one can be counted.
- Kill cam (Jacob: "we need a better kill cam"): on a killing shot, time drops to 0.2 to 0.24 speed. Already close on him from a special attack, the camera keeps that shot and starts a slow circle as he falls; otherwise it swings in lower (1 m) and closer than before. Either way it tracks the body until it lands.
- Ragdolls: motion bleeds off harder once he is down, and every body is at rest by 3.5 s (one test fall kept a foot moving 2 m/s on the ground).
- Mechanics test: 82 checks, adding the fan's close shot on the target, its slow motion, the gap between shots, the kill cam staying on the man (circling, slowed) and the camera coming home. The limb-settling check now measures over 0.1 s, so it catches swaying but not a one-frame nudge off the ground.

## 0.6.18 (Dec 13, 2026)
- Ragdolls (Jacob: "the arms and legs still get a little too funny"): knees and elbows are now hinges (a knee keeps the side it was bent to when he died, an elbow only bends back), hands, feet, forearms and shins lose speed faster and much faster once he is down, and the whole body bleeds off its last motion after about a second, so nobody slides or sways on the ground.
- The vault blast spares the gang (Jacob: "I don't think we do"); lawmen beside the door still get hurt.
- The telegraph pole in the street is half cover (Jacob: "that pole is cover"). Poles don't get shot away or blown up.
- Balance pass, measured with a new harness (`tools/qa/balance.js`: plays whole jobs with the bot outlaws and reads the combat log). Baseline 20 jobs: the gang won 4, often wiped out by round 3 at one or two hits each. Changes: the vault blast and pole above, and +1 health for each outlaw (Cole 8, Mae 6, Kid 6, Elias 8). After: 8 of 20, average 5.5 rounds. The bot plants the charge in the open on round 1, which a player won't, so real odds are better.
- Mechanics test: 77 checks, adding knees, elbows and limbs settling in four kinds of death, the pole as cover and the vault blast sparing the gang.

## 0.6.17 (Dec 13, 2026)
- Camera 3, after Star Wars Zero Company (Jacob: "some additional camera work to close out rounds, focus on reinforcements"). Four short, skippable camera beats that land on what changed:
  - Round close: each new round opens on a high wide look over everyone still standing, sliding slowly across, swinging the other way each round, with a "Round N" banner giving outlaws and lawmen left and "Riders Next Round" when they are due.
  - Riders: a low camera at the roadside, ahead of them in town, that pans with the last man as they run in (both the posse and the Pinkertons who come when the vault blows).
  - The vault: a low shot on the bank door for the blast, smoke and debris.
  - Ride Out: a low shot from the street of the outlaw beside his horse before the job ends.
- Going straight from one cinematic shot to another now cuts instead of swinging (the swing went through the buildings).
- The Ride Out spot moved to the street side of the horse.
- Mechanics test: 71 checks, adding the round look (framing the men, the HUD coming back, tap to skip), the roadside rider camera, the vault shot and their order.

## 0.6.16 (Dec 13, 2026)
- Reinforcements (Jacob's pick for round pressure): from round 4, every 3 rounds a deputy and a Pinkerton ride in at the law end of the street, from the east road and the west road in turn. No wave while 6 lawmen are already up. The turn bar counts down ("Riders In 2", "Riders Next Round") and the camera follows them in. The one-off Pinkerton wave when the vault blows stays.
- Ride Out: with the money grabbed, any outlaw who reaches the horses by the rail (marked in green) can Ride Out to end the job. Clearing the street still wins too. The bot outlaws head for the horses once they have the money.
- Combat log: one line per action under the job card (moves, shots with odds and result, Fan The Hammer and Both Barrels tallies, wounds, dynamite, cover shot away, overwatch, reloads, surrenders, riders, round headers). Tap it or press L for the whole job.
- Action buttons are wider so Overwatch and Fan Hammer fit (Jacob: "overwatch is longer than the button").
- Mechanics test: 63 checks, adding the rider schedule and countdown, the 6-lawman cap, Ride Out, the log and button labels fitting.

## 0.6.15 (Dec 12, 2026)
- Running into cover: he drops into the crouch as he arrives, his boots kicking up a skid of dirt. It's a recorded Mixamo drop (Standing Idle To Crouch) with the arms kept in his own cover pose, so the gun stays in his hands. Before, he just faded into the crouch.
- Half cover that has been shot at shows on the odds line: "Half Cover −20 (Breaks In 2)", then 1. Three misses still shoot it away.
- Mechanics test: 48 checks, now including cover breaking under fire, the countdown and the drop into cover.
- Known: the revolver hand stays open. The character rigs have no finger bones, so a grip needs the characters re-rigged.

## 0.6.14 (Dec 12, 2026)
- Dynamite is thrown standing. He rises out of cover, lights the stick with both hands, winds his arm back and lobs it overhand, and the stick leaves his hand at the top of the swing. It used to be a slow crouched toss played sped up. The new throw is a recorded Mixamo clip retargeted onto every character (tools/retarget/rt_throw.html), with the thrower's run-up removed so he stays on his tile.
- Mechanics test: 45 checks, now including the standing throw and dynamite blowing away low cover.

## 0.6.13 (Dec 12, 2026)
- The odds line shows what a hit will do: the damage range (shotgun drop-off counted) and "Can Kill" when a hit could finish him.
- Flanked now reads "Flanked (Crit 50%)", so the bonus for getting round his cover is on screen. A crit adds 2 damage.
- On phones held sideways the odds line wraps to two lines so it stays clear of the Wanted cards.
- Combat and movement test grown to 43 checks: moves and dashes, refused moves, no ending on another man, legal paths round building corners, leg wounds, walking into a lawman's Overwatch.

## 0.6.12 (Dec 12, 2026)
- Upright screens (taller than wide): the bottom of the screen is restacked. The action bar is at the bottom, the Wanted cards above it, and the selected man's name panel above them; End Turn and the Dead Eye meter move up on the right. They used to overlap, hiding the name and the bottom of the cards. Phones still ask to be turned sideways; this matters for iPad upright and narrow windows.

## 0.6.11 (Dec 12, 2026)
- Overwatch shows on the man. Rifle and shotgun men kneel over cover with the gun shouldered. Revolver men kneel upright with the gun arm out. Out in the open they stand aimed. The gun tracks the nearest foe and lowers when the watch ends. Lawmen on watch do the same.
- Hunker shows on the man: he folds down behind cover with his head tucked and his hat low, easing in and out.
- Dynamite throw: the stick now leaves the hand at the top of the arm's forward snap. It used to fly about a second before the arm moved. The slow wind-up is trimmed, so the throw is also quicker.

## 0.6.10 (Dec 12, 2026)
- Revolver men crouch in cover holding the gun low in both hands, in place of the archery crouch with arms spread wide and empty; they creep into cover in the same crouch.
- They aim and fire one-handed: the free hand hangs at the side, and the gun turns in the hand instead of bending the wrist back.
- Head hits play a recorded head-snap reaction; chest hits can use a recorded flinch.
- Fixed: a near-miss crack heard right at the camera could stop the turn (the sound's pan was not a number).
- Pistol, crouch and hit clips (Quaternius Universal Animation Library) retargeted for every man.

## 0.6.9 (Dec 12, 2026)
Deaths rebuilt (Jacob: "the ragdoll deaths are utter shit"). The physics-only ragdoll dropped men in place like a puppet with its strings cut, with no reaction to the shot.
- **Recorded death first, physics second** (the XCOM 2 / Hard West 2 hand-off). Ten Mixamo deaths (Pro Rifle Pack, Pro Magic Pack) are retargeted onto every character (tools/retarget/rt_death.html). The game picks one by where the shot came from (front, back, his left or right), head shots, and whether he was crouched, so a man in cover no longer jumps into the middle of a standing fall.
- **Physics takes over as his knees go**, carrying on the recording's motion, so he lands on the steps, props and ground that are really there.
- **Gunshot timing.** Each recording is paced so his knees go about 0.6 s after the hit (0.5 s for buckshot and head shots). From a crouch, the recording's rear-up becomes a quick jolt instead of standing up.
- Inherited speed is capped so nobody is launched across the street. The death clips load in the background, so startup isn't slower.

## 0.6.8 (Dec 12, 2026)
Camera and combat flow (Jacob: "camera timing is off, the pace needs to be a little tiny bit better, and more fluid camera work on kill cams"):
- **Eased camera moves.** The dive into the action camera (0.7 s) and back out (0.9 s) now ease in and out on real time, so they no longer speed up or stall with slow motion or hit-stop (XCOM 2's action cam).
- **Shots wait for the camera.** The trigger is pulled a beat after the action camera settles, never while it's still moving.
- **Kill cam swings, never cuts.** It swings from the shot camera round to the falling man in an eased 0.7 s arc, keeps his body framed as the ragdoll falls, and slowly circles him (Hard West 2, Red Dead Redemption 2). It picks the circling direction that keeps posts and walls out of the shot.
- **Slow motion ramps** in over 0.12 s and back out over 0.45 s instead of switching on and off.
- **Pace.** About 0.5 s less dead time per shot: a shorter look at the target before the shooter rises, a shorter aim, and a shorter hold after a miss.

## 0.6.7 (Dec 12, 2026)
Ragdoll fixes (Jacob: "the ragdoll broke the body when it fell and it clipped all together"):
- **No limbs through the body.** Elbows, hands, knees and feet are kept outside the torso and head, and the legs are kept apart (they folded into the chest and face before).
- **He goes over.** A stronger shove with a short follow-through on the part that was hit, and less grip on the ground in the first instant, so a crouched man topples instead of sitting up straight.
- **Lands sprawled, not in a heap.** Knees and hips can't fold all the way under him (that also stopped long coats tearing at the thighs).

## 0.6.6 (Dec 12, 2026)
- **Sound is back.** 0.6.4 put a code comment in the middle of the line that connects the mixer to the speakers, so the rest of that line (the connection) became part of the comment and nothing reached the output in 0.6.4 and 0.6.5. Restored.

## 0.6.5 (Dec 12, 2026)
Ragdoll:
- **Real ragdoll deaths.** A man who is killed now goes limp under physics instead of playing a canned fall: a small built-in Verlet body (15 joints, braced torso, gravity, ground friction, collision with crates, troughs, porches and walls; no library, still offline). The shot shoves him away from the shooter, harder for rifles, buckshot and dynamite, and the hit decides what moves first: a head shot snaps the head back, a chest shot drives the shoulders, a gut shot folds him at the hips, a leg shot takes that leg out from under him. Muscle holds for a moment and then lets go, so his knees buckle and he crumples. The back stays stiff (no folding in half); knees and elbows fold. He kicks up dust where he lands, comes to rest in about a second and a half, and the blood pools under his hips.
- Never stands up to fall (the 0.6.4 crouch fix is now built in: the ragdoll starts from his exact pose).

## 0.6.4 (Dec 12, 2026)
Movement, guns, smoothness:
- **Smooth movement.** Measured at 60 fps, every move had a speed stall at each tile, a jump from standing to full speed, and a lurch before the stop. Moves are now one continuous speed curve (ease in, cruise, ease out) over the whole path; tiles are only checkpoints, and a move stops at one only when someone there actually fires on overwatch.
- **No more rubber-banding or skating.** The rifle and shotgun run and walk and both crouch walks still carried their own forward travel: the hips glided 2 m ahead each loop and snapped back (every half second on the rifle run). That travel is taken out of the clip at load and used as the clip's own ground speed, and every frame the legs are paced to the real ground speed (the walk was skating 30%). Median planted-foot slip on the rifle run went from 4.8 to 0.8 m/s.
- **Real Wild West guns.** Period recordings (Freesound, CC0): a .44 black-powder cap-and-ball revolver, a Marlin lever-action and a .405 Winchester, a 20-gauge shotgun, a real single-action hammer cock and a Winchester lever cycle. One shot per trigger pull with its own tail; at a distance the same shot is heard muffled and late instead of a second recording on top (the old "double shot"). The street echo is a soft roll, not a repeat, and the mix compressor no longer squashes the crack.
- **Falls start where the man is.** A lawman shot while crouched no longer straightens up before falling: the fall starts at the frame matching his real hip height (and the gut-shot fold, which stands a man up first, is not used from a crouch).
- **Labels stay put.** The cover and hit-chance labels used the previous frame's camera and jiggled whenever the camera moved; they now use this frame's.
- **Smoother on laptops.** Integrated graphics (Intel UHD/Iris and similar) get the lighter setting even with many CPU cores, and the game lowers its drawing resolution by itself (down to 0.7x) if frames run slow, climbing back when there is room.
- Cole's revolver uses recorded pistol aim, shot and reload clips (Quaternius Universal Animation Library, CC0); the other revolver men follow.

## 0.6.3 (Dec 12, 2026)
Bloom on, Recenter, gamepad prompts:
- **Bloom is on for high-end devices** (6+ cores; `?nobloom` turns it off, `?bloom` forces it on). Threshold 1.0, so only the sun, glints on metal, lanterns, muzzle flashes and dynamite glow. Fixed the 0.6.2 grey grid: the move grid, selection ring, aim and throw arcs and the ricochet mark now sit on their own layer and are drawn after tone mapping, into the finished picture, so they look the same with or without bloom. They still hide behind buildings and men (the finished picture is copied back into the buffer that holds the scene depth). Muzzle flashes, sparks and lantern glow are pushed brighter when bloom is on.
- **Recenter button** (also the C key, and a click on the right stick): the camera glides back to your selected outlaw at the default angle and zoom. Dragging, turning or zooming cancels the glide.
- **Gamepad prompts:** while a pad is connected, an on-screen list shows A Target, X Fire, Y Dead Eye, B Cancel Dead Eye, RB Next Outlaw, R3 Recenter. X now fires the normal shot too (it only fired in Dead Eye before).

## 0.6.2 (Dec 12, 2026)
Asset pass, step 1:
- The eight characters and three guns now carry 1024 px textures (colour, normal, roughness/metal) instead of 512. They are taken from the Meshy masters in Game Assets and fitted onto the same game meshes (same UVs). Checked in close-up: no seams or shifts.
- Bloom (UnrealBloomPass, threshold 0.92, high-end devices only) is built in but **off by default**: in testing it greyed the move-grid overlay. Try it with `?bloom` on the address.
- **Not done:** the Blender pass (normals and smoothing, lumpy geometry, gun grip pivots, 2048 re-bakes, LODs). Jacob's Blender has a work file open (an SSB Vaughan machine model), and the pass would mean importing models into that unsaved file, so I held off. It's best done with a fresh Blender window.
- **Not done:** the revolver hold is still wrong: the gun can float off an open hand in the aim pose. The Meshy "Cowboy Quick Draw" clip isn't usable as an aim pose, and the library has no pistol pack (see BACKLOG.md).

## 0.6.1 (Dec 12, 2026)
Recorded gun clips, step 1 (long guns):
- Seven clips from Mixamo's Pro Rifle Pack (Jacob's Game Assets library) retargeted onto each Meshy rig that carries a rifle or shotgun (Mae, Elias, Deputy Pike, Agent Brand, Agent Crowe): idle, idle aiming, idle crouching, crouching aiming, walk, crouch walk and run. Made with the Major Invasion retarget tool (tools/retarget), saved in assets/anim/<character>_rifle.json (about 260 KB each).
- Long-gun men now stand, crouch, walk, run and aim with recorded rifle motion. The right arm is no longer posed by IK; the barrel is still lined up on the target and the support hand is kept on the fore-end. Checked in side-on close-ups while aiming: stock in the shoulder, cheek on the stock, both hands on the gun.
- **Not done:** there is no pistol pack in the library (only the Pro Rifle Pack), so revolvers still use the IK arm from 0.5.3. A Mixamo pistol pack (aim, shoot, reload) is needed; downloading it needs Jacob's Adobe sign-in in the browser. The Pro Rifle Pack also has no fire or reload clips, so recoil, Fan Hammer, Both Barrels and reloads are still the procedural kick and the old reload clips.
- Bot check (high-end iPad profile, no errors): two jobs lost in round 3 after earlier wins in 0.5.0 and 0.5.4. The hit maths didn't change in this release, so this is probably the simple bot's luck, but Jacob's own playtest should confirm Normal is still winnable.

## 0.6.0 (Dec 12, 2026)
Jacob: "polish up the graphics." Target is now higher-end iOS (M-series iPad, recent iPhone Pro), tested on a 1366x1024 touch profile with a Safari identity.
- **Buildings:** the ambientCG planks grain and a grime mottle are laid over every building in world space (no UV seams), tin texture on the roofs, dirt splashed up the base of the walls. Signs are deeper boards.
- **Characters:** a soft contact shadow under each man, team light turned down, no rim glow (0.2.2).
- **Ground and street:** the wear layer (ruts, hoofprints, straw) fades at its edges, so there are no hard lines. A plank boardwalk runs along the north side, with loose boards against the walls (one instanced draw).
- **Light and air:** warm late-afternoon key, cooler sky fill in the shadows, denser warm dust haze toward the mesas, a soft glow round the low sun and on each lantern (sprites, not full-screen bloom), and a mild sepia/contrast grade. Muzzle and dynamite flashes light a wider area.
- **Effects:** muzzle smoke hangs for 3.5-5 s and drifts slowly; boots kick up dust on runs; chipped cover splinters (0.5.0).
- **UI:** Wanted posters and the shot card are on aged paper, with Rye lettering on the shot card.
- **Budget** (same view, high-end profile): draw calls 83 → 94, triangles 207k → 207k, textures 120 → 123 (145 → 147 MB estimated), largest texture 1344 → 1008 px, game logic per frame p95 4.1 → 2.0 ms. Older devices (fewer than 6 cores) get 1024 shadows and a lower resolution automatically; high-end gets 2048 shadows and up to 1.6x resolution.
- **Not finished (BACKLOG.md):** the Blender pass on the Meshy models (normals, lumpy geometry, gun grips, 2048 re-bakes, roughness/metal maps, LODs), recorded aim and fire clips for the guns, and true full-screen bloom. By Jacob's definition this is not yet "polished".

## 0.5.4 (Dec 12, 2026)
Jacob: "get the speed and flow right" (keeping the measured pace he asked for). Clear wins from XCOM 2 and Desperados III:
- The action camera is kept for shots that matter: likely kills, Dead Eye, quickdraws, Fan Hammer, Both Barrels, ricochets, and lawmen shots with 40%+ on one of yours. About a third of other outlaw shots still get a camera for variety; the rest stay overhead.
- Lawmen moving off screen move at double speed (the player isn't watching them anyway).
- Hold a finger down (or Space) to fast-forward the lawmen turn or any cinematic; a tap still skips the camera.
- Bot check on the high-end iPad profile: a full job to "Job Done" in round 6, three lawmen surrendered, no errors.

## 0.5.3 (Dec 12, 2026)
Jacob: "guns still look weird when held and fired." Checked in close-up frames of each gun while aiming:
- Rifle and shotgun: the trigger hand now sits in front of and below the shoulder joint, so the stock is in the shoulder pocket and the cheek on the comb (before, the gun rode at ear height and crossed the chest). The support hand reaches the fore-end (it hung 10-20 cm below the barrel). Recoil pushes back into the shoulder instead of jerking up.
- Revolver: the arm extends to each character's own arm length at eye line (it was bent back toward the chest), with the elbow kept low; the muzzle rises on recoil.
- Not finished: the revolver arm still reads stiff from some angles. The proper fix is recorded pistol aim and fire clips (Mixamo pistol set) retargeted onto the Meshy bodies; that is in BACKLOG.md.

## 0.5.2 (Dec 12, 2026)
Jacob: "feels like this game is not performing as well as it should be." Profiled on the high-end iPad profile (1366x1024, touch, Safari identity; software GPU here, so GPU timings are not device-true):
- Game logic per frame is small: median 0.2-0.3 ms, 95th percentile 0.3-1.8 ms, during a lawmen turn, a Dead Eye showdown and a dynamite blast. 46-62 draw calls and 125k-206k triangles in the main view.
- The real hitches were first-use shader compiles: the first shot's frames spiked to 28 ms and the first dynamite blast to 32 ms (median 3 ms). Every shader and effect material is now compiled while loading (warm-up pass): first shot worst 21 ms, first blast worst 19 ms.
- The town's few hundred static meshes no longer recompute their matrices every frame; the camera no longer allocates a vector per frame.

## 0.5.1 (Dec 12, 2026)
Jacob: "aim line still needs to be straight, what the heck is this."
- The aim line is now always a straight line from your outlaw's chest to the target's chest (the old arc over the heads is gone).
- Ricochets are never picked for you. The shot is always the straight shot. When a ricochet would do better (or there is no straight shot), a small button under your outlaw offers it ("Try A Ricochet Off The Trough Band · 40%"). Switched on, the line runs in two straight legs through a ringed iron point; tap again for the straight shot. It switches off after the shot or when you change shooter or target.
- Why the straight shot wasn't offered in Jacob's screenshot: Mae had no line of sight to Deputy Pike (full cover in between), so the straight shot was 0% and 0.5.0 silently swapped in the ricochet. Now the odds line says "No Straight Shot" and the ricochet is a choice.

## 0.5.0 (Dec 12, 2026)
Gun and combat proposals, batch 3:
- **Dead Eye Showdown:** in Dead Eye, each mark belongs to the outlaw selected when you made it; tap another Wanted poster to mark for him too (up to 3 marks). Fire, and they all shoot in turn in slow time; every outlaw who fired has used his turn.
- **Wounds And Surrender:** leg hits leave a man −2 move for the job, shoulder hits (about a third of chest hits) −15 aim; both show in the hit breakdown. From round 2, once the sheriff is down or the outlaws outnumber the law two to one, hurt lawmen (half health or the last one standing) may throw down their guns: no kill, +$300 loot, listed on the job report.
- **Cover That Chips Away:** misses into half cover (barrels, crates, troughs, hitching rails) splinter it; three and it's gone. Full cover only falls to dynamite.
- **Ricochet Shots:** revolvers and rifles can bounce a shot off iron (lantern brackets, hitching rails, trough bands, telegraph fittings, the wanted board frame) onto a man behind full cover or out of sight: −40 aim, capped at 60%, used only when it beats the straight shot. The aim arc bends through the iron, with a metal ping and sparks.
- First-time tips for each new rule.
- Dead Eye's slow motion runs a little quicker while the shots play out, so a three-man showdown doesn't drag.
- Fix (since 0.2.0): a man knocked back onto the exact centre of his next tile could freeze the game when he moved. Bot check: a full job played to "Job Done" in round 4 (one lawman surrendered, two outlaws wounded).

## 0.4.0 (Dec 12, 2026)
Gun and combat proposals, batch 2:
- **Six-shooter economy:** each Wanted poster shows the rounds left as brass chambers. Revolvers get **Fan Hammer**: every round left, fired fast, each at −20 aim, ends the outlaw's turn (Bravado still refunds an action on a kill). The shotgun gets **Both Barrels**: one blast for +3 damage and bigger knock-back, uses both shells and the turn. Reload stays one action for a full gun (loading three rounds per action made turns slower without better choices).
- **Quickdraw Overwatch:** an outlaw on Overwatch now draws first with no aim penalty on the first lawman who moves in sight, with a quick duel camera. Lawmen overwatch keeps its −15.
- **Gun Sound 2:** every shot blends the close take and the distant take by distance from the camera; the echo depends on where it's fired (tight, quick slap-back between the false fronts; fewer, later echoes rolling away in the open street); shots more than 20 m away arrive a beat late (speed of sound). Period recordings (a Colt single action, a Winchester 1873, a coach gun) would make this better; the takes today are still the Desert Eagle, Dragunov/Lynx and SPAS-12/Saiga recordings.
- Left out: the sheriff's high-noon duel. It would stop the turn flow for a scripted scene; it fits better with the "sheriff boss" content proposal.

## 0.3.0 (Dec 12, 2026)
Gun and combat proposals, batch 1 (Jacob: "all of them, as long as they enhance gameplay"):
- **Near misses:** a missed bullet whizzes past the target (and cracks past the camera when it's close), then hits wood, dirt or metal behind him. The target is Rattled: −10 aim on his next shot, cleared after his side's turn. Works both ways. Whiz cut from the Sonniss Distinct Whooshes; metal hits from the Metal Hit Sweeteners (for later batches).
- **Hit chance you can trust:** the odds are itemised (Aim, Full/Half Cover or Flanked, Hunkered, Close or Long Range, Shotgun Spread, Rattled, Dead Eye) under the selected outlaw and on the shot card. A quiet streak breaker: after two outlaw misses on 60%+ odds, the next 60%+ shot gets +20 behind the scenes (lawmen never get it).
- **Dynamite arc:** in dynamite mode the throw arc is drawn onto the blast ring, and the hint says how many lawmen are in the ring and warns if any of your own are too.
- First-time tips explain each new rule once.
- Left out: cooking the fuse (the stick already blows on landing, so holding to cook would only add a fiddly touch gesture) and shooting dynamite in mid-air (folded into the Dead Eye showdown batch, if it earns its place).

## 0.2.2 (Dec 12, 2026)
- "Weird glow on characters": removed the 0.2.0 rim light, turned the Meshy metal maps on characters down (cloth and skin were mirroring the bright sky as a pale sheen, worst in falls), and halved the gold/red light under each man. Characters are lit by the scene only.
- The new signs on the repainted sheriff-office copies (Telegraph, Gunsmith, Doctor) now hang over the old painted SHERIFF board instead of above it.

## 0.2.1 (Dec 12, 2026)
Jacob: "The gameplay is too quick", "the town still feels incomplete", "weird ocean sounds", "add some western music".
- Pace back to a measured, deliberate feel (about 0.1.7 timing): moves, the dynamite throw, shot holds, the slow-motion kill, banners and the lawmen turn all take their time; camera moves are slower and smoother. The smooth single-curve paths and the camera variety stay.
- Town filled in: telegraph office and gunsmith in the gaps on Main Street, a doctor, undertaker and boarding house across the street, every copied building repainted with its own sign, fences and back alleys, outhouses, a second water tower, a stagecoach and telegraph line leaving town, and open desert out to hazy mesas. His unused Meshy props are in: the gunsmith's bench, a bar counter outside the hotel and the vault door waiting by the bank.
- The "ocean" was the old wind loop (heavy low rumble that swelled with the gusts). Replaced with a dry wind bed from the Sonniss forest ambience with the rumble filtered out, no swells; the bird layer is filtered the same way.
- Western music: not added yet (see BACKLOG.md).
- Added to the Showcase gallery: the demo plays itself there with captions, and the Showcase chip on the title screen leads back.

## 0.2.0 (Dec 12, 2026)
Jacob's notes after his first full round:
- **Moves:** outlaws run along a smooth curve instead of stopping at every tile, quicker; short hops into cover use a crouch-walk; runs ease into the cover crouch. The dynamite throw is quicker, with a smoking fuse you can follow.
- **Sound:** every gun has its own recorded shot (close take plus a distant take) with a long echo off the buildings; the hammer cocks, the lever works and the shotgun pumps before each shot; reloads have recorded clicks and falling brass. Town ambience: gusting wind, birds, creaking signs and shutters, horses at the rails, dogs out past town (all from the Sonniss library).
- **Camera:** rides along with whoever moves; every shot gets a different angle (over the shoulder pushing in, side-on, low hero angle); kills cut to a close slow-motion shot of the man going down; tap to hurry any cinematic.
- **Free camera, Dead Eye too:** drag to pan, pinch to zoom, twist two fingers to turn, two-finger drag to tilt; mouse drag, right-drag and wheel; WASD/QE keys; gamepad sticks and triggers (A marks the lawman in the middle of the screen, X fires, B cancels).
- **Idle life:** while waiting each man shifts his weight, glances down the street or checks his gun, each on his own timing.
- **Graphics:** stronger sun and shadow, richer colour on buildings and props, dry cracked earth and burnt grass in the street, wagon ruts, hoofprints and straw, grass tufts; the tall orange glow at the bank is gone; lawman tags are clear white-on-dark (names only on the one you target); a soft gold or red light under every man so he stands out; closer camera.
- **Flow:** quicker turn changes and banners, the lawmen turn runs faster, shorter holds on shots; on desktop the move path shows as you hover and one click moves; the move preview says Move or Dash, the cover there and how many lawmen could see you; the move area is drawn as clean borders with blue cover bars.
- **Town:** the street runs on at both ends (assay office, livery, hotel, barber), more horses at the rails, lanterns, a poker table, a wagon, cacti and a telegraph line.

## 0.1.7 (Dec 12, 2026)
Jacob's Review 2 notes:
- "Gun not held right", "Elbows and gun", "Hand messed up?": new low-ready carry angled across the body (clears the knees in a crouch); the gun is rolled upright about the barrel every frame so the wrist can't twist.
- "Stop it from going into the T pose before falling": dropped 'Shot and Fall Backward' (arms out in a T) and the broken 'Shot and Fall Forward'.
- Deaths and hits from cover: falls start from the low part of each clip with a longer blend; recorded hit clips are skipped in cover so nobody stands up.

## 0.1.6 (Dec 12, 2026)
- Fix: hit jolts on bones the current clip doesn't animate (Spine, legs in cover) piled up each frame and left bodies folded. Offsets are now undone every frame.

## 0.1.5 (Dec 12, 2026)
- Hit zones: head shots snap the head back, chest hits stagger and twist, gut shots double them over, leg shots buckle a knee (procedural spring jolts layered on the clips, after RDR2's physical reactions).
- Gun feel on the receiving end: revolver twitch, rifle spin, shotgun throw-back; dynamite hits everything at once.
- Deaths match the zone and gun; knock-back stops at walls and cover; bodies settle with dust when they land.

## 0.1.4 — 2026-12-12
Jacob's playtest list:
- **Gun holding:** revolvers holstered (the models' own holster) until drawn for a shot; rifles and shotguns always held in both hands, low ready when idle, crouched or running, shouldered to fire (arm IK every frame).
- **Dynamite:** range 9 → 11 tiles (most lawmen were out of reach with no message); tap a lawman to aim at his tile; second tap within a tile or the Throw button throws; "Too Far" hint.
- **Hits and deaths:** procedural flinch spring on spine and head away from the shot, knock-back, hit reactions chosen from four clips, deaths chosen by shot direction (fall backward x3, shot in the back, gut-shot crumple), gun drops from the hand, blood pool spreads. 6 new Meshy clips per character (185, 180, 188, 178, 179, 171).
- **Aim line:** curved targeting arc above heads with flowing dashes onto a spinning reticle at the target's feet; never crosses a body.
- **Bank door:** light beam and label instead of a ground ring (read as a misplaced unit ring); lawmen keep off the door tile; Sheriff Hale starts further west.
- **Bank floating:** the real base of the model is 30% up (stray vertices below); set floor 0.302, height 13.2 m.
- **Choppy:** characters simplified to 45% (outlaw 30k → 13.5k triangles); pixel ratio capped 1.25 on touch, 1.5 on desktop.

## 0.1.3 — 2026-12-12
- Performance: the move-grid texture and pathfinding only rebuild when the selection, position, mode or cover changes (was every HUD refresh). Measured on Intel UHD before: median 19.6 ms, 52 hitches over 33 ms in 600 frames.

## 0.1.2 — 2026-12-12
- Gun handling (Jacob's playtest): shooters rise into a steady stance and aim before firing. Revolvers come up one-handed at eye line, rifles and shotguns to the shoulder with the left hand on the fore-end, all lined up on the target, with recoil.
- Shot camera flow: the camera shows the target first with a status card (hit chance, cover, flanked), holds for the shot and the result (hit, damage, health left), then returns to your outlaw.
- The bank door objective is a pulsing labelled ring ("Bank Door · Plant Charge") instead of a dashed square.

## 0.1.1 — 2026-12-12
- Shot cam: over-the-shoulder camera for Dead Eye shots and shots that can drop a lawman; the HUD steps aside for the shot.

## 0.1.0 — 2026-12-12
- Playable vertical slice: the Dry Creek bank job, turn-based on a 1.6 m grid with two actions per outlaw.
- Half and full cover with flanking; hit chance shown on every lawman; tap a lawman twice to fire.
- Blow the vault (plant a charge, it blows next turn), grab the money, then hold the street against Pinkerton reinforcements.
- Bravado (kills refund an action), Dead Eye (mark up to three lawmen in sepia slow time), Overwatch, Hunker, Reload, Dynamite that wrecks cover.
- Lawmen AI picks cover and shots; outlaws crouch behind cover and rise to fire (new Meshy clips).
- Recorded gunshots with distant tails, ricochets, wood hits and explosions from the studio library; muzzle flash, tracers, hanging gunsmoke, splinters and debris.
- Win/lose report with loot; downed outlaws are wounded, not killed. Showcase mode plays itself.

## 0.0.2 — 2026-12-12
- Style Frame: the Dry Creek bank job at golden hour (three.js, bundled, works offline).
- Meshy cast: Cole, Mae, Kid and Elias in cover; Sheriff Hale, Deputy Pike, Agents Voss and Brand. Merged animation sets, guns in hand.
- Main street: bank, saloon, general store, sheriff's office, water tower, stagecoach, wagon and props; ambientCG dirt street.
- HUD: job card, turn banner, wanted-poster squad, action bar, hit chance tags, cover shields, Dead Eye meter and sepia shift.

## 0.0.1 — 2026-12-12
- Project started: Wild West squad tactics game, pitch and reference study done.
