# The Saloon Standoff: Design

Dead Man's Hand, second heist. Target version 0.7.0 (MINOR: new content).
Dec 12, 2026. Studio Head: Jacob. Design, engineering, art, audio, QA: Claude.

## Intent

Today the game is one job, the Dry Creek Bank Job, played once. Jacob liked it ("we can really do something here"). The Saloon Standoff is the second job, so there's a reason to come back. It has to feel clearly different from the bank (close indoor fighting at dusk, an opening quickdraw, a boss to bring down) while using the same posse, guns, combat rules and town.

Jacob's calls:
- The second heist is the Saloon Standoff (picked over the Stagecoach Ambush).
- The fight is "inside, then out": it starts in the saloon's ground floor, shown as a room with the roof cut away (as XCOM and Desperados III show interiors), and spills out through the swinging doors into the street.

## Goals

1. A Jobs board between the title screen and play, listing both jobs with each one's best result.
2. The Saloon Standoff: a full job from start to "Job Done" or "Gang Wiped Out", at dusk, inside the saloon and then out on the street.
3. An opening quickdraw at the poker table: the posse gets a free Dead Eye before anyone else moves.
4. Tables you can kick over for cover.
5. A boss, played by the unused gang boss model, with his own hired guns.
6. The bank job plays exactly as it does today.

## Non-Goals (Later, Not Now)

- The campaign layer (county map, bounty, camp, carrying wounds or loot between jobs).
- New posse members, new guns, new outlaw abilities.
- Other heists (train, stagecoach, jailbreak).
- Upstairs or the balcony as playable floors. The fight is on the ground floor and in the street.

## Anti-Goals (Failure Even If It Works)

- A cramped indoor fight where the camera fights the player: walls or the bar block the view of whoever you're aiming at, or the shot camera ends up inside a wall.
- Furniture drawn in code (boxes and cylinders standing in for tables). Real modelled assets only (studio standard).
- The saloon job feels like the bank job at night: it must play differently (close range, tables, the boss, the way out).
- Anything that changes the bank job's balance, look or pace.
- A drop below 60 fps on the high-end iPad profile, or a crash on iPhone from extra textures.

## Constraints

- Studio standards: Title Case everywhere, recorded or licensed sound only, offline (nothing from a CDN), the game's own fonts (Rye, Zilla) and palette, fills the screen, tested at iPhone landscape 844x390, portrait 393x852 and iPad 1180x820, plus the high-end iPad profile (1366x1024, touch, Safari identity).
- Target devices: higher-end iOS (M-series iPad, recent iPhone Pro), with the existing lighter fallback for older devices.
- Textures 1024 px on the interior pieces (the same as the characters in 0.6.2). The lighter setting must still work.
- One file of game code (`game.js`) plus assets, no build step (as today).
- Uncommitted 0.6.3 work (bloom on for high-end devices, Recenter button, gamepad prompts) is sitting in the repo from an earlier session. It must be tested and shipped, or set aside, before this work starts, because both change `game.js`. The dusk look relies on that bloom. *(Claude's call)* Step one of the plan is to test 0.6.3 on the device profiles and ship it live under the studio's standing ship rule; it fixes the P1 bloom bug. Jacob can try the Recenter button and gamepad prompts on the live build.

## Approaches Considered

1. **Inside, then out (chosen by Jacob).** A cutaway interior of the saloon's ground floor, joined to the street through the front doors. Most work: the interior pieces have to be generated first. It gives the close fight and the street fight in one job.
2. **Porch and street only.** No interior: the poker game on the porch, tables dragged into the street. Fastest, but it would feel like the bank job at night.
3. **Inside only.** A room-sized map. Very different, but the camera and movement are tuned for the street and would need rework, and the map would be small.

## The Design

### 1. Jobs Are Data (Groundwork)

Today the town layout (`PROPS`), the posse and lawmen (`ROSTER`), the reinforcements (`REINF`), the vault objective (`objectiveAction`, `game.vault`, the bank-door beacon), the job card (`#job` in `index.html`) and the turn banners are all written for the bank job. They become one job entry among several. Each job says:
- its title and subtitle, its objectives (shown on the job card, ticked as they're done) and its win and lose conditions;
- its props and its spawn points (outlaws, enemies, reinforcements and what triggers them);
- its time of day (sun angle and colour, sky, fog, lamp strength, ambience mix);
- its camera start and limits;
- its objective actions (Plant Charge and Grab The Money for the bank; the saloon's in section 4).

The bank job becomes the first entry, with no change to how it plays. The check: a scripted bot run of the bank job before and after gives the same rounds and results for the same random seed.

### 2. The Jobs Board

"Ride In" on the title screen opens the Jobs board instead of starting the bank job:
- a wall of two Wanted-style posters in the existing aged-paper style: **Dry Creek Bank Job** and **The Saloon Standoff**, each with a one-line pitch and the job's best result so far ("Not Tried", "Job Done In 6 Rounds, All Four Alive", "Gang Wiped Out");
- tap a poster to start that job; a Back button returns to the title screen;
- best results are kept on the device (local storage, like the tips today).
Both jobs are open from the start.

```
 ┌───────────────────────────── Jobs ─────────────────────────────┐
 │   ┌──────── Wanted ────────┐     ┌──────── Wanted ────────┐   │
 │   │  Dry Creek Bank Job    │     │  The Saloon Standoff   │   │
 │   │  Blow the vault, hold  │     │  A card game goes bad. │   │
 │   │  the street.           │     │  Bring down Thorne.    │   │
 │   │  Best: Done, Round 6   │     │  Best: Not Tried       │   │
 │   └────────────────────────┘     └────────────────────────┘   │
 │  ‹ Back                                                        │
 └────────────────────────────────────────────────────────────────┘
```

### 3. The Place: Dry Creek At Dusk

- The same town and street as the bank job, with the camera and the fight moved to the saloon (north side, west of the bank).
- The saloon's ground floor is a playable room, about 12 x 9 m (roughly 8 x 6 tiles on the existing grid). The roof and the upper floor aren't drawn during this job. The back and side walls are full height. The front wall (facing the street, with the swinging doors and windows) is cut down to waist height while the camera looks in from the street side, so the room reads clearly. When the camera turns to look from the back, the wall nearest the camera fades out instead.
- In the room: the bar along one side (the existing `bar_counter` model), a back-bar with shelves and bottles, an upright piano, the staircase, four round card tables with chairs, the poker table at the centre, lamps, a stove. One door at the back (the back way out to the alley).
- Outside: the porch and the street in front, with the existing hitching posts and horses.
- Dusk: low red-orange sun near the horizon, darker blue sky, lit lanterns along the street, oil lamps inside. Muzzle flashes light the room. This uses the 0.6.3 high-end bloom; the lighter setting gets the same lighting without bloom.
- Ambience: the street's wind and horses, quieter, plus indoor room tone and a creaking floor inside. The saloon piano (BACKLOG P2) plays until the first shot if a licensed recording is available by then; if not, the room is quiet and the piano is left for later.
- Assets: the interior pieces (back-bar, piano, staircase, card table with chairs, interior wall and floor sections, swinging doors) are generated in Meshy in the style of the existing Dead Man's Hand set and saved to Game Assets/Meshy/Dead Mans Hand, after a search of the library confirms there's nothing usable (none was found on Dec 12). Each piece is checked in close-up for breaks and loose parts before use.

### 4. How The Job Plays

**Cast.**
- The posse: the same four (Cole, Mae, Kid, Elias), with the same guns and roles.
- The boss: **Silas Thorne**, a cattle baron (the `gang_boss` model: bowler hat, frock coat). Revolver, 10 health, aim 70. He stays behind his men and only shoots when he has a clear shot. When he drops to half health he runs for the back door to escape; if he gets out, the job is lost. *(Claude's call)* Thorne never surrenders: he fights or runs. He counts as the leader for the 0.5.0 surrender rules (as the sheriff does in the bank job), so once he's down his hired guns may throw down their guns under the normal rules; any who don't fight on until the posse reaches the horses.
- His hired guns: four inside at the start (two at the bar, one on the stairs, one by the piano) and three who come in from the street ends when the first outlaw steps outside, or at the start of round 4, whichever comes first. They reuse the deputy and Pinkerton bodies with new names and a darker tint, so no new characters are needed for this version.

**Objectives (on the job card).**
1. Win The Quickdraw
2. Bring Down Thorne
3. Get To The Horses

Job Done: Thorne is down (killed) and at least one outlaw reaches the horses at the hitching rail outside. Gang Wiped Out: all four outlaws are down, or Thorne escapes through the back door.

**The opening quickdraw.** The job opens on a short camera shot at the poker table: three of the posse seated with Thorne and one hired gun, Elias at the bar. A card is turned (Dead Man's Hand: aces and eights), and the game drops straight into Dead Eye with a full meter. *(Claude's call)* As the card turns, Thorne kicks the poker table over and drops behind it, so he can't be marked in the quickdraw; only his hired guns can. Otherwise point-blank Dead Eye shots would kill him before the first turn and the job would be a walk to the horses. The posse marks up to three hired guns (today's Dead Eye limit), the shots play out before anyone else acts, then normal turns begin with the outlaws. "Win The Quickdraw" is a story beat: it ticks once the shots have played out, whatever they hit. It can't be lost.

**Kicking tables over.** A new action, **Flip Table**, shows when an outlaw stands next to a card table. It costs one action: the table tips over with a wooden crash and becomes full cover on the side away from the outlaw. A standing table is half cover. A flipped table chips like half cover under the 0.5.0 rules (shots take chunks out of it, dynamite clears it). Hired guns can flip tables too.

**Indoors.** Distances are short, so shotguns come into their own (their long-range penalty rarely applies). *(Claude's call)* No new gun rules: rifles keep the same close-range bonus as every gun, so the bank job's balance is untouched. Dynamite works indoors (a big blast in a closed room) but is limited to the two sticks the posse already carries. The rest of the combat (hit chance, Fan Hammer, Both Barrels, Quickdraw overwatch, ricochets off iron fittings, wounds) works as it does in the bank job.

**The camera indoors.** The shot camera and kill camera only use angles with a clear view inside the room (the existing usable-spot test, with the interior walls counted). Overhead is the default view inside; key shots still get the action camera.

### 5. Version And Release

- 0.7.0, with the game's in-game Changes list, `CHANGELOG.md` and `BACKLOG.md` updated, shipped live with the release checklist (`ship-update`).
- QA before Jacob sees it: a bot run of each job to the end on the high-end iPad profile with no errors; both jobs at the three phone and tablet sizes; frame time and texture memory compared with 0.6.x; the bank job's bot run unchanged.

## Left To The Builder

- Exact room size, tile layout, where the furniture goes and the spawn points, as long as the room holds the cast with space to move and there are at least two routes from the room to the street (the front doors and one window you can climb through, or a side door).
- How the cut-away front wall and the fading near wall are done.
- The hired guns' names and tints, and Thorne's lines in the banners.
- The exact dusk light values, as long as both lighting settings read well.
- The flip animation (a short rotation is fine; no physics needed).
- How the job data is laid out in code.
