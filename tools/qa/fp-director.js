// Dead Man's Hand (first-person overhaul): a scripted "director" for the style-frame clip, like staging a trailer shot.
// Open proto/?mute&manual (no bot), then: const D = (await import('/tools/qa/fp-director.js')).install(); D.step() per 1/60 s frame.
// Timeline: shoot the bottle on the bar, Justice Shot on the Pinkerton, duck under two closing rings (the bar takes the hit),
// pop up, head shot on the sheriff, chest on the deputy, kill cam and Area Clear.
export function install() {
  const M = window.__dm, E = M.enemies; let ax = innerWidth * 0.5, ay = innerHeight * 0.42, tx = ax, ty = ay; const done = new Set();
  const scr = (p) => { const s = p.clone().project(M.camera); return [(s.x * .5 + .5) * innerWidth, (-s.y * .5 + .5) * innerHeight]; };
  const zone = (i, z) => { const e = E[i]; if (z === 'gun') return e.gun.getWorldPosition(e.g.position.clone()).lerp(e.muzzle.getWorldPosition(e.g.position.clone()), 0.45); const b = e.bones[z === 'head' ? 'Head' : 'Spine02']; const p = b.getWorldPosition(e.g.position.clone()); if (z === 'head') p.y += 0.08; return p; };
  const bottle = () => { const b = M.breakables.find(b => b.alive && b.g.position.z > -1 && b.g.position.x < 0); return b && b.box.getCenter(b.g.position.clone()); };
  // [time, aim target fn, action]
  const T = [
    [0.15, () => bottle(), null], [0.75, () => bottle(), 'shoot'],
    [1.2, () => zone(1, 'gun'), null], [3.3, () => zone(1, 'gun'), 'shoot'],
    [3.6, () => zone(0, 'chest'), null],
    [4.6, () => zone(2, 'head'), null],
    [5.55, null, 'duck'], [6.45, null, 'up'],
    [6.5, () => zone(2, 'head'), null], [6.78, () => zone(2, 'head'), 'shoot'],
    [6.85, () => zone(0, 'chest'), null], [7.12, () => zone(0, 'chest'), 'shoot'],
  ];
  let cur = null;
  function step() {
    const t = M.game.areaT;
    for (let i = 0; i < T.length; i++) {
      const [at, fn, act] = T[i]; if (t < at || done.has(i)) continue; done.add(i);
      if (fn) cur = fn;
      if (act === 'duck') M.player.coverWant = true;
      if (act === 'up') M.player.coverWant = false;
      if (act === 'shoot' && cur) { const p = cur(); if (p) { [tx, ty] = scr(p); ax = tx; ay = ty; M.setAim(ax, ay); M.shoot(ax, ay); } }
    }
    if (cur) { const p = cur(); if (p) [tx, ty] = scr(p); }
    const k = 1 - Math.exp(-1 / 60 * 6.5); ax += (tx - ax) * k; ay += (ty - ay) * k; M.setAim(ax, ay);
    M.tick(1 / 60); M.render();
    return t;
  }
  return { step };
}
