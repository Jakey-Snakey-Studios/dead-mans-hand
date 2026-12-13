// Dead Man's Hand: contact sheet of named clips on one man, played at real speed, side and front views.
// One row per clip and view, `samples` frames across the clip (or across `secs` for looping clips).
// Run in the game page after the job has started (manual mode):
//   await (await import('/tools/qa/clips.js')).sheet('mae', ['R Rifle Hit Front', 'R Idle'])
export async function sheet(id, names, { samples = 6, w = 200, views = ['side', 'front'], at = [8, 8], rest = null, aim = false, hand = false } = {}) {
  // hand: close-up on the gun hand (views 'side' = from his right, 'front', 'left' = from his left)
  const D = window.__dmh, src = document.querySelector('canvas'), u = D.units.find(u => u.id === id), T = D.tiles;
  const tick = async n => { for (let k = 0; k < n; k++) { D.tick(1 / 60); if (k % 4 === 0) await new Promise(r => setTimeout(r, 0)); } };
  const h = Math.round(w * 1.1), rows = names.length * views.length;
  const c = document.createElement('canvas'); c.width = samples * w; c.height = rows * h;
  const x = c.getContext('2d'); x.font = 'bold 12px sans-serif';
  u.g.position.set(T.tx(at[0]), 0, T.tz(at[1])); u.g.rotation.y = 0; u.faceTo = 0; u.aimGoal = aim ? 1 : 0; u.g.updateMatrixWorld(true); if (aim) u.aimAt.set(u.g.position.x, 1.1, u.g.position.z + 8);
  let row = 0;
  for (const name of names) for (const v of views) {
    const act = u.acts[name]; if (!act) { row++; continue; }
    for (const a of Object.values(u.acts)) a.stop();
    if (rest && u.acts[rest]) { const r = u.acts[rest]; r.reset(); r.play(); await tick(30); r.stop(); }
    act.reset(); act.setEffectiveWeight(1); act.setLoop(2200, 1); act.clampWhenFinished = true; act.play(); u.cur = act;
    const dur = act.getClip().duration, step = Math.max(1, Math.round(dur * 60 / samples));
    for (let s = 0; s < samples; s++) {
      if (s) await tick(step); else await tick(1);
      const p = u.g.position, side = v === 'side';
      if (hand) { const hp = u.bones.RightHand.getWorldPosition(p.clone()), o = v === 'side' ? [-0.55, 0.15, 0.15] : v === 'left' ? [0.55, 0.15, 0.15] : [0.1, 0.12, 0.55];
        D.camera.position.set(hp.x + o[0], hp.y + o[1], hp.z + o[2]); D.camera.lookAt(hp.x, hp.y, hp.z + 0.04); D.camera.fov = 30; D.camera.updateProjectionMatrix(); }
      else D.camera.position.set(p.x + (side ? -2.3 : 0.4), 1.2, p.z + (side ? 0.3 : 2.3)), D.camera.lookAt(p.x, 0.85, p.z);
      D.render(); x.drawImage(src, (src.width - src.height * w / h) / 2, 0, src.height * w / h, src.height, s * w, row * h, w, h);
      x.fillStyle = 'rgba(0,0,0,.6)'; x.fillRect(s * w, row * h, w, 16); x.fillStyle = '#ffd34d';
      x.fillText(`${name.replace(/^R /, '')} ${v} ${act.time.toFixed(2)}s`, s * w + 3, row * h + 12);
    }
    row++;
  }
  document.getElementById('__sheet')?.remove();
  const img = document.createElement('img'); img.id = '__sheet'; img.src = c.toDataURL('image/jpeg', 0.85);
  img.style.cssText = 'position:fixed;left:0;top:0;max-width:100vw;max-height:100vh;z-index:99999;background:#000';
  document.body.appendChild(img);
  return { rows, w: c.width, h: c.height };
}
export function remove() { document.getElementById('__sheet')?.remove(); }
