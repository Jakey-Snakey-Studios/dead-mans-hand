// Dead Man's Hand: balance harness. Plays one whole job with the bot outlaws (game.auto) and reads the combat log.
// Run in the game page (local server) on a fresh load:  await (await import('/tools/qa/balance.js')).play()
// Returns one game's numbers. batch(n) plays n jobs, each in a fresh frame of the game, and returns them all.
export async function batch(n, opt = {}) {
  const out = [];
  for (let k = 0; k < n; k++) {
    const f = document.createElement('iframe'); f.style.cssText = 'position:fixed;left:0;top:0;width:844px;height:390px;border:0;z-index:99';
    f.src = '/index.html?bal=' + Date.now() + k + (opt.q || '');   // opt.q: more query, e.g. '&job=saloon' document.body.appendChild(f);
    await new Promise(r => f.onload = r);
    try { out.push(await play({ ...opt, w: f.contentWindow })); } catch (e) { out.push({ crash: String(e) }); }
    f.remove(); await new Promise(r => setTimeout(r, 200));
  }
  return out;
}
export async function play({ dt = 1 / 30, maxSec = 900, w = window, setup = null } = {}) {
  for (let k = 0; k < 200 && !w.__dmh; k++) await new Promise(r => setTimeout(r, 100));
  const D = w.__dmh;
  for (let k = 0; k < 200 && !D.ready; k++) await new Promise(r => setTimeout(r, 100));
  D.start(); for (let k = 0; k < 100 && !D.units.length; k++) await new Promise(r => setTimeout(r, 100));
  await new Promise(r => setTimeout(r, 2500));
  D.skipIntro(); D.manual(true); if (setup) setup(D); D.auto(true);
  const errs = []; const onErr = e => errs.push(e.message || String(e.reason)); w.addEventListener('error', onErr); w.addEventListener('unhandledrejection', onErr);
  // shared tiles: two standing men (the living, and those who surrendered) on one tile, counted every few frames
  let t = 0, shared = 0; for (let f = 0; t < maxSec && !D.game.over; t += dt, f++) { D.tick(dt); if (f % 6 === 0) await new Promise(r => setTimeout(r, 0));
    if (f % 5 === 0) { const seen = new Set(); for (const u of D.units) if (u.alive || (u.surrendered && !u.down)) { const k = u.i + ',' + u.j; if (seen.has(k)) shared++; seen.add(k); } } }
  w.removeEventListener('error', onErr); w.removeEventListener('unhandledrejection', onErr);
  const g = D.game, shots = [], ev = {}; let round = 1;
  const SHOT = /^(.+?) (Shoots At|Quick Draw Shot At|Quick Draws On|Fans The Hammer At|Fires Both Barrels At|Ricochets At|Dead Eye On) (.+?) \((\d+)%\): (.*)$/;
  for (const l of g.log) {
    const r = /^Round (\d+)/.exec(l.text); if (r) { round = +r[1]; continue; }
    const s = SHOT.exec(l.text);
    if (s) { const dmg = /−(\d+)/.exec(s[5]); shots.push({ side: l.side, kind: s[2], p: +s[4], hit: !/^Miss/.test(s[5]) && !!dmg, dmg: dmg ? +dmg[1] : 0, down: /Down$/.test(s[5]), round }); continue; }
    for (const [k, re] of [['plant', /Plants The Charge/], ['vault', /The Vault Blows/], ['loot', /Grabs The Money/], ['ride', /Rides Out/], ['posse', /Posse Rides In/], ['pinks', /Pinkertons Ride In/]])
      if (re.test(l.text)) (ev[k] = ev[k] || []).push(round);
  }
  const o = D.units.filter(u => u.side === 'o'), law = D.units.filter(u => u.side === 'l');
  return {
    won: ['Job Done', 'Pot Taken'].includes(w.document.querySelector('#endT').textContent), over: g.over, rounds: g.round, secs: Math.round(t),
    outlawsLeft: o.filter(u => u.alive).length, outlawHp: o.map(u => `${u.id}:${u.alive ? u.hp : 'x'}`),
    lawDown: law.filter(u => !u.alive && !u.surrendered).length, surrendered: law.filter(u => u.surrendered).length, lawTotal: law.length,
    ev, shots, errs, shared,
  };
}
