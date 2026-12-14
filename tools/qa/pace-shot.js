// Dead Man's Hand: real seconds for one shot, start to finish, in four cases (outlaw/lawman x hit/miss), plus one
// lawman's whole go (move then shoot). Run in the game page after the job has started (manual mode):
//   await (await import('/tools/qa/pace-shot.js')).run()
export async function run() {
  const D = window.__dmh, T = D.tiles, U = id => D.units.find(u => u.id === id), out = {};
  const until = async p => { let done = false, f = 0; p.then(() => { done = true; }, () => { done = true; }); for (; f < 60 * 30 && !done; f++) { D.tick(1 / 60); if (f % 3 === 0) await new Promise(r => setTimeout(r, 0)); } return +(f / 60).toFixed(2); };
  const place = (u, i, j) => { u.i = i; u.j = j; u.g.position.set(T.tx(i), 0, T.tz(j)); u.g.updateMatrixWorld(true); };
  const rig = v => { const r = Math.random; Math.random = () => v; return () => { Math.random = r; }; };
  const G = D.game; G.auto = false;
  const cole = U('cole'), law = D.units.find(u => u.side === 'l' && u.alive && u.gun === 'revolver') || D.units.find(u => u.side === 'l' && u.alive);
  for (const [name, a, t, v] of [['outlaw hit', cole, law, 0.01], ['outlaw miss', cole, law, 0.99], ['lawman hit', law, cole, 0.01], ['lawman miss', law, cole, 0.99]]) {
    place(cole, 8, 8); place(law, 8, 3); cole.hp = law.hp = 99; cole.ammo = law.ammo = 6;
    for (let k = 0; k < 90; k++) D.tick(1 / 60);
    G.side = a.side; G.busy = false;
    const un = rig(v); out[name] = await until(D.shoot(a.id, t.id)); un();
  }
  return out;
}
