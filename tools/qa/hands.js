// Dead Man's Hand: close-up contact sheet of every man's gun hand, for looking at how the gun sits and whether it moves
// in the hand. One row per man and pose, `samples` frames across the clip, camera off his right (gun) side, upper body in frame.
// Also measures how far the gun moves inside the hand across the clip (it should not: the gun is part of the fist).
// Run in the game page after the job has started (manual mode):  await (await import('/tools/qa/hands.js')).sheet()
export async function sheet({ clips = ['idle', 'aim'], samples = 4, w = 220, ids = null, at = [8, 8], focus = null } = {}) {
  const D = window.__dmh, V = D.camera.position.constructor, src = document.querySelector('canvas');
  const tick = async n => { for (let k = 0; k < n; k++) { D.tick(1 / 60); if (k % 4 === 0) await new Promise(r => setTimeout(r, 0)); } };
  const men = D.units.filter(u => u.alive && (!ids || ids.includes(u.id)));
  const h = Math.round(w * 0.75), c = document.createElement('canvas'); c.width = samples * w; c.height = men.length * clips.length * h;
  const x = c.getContext('2d'); x.font = 'bold 13px sans-serif';
  let row = 0; const drift = [];
  for (const u of men) {
    const hand = u.bones.RightHand, pv = u.muzzle.userData.holder.children[0], T = D.tiles, home = [u.i, u.j, u.g.position.clone()];
    u.g.position.set(T.tx(at[0]), 0, T.tz(at[1])); u.g.updateMatrixWorld(true);   // out in the open, clear of cover
    for (const key of clips) {
      const name = u.C[key]; if (!name || !u.acts[name]) { row++; continue; }
      const aim = /aim|fire/.test(key);
      u.g.rotation.y = 0; u.faceTo = 0; u.aimGoal = aim ? 1 : 0;
      if (aim) u.aimAt.set(u.g.position.x, u.h * 0.7, u.g.position.z + 6);
      for (const a of Object.values(u.acts)) a.stop();
      const act = u.acts[name]; act.reset(); act.setEffectiveWeight(1); act.setLoop(2201, Infinity); act.play(); u.cur = act;
      await tick(45);
      const dur = act.getClip().duration; let first = null, most = 0;
      for (let s = 0; s < samples; s++) {
        act.time = dur * (s + 0.5) / samples; await tick(2); u.g.updateMatrixWorld(true);
        // the gun's grip in the hand's own frame: if this changes, the gun is sliding in his hand
        const local = hand.worldToLocal(pv.getWorldPosition(new V())), dir = hand.worldToLocal(u.muzzle.getWorldPosition(new V())).sub(local).normalize();
        if (!first) first = { local, dir }; else most = Math.max(most, Math.acos(Math.max(-1, Math.min(1, dir.dot(first.dir)))) * 180 / Math.PI);
        const hp = hand.getWorldPosition(new V());
        const ch = u.g.position; D.camera.position.set(ch.x - 1.7, u.h * 0.95, ch.z + 1.5); D.camera.lookAt(ch.x - 0.15, u.h * 0.68, ch.z + 0.35);   // from his right (gun) side, a little in front
        if (focus === 'left') { const lp = u.bones.LeftHand.getWorldPosition(new V()); D.camera.position.set(lp.x + 0.45, lp.y + 0.12, lp.z + 0.3); D.camera.lookAt(lp.x, lp.y, lp.z + 0.06); }   // close on the support hand, from his left
        if (focus === 'front') { const lp = u.bones.LeftHand.getWorldPosition(new V()); D.camera.position.set(lp.x - 0.05, lp.y + 0.1, lp.z + 0.6); D.camera.lookAt(lp.x - 0.05, lp.y + 0.02, lp.z); }   // looking back down the barrel at the support hand
        if (focus === 'under') { const lp = u.bones.LeftHand.getWorldPosition(new V()); D.camera.position.set(lp.x - 0.15, lp.y - 0.35, lp.z + 0.35); D.camera.lookAt(lp.x, lp.y, lp.z + 0.06); }   // from below and in front
        // only the man (and the lights and ground) in the picture: no props or grid in front of him
        const hid = []; for (const o of D.scene.children) if (o !== u.g && !o.isLight && o.visible && !(o.userData && o.userData.ground) && (o.isMesh || o.isGroup || o.isSprite || o.isLine || o.isPoints)) { const b = o.isMesh && o.geometry && o.geometry.boundingSphere; if (o.isMesh && b && b.radius > 40) continue; o.visible = false; hid.push(o); }
        D.camera.fov = 40; D.camera.updateProjectionMatrix(); D.render();
        for (const o of hid) o.visible = true;
        const cx = s * w, cy = row * h; x.drawImage(src, (src.width - src.height * 4 / 3) / 2, 0, src.height * 4 / 3, src.height, cx, cy, w, h);
        x.fillStyle = 'rgba(0,0,0,.6)'; x.fillRect(cx, cy, w, 18); x.fillStyle = '#ffd34d'; x.fillText(`${u.id} ${key} ${s}`, cx + 4, cy + 13);
      }
      drift.push({ id: u.id, gun: u.gun, key, turnsInHandDeg: Math.round(most) });
      row++;
    }
    u.aimGoal = 0; u.g.position.copy(home[2]); u.g.updateMatrixWorld(true);
  }
  document.getElementById('__sheet')?.remove();
  const img = document.createElement('img'); img.id = '__sheet'; img.src = c.toDataURL('image/jpeg', 0.85);
  img.style.cssText = 'position:fixed;left:0;top:0;width:100vw;z-index:99999;background:#000';
  document.body.appendChild(img);
  return drift;
}
