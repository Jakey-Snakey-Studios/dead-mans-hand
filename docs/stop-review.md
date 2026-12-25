# Dead Man's Hand: Stop Review

24 December 2026. Every stop measured and photographed from the player's eye by `tools/qa/zones.js` (a bot run at 640x360 on the software renderer; nobody has judged it by hand yet).

**Correction, same night:** the "black sky" and the "hard edge" of the desert were faults in the audit script, not the game. It drew without moving the sky with the camera. Both are fine.

Target: the middle man on screen at least 35% of the picture's height, 3 to 9 m away, inside the middle 60% of the view.

| Stop | Men, middle height | Verdict | What is wrong, and the fix |
|---|---|---|---|
| Behind The Bar | 26% | Fix | Early men stop 9 to 12 m off. Bring them up to the tables |
| The Floor | 33% | Rebuild the view | Men stand at the right edge or in the dark; 65% of the time something hides them. Turn the camera toward the batwings and bring the marks to the middle |
| Out The Batwings | 25% | Fix | Far marks, and something hides men 77% of the time: find it |
| Main Street | 24% | Restage | Third view in a row of the same bank front, and the same bank door and crate stack again. Give it its own side of the street |
| The Bank (boss) | 48% | Keep | Check what hides men 75% of the time |
| The Lobby | 62% | Keep | Best stop in the game |
| The Back Office | 27% | Fix | Marks closer |
| The Vault | 29% | Fix | Blurry vault wall: painted steel added, not looked at yet. Marks closer to the round door |
| The Water Stop | 23% | Fix | Small men |
| The Express Car | 30% | Keep | Marks a metre closer |
| The Riders | 22% | Fix | Men on horseback read small; the sky and horizon are fine |
| The Engine | 15% | Rebuild | Men stop up to 17 m away in open desert. Fight on the tender and the running boards instead |
| The Duel | 51% | Keep | Nothing |

## Done In The Code (0.28.0, Not Published)

- Circling men: a man only counted as arrived within 5 cm of his mark, while personal space held him 0.7 m from anyone on it. The full 13-stop run after the fix found none circling. There was no measured run before the fix to compare with.
- Pickups: 11 down to 7, at most one gun and one tonic a stop, and a gun you are using is never replaced.
- The gun in your hand (`next/held.js`): Colt, Winchester, Coach Gun and dynamite, seen in stills only. The Colt is the old one-piece model. Wanted: "Colt Walker 1847 Revolver" by Eduardo Kuhn (Sketchfab, CC BY), which needs Blender open to import.

## Next, In Order

1. (Done: the sky and horizon were never broken.)
3. What hides the men at The Floor, Out The Batwings and The Bank: name the object.
4. Move the marks, rebuild The Floor's view and The Engine, restage Main Street.
5. Watch the held guns, storm, bank moonbeams and controller in motion; measure frame rate on the RTX.
6. Changelog, test page, then the plan for the next stages.
