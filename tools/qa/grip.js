// Dead Man's Hand: gun handling audit. For every man and every pose that shows his gun, measures how the gun sits in
// his hands: the barrel against the trigger hand's fingers (a pistol grip lines the barrel up with the index finger),
// the left hand on a long gun's barrel, and in aiming poses how far the barrel points off the target.
// Run in the game page after the job has started (manual mode):  await (await import('/tools/qa/grip.js')).run()
export async function run({ ids = null, clips = ['idle', 'alert', 'walk', 'run', 'cover', 'sneak', 'aim', 'owc', 'fire', 'reload', 'creload'], samples = 4 } = {}) {
  const D = window.__dmh, V = D.camera.position.constructor, out = [];
  const tick = async n => { for (let k = 0; k < n; k++) { D.tick(1 / 60); if (k % 4 === 0) await new Promise(r => setTimeout(r, 0)); } };
  const deg = (a, b) => Math.round(Math.acos(Math.max(-1, Math.min(1, a.dot(b)))) * 180 / Math.PI);
  for (const u of D.units) {
    if (!u.alive || (ids && !ids.includes(u.id))) continue;
    const hand = u.bones.RightHand, lh = u.bones.LeftHand;
    let finger = null; hand.traverse(o => { if (!finger && o !== hand && /Index1|IndexFinger1|Middle1/i.test(o.name)) finger = o; });
    const holder = u.muzzle.userData.holder, pv = holder.children[0], long = u.gun !== 'revolver';
    // stand him alone facing +z, target 6 m ahead at chest height
    u.g.rotation.y = 0; u.faceTo = 0;
    const tgt = new V(u.g.position.x, u.h * 0.7, u.g.position.z + 6);
    for (const key of clips) {
      const name = u.C[key]; if (!name || !u.acts[name]) continue;
      const aimPose = /aim|owc|fire/.test(key);
      u.aimGoal = aimPose ? 1 : 0; if (aimPose) u.aimAt.copy(tgt);
      for (const a of Object.values(u.acts)) a.stop();
      const act = u.acts[name]; act.reset(); act.setEffectiveWeight(1); act.setLoop(2201, Infinity); act.play(); u.cur = act;
      await tick(45);
      const dur = act.getClip().duration, row = { id: u.id, gun: u.gun, file: u.file, key, clip: name, n: 0, fing: [], lhOff: [], lhAlong: [], aimOff: [], vis: [], hands: [], down: [] };
      for (let s = 0; s < samples; s++) {
        act.time = dur * (s + 0.5) / samples; await tick(2);
        u.g.updateMatrixWorld(true);
        const vis = holder.visible && holder.parent !== D.scene; row.vis.push(vis ? 1 : 0);
        row.hands.push(+lh.getWorldPosition(new V()).distanceTo(hand.getWorldPosition(new V())).toFixed(2));
        if (!vis) continue;
        const g0 = pv.getWorldPosition(new V()), m = u.muzzle.getWorldPosition(new V()), bar = m.clone().sub(g0).normalize(), len = m.distanceTo(g0);
        row.down.push(Math.round(Math.asin(Math.max(-1, Math.min(1, -bar.y))) * 180 / Math.PI));   // degrees the barrel points below level
        if (finger) { const fd = finger.getWorldPosition(new V()).sub(hand.getWorldPosition(new V())).normalize(); row.fing.push(deg(bar, fd)); }
        if (long) { const l = lh.getWorldPosition(new V()).sub(g0), t = l.dot(bar); row.lhAlong.push(+(t / len).toFixed(2)); row.lhOff.push(+l.clone().addScaledVector(bar, -t).length().toFixed(2)); }
        if (aimPose) row.aimOff.push(deg(bar, tgt.clone().sub(m).normalize()));
        row.n++;
      }
      out.push(row);
    }
    u.aimGoal = 0;
  }
  return out;
}
