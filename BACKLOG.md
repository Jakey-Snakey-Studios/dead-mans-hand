# Dead Man's Hand Backlog

Stage: Vertical Slice → Alpha   Current version: 0.2.1

Jacob's verdict after a full round (Dec 12, 2026): "I liked it. We can really do something here."

## P1 (Fix Now)
- [ ] Jacob's iPad mini sign-off of 0.2.0: free camera feel (drag/pinch/twist), shot and kill cameras, new sounds — Dec 12, QA

## P2 (Jacob Asked)
- [ ] Western music under the ambience (with a music volume setting): there is no western track in Game Assets (Audio/Music has only Holst and a Kevin MacLeod disco track), and the music sites (incompetech, OpenGameArt, Freesound, Wikimedia) are blocked from the cloud workspace and the laptop shell. Next step: Jacob drops a licensed western track into Game Assets/Audio/Music, or allows one of those hosts (Kevin MacLeod's westerns are CC BY 4.0) — Dec 12, Jacob ("just add some western music")
- [ ] Movement 2: a recorded dynamite throw from standing (current one is the crouch throw sped up) and a slide into cover at the end of a run (Meshy or Mixamo clip) — Dec 12, Jacob ("other movements like throwing (dynamite) and running")
- [ ] Saloon piano: a public-domain ragtime recording (e.g. a Scott Joplin piano roll) drifting out of the saloon, louder the closer the camera is. Not in the Sonniss library; fetch through the built-in browser — Dec 12, Jacob ("saloon piano")
- [ ] More recorded sound: a real single-action revolver cock and cylinder spin, a lever-action rifle (the shots use Desert Eagle, Dragunov and SPAS-12 recordings), horse whinny, crows; next Sonniss bundle (March) or Freesound CC0 — Dec 12, Jacob ("per-gun heavy recorded shots")
- [ ] Idle animations 2: more recorded clips per character (look around, wipe brow, spin revolver, check rifle, spit) from Meshy's library so each man has 3+ of his own — Dec 12, Jacob ("several variations per character")
- [ ] Town 2: unique Meshy buildings for the new ends of the street (hotel, livery stable, barber, church at the far end) instead of re-used copies; unused Meshy props in the library (bar_counter, gunsmith_bench, vault_door) for interiors and the vault — Dec 12, Jacob ("start building it out and refining it")
- [ ] Graphics 2: wood and paint detail textures on the Meshy buildings (ambientCG Planks / Paint via triplanar), dust motes in the sunbeams, heat haze — Dec 12, Jacob ("wood and paint texture")

## P3 (Polish And Ideas)
- [ ] Recenter button for the free camera (today: tap a Wanted poster to snap back) — after Jacob's playtest
- [ ] Gamepad on-screen prompts (A target, X fire, Y Dead Eye, RB next outlaw) — pad works but isn't explained
- [ ] Enemy turn: skip moves of lawmen the player can't see (XCOM 2 option) — if the turn still feels long

## Proposals (For Jacob To Pick, Not Built Yet)
Jacob asked "let's add more". Pick any; each is a MINOR version.
- **More Heists**
  - Train robbery: board a moving train car by car, uncouple the express car, blow the safe before the next station (moving cover, timer).
  - Stagecoach ambush: canyon road, the coach rolls through in turns, shoot the team or block the road, guards on the roof.
  - Jailbreak: spring a gang member from the Dry Creek jail at night; break the wall with dynamite or steal the keys, then ride out under fire.
  - Saloon standoff: indoor fight among the tables (flip tables for cover), poker-game opening with a Dead Eye quick-draw.
- **More Posse Members** (each with his or her own gun and perk)
  - Knife thrower (silent kills, no Overwatch trigger), a Native tracker with a bow (shoots over cover), a doctor (heals, revives a downed man once), a dynamite expert (extra sticks, bigger blast), a scattergun brute (knock-back, kicks over cover).
- **Campaign Map With Bounty And Reputation**
  - A county map of towns and hideouts; jobs pay loot and raise the gang's bounty; high bounty brings stronger lawmen and bounty hunters; camp between jobs to heal the wounded, buy guns and recruit.
- **Escalating Lawmen With A Sheriff Boss**
  - Waves get tougher as the bounty climbs: deputies → Pinkerton squads → US Marshals with rifles → a sheriff boss with his own Dead Eye, a duel at high noon to finish him.
- **Weather And Time Of Day**
  - Dusk and night jobs (lantern light, muzzle flashes light the street), rain and mud (slower moves, quieter footsteps), dust storms (shorter sight lines).

## Done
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
