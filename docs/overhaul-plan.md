# Dead Man's Hand: The Overhaul — Full Game Plan (rev 3: Virtua Cop core, Time Crisis cover, no clock)

Status: **plan for Jacob's approval. Nothing has been built or changed yet.**
Date: 20 Dec 2026. Current live game: 0.9.0 (squad tactics, top-down).

---

## 1. The Pitch

**A Sega-style western light-gun shooter: Virtua Cop at its heart, Time Crisis cover on top,
easy enough for Jakey to pick up and love.**
The camera carries you through a saloon and a town on a rail. Lawmen burst out of doors,
pop up from behind the bar, swing in on the chandelier. A lock-on ring snaps onto each one and
shrinks, green to yellow to red: when it closes, he shoots. You shoot first. Shoot the gun out of
his hand for a Justice Shot. When it gets hot, hold cover and duck behind the bar, then pop back up.
No clock. You go at your own pace between areas, and the action itself is fast.

- **Virtua Cop (the core):** rail camera, colour lock-on rings that tell you who shoots next,
  Justice Shots, shoot off-screen to reload, hostages and innocents, shoot-everything scenery,
  branching routes, a boss per stage, score and a rank at the end.
- **Time Crisis (the safety net):** a cover button (or pedal, or point the gun at the floor).
  In cover you can't be hit and your gun reloads. Great for a younger player: when in doubt, duck.
- **No timer, generous lives, readable danger.** Every hit on you was warned by a ring you could see.
- **Modern:** PBR saloon and town at golden hour, bloom, film grade, dust in the light shafts,
  recorded motion-capture hit reactions and deaths, slow-motion kill cams, breakable everything.

Reference games (design cues only, nothing copied): **Virtua Cop 1 and 2** (the main model),
**Time Crisis** (cover), House of the Dead (rescues give life, boss weak points, branches),
Point Blank (bonus targets), Red Dead Dead Eye (slow-motion power), Call of Juarez: Gunslinger
(duels), with the RDR2 / Hard West look we already chase.

**How it differs from Dead Aim** (the studio's zombie light-gun game): Dead Aim is full-auto
horror. Dead Man's Hand is a six-shooter gunfight with cover, Justice Shots and Sega-style
readable rings. We reuse Dead Aim's light-gun input code, not its design.

---

## 2. The Core Loop: Ring, Shoot, Duck (Sega Pacing)

### Controls
| Action | Light gun | Mouse | Touch | Pad |
|---|---|---|---|---|
| Shoot | Trigger | Left click | Tap | R2 |
| Reload | **Shoot off-screen** (Virtua Cop) | Right click | Tap the cylinder | Square |
| **Take cover** (hold) | Pedal or side button, or point the gun at the floor and hold | Hold Space or middle button | Thumb on the cover pad | Hold L2 |
| Dead Eye | Button B when the meter is full | E | Eye icon | Triangle |

- **Reload is instant**, the arcade way: one off-screen shot fills the cylinder with a quick
  spin-and-click sound. Taking cover also reloads.
- Off-screen *tap* = reload; off-screen *hold* (about 0.3 s) = cover. One gesture family, no pedal needed.

### Lock-on rings (the readable part, straight from Virtua Cop)
- Every enemy who means to shoot gets a ring that shrinks over him: **green → yellow → red**, then he fires.
- Ring time on Normal is about 1.6 s (so a younger player has plenty), 2.2 s on Easy, 1.0 s on Hard.
- Enemies who are only running or reloading show no ring and can't hurt you.
- At most 2 rings close at the same moment, and enemies never shoot from off-screen (fairness rules).
- When a ring closes you lose a life only if you are standing. In cover you're safe: the shot hits
  the bar in a burst of splinters.

### Where you hit matters
| Zone | Effect | Score |
|---|---|---|
| Head / chest | Down | 300 / 500 for head |
| **Gun hand / gun** | **Justice Shot:** gun spins away, he gives up | 1000, fills Dead Eye |
| Leg | Drops to a knee, his ring restarts | 150 |
| Hat | Hat flies off, he flinches, ring restarts | 250 |
| Lit dynamite in the air | Explodes on the thrower's side | 800 |
| Bonus target (bottle stack, bell, weather vane, hidden gold) | Point Blank-style bonus | 200–2000 |
| Innocent | Lose a life, combo broken | −1000 |

**Combo multiplier:** consecutive hits go x1 → x8. A miss only drops it a step (not to zero), so
it stays fun for a kid.

### Dead Eye (the slow-motion power)
Fill the meter with Justice Shots and head shots. Press it and the world slows to a crawl for 4 s:
rings freeze, and every shot leaves a gold mark. A comeback button, not a puzzle.

### No clock, generous lives
- No stage timer. Nothing ticks while you're in cover.
- **Lives:** 5 on Easy, 3 per outlaw on Normal. Rescue a hostage or shoot a hidden **sheriff star**
  for an extra life (House of the Dead style).
- **Continues are free** in Story play. You restart at the current area, not the whole job.

### Difficulty (picked on the title screen with big buttons)
- **Easy ("Jakey"):** 2.2 s rings, bigger aim help on touch and pad, 5 lives, fewer enemies at once.
- **Normal:** the numbers above.
- **Hard (unlocked):** 1.0 s rings, more enemies, one life per outlaw, leaderboard.

**Family Setting:** a switch for no blood at all (puffs of dust and a fall instead), and the
default for Easy. Older players can turn it off.

---

## 3. Stage Structure and Pacing (the arcade rail)

Sega pacing: you're always moving, never stuck. A clear run of one job takes about **6–8 minutes**.

- A **Job** = 3 **Chapters** of 3–4 **Areas** each, then the boss and the Duel.
- An **Area** = one stop on the rail: a wave of 4–8 lawmen popping out in twos and threes
  (through doors, from behind wagons, up ladders, through windows), about 20–30 s of shooting.
  Some areas are **on the move** (walking through the saloon, riding the stagecoach) with no cover,
  just fast rings, like Virtua Cop's corridor runs.
- **Area clear** → "AREA CLEAR" stamp, a slow-motion kill cam on the last man, then the camera glides on.
- **Pacing curve per chapter:** an easy opener → two busier areas → a set piece (chandelier drop,
  stagecoach crash, balcony collapse) → the chapter boss or mini-boss.
- **Branches (Virtua Cop 2):** once per job you choose a route by shooting a sign (the alley vs the
  main street, the stairs vs the cellar trapdoor).
- **Innocents and rescues:** a barmaid ducking behind the bar, a hostage held by a Pinkerton
  (shoot the Pinkerton, not her), townsfolk running across the street. Saving them gives lives and score.
- **Breakables everywhere:** bottles, lanterns, the big bar mirror, windows, a chandelier rope (drops
  on the men below), barrels, water tower legs.

### The Duel (end of every job)
Light-gun native, and forgiving on Easy:
1. Standoff at high noon. **Point the gun at the floor (off-screen) = holstered.**
2. The church bell tolls, close-up on the eyes, wind, the music drops out.
3. **DRAW!** Raise the gun and shoot. Drawing early just restarts the countdown (no penalty on Easy).
   Hitting his gun hand is a Justice Draw (best ending). Mouse: hold the right button to stay
   holstered. Touch: finger on the holster, then lift and tap.

### Bosses
Virtua Cop-style bosses: big, with lots of hit points, a glowing weak point, and attacks shown by
a big ring you can shoot to interrupt or duck under (Marshal Crowe: hat, then the gun hand, then
the heart once his coat is shot open). They call in deputies and end in the Duel.

---

## 4. Your Gang = Your Characters (and your continues)

Reuses the existing roster, models and voices of the game. Pick who starts the job; when they
fall, the next outlaw takes over at the same cover spot (arcade continues with story):

| Outlaw | Gun | Rounds | Special |
|---|---|---|---|
| Cole Harlan | Revolver | 6 | Fan the Hammer |
| Mae Turner | Lever-action rifle | 5 | Shots pierce two men in a line |
| Kid Reyes | Two revolvers | 2 × 6 | Two shots per trigger pull, lower damage |
| Elias Crane | Coach shotgun | 2 | Spread hits a group; blasts cover apart |

Each has 3 lives. Lose all four outlaws = Game Over (Continue costs your score, arcade style).

---

## 5. Content Plan

| Job | Setting | Assets | Areas |
|---|---|---|---|
| **1. Saloon Standoff** (vertical slice) | Golden Nugget saloon interior, night, lanterns | All exist (Poly Haven saloon set, bar, poker tables, mirror, clock) | Poker table → Bar → Stairs/Cellar branch → Balcony → Duel in the street |
| **2. Dry Creek Bank Job** | Main street, afternoon | All exist (bank, store, sheriff office, stagecoach, water tower) | Vault → Bank doors → Street/Alley branch → Stagecoach → Rooftops → Duel with Sheriff Hale |
| **3. The 4:10 Express** | Train robbery, sunset canyon | New: locomotive, cars, canyon (Meshy + Poly Haven) | Areas on the moving train cars, a boss on the engine |
| **4. Jailbreak** (later) | Sheriff's office and gallows | Mostly exist + interior | Later |

Enemies (existing models and animation sets):
- **Deputy Pike** — revolver, the everyday man; short rings, one at a time.
- **Rifleman** (Sheriff model on rooftops/balcony) — lens glint then a long ring; shoot him before it closes or duck.
- **Agent Voss (Pinkerton)** — takes hostages; headshot-only while holding one.
- **Agent Brand (heavy)** — armored vest, chest shots bounce (aim for the head or the gun); shotgun blast at close range.
- **Dynamiter** (new, Young Outlaw model reskin) — throws a lit stick with a 2 s fuse; shoot it in the air.
- **Bosses:** Marshal Crowe (saloon), Sheriff Hale (bank), the Express boss (new model).

---

## 6. Art Direction (3D Art Department)

**Look:** "Painted golden hour." Warm low sun or lantern key light, cool blue shadows, haze,
bloom on hot sources only, gentle film grade and grain. Rye display font + Zilla Slab body and
the current palette (gold #D4A940, red #A32D25, bone #EDE3CF, shadow #2E3A4A) stay.

**First person — the hero asset.** The viewmodel is on screen 100% of the time, so it gets the most care:
- Revolver: upgrade from the Meshy revolver to a proper hard-surface Colt-style Single Action
  Army built in Blender (separate hammer, cylinder, loading gate, trigger as bones), 2K PBR on
  desktop and 1K on phones. Rifle and shotgun the same way (lever and breech as bones).
- Hands: gloved hands with shirt cuffs only (no full arms, because Dead Aim's full arms looked
  busted). Modelled and rigged in Blender, posed by hand for idle, cock, fire, fan, load a
  round, duck, and draw. Keyframed in Blender as clips, not IK at runtime.
- **Light Gun Mode hides the viewmodel** (your real gun is the gun), shows a muzzle flash at the
  aim point and a big readable crosshair.

**Characters:** keep the 9 Meshy lawmen and outlaws, but for first person they are now seen up
close, so: a texture pass to 2K on desktop, rebuild of the hat and face detail where it smears,
and proper gun-hold fixes (the open "gun holding" backlog item gets solved here, because
in first person a crooked revolver in an enemy's hand is right in your face).

**Hit reactions are the money shot:** zone-based recorded Mixamo clips (we already have 10
directional deaths, hit and rifle-hit reactions per character), plus new ones from the Mixamo
packs on disk: hat knocked off, gun shot out of hand, knee shot, fall over a railing, fall
through a table. No ragdolls (Jacob ruled them out).

**Environment:** the saloon gets a full interior build: ceiling beams, chandelier, staircase and
balcony, swinging doors, piano, back rooms, all from modelled assets (Poly Haven CC0 first,
Meshy for the western-specific pieces), lightmaps baked in Blender for the static set so the
iPad gets the soft light for free; dynamic light only for lanterns and muzzle flashes.

**FX:** muzzle flash (3D cone + Kenney sprite + light pulse), black-powder smoke that lingers and
drifts (it is a big part of a period gunfight, and in frozen time it hangs in the air — a great
look), wood splinters and dust puffs on misses, glass shatter (pre-fractured meshes), bottle
burst with liquid spray, blood kept small and dark (Mature look, not gore), hats as physics props.

---

## 7. Audio

All recorded, from the library we already have: .44 black powder shots near and far, cocking,
cylinder clicks, loading gate, shell drops, ricochets, whizzes, wood and glass impacts. Music:
the existing Pixabay spaghetti-western tracks plus the 11 in Game Assets. Rules:
- Taking cover muffles the room (low-pass) and you hear the reload clicks up close; popping up brings the full mix back.
- Every ring closing gets a recorded hammer-cock cue at yellow, so you hear who is about to shoot.
- Dead Eye slows the music and sound down with the picture; taking cover muffles the room (low-pass).
- Duel: music cuts out, only wind, a bell and heartbeat until DRAW.
- A recorded voice line set for the gang (Meshy has none; shortlist from licensed voice packs for Jacob to audition).

---

## 8. Engineering

**Stack:** three.js (vendored, current lib, upgrade to latest r17x if safe), ES modules, no build
step, no CDN, offline via the studio service worker, as today.

**Code layout** (the 3,700-line game.js is replaced, not patched):
```
index.html        shell, HUD, menus (JSS-FIT, JSS-SHELL kept)
js/main.js        boot, loop, device tiers, quality settings
js/input.js       pointer/light gun, touch, pad, keyboard → one "aim + verbs" stream
js/combat.js      lock-on rings, cover, lives, Dead Eye, scoring, Justice Shots (pure logic, headless-testable)
js/stage.js       job data: chapters, areas, waves, branches, rail camera paths
js/actors.js      enemies: models, animation state, intent rings
js/viewmodel.js   first-person gun and hands, procedural recoil and sway
js/fx.js          flashes, smoke, debris, glass, decals, kill cam
js/audio.js       mixer, music states
js/hud.js         score, lives, cylinder, Dead Eye meter, rank screen
jobs/*.json       stage content as data
```
**Light gun input (the bit that has to be right):**
- Pointer Events in absolute coordinates; **never pointer lock**; `cursor:none`; our own crosshair.
- Off-screen detection: pointer leaves the canvas, or the gun reports an edge position, or right
  click: any one of them = "load a round" (all guns do this differently, so we support all).
- **Sinden border** toggle (white frame in the safe area) and a **calibration screen** (shoot the
  centre and four corners, we store an offset). Context menu blocked.
- Works the same with a mouse; a light gun is just a perfect mouse to the browser.
- iPad/iPhone: no light gun works there, so touch: tap = shoot, swipe = duck, tap cylinder = load.

**Hitting things:** hitscan on the frame of the shot against per-bone hit capsules (head, chest,
arms, hands, legs, hat, gun), so zone hits are exact. A small aim-assist magnet for touch and pad only.

**Performance budget** (iPad Air M-series at 60 fps, desktop on the RTX at 60 capped):
~150 draw calls, one shadow-casting light, baked lightmaps for the set, textures 2K desktop / 1K
iPad / 512 px phones, bloom on HIGH only, dynamic resolution as today.

**Testing:** `combat.js` runs headless in Node: a QA bot with human-like reaction times (250–400 ms)
plays every area thousands of times on each difficulty to check fairness (never more than 2 rings closing at once,
every ring beatable at a child's reaction time on Easy (500–700 ms), average lives lost per area). Visual and frame-rate checks in headless Chrome on the RTX, never in the
Browser pane. The Showcase `#showcase` demo bot plays Job 1 on its own for the gallery card.

---

## 9. Milestones

| # | Milestone | What Jacob sees | Done when |
|---|---|---|---|
| M0 | **Plan** (this doc) | This document | Jacob approves the loop and the name |
| M1 | **Style frame** | One still and a 10 s clip: first-person behind the bar, saloon at night, revolver and hands, three lawmen with shrinking lock-on rings, one Justice Shot, a duck into cover | Jacob: "that's the look" |
| M2 | **Vertical slice → replaces the live game** | Job 1 Saloon Standoff, start to finish: 3 chapters of areas, branch, boss, duel, score screen, all inputs incl. light gun, phone/iPad fit, Showcase bot | Plays clean on PC with mouse and light gun, and on iPad |
| M3 | **Alpha** | Job 2 Dry Creek Bank Job, all 4 outlaws, Easy/Normal/Hard, ranks | Two full jobs |
| M4 | **Beta** | Job 3 The 4:10 Express (new assets), Hard mode, local leaderboard, perf pass | Content complete |
| M5 | **1.0 Release** | Polished, every polish-test item passed | Jacob signs off |

**Versioning:** the current tactics game is tagged `v0.9.0-tactics` in git so nothing is lost.
The overhaul goes live at M2 as **1.0.0** (a MAJOR rebuild); later milestones are MINOR updates,
and the full four-job release becomes 2.0.0. The Showcase card text changes from "Wild West squad
tactics" to the new pitch.

**Tools we'll use:** Blender (background builds, never blocking Jacob's Blender) for the
revolver, hands, lightmaps and saloon pieces; Meshy for new western props and the Express;
Poly Haven / Sketchfab CC0-CC BY for set dressing; the Mixamo packs on disk for reactions; the
Visual Editor skill for Jacob's frame-by-frame reviews; headless Chrome on the RTX for tests.

---

## 10. Risks and How We Handle Them

| Risk | Plan |
|---|---|
| Too hard for a young player or on phones (touch is slower than a gun) | Easy mode with long rings, cover always safe, free continues; aim help on touch and pad only |
| Light guns differ (X-Gunner, Sinden, GUN4IR) | Every reload method supported; calibration screen; test with Jacob's gun when he has it |
| First-person hands look wrong (Dead Aim lesson) | Gloves and cuffs only, keyframed poses, style frame approval before anything else |
| Close-up Meshy characters look soft | 2K texture pass, and hit-reaction quality over model detail |
| iPad frame rate | Baked lighting, strict budget, quality tiers from day one |
| Scope | Slice = one job. Jobs 3–4 only after the slice is fun |

---

## 11. Decisions for Jacob

1. **The loop:** Virtua Cop core (lock-on rings, Justice Shots, off-screen reload, branches) with Time Crisis cover, no clock, Easy mode for Jakey. Approve or change.
2. **The name** (Jacob's call). Options: keep **Dead Man's Hand**; **Dead Man's Hand: High Noon**;
   **Hammer Back**; **Cover Fire**.
3. **Slice job:** Saloon Standoff first (recommended: all assets exist, compact, best for iPad) or Dry Creek street.
4. **Light gun:** which gun do you have now (X-Gunner, Sinden, other), so the calibration and button map are built for it first.
