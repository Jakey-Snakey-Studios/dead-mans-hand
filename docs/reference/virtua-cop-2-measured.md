# Virtua Cop 2: Measured Reference

Measured on 20 Dec 2026, frame by frame, from a 60 fps arcade longplay (two short clips, studied locally and not kept in the repo). Use these numbers for mechanics and feel. Our own art, names and world stay original.

## Lock-On Sight
- A double ring with tick marks. It appears very large, then zooms onto the enemy in 0.1–0.2 s.
- It stays sized to the enemy, growing as he gets closer.
- Colour countdown: cyan → green → yellow-green → yellow → orange → red. The enemy fires on the red frame. Total 1.2–1.7 s.
- Spikes on the diagonals close in as the time runs down.
- After a kill, the ring turns cyan and stays on the body for about 0.3 s.

## Hits
- One shot kills a normal enemy.
- On every hit:
  - a small cyan spark 33 ms after the shot;
  - the whole body flat white for 2 frames, starting about 100 ms after the shot;
  - a pale-cyan starburst of about 8 spikes for 80–130 ms;
  - a pose jolt.
- Multi-hit: extra hits on a dying enemy, 0.13–0.15 s apart, each replay the white flash, starburst and jolt, with a 1-frame ring colour change. The body staggers in place: no lift, no slide. Men on moving vehicles are launched instead; men on foot slump.
- Justice Shot: a spark and starburst at the hand, the gun spins up out of frame, the man keeps standing, and the text blinks "JUSTICE SHOT" for about 1.5 s.

## Enemies
- They step out from cover or vehicles, or run in. On foot they aim square to the camera, with two hands together at face height.
- 1–2 active sights at once in action; 2–3 men visible at a stop.
- On-screen height: far 14%, mid 20–25%, close 30–35% of screen height.
- Time from appearing to firing: 1.2–1.7 s.

## Being Hit
- A muzzle fireball, a cracked-glass decal at the impact point for 0.1–0.4 s, and a red tint for 0.3–0.5 s (flickering).
- One life lost. No camera shake, no pause.

## Camera And Pacing
- Camera turns between stops take about 0.5 s, plus a short glide. About 1.5 s from a kill to the next threat. Stops hold 2.5–8 s.
- A new sight every 2–4 s, in bursts of 2–3, then 3–5 s quiet, then a set piece.
- Stage end: a slow final fall (about 1.6 s), then a results card over a greyscale freeze for about 5 s, then a straight cut to the next scene.

## Feedback And HUD
- The score popup is a small white number in the corner, about 0.6 s; there are no popups at the enemy.
- HUD: a 6-round cylinder, 5 life marks, and a flashing RELOAD.

## Look
- Flat Gouraud lighting with no fog and no shadows. Mid-bright (average luma about 95/255), grey environments with saturated accents (blue sky, red and green).
- Solid-colour enemy clothing, readable against the walls.
- 60 unique frames per second.
