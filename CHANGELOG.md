# Dead Man's Hand Changelog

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
