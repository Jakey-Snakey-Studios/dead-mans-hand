# The Saloon Standoff Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a second job, The Saloon Standoff (a cutaway saloon interior at dusk that spills into the street), behind a Jobs board, without changing the Dry Creek Bank Job.

**Architecture:** Job-specific data and pure rules move out of `game.js` into a new ES module `jobs.js` (props, cast, objectives, light, camera, and pure functions for outcomes, reinforcement triggers, flip-table cover and records). `game.js` reads the chosen job and keeps all rendering, animation, sound and turn flow. Pure rules are unit-tested with `node --test`; everything else is checked in the built-in browser through the existing `window.__dmh` test API.

**Tech Stack:** three.js (bundled in `lib/`), plain ES modules, no build step; Node 26 `node:test` for unit tests; the built-in browser pane for play tests; Meshy (meshy-3d-generation skill) for the new interior models.

**Spec:** `docs/superpowers/specs/2026-12-12-saloon-standoff-design.md`

## Global Constraints

- Version 0.7.0 for the release; in-game `CHANGES`, `CHANGELOG.md`, `BACKLOG.md` updated (studio manual: Versioning).
- Title Case for every title, heading, button and tab.
- Recorded or licensed sound only, never synthesized beeps.
- Offline: nothing loaded from a CDN; fonts Rye and Zilla only.
- Test at iPhone landscape 844x390, portrait 393x852, iPad 1180x820, and the high-end iPad profile 1366x1024 (touch, Safari identity); 60 fps on the high-end profile.
- Interior textures 1024 px; the lighter setting (fewer than 6 cores) must still work.
- Real modelled assets only; no furniture drawn in code.
- The bank job plays exactly as today (same layout, cast, objectives, balance, look).
- Before every edit and push: `git pull --rebase`. Commit by path; keep commits small and named for what changed.
- `game.js` must keep passing `node --check game.js`.

## Review Focus

1. **The Showcase demo (`#showcase`)** must still skip the Jobs board and auto-play the bank job. → Task 3 test.
2. **Storage blocked** (Safari private mode throws on `localStorage`): the Jobs board still opens and shows "Not Tried". → Task 3 test.
3. **Thorne killed while running, or by dynamite or a ricochet**, counts as down; the job is won once an outlaw reaches the horses, and lost only if he is alive on the back-door tile. → Task 6 test.
4. **Play Again after the saloon** returns to the Jobs board, not straight into the bank job. → Task 3 browser check.
5. **Flip Table on a table already flipped, or with the far side blocked**: the action isn't offered for a flipped table; a blocked far side still flips (cover is about the table, not the tile behind it). → Task 7 test.

---

### Task 1: Ship 0.6.3 (The Uncommitted Work)

The uncommitted `game.js` and `index.html` changes in the repo are 0.6.3 (bloom on for high-end devices with the overlay drawn after tone mapping, Recenter button, gamepad prompts). The dusk look in Task 5 depends on that bloom.

**Files:**
- Modify: `CHANGELOG.md` (add 0.6.3), `BACKLOG.md` (tick the P1 bloom item and the two P3 items, version line 0.6.3)
- Commit: `game.js`, `index.html` as they are

- [ ] **Step 1:** `node --check game.js` → no output.
- [ ] **Step 2:** Add `.claude/launch.json` with a static server (`py -m http.server 8481` in the repo root) and open it with `preview_start`.
- [ ] **Step 3:** In the browser at 1366x1024 with `?bloom`: start the job, open a move preview, take a screenshot. Expected: the move grid is crisp gold-white (not greyed) and the sun and lanterns glow. Repeat with `?nobloom` and check the grid matches.
- [ ] **Step 4:** Recenter: pan and turn the camera away, press C. Expected: the camera glides back to the selected outlaw. Console: no errors.
- [ ] **Step 5:** Run `__dmh.auto(true)` to the end screen at 1366x1024 and at 844x390. Expected: "Job Done" or "Run Out Of Town", no console errors.
- [ ] **Step 6:** Write the 0.6.3 changelog entry and backlog ticks, then commit `game.js index.html CHANGELOG.md BACKLOG.md` as "0.6.3: bloom on for high-end devices (grid drawn after tone mapping); Recenter button; gamepad prompts".
- [ ] **Step 7:** Ship with the `jss-studio:ship-update` skill (pull --rebase, push, check the live page shows Version 0.6.3).

---

### Task 2: Jobs Are Data (Bank Job Moves Into `jobs.js`)

**Files:**
- Create: `jobs.js`, `tests/jobs.test.mjs`, `tests/fixtures/bank-baseline.json`
- Modify: `game.js` (the Level layout section lines ~303-390, `objectiveAction`, `checkEnd`, `finish`, `reinforcements`, `start`, the intro banner text), `index.html` (`#job` card is filled from data)

**Interfaces:**
- Produces (in `jobs.js`, all exported):
  - `JOBS: { bank: Job, saloon?: Job }` where `Job = { id, title, sub, pitch, objectives: string[], props: [file, opts][], cast: UnitDef[], reinf: UnitDef[], reinfBanner: [string, string], light: Light, camera: { focus: [x, z], limits: {...} }, intro: [string, string], endText: { won: [title, sub], lost: [title, sub] } }`. `UnitDef` is today's ROSTER entry shape (`id, file, side, name, role?, h, x, z, gun, hp, aim, move?`) plus optional `tint`, `boss`.
  - `Light = { sunDir: [x, y, z], sunColor, sunIntensity, skyColor, groundColor, fogColor, fogDensity, lampBoost, ambience: { wind, horses, room } }` with the bank values copied from `game.js` as they are today.
  - `jobOutcome(job, s) -> 'won' | 'lost' | null` where `s = { outlawsAlive, lawAlive, vault, bossAlive, bossEscaped, atHorses }` (bank uses the first three).
  - `getJob(id) -> Job` (unknown id → bank).
- `game.js`: `let JOB = getJob(new URLSearchParams(location.search).get('job'))` replaced in Task 3 by the board's choice; `start(jobId = 'bank')`.

- [ ] **Step 1: Write failing tests** in `tests/jobs.test.mjs`:

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JOBS, getJob, jobOutcome } from '../jobs.js';
import base from './fixtures/bank-baseline.json' with { type: 'json' };

test('bank job data is unchanged', () => {
  assert.deepEqual(JOBS.bank.props, base.props);
  assert.deepEqual(JOBS.bank.cast, base.roster);
  assert.deepEqual(JOBS.bank.reinf, base.reinf);
  assert.deepEqual(JOBS.bank.objectives, ['Ride Into Town', 'Blow The Vault', 'Grab The Money', 'Hold The Street']);
});
test('bank outcome matches checkEnd', () => {
  const j = JOBS.bank;
  assert.equal(jobOutcome(j, { outlawsAlive: 0, lawAlive: 3, vault: 1 }), 'lost');
  assert.equal(jobOutcome(j, { outlawsAlive: 2, lawAlive: 0, vault: 3 }), 'won');
  assert.equal(jobOutcome(j, { outlawsAlive: 2, lawAlive: 0, vault: 2 }), null);
  assert.equal(jobOutcome(j, { outlawsAlive: 2, lawAlive: 1, vault: 3 }), null);
});
test('unknown job id falls back to the bank', () => assert.equal(getJob('nope').id, 'bank'));
```

- [ ] **Step 2:** Make the fixture: in the browser, `JSON.stringify({props: PROPS, roster: ROSTER, reinf: REINF})` from the current `game.js` (temporarily exposed on `__dmh`, or copied by a one-off node script that evaluates the literal arrays) → `tests/fixtures/bank-baseline.json`. `Math.PI` expressions are stored as their numbers.
- [ ] **Step 3:** `node --test tests/` → FAIL (`jobs.js` not found).
- [ ] **Step 4:** Create `jobs.js` with `JOBS.bank` (props, cast, reinf copied out of `game.js`), `getJob`, `jobOutcome`. In `game.js`, import them and replace `PROPS`, `ROSTER`, `REINF`, the job card text, the intro and reinforcement banners, the end texts and `checkEnd`'s rule with reads from `JOB`. The sun, sky, fog and lamp values are read from `JOB.light`.
- [ ] **Step 5:** `node --test tests/` → PASS. `node --check game.js` → no output.
- [ ] **Step 6 (browser):** Screenshot the bank job's first turn at 1366x1024 before and after the change from the same camera (`__dmh.setCam`). Expected: no visible difference. `__dmh.auto(true)` to the end screen; no console errors.
- [ ] **Step 7:** Commit `jobs.js tests/ game.js index.html` as "Jobs are data: the bank job moves into jobs.js".

---

### Task 3: The Jobs Board And Best Results

**Files:**
- Modify: `jobs.js`, `index.html` (new `#jobs` screen, styles in the existing poster style), `game.js` (`#ride` opens the board; `#again` returns to the board; `finish` records the result), `tests/jobs.test.mjs`

**Interfaces:**
- Produces in `jobs.js`:
  - `mergeRecord(old: Rec | null, res: { won: boolean, rounds: number, alive: number }) -> Rec` where `Rec = { won: boolean, rounds: number, alive: number }`. A win beats a loss; among wins fewer rounds is better, then more alive; a loss never replaces a win.
  - `recordLine(rec: Rec | null) -> string`: `null` → `'Not Tried'`; win → `` `Job Done In ${rounds} Rounds, ${alive === 4 ? 'All Four Alive' : alive + ' Alive'}` ``; loss → `'Gang Wiped Out'`.
  - `loadRecords(storage) -> { [jobId]: Rec }` and `saveRecord(storage, jobId, rec)`; both catch storage errors (return `{}` / do nothing). Key `dmh_records`.
- `game.js`: `showJobs()`, `start(jobId)`; Play Again sets `location.search = '?board'` and on load `?board` opens the board directly.

- [ ] **Step 1: Failing tests:**

```js
import { mergeRecord, recordLine, loadRecords, saveRecord } from '../jobs.js';
test('records', () => {
  const w6 = mergeRecord(null, { won: true, rounds: 6, alive: 4 });
  assert.deepEqual(mergeRecord(w6, { won: false, rounds: 3, alive: 0 }), w6);
  assert.deepEqual(mergeRecord(w6, { won: true, rounds: 5, alive: 2 }), { won: true, rounds: 5, alive: 2 });
  assert.equal(recordLine(null), 'Not Tried');
  assert.equal(recordLine(w6), 'Job Done In 6 Rounds, All Four Alive');
  assert.equal(recordLine({ won: true, rounds: 7, alive: 3 }), 'Job Done In 7 Rounds, 3 Alive');
  assert.equal(recordLine({ won: false, rounds: 4, alive: 0 }), 'Gang Wiped Out');
});
test('storage blocked', () => {
  const bad = { getItem() { throw new Error('denied'); }, setItem() { throw new Error('denied'); } };
  assert.deepEqual(loadRecords(bad), {});
  assert.doesNotThrow(() => saveRecord(bad, 'bank', { won: true, rounds: 6, alive: 4 }));
});
```

- [ ] **Step 2:** `node --test tests/` → FAIL (exports missing).
- [ ] **Step 3:** Implement the four functions. Build `#jobs` in `index.html`: heading "Jobs", one Wanted poster per entry in `JOBS` (title, `pitch`, `recordLine`), a "Back" button. Bank pitch: "Blow the vault, hold the street." Saloon pitch: "A card game goes bad. Bring down Thorne." The saloon poster is hidden until Task 6 sets `JOBS.saloon`.
- [ ] **Step 4:** `node --test tests/` → PASS.
- [ ] **Step 5 (browser):** Ride In → board; tap Dry Creek Bank Job → the job starts as before. Finish a bot run → Play Again → board shows the new best line. Load `#showcase` → no board, the demo auto-plays the bank job (Review Focus 1). At 844x390 and 393x852 the two posters fit without scrolling and buttons are at least 44 px.
- [ ] **Step 6:** Commit as "Jobs board with best results".

---

### Task 4: Saloon Interior Models (Meshy)

**Files:**
- Create in `Game Assets/Meshy/Dead Mans Hand/` and `assets/models/`: `back_bar.glb`, `piano.glb`, `staircase.glb`, `card_table.glb`, `card_table_flipped.glb`, `saloon_wall.glb`, `saloon_wall_window.glb`, `saloon_floor.glb`, `swing_doors.glb`, `stove.glb`, `oil_lamp.glb` (plus each `_preview.png` in Game Assets)
- Modify: `tools/meshy/assets.py` (one `pr(G, ...)` line per piece, so the set can be regenerated), `CREDITS.md`

- [ ] **Step 1:** Search `Downloads/Game Assets` once more for saloon furniture (piano, staircase, chair, table). Use anything that fits the Meshy set's look; generate only the rest.
- [ ] **Step 2:** With the `meshy-3d-agent:meshy-3d-generation` skill, generate each piece using the existing prop prompt tail (`P` in `tools/meshy/assets.py`) and "1890s old west saloon interior" in each prompt; poly budgets: walls and floor 1500, doors 2000, table 4000 (the flipped table is the same table on its side: a second generation from the same image or a re-pose in Blender), stove and lamp 2500, back-bar and staircase 6000, piano 5000.
- [ ] **Step 3:** Textures to 1024 px webp-in-glb, like the 0.6.2 characters. Check each piece in a close-up render (built-in browser or Blender `look`): no breaks, no loose parts, pivot at the base centre, real-world scale (table 0.8 m high, door 2.2 m, wall 4 m).
- [ ] **Step 4:** Add the `assets.py` lines and credits; commit the models and tool changes as "Saloon interior models".

---

### Task 5: The Saloon Room At Dusk

**Files:**
- Modify: `jobs.js` (`JOBS.saloon` place: props, room, light, camera; cast and objectives stay placeholders until Task 6), `game.js` (room building, wall cutaway and fade, roof hiding, ambience mix), `index.html` (none expected)

**Interfaces:**
- Produces in `jobs.js`: `JOBS.saloon.room = { x0, z0, x1, z1, walls: [{ from: [x, z], to: [x, z], kind: 'wall' | 'window' | 'front' | 'back' }], doors: [{ at: [x, z], kind: 'front' | 'back' | 'window' }], tables: [{ id, x, z }] }`; `JOBS.saloon.horses: [[i, j], ...]` (tiles that count as "at the horses"); `JOBS.saloon.backDoor: [i, j]`.
- `game.js`: `buildRoom(room)`; `updateWallFade(camera)` called each frame when `JOB.room` is set (front wall cut to 1.1 m while the camera is on the street side; whichever wall is nearest the camera fades to 15% when looking from inside or behind). The saloon shell's roof and upper floor are hidden in this job.

- [ ] **Step 1:** Lay out the room: about 12 x 9 m on the grid at the saloon's spot (shell at x -15.5, z -12.5), front facing the street. Furniture per the spec: bar along one side, back-bar, piano, staircase, four card tables plus the poker table at the centre, stove, lamps, back door to the alley. At least two routes from room to street: the front doors and one climbable window or side door. Walls block tiles; the bar is full cover, standing tables half cover.
- [ ] **Step 2:** Dusk `light`: low red-orange sun near the horizon, darker blue sky, denser warm fog, lit street lanterns, oil lamps inside (point lights only on the high setting; emissive glow sprites on both). Ambience: wind and horses quieter, room tone and floor creaks while the camera is inside (from the Sonniss library via `tools/audio/cut_sfx.sh`). No piano music unless a licensed recording is in Game Assets.
- [ ] **Step 3 (browser, `?job=saloon`, temporarily allowed for testing):** Expected: the room reads from the default camera; turning the camera to look from the back fades the near wall; the move grid shows inside and out; walls block movement; there are two routes out (check with move previews). Screenshots at all four sizes, `?bloom` and `?nobloom`.
- [ ] **Step 4:** Frame time on the high-end profile with `__dmh.prof(600)`: p95 within 10% of the bank job's; draw calls and texture count recorded for the changelog.
- [ ] **Step 5:** Commit as "Saloon room at dusk".

---

### Task 6: Cast, Objectives And The Boss

**Files:**
- Modify: `jobs.js` (`JOBS.saloon` cast, reinf, objectives, texts; pure rules), `game.js` (boss behaviour in `enemyTurn`, reinforcement trigger, surrender leader, horses and back-door checks), `tests/jobs.test.mjs`

**Interfaces:**
- Produces in `jobs.js`:
  - `JOBS.saloon.objectives = ['Win The Quickdraw', 'Bring Down Thorne', 'Get To The Horses']`.
  - Cast: the four outlaws (same defs as the bank, new positions: three at the poker table, Elias at the bar); Silas Thorne `{ id: 'thorne', file: 'gang_boss', side: 'l', name: 'Silas Thorne', boss: true, gun: 'revolver', hp: 10, aim: 70, h: 1.8 }`; four hired guns inside (two at the bar, one on the stairs, one by the piano) and three as `reinf`, using the `deputy` and `pinkerton` files with a darker `tint` and new names (builder's choice).
  - `leaderId(job) -> string` (`'sheriff'` for the bank, `'thorne'` for the saloon); `checkSurrender` uses it and never lets the leader surrender.
  - `reinfDue(job, s) -> boolean` with `s = { round, outlawOutside, vault }`: bank → `vault >= 2` (the vault has blown, as today); saloon → `outlawOutside || round >= 4`.
  - `jobOutcome` for the saloon: `'lost'` if `outlawsAlive === 0` or `bossEscaped`; `'won'` if `!bossAlive && atHorses`; else `null`.
- `game.js`: Thorne's turn: if `hp <= max / 2` he moves toward `JOB.backDoor` at full move each turn (no shooting); otherwise he keeps a hired gun between himself and the nearest outlaw and fires only at 50%+ hit chance. Reaching the back-door tile sets `bossEscaped`.

- [ ] **Step 1: Failing tests:**

```js
import { reinfDue, leaderId } from '../jobs.js';
test('saloon outcome', () => {
  const s = JOBS.saloon, base = { outlawsAlive: 3, bossAlive: true, bossEscaped: false, atHorses: false };
  assert.equal(jobOutcome(s, base), null);
  assert.equal(jobOutcome(s, { ...base, bossEscaped: true }), 'lost');
  assert.equal(jobOutcome(s, { ...base, outlawsAlive: 0 }), 'lost');
  assert.equal(jobOutcome(s, { ...base, atHorses: true }), null);
  assert.equal(jobOutcome(s, { ...base, bossAlive: false }), null);
  assert.equal(jobOutcome(s, { ...base, bossAlive: false, atHorses: true }), 'won');
});
test('saloon reinforcements', () => {
  assert.equal(reinfDue(JOBS.saloon, { round: 2, outlawOutside: false }), false);
  assert.equal(reinfDue(JOBS.saloon, { round: 2, outlawOutside: true }), true);
  assert.equal(reinfDue(JOBS.saloon, { round: 4, outlawOutside: false }), true);
  assert.equal(reinfDue(JOBS.bank, { round: 5, vault: 1 }), false);
  assert.equal(reinfDue(JOBS.bank, { round: 2, vault: 2 }), true);
});
test('leaders', () => { assert.equal(leaderId(JOBS.bank), 'sheriff'); assert.equal(leaderId(JOBS.saloon), 'thorne'); });
```

- [ ] **Step 2:** `node --test tests/` → FAIL.
- [ ] **Step 3:** Implement the data and rules in `jobs.js`, then the `game.js` behaviour above. Banners: reinforcements "Thorne's Men Ride In" / "Get to the horses"; end texts won "Job Done" / "Thorne won't be dealing again.", lost "Run Out Of Town" / "Thorne walks away with the pot." (builder may reword Thorne's lines).
- [ ] **Step 4:** `node --test tests/` → PASS.
- [ ] **Step 5 (browser, Review Focus 3):** With `__dmh`: kill Thorne with dynamite (`throwAt`) while he runs, then `move` an outlaw to a horse tile → "Job Done". Separately, let Thorne reach the back door → "Run Out Of Town" exactly once (no double end screen). Show the saloon poster on the board.
- [ ] **Step 6:** Commit as "Saloon cast, objectives and Thorne".

---

### Task 7: Flip Table

**Files:**
- Modify: `jobs.js` (pure cover rule), `game.js` (action button, AI use, animation, sound, cover update, chipping), `index.html` (action button icon in the existing style), `tests/jobs.test.mjs`

**Interfaces:**
- Produces in `jobs.js`: `flipFacing(table: { x, z }, from: { x, z }) -> 'n' | 's' | 'e' | 'w'`: the side of the table away from the flipper (the cover faces that way; the dominant axis of `table - from` wins, ties go to the z axis).
- `game.js`: `objectiveAction(u)` also returns `{ label: 'Flip Table', id: 'flip' }` when `u` is next to an unflipped table; `flipTable(u, table): Promise<void>` costs one action, swaps the model to `card_table_flipped` rotated to face `flipFacing`, sets its cover to full, plays a recorded wooden crash, and registers it with the 0.5.0 chip rules (it then chips like half cover; dynamite clears it). `table.flipped = true`. Hired guns flip a table when they're next to one, have no cover where they stand and have an action left.

- [ ] **Step 1: Failing test:**

```js
import { flipFacing } from '../jobs.js';
test('flip faces away from the flipper', () => {
  assert.equal(flipFacing({ x: 0, z: 0 }, { x: 0, z: 1 }), 'n');
  assert.equal(flipFacing({ x: 0, z: 0 }, { x: -1, z: 0 }), 'e');
  assert.equal(flipFacing({ x: 0, z: 0 }, { x: 1, z: 1 }), 'n');
});
```

- [ ] **Step 2:** `node --test tests/` → FAIL. Implement `flipFacing` → PASS.
- [ ] **Step 3:** Implement `flipTable` and the AI rule.
- [ ] **Step 4 (browser, Review Focus 5):** Move an outlaw next to a table → "Flip Table" shows; flip → the table is on its side facing away, the move preview there says Full Cover; the action is not offered again for that table; flipping with an outlaw or wall on the far tile still works; three misses at a man behind it chip it away; dynamite clears it.
- [ ] **Step 5:** Commit as "Flip Table".

---

### Task 8: The Opening Quickdraw

**Files:**
- Modify: `game.js` (`start` for the saloon; `toggleDeadEye`/`deadEyeFire` honour an `unmarkable` flag and a `free` meter), `jobs.js` (`JOBS.saloon.quickdraw = { maxMarks: 3 }`)

**Interfaces:**
- Consumes: `deadEye` (`marks`, `meter`, `by`), `toggleDeadEye()`, `deadEyeFire()`.
- Produces: `unit.unmarkable: boolean` (Thorne during the quickdraw), `quickdraw(): Promise<void>`.

- [ ] **Step 1:** `quickdraw()`: a 3-4 s camera shot at the poker table (tap to skip as with other cinematics); a card turned face up showing aces and eights (UI overlay in the shot-card paper style, Rye lettering); Thorne plays `flipTable` from Task 7 on the poker table and crouches behind it with `unmarkable = true`; `deadEye.meter = 100` and Dead Eye opens with a "Mark Up To 3" prompt; tapping Thorne shows "Behind The Table" and doesn't mark. After the shots, `unmarkable = false`, tick "Win The Quickdraw", then `banner('Outlaw Turn', 'Round 1 · Bring down Thorne')`.
- [ ] **Step 2 (browser):** `__dmh.tapEnemy('thorne')` during the quickdraw → `deadEye.marks.length` stays 0; tapping three hired guns then a fourth → 3 marks; the shots play out with no lawman acting first; the objective ticks whatever was hit; `deadEye.meter` after the quickdraw is the normal post-fire value. In the bank job Dead Eye behaves as before.
- [ ] **Step 3:** Commit as "Saloon quickdraw opening".

---

### Task 9: The Camera Indoors

**Files:**
- Modify: `game.js` (the usable camera spot test near "A camera spot is usable if…", the default camera for `JOB.camera`)

- [ ] **Step 1:** Count the room's walls (not the faded or cut ones) as blockers in the usable-spot test, and reject spots inside the room's walls or behind the back wall. Inside the room the default view is overhead; key shots still get the action camera.
- [ ] **Step 2 (browser):** Run `__dmh.auto(true)` through the saloon three times with `__dmh.dbg()` sampled during shot cameras; screenshot every shot camera. Expected: no shot from inside a wall, both men visible in every shot. Free camera, Recenter and pinch still work inside.
- [ ] **Step 3:** Commit as "Indoor camera".

---

### Task 10: QA And Release 0.7.0

**Files:**
- Modify: `game.js` (`VERSION = '0.7.0'`, `CHANGES` entry), `index.html` (`game.js?v=0.7.0`), `CHANGELOG.md`, `BACKLOG.md`

- [ ] **Step 1:** `node --test tests/` → all pass; `node --check game.js` → no output.
- [ ] **Step 2:** Bot run of each job to the end screen at 1366x1024, 1180x820, 844x390 and 393x852, `?bloom` and `?nobloom`: no console errors; the end screen and the board's best line are right.
- [ ] **Step 3:** Budget: `__dmh.prof(600)` p95, draw calls, triangles and texture count for both jobs; the bank job's numbers within noise of 0.6.3's.
- [ ] **Step 4:** The bank job compared with 0.6.3 by screenshots from the same `setCam` views: no difference.
- [ ] **Step 5:** Write the 0.7.0 `CHANGES` entry, changelog (with the budget numbers and anything not done) and backlog (Saloon Standoff done; follow-ups: new hired-gun models, saloon piano music, campaign layer).
- [ ] **Step 6:** Ship with `jss-studio:ship-update`; send Jacob the live link and what changed.
