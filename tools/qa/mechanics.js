// Dead Man's Hand: combat and movement mechanics check.
// Run in the game page (local server), after the job has started:  await (await import('/tools/qa/mechanics.js')).run()
// Each test sets up a situation on the real map by placing men on tiles, does the thing, and checks the rule.
// Returns [{ name, pass, got }]. It changes the game state: reload the page afterwards.
export async function run() {
  const D = window.__dmh, T = D.tiles, U = id => D.units.find(u => u.id === id), out = [];
  const tick = async n => { for (let k = 0; k < n; k++) { D.tick(1 / 60); if (k % 3 === 0) await new Promise(r => setTimeout(r, 0)); } };
  const until = async (p, max = 60 * 40) => { let done = false, val; p.then(v => { done = true; val = v; }, e => { done = true; val = 'ERR ' + e.message; }); for (let k = 0; k < max && !done; k++) { D.tick(1 / 60); if (k % 3 === 0) await new Promise(r => setTimeout(r, 0)); } return done ? val : 'TIMEOUT'; };
  const rig = v => { const r = Math.random; Math.random = () => v; return () => { Math.random = r; }; };
  const ok = (name, pass, got) => out.push({ name, pass: !!pass, got });
  const place = (u, i, j) => { u.i = i; u.j = j; u.g.position.set(T.tx(i), 0, T.tz(j)); u.g.updateMatrixWorld(true); };
  const free = (i, j) => i >= 1 && j >= 1 && i < T.NX - 1 && j < T.NZ - 1 && !T.blocked[T.K(i, j)] && !T.coverOf[T.K(i, j)];
  const part = (a, t, k) => (D.hitParts(a, t).parts.find(x => x[0] === k) || [null, undefined])[1];
  const ready = (u) => { D.game.side = 'o'; D.game.busy = false; D.game.over = false; u.ap = 2; D.select(u.id); };
  // Park every man far off in a row so nothing interferes; tests bring in who they need
  let parkRow = 1;
  const park = () => { let n = 0; for (const u of D.units) if (u.alive) { for (let i = 1 + n * 3; i < T.NX - 1; i++) if (free(i, parkRow)) { place(u, i, parkRow); break; } n++; } };

  // Find a free tile with full (2) or half (1) cover on its +i side and open lanes 6 tiles either way along i
  const coverSpot = c => {
    for (let j = 2; j < T.NZ - 3; j++) for (let i = 8; i < T.NX - 9; i++) {
      if (!free(i, j) || T.coverOf[T.K(i + 1, j)] !== c) continue;
      if (T.coverOf[T.K(i - 1, j)] || T.coverOf[T.K(i, j + 1)] || T.coverOf[T.K(i, j - 1)]) continue;
      if (free(i + 6, j) && free(i - 6, j) && free(i + 7, j)) return [i, j];
    }
    return null;
  };
  const cole = U('cole'), mae = U('mae'), elias = U('elias'), kid = U('kid');
  const law = D.units.filter(u => u.side === 'l');
  const [sher, dep] = law;
  // Buttons first, while the job is fresh and the bar is up
  D.select('mae'); { const bs = [...document.querySelectorAll('#actions button span')].filter(s => s.offsetParent);
    const over = bs.filter(s => s.scrollWidth > s.clientWidth + 1 || s.getBoundingClientRect().width > s.parentElement.getBoundingClientRect().width).map(s => s.textContent);
    ok('Every action button label fits inside its button', bs.length && !over.length, { shown: bs.length, over }); }
  park();

  // ---- Odds ----
  const fc = coverSpot(2), hc = coverSpot(1);
  ok('Found a full-cover and a half-cover test spot', fc && hc, { fc, hc });
  if (fc) {
    place(sher, ...fc); place(cole, fc[0] + 6, fc[1]);
    ok('Full cover facing the shooter: −40', part(cole, sher, 'Full Cover') === -40, D.hitParts(cole, sher).parts);
    place(cole, fc[0] - 6, fc[1]);
    ok('Shooter behind him: Flanked, no cover', part(cole, sher, 'Flanked') !== undefined && part(cole, sher, 'Full Cover') === undefined, D.hitParts(cole, sher).parts);
    { D.game.side = 'o'; D.game.busy = false; cole.ap = 2; D.select(cole.id); sher.hp = 99; D.target(sher.id); const t1 = document.querySelector('#selOdds').textContent;
      sher.hp = 5; D.target(sher.id); const t2 = document.querySelector('#selOdds').textContent; sher.hp = 99;
      ok('Odds line: flank crit chance and damage range shown', /Crit 50%/.test(t1) && /3–4 Damage/.test(t1) && !/Can Kill/.test(t1), t1);
      ok('Odds line: Can Kill when a flanking crit would finish him', /Can Kill/.test(t2), t2); }
    place(cole, fc[0] + 6, fc[1]); sher.hunker = true;
    ok('Hunkered in full cover: −20 more', part(cole, sher, 'Hunkered') === -20, D.hitParts(cole, sher).parts);
    place(cole, fc[0] - 6, fc[1]);
    ok('Hunker gives nothing once flanked', part(cole, sher, 'Hunkered') === undefined, D.hitParts(cole, sher).parts);
    sher.hunker = false;
    // Line of sight: the full-cover block sits between them, both more than a tile from it
    place(sher, fc[0] + 3, fc[1]); place(cole, fc[0] - 3, fc[1]);
    ok('Full cover between them (both off it): no shot', D.hitChance(cole, sher) === 0, D.hitParts(cole, sher).parts);
  }
  if (hc) {
    place(sher, ...hc); place(cole, hc[0] + 6, hc[1]);
    ok('Half cover facing the shooter: −20', part(cole, sher, 'Half Cover') === -20, D.hitParts(cole, sher).parts);
    sher.hunker = true; ok('Hunkered in half cover: −15 more', part(cole, sher, 'Hunkered') === -15, D.hitParts(cole, sher).parts); sher.hunker = false;
    // Half cover breaks under fire: three misses and it is gone (the odds line counts down)
    { park(); place(sher, ...hc); place(cole, hc[0] + 6, hc[1]); sher.hp = 99; const k = T.K(hc[0] + 1, hc[1]); const lines = [];
      for (let n = 0; n < 3; n++) { D.game.side = 'o'; D.game.busy = false; cole.ap = 2; cole.ammo = 6; D.select(cole.id); D.target(sher.id); lines.push(document.querySelector('#selOdds').textContent); const un = rig(0.99); await until(D.act('shoot')); un(); await tick(30); }
      ok('Half cover: three misses shoot it away', !D.tiles.coverOf[k] && part(cole, sher, 'Half Cover') === undefined, { cover: D.tiles.coverOf[k], parts: D.hitParts(cole, sher).parts });
      ok('Odds line counts down the cover (Breaks In 2, then 1)', /Breaks In 2/.test(lines[1]) && /Breaks In 1/.test(lines[2]) && !/Breaks/.test(lines[0]), lines);
      park(); }
    place(sher, ...hc); place(cole, hc[0] + 2, hc[1] + 1);
    ok('Close range (under 4 tiles): +15', part(cole, sher, 'Close') === 15, D.hitParts(cole, sher).parts);
  }
  // Open-ground range rules, on a clear lane
  let lane = null;
  for (let j = 2; j < T.NZ - 2 && !lane; j++) for (let i = 2; i < T.NX - 20 && !lane; i++) { let clear = true; for (let k = -1; k <= 17; k++) if (!free(i + k, j)) clear = false; if (clear) lane = [i, j]; }
  ok('Found a clear 17-tile lane', lane, lane);
  if (lane) { parkRow = lane[1] > T.NZ / 2 ? 1 : T.NZ - 2; park(); }
  if (lane) {
    const [i, j] = lane;
    place(sher, i + 16, j); place(cole, i, j);
    const lr = part(cole, sher, 'Long Range');
    ok('Revolver past 12 tiles: −6 per tile', lr === -24, { lr, parts: D.hitParts(cole, sher).parts });
    place(mae, i, j); ok('Rifle at 16 tiles: no range penalty', part(mae, sher, 'Long Range') === undefined, D.hitParts(mae, sher).parts);
    place(elias, i + 9, j); const sp = part(elias, sher, 'Shotgun Spread');
    ok('Shotgun at 7 tiles: spread −8', sp === -8, { sp, parts: D.hitParts(elias, sher).parts });
    place(cole, i + 12, j); const a0 = cole.aim; cole.aim = 300;
    ok('Hit chance never above 95', D.hitChance(cole, sher) === 95, D.hitChance(cole, sher)); cole.aim = a0;
    cole.rattled = true; ok('Rattled: −10', part(cole, sher, 'Rattled') === -10, D.hitParts(cole, sher).parts); cole.rattled = false;
    D.deadEye.firing = true; ok('Dead Eye: +35', part(cole, sher, 'Dead Eye') === 35, D.hitParts(cole, sher).parts); D.deadEye.firing = false;
    park();

    // ---- Actions ----
    // Reload: one action, full cylinder
    place(cole, i, j); place(sher, i + 8, j); ready(cole); cole.ammo = 0;
    await until(D.act('reload')); ok('Reload: costs 1 action, refills 6', cole.ammo === 6 && cole.ap === 1, { ammo: cole.ammo, ap: cole.ap });
    // Shoot: hit, one round, then the turn's actions are spent (no kill)
    ready(cole); D.target(sher.id); sher.hp = 99; const hp0 = sher.hp; let un = rig(0.01);
    await until(D.act('shoot')); un();
    ok('Shot that hits: one round, damage 3–4, actions spent', cole.ammo === 5 && hp0 - sher.hp >= 3 && hp0 - sher.hp <= 4 + 2 && cole.ap === 0, { ammo: cole.ammo, dmg: hp0 - sher.hp, ap: cole.ap });
    // Bravado: a kill gives one action back
    ready(cole); D.target(sher.id); sher.hp = 1; un = rig(0.01);
    await until(D.act('shoot')); un();
    ok('Bravado: a kill refunds 1 action', !sher.alive && cole.ap === 1, { alive: sher.alive, ap: cole.ap });
    await tick(120);
    // Fan The Hammer: every round left, at −20 each, uses the turn
    place(dep, i + 6, j); ready(cole); D.target(dep.id); dep.hp = 99; cole.ammo = 4; un = rig(0.99);
    await until(D.act('fan')); un();
    ok('Fan The Hammer: empties the gun, uses the turn', cole.ammo === 0 && cole.ap === 0, { ammo: cole.ammo, ap: cole.ap });
    // Both Barrels: two shells, +3 damage
    place(elias, i + 3, j); ready(elias); D.target(dep.id); elias.ammo = 2; dep.hp = 99; un = rig(0.01);
    await until(D.act('fan')); un();
    const bb = 99 - dep.hp;
    ok('Both Barrels: two shells, damage 7–9 (+3)', elias.ammo === 0 && bb >= 7 && bb <= 9 + 2, { ammo: elias.ammo, dmg: bb });
    // Leg wound: −2 move
    place(mae, i, j); ready(mae); D.target(dep.id); dep.hp = 99; mae.ammo = 5; const a1 = mae.aim; mae.aim = 300; const mv0 = dep.move || 6; un = rig(0.9);
    await until(D.act('shoot')); un(); mae.aim = a1;
    ok('Leg wound: −2 move', dep.wound === 'leg' && (dep.move || 6) === mv0 - 2, { wound: dep.wound, move: dep.move });
    // Quick Draw: the watcher fires on a lawman who moves in sight, once
    await tick(60); park(); dep.hp = 99;
    place(cole, i, j); place(dep, i + 7, j + 1); ready(cole); cole.ammo = 6; D.target(null);
    await until(D.act('overwatch'));
    ok('Quick Draw: on watch, turn spent, gun up', cole.ow && cole.ap === 0 && cole.owAim, { ow: cole.ow, ap: cole.ap, owAim: cole.owAim });
    D.game.side = 'l'; un = rig(0.99);
    await until(D.move(dep.id, i + 5, j + 1)); un();
    ok('Quick Draw: fires when a lawman moves in sight, then stands down', cole.ammo === 5 && !cole.ow, { ammo: cole.ammo, ow: cole.ow });
    // Dynamite: 4 damage inside the blast, nothing outside, outlaws included
    park(); await tick(30);
    const live = D.units.filter(u => u.side === 'l' && u.alive);
    const [l1, l2] = live; if (l1 && l2) {
      place(kid, i, j); place(l1, i + 8, j); place(l2, i + 8, j + 5); place(mae, i + 9, j + 1); ready(kid); kid.ap = 2; l1.hp = l2.hp = mae.hp = 20;
      await until(D.throwAt(kid.id, i + 8, j));
      ok('Dynamite: −4 in the blast, none outside', l1.hp === 16 && l2.hp === 20, { inBlast: l1.hp, outside: l2.hp });
      ok('Dynamite: hurts outlaws caught in the blast too', mae.hp === 16, { mae: mae.hp });
      ok('Dynamite: uses the turn', kid.ap === 0, { ap: kid.ap });
      ok('Dynamite: standing overhand throw used', !!kid.acts['Throw Overhand'], Object.keys(kid.acts).filter(k => /hrow/.test(k)));
    }
    // Low cover in the blast is blown away (barrels, crates); the tile beside it loses its cover
    { const h2 = coverSpot(1); if (h2) { park(); await tick(10); const k = T.K(h2[0] + 1, h2[1]); const before = D.tiles.coverOf[k];
      kid.ap = 2; D.game.side = 'o'; await until(D.throwAt(kid.id, h2[0] + 1, h2[1]));
      ok('Dynamite: blows away low cover', before === 1 && !D.tiles.coverOf[k] && !D.tiles.hasCover(h2[0], h2[1]), { before, after: D.tiles.coverOf[k] }); } else ok('Found a second half-cover spot', false, null); }
  }
  // ---- Movement (through the same code as a player's two taps) ----
  park(); await tick(30); D.game.auto = true;   // auto: stops the turn passing to the lawmen when the man runs out of actions
  const isB = (i, j) => !!T.blocked[T.K(i, j)];
  const tileAt = u => [u.i, u.j], near = (u, i, j) => Math.hypot(u.g.position.x - T.tx(i), u.g.position.z - T.tz(j)) < 0.05;
  const legal = (path) => { for (let k = 1; k < path.length; k++) { const [a, b] = path[k - 1], [c, d] = path[k]; if (isB(c, d)) return false; if (Math.abs(c - a) > 1 || Math.abs(d - b) > 1) return false; if (c !== a && d !== b && (isB(c, b) || isB(a, d))) return false; } return true; };
  if (lane) {
    const [i, j] = lane, m = U('mae'); m.move = 6; m.wound = null;
    place(m, i, j); D.game.side = 'o'; D.game.busy = false; m.ap = 2; m.hunker = true; m.ow = true;
    let r = await until(D.go(m.id, i + 4, j));
    ok('Move inside his move (4 tiles): 1 action, lands on the tile', r === true && m.ap === 1 && m.i === i + 4 && near(m, i + 4, j), { r, ap: m.ap, at: tileAt(m) });
    ok('Moving ends Hunker and Quick Draw', !m.hunker && !m.ow, { hunker: m.hunker, ow: m.ow });
    m.ap = 2; r = await until(D.go(m.id, i + 13, j));
    ok('Dash (9 tiles): both actions', r === true && m.ap === 0 && m.i === i + 13, { r, ap: m.ap, at: tileAt(m) });
    place(m, i, j); m.ap = 2; r = await until(D.go(m.id, i + 15, j));
    ok('Past a dash (15 tiles): refused, no action spent', r === false && m.ap === 2 && m.i === i, { r, ap: m.ap, at: tileAt(m) });
    m.ap = 1; r = await until(D.go(m.id, i + 8, j));
    ok('One action left: only his move (8 tiles refused)', r === false && m.ap === 1, { r, ap: m.ap });
    const e = U('elias'); place(e, i + 3, j); m.ap = 2; r = await until(D.go(m.id, i + 3, j));
    ok('Cannot end on another man', r === false && m.i === i, { r, at: tileAt(m) });
    r = await until(D.go(m.id, i + 5, j));
    ok('Can walk past another man', r === true && m.i === i + 5, { r, at: tileAt(m) });
    park(); await tick(10);
    place(m, i, j); m.move = 4; m.wound = 'leg'; m.ap = 1; r = await until(D.go(m.id, i + 5, j));
    ok('Leg wound: move of 4 (5 tiles refused on one action)', r === false, { r });
    r = await until(D.go(m.id, i + 4, j)); ok('Leg wound: 4 tiles still fine', r === true && m.i === i + 4, { r, at: tileAt(m) });
    m.move = 6; m.wound = null;
  }
  // Paths: every reachable tile's path is legal (no blocked tiles, no cutting a corner between two blocks)
  { const m = U('mae'); park(); await tick(5);
    // a tile hugging a building corner, so corner-cutting would be tempting
    let spot = null; for (let j = 2; j < T.NZ - 2 && !spot; j++) for (let i = 2; i < T.NX - 2 && !spot; i++) if (free(i, j) && isB(i + 1, j + 1) && !isB(i + 1, j) && !isB(i, j + 1)) spot = [i, j];
    ok('Found a building corner', spot, spot);
    if (spot) { place(m, ...spot); m.ap = 2; D.game.side = 'o'; D.game.busy = false; D.select(m.id); await tick(2);
      const R = D.reachOf(m.id), dist = R.dist; let bad = 0, n = 0, worst = null;
      for (let k = 0; k < dist.length; k++) { if (!isFinite(dist[k]) || dist[k] === 0) continue; n++;
        const path = []; for (let c = k, s = 0; c >= 0 && s < 60; c = R.prev[c], s++) path.unshift([c % T.NX, (c / T.NX) | 0]);
        if (path[0][0] !== spot[0] || path[0][1] !== spot[1] || !legal(path)) { bad++; worst = worst || path; } }
      ok('Every reachable tile: a legal path (no walls, no corner cutting)', bad === 0 && n > 20, { tiles: n, bad, worst });
      ok('Building tiles are never reachable', (() => { const dist = D.reachOf(m.id).dist; for (let k = 0; k < dist.length; k++) if (isFinite(dist[k]) && T.blocked[k]) return false; return true; })(), null);
    }
  }
  // Lawmen never path through the bank door
  { const door = T.door(); const l = D.units.find(u => u.side === 'l' && u.alive);
    if (door && l) { const was = [l.i, l.j]; place(l, door[0], door[1] + 1 < T.NZ ? door[1] + 1 : door[1] - 1); const dist = D.reachOf(l.id).dist; ok('Lawmen cannot step onto the bank door', !isFinite(dist[T.K(door[0], door[1])]), { door }); place(l, ...was); } }
  // Walking into a lawman's Quick Draw: he fires at −15 as the outlaw moves in sight, once
  if (lane) { park(); await tick(10); const [i, j] = lane, m = U('mae'), l = D.units.find(u => u.side === 'l' && u.alive && u.gun !== 'shotgun');
    if (l) { place(l, i + 10, j); place(m, i, j); l.ammo = 5; l.ow = true; m.hp = 99; m.ap = 2; D.game.side = 'o'; D.game.busy = false; const un = rig(0.99);
      const r = await until(D.go(m.id, i + 4, j)); un();
      ok('Walking into a lawman\'s Quick Draw: he fires once and stands down', r === true && l.ammo === 4 && !l.ow, { r, ammo: l.ammo, ow: l.ow }); } }
  ok('Every man can drop into cover at the end of a run', D.units.every(u => u.acts['Drop To Crouch']), D.units.filter(u => !u.acts['Drop To Crouch']).map(u => u.id));
  // ---- Reinforcements: riders every few rounds, a warning the round before, and the horses to ride out on ----
  { const g = D.game; park(); await tick(5);
    ok('Riders are scheduled (first at round 4, then every 3)', g.posseAt === 4, { posseAt: g.posseAt });
    g.round = g.posseAt - 1; D.select('mae');
    ok('The turn bar warns the round before', /Riders Next Round/.test(document.querySelector('#turn span').textContent), document.querySelector('#turn span').textContent);
    g.round = g.posseAt - 2; D.select('mae');
    ok('The turn bar counts down to the riders', /Riders In 2/.test(document.querySelector('#turn span').textContent), document.querySelector('#turn span').textContent);
    // Thin the law to 2 so a wave can come in, then reach the wave round
    for (const u of D.units.filter(u => u.side === 'l' && u.alive).slice(2)) { u.alive = false; u.g.visible = false; }
    const before = D.units.filter(u => u.side === 'l' && u.alive).length, at = g.posseAt;
    g.round = at; const r = await until(D.posse());
    const riders = D.units.filter(u => u.side === 'l' && u.alive).slice(before);
    ok('The wave round brings 2 riders', r !== 'TIMEOUT' && riders.length === 2, { r, riders: riders.map(u => u.name) });
    ok('Riders stand on free tiles on the law side, unable to act this turn', riders.length && riders.every(u => u.j <= 6 && !T.blocked[T.K(u.i, u.j)] && u.ap === 0 && u.alive), riders.map(u => [u.i, u.j, u.ap]));
    ok('Riders have unique ids and names', new Set(D.units.map(u => u.id)).size === D.units.length && new Set(riders.map(u => u.name)).size === riders.length, riders.map(u => u.id));
    ok('The next wave is 3 rounds later', g.posseAt === at + 3, { posseAt: g.posseAt });
    // A crowded street: no wave when 6 lawmen are already up
    for (const u of D.units.filter(u => u.side === 'l' && !u.alive)) { u.alive = true; u.g.visible = true; }
    const crowd = D.units.filter(u => u.side === 'l' && u.alive).length, at2 = g.posseAt;
    g.round = at2; await until(D.posse());
    ok('No riders when 6 or more lawmen are up (and the clock moves on)', D.units.filter(u => u.side === 'l' && u.alive).length === crowd && g.posseAt === at2 + 3, { crowd, posseAt: g.posseAt });
    // Ride out: once the money is grabbed, an outlaw at the horses can end the job
    const h = D.horses(); ok('The horses have a tile', h && T.NX > h[0] && T.NZ > h[1], h);
    if (h) { const m = U('mae'); park(); place(m, h[0], h[1]); g.vault = 2; ready(m); await tick(2);
      ok('No Ride Out before the money is grabbed', !(D.objective(m.id) && D.objective(m.id).id === 'ride'), D.objective(m.id));
      g.vault = 3; ready(m); await tick(2);
      ok('Ride Out is offered at the horses with the money', D.objective(m.id) && D.objective(m.id).id === 'ride', D.objective(m.id));
      await until(D.act('objective'));
      ok('Riding out wins the job', g.over && document.querySelector('#endT').textContent === 'Job Done', { over: g.over, t: document.querySelector('#endT').textContent });
    }
  }
  // ---- Camera beats: a wide look at each new round, a roadside camera for riders, the vault, riding out ----
  { const g = D.game;
    // let any turn still running from the tests above run out first (they all stop when the job is over)
    g.over = true; g.auto = false; await tick(60 * 12);
    g.over = false; g.side = 'l'; g.busy = false; g.vault = 0; g.posseAt = 99; park(); await tick(5);
    const alv = () => D.units.filter(u => u.alive), inBox = (p, us, m) => { const xs = us.map(u => u.g.position.x), zs = us.map(u => u.g.position.z); return p.x > Math.min(...xs) - m && p.x < Math.max(...xs) + m && p.z > Math.min(...zs) - m && p.z < Math.max(...zs) + m; };
    g.beats = []; let seen = null; const pr = D.newRound();
    for (let k = 0; k < 600 && !seen; k++) { D.tick(1 / 60); const c = D.camState(); if (c.beat === 'round') seen = c; if (k % 3 === 0) await new Promise(r => setTimeout(r, 0)); }
    ok('A new round opens on a wide look over the street', seen && seen.cine && seen.fov >= 44, seen || { over: g.over, beats: g.beats, busy: g.busy, cam: D.camState(), alive: alv().length });
    ok('The round look frames the men still standing', seen && inBox(seen.look, alv(), 3), seen && seen.look);
    await until(pr); await tick(60);
    ok('After the round look the camera comes home and the HUD is back', !D.camState().beat && !D.camState().cine, D.camState());
    // riders: a low roadside camera that follows them in
    for (const u of D.units.filter(u => u.side === 'l' && u.alive).slice(2)) { u.alive = false; u.g.visible = false; }
    g.round = 20; g.posseAt = 20; let rd = null, dist = 1e9; const pp = D.posse(), n0 = D.units.length;
    for (let k = 0; k < 600; k++) { D.tick(1 / 60); const c = D.camState(); if (c.beat === 'riders') { rd = rd || c; const r = D.units.slice(n0); if (r.length) dist = Math.min(dist, ...r.map(u => Math.hypot(u.g.position.x - c.look.x, u.g.position.z - c.look.z))); } if (D.units.length > n0 && k > 200) break; if (k % 3 === 0) await new Promise(r => setTimeout(r, 0)); }
    await until(pp);
    ok('Riders get a low roadside camera', rd && rd.pos.y < 3 && rd.cine, rd);
    ok('The roadside camera keeps the riders in view', dist < 4, { dist });
    // the vault blowing: a low angle on the bank door
    g.vault = 1; g.posseAt = 99; let vb = null; const vp = D.newRound();
    for (let k = 0; k < 900 && !vb; k++) { D.tick(1 / 60); const c = D.camState(); if (c.beat === 'vault') vb = c; if (k % 3 === 0) await new Promise(r => setTimeout(r, 0)); }
    await until(vp); const door = T.door();
    ok('The vault blowing gets its own camera on the bank door', vb && door && Math.hypot(vb.look.x - T.tx(door[0]), vb.look.z - T.tz(door[1])) < 3 && vb.pos.y < 4, { vb, door });
    ok('Each new round opens on the round look before anything else happens', g.beats[0] === 'round' && g.beats.indexOf('vault') > g.beats.lastIndexOf('round'), g.beats);
    // a tap skips a beat
    g.vault = 2; const sp = D.newRound(); let hit = false;
    for (let k = 0; k < 600; k++) { D.tick(1 / 60); if (D.camState().beat === 'round') { hit = true; D.skipCine(); break; } if (k % 3 === 0) await new Promise(r => setTimeout(r, 0)); }
    await tick(3); const afterSkip = D.camState(); await until(sp);
    ok('A tap skips the round look', hit && !afterSkip.beat, afterSkip);
    g.fast = 1;
  }
  // ---- Recorded deaths (the default): the whole fall plays, he ends on the ground, still, not sunk into it ----
  if (!D.ragdoll) { park(); await tick(180);
    const shooter = U('cole'), victims = D.units.filter(u => u.side === 'l' && u.alive).slice(0, 4), zones = ['chest', 'head', 'gut', 'leg'];
    victims.forEach((v, k) => { place(v, 4 + k * 5, 6); v.g.rotation.y = k * 1.6; v.faceTo = undefined; }); place(shooter, 6, 10); await tick(10);
    victims.forEach((v, k) => D.kill(v.id, shooter.id, zones[k]));
    const BN = ['Hips', 'Head', 'LeftHand', 'RightHand', 'LeftFoot', 'RightFoot'];
    const snap = v => BN.map(n => v.bones[n].getWorldPosition(new v.g.position.constructor()));
    await tick(60 * 4); const a = victims.map(snap); await tick(30); const b = victims.map(snap);
    const res = victims.map((v, k) => ({ id: v.id, clip: v.cur && v.cur.getClip().name, rag: !!v.rag, done: v.cur ? +(v.cur.time / v.cur.getClip().duration).toFixed(2) : 0,
      hips: +a[k][0].y.toFixed(2), head: +a[k][1].y.toFixed(2), low: +Math.min(...a[k].map(p => p.y)).toFixed(2), move: +Math.max(...a[k].map((p, i) => p.distanceTo(b[k][i]))).toFixed(3) }));
    ok('Deaths play the recorded fall, not a ragdoll', res.every(r => !r.rag && /Death|dying|Fall/.test(r.clip)), res.map(r => r.clip));
    ok('Each fall plays through to its end', res.every(r => r.done > 0.97), res.map(r => r.done));
    ok('He ends on the ground (hips and head under 0.5 m)', res.every(r => r.hips < 0.5 && r.head < 0.5), res.map(r => [r.hips, r.head]));
    ok('No part sinks into the ground (lowest bone above −5 cm)', res.every(r => r.low > -0.05), res.map(r => r.low));
    ok('The body lies still once down (under 1 cm in 0.5 s)', res.every(r => r.move < 0.01), res.map(r => r.move));
    for (const v of victims) { v.alive = true; v.down = false; v.hp = v.max || 6; }
  }
  // ---- Ragdolls (?ragdoll): knees never bend backwards, elbows never forwards, and limbs settle instead of flailing ----
  if (D.ragdoll) { park(); await tick(180);   // let earlier tests' runs, ride-ins and turns finish first
    const shooter = U('cole'), victims = D.units.filter(u => u.side === 'l' && u.alive).slice(0, 4), zones = ['chest', 'head', 'gut', 'leg'];
    victims.forEach((v, k) => { place(v, 4 + k * 5, 6); v.g.rotation.y = 0; v.faceTo = undefined; }); place(shooter, 6, 10); await tick(10);
    victims.forEach((v, k) => D.kill(v.id, shooter.id, zones[k]));
    const P = (r, n) => r.P.find(q => q.n === n).x, sub = (a, b) => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z }), dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
    const cross = (a, b) => ({ x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x }), norm = a => { const l = Math.hypot(a.x, a.y, a.z) || 1; return { x: a.x / l, y: a.y / l, z: a.z / l }; };
    let worstKnee = 0, kneeAt = '', worstSide = 0, sideAt = '', worstFold = 1, foldAt = '', worstElbow = 0, elbowAt = '', lateAt = '', lateSpeed = 0, frames = 0; const last = new Map();
    for (let f = 0; f < 60 * 4; f++) { D.tick(1 / 60); if (f % 3 === 0) await new Promise(r => setTimeout(r, 0));
      for (const v of victims) { const r = v.rag; if (!r) continue; frames++;
        const fy = v.g.rotation.y, face = { x: Math.sin(fy), y: 0, z: Math.cos(fy) };
        // body frames from the points, signed by which way he faced
        let up = norm(sub(P(r, 'Spine02'), P(r, 'Hips'))), fw = norm(cross(sub(P(r, 'RightUpLeg'), P(r, 'LeftUpLeg')), up));
        // the sign is settled on the first frame of each ragdoll (while he still faces his way) and kept after
        // forward = the side his knees were bent to as the ragdoll took over (or, legs straight, the way he faced then):
        // the game keeps it as r.fs. This checks each knee holds that side the whole fall; the contact sheets are the
        // check that the side is right (a recorded death can turn him, so where he faces later is no guide)
        if (!r.qaSign) r.qaSign = r.fs || (dot(fw, face) < 0 ? -1 : 1);
        fw = { x: fw.x * r.qaSign, y: fw.y * r.qaSign, z: fw.z * r.qaSign };
        for (const s of ['Left', 'Right']) { const a = P(r, s + 'UpLeg'), b = P(r, s + 'Leg'), c = P(r, s + 'Foot'), m = { x: (a.x + c.x) / 2, y: (a.y + c.y) / 2, z: (a.z + c.z) / 2 };
          const kd = r.t > 0.05 ? dot(sub(b, m), fw) : 0; if (kd < worstKnee) { worstKnee = kd; kneeAt = `${v.id} ${zones[victims.indexOf(v)]} ${s} t${r.t.toFixed(2)} fs${r.fs} qa${r.qaSign}`; } }
        if (r.t > 0.05) for (const [s, a0, b0, c0, side] of [['L', 'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'leg'], ['R', 'RightUpLeg', 'RightLeg', 'RightFoot', 'leg'], ['L', 'LeftArm', 'LeftForeArm', 'LeftHand', 'arm'], ['R', 'RightArm', 'RightForeArm', 'RightHand', 'arm']]) {
          const a = P(r, a0), b = P(r, b0), c = P(r, c0), ab = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z), bc = Math.hypot(c.x - b.x, c.y - b.y, c.z - b.z), ac = Math.hypot(c.x - a.x, c.y - a.y, c.z - a.z);
          // sideways: how far the knee/elbow sits off the bending plane (the plane through the limb holding the body's forward)
          const sd = norm(cross(norm(sub(c, a)), side === 'leg' ? fw : fw)), m = { x: (a.x + c.x) / 2, y: (a.y + c.y) / 2, z: (a.z + c.z) / 2 }, lat = Math.abs(dot(sub(b, m), sd)) / (ab + bc);
          if (side === 'leg' && lat > worstSide) { worstSide = lat; sideAt = `${v.id} ${zones[victims.indexOf(v)]} ${b0} t${r.t.toFixed(2)}`; }
          const fold = ac / (ab + bc); if (fold < worstFold) { worstFold = fold; foldAt = `${v.id} ${zones[victims.indexOf(v)]} ${b0} t${r.t.toFixed(2)}`; }
        }
        let upA = norm(sub(P(r, 'Head'), P(r, 'Spine02'))), fa = norm(cross(sub(P(r, 'RightArm'), P(r, 'LeftArm')), upA)); fa = { x: fa.x * r.qaSign, y: fa.y * r.qaSign, z: fa.z * r.qaSign };
        for (const s of ['Left', 'Right']) { const a = P(r, s + 'Arm'), b = P(r, s + 'ForeArm'), c = P(r, s + 'Hand'), m = { x: (a.x + c.x) / 2, y: (a.y + c.y) / 2, z: (a.z + c.z) / 2 };
          const ed = r.t > 0.05 ? dot(sub(b, m), fa) : 0; if (ed > worstElbow) { worstElbow = ed; elbowAt = `${v.id} ${zones[victims.indexOf(v)]} ${s} t${r.t.toFixed(2)}`; } }
        // hand and foot speed over a tenth of a second: swaying, not a one-frame nudge off the ground
        if (r.t > 1.2) for (const n of ['LeftHand', 'RightHand', 'LeftFoot', 'RightFoot']) { const p = P(r, n), k = v.id + n + (r.id || (r.id = Math.random())), h = last.get(k) || [], q = h.length >= 6 ? h[h.length - 6] : null; h.push({ x: p.x, y: p.y, z: p.z }); last.set(k, h); if (q) { const sp = Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z) * 10; if (sp > lateSpeed) { lateSpeed = sp; lateAt = `${v.id} ${zones[victims.indexOf(v)]} ${n} t${r.t.toFixed(2)} y${p.y.toFixed(2)}`; } } }
      } }
    ok('Ragdoll knees never bend backwards (more than 4 cm)', frames > 100 && worstKnee > -0.04, { worstKnee: +worstKnee.toFixed(3), kneeAt, frames });
    ok('Ragdoll elbows never bend the wrong way (more than 4 cm)', worstElbow < 0.04, { worstElbow: +worstElbow.toFixed(3), elbowAt });
    ok('Ragdoll knees never bend out sideways (under 12% of the leg)', worstSide < 0.12, { worstSide: +worstSide.toFixed(3), sideAt });
    ok('Ragdoll arms and legs never fold up tight (hand-shoulder and foot-hip at least 55% of the limb)', worstFold > 0.55, { worstFold: +worstFold.toFixed(2), foldAt });
    ok('Ragdoll hands and feet settle (under 1.5 m/s over any 0.1 s after 1.2 s)', lateSpeed < 1.5, { lateSpeed: +lateSpeed.toFixed(2), lateAt });
    for (const v of victims) { v.alive = true; v.hp = v.max || 6; v.rag = null; }
  }
  // ---- Special attacks and the kill cam (Jacob: "slow down the action shots on the special attacks... we need a better kill cam") ----
  { park(); await tick(120);
    const g = D.game, c = U('cole'), t = D.units.find(u => u.side === 'l' && u.alive);
    g.over = false; g.side = 'o'; g.busy = false; g.auto = false;
    place(c, 8, 8); place(t, 8, 3); c.ammo = 4; c.ap = 2; c.alive = true; t.hp = 99; t.alive = true; await tick(10);
    D.select('cole'); D.target(t.id);
    const done = D.act('fan'); let lastAmmo = c.ammo, lastAt = -1, gaps = [], f = 0, onT = 0, slowF = 0, firing = 0;
    for (; f < 60 * 14 && c.ammo > 0; f++) { D.tick(1 / 60); if (f % 2 === 0) await new Promise(r => setTimeout(r, 0));
      const cs = D.camState();
      if (c.ammo < 4) { firing++; if (cs.track === t.id && cs.pos && Math.hypot(cs.look.x - t.g.position.x, cs.look.z - t.g.position.z) < 1.2 && Math.hypot(cs.pos.x - t.g.position.x, cs.pos.z - t.g.position.z) < 5) onT++; if (cs.slow < 0.6) slowF++; }
      if (c.ammo < lastAmmo) { if (lastAt >= 0) gaps.push((f - lastAt) / 60); lastAt = f; lastAmmo = c.ammo; } }
    await until(done);
    ok('Fan the hammer cuts to a close shot on the target for the volley', firing > 20 && onT / firing > 0.9, { onT, firing });
    ok('Fan the hammer only eases time (the crawl is saved for the kill)', slowF === 0, { slowF, firing });
    ok('Fanned shots come at least 0.45 s apart (each one reads)', gaps.length >= 2 && Math.min(...gaps) >= 0.45, { gaps: gaps.map(x => +x.toFixed(2)) });
    // a killing shot from a special attack: the camera stays on him, circles, and time crawls
    park(); await tick(60);
    const t2 = D.units.find(u => u.side === 'l' && u.alive && u !== t) || t;
    place(c, 8, 8); place(t2, 8, 5); c.ammo = 6; c.ap = 2; t2.hp = 1; g.busy = false; g.side = 'o'; await tick(10);
    D.select('cole'); D.target(t2.id);
    const done2 = D.act('fan'); let kc = null;
    for (let k = 0; k < 60 * 8 && !kc; k++) { D.tick(1 / 60); if (k % 2 === 0) await new Promise(r => setTimeout(r, 0)); if (!t2.alive) { const cs = D.camState(); kc = { ...cs, at: k }; } }
    let fell = 0; for (let k = 0; k < 40; k++) { D.tick(1 / 60); if (k % 2 === 0) await new Promise(r => setTimeout(r, 0)); const cs = D.camState(); if (cs.track === t2.id && !cs.orbit && cs.slow <= 0.4) fell++; }
    let home = 40; for (; home < 60 * 8 && (D.camState().beat || D.camState().cine); home++) { D.tick(1 / 60); if (home % 2 === 0) await new Promise(r => setTimeout(r, 0)); }
    await until(done2);
    ok('Kill cam holds one still shot of the man, in slow motion as he falls (Fallout 4 VATS)', kc && fell >= 30, { kc: kc && { beat: kc.beat, track: kc.track, slow: kc.slow, orbit: kc.orbit }, fell });
    ok('Kill cam is short: back at the table within 3 s of the kill', home / 60 <= 3, { seconds: +(home / 60).toFixed(2) });
    await tick(30); ok('The camera comes home after the kill cam', !D.camState().beat && !D.camState().cine, D.camState());
  }
  // ---- The telegraph pole in the street is half cover; the vault blast spares the gang ----
  { const pi = T.ti(8), pj = T.tj(-6.3);
    ok('The telegraph pole in the street is half cover', T.coverOf[T.K(pi, pj)] === 1 && T.blocked[T.K(pi, pj)] === 1, { pi, pj, cover: T.coverOf[T.K(pi, pj)] });
    const g = D.game, door = T.door(), m = U('mae'), l = D.units.find(u => u.side === 'l' && u.alive);
    park(); await tick(5);
    place(m, door[0] - 1, door[1]); place(l, door[0] + 1, door[1]); m.hp = 50; l.hp = 50; const mh = m.hp, lh = l.hp;
    g.over = false; g.side = 'l'; g.busy = false; g.vault = 1; g.reinf = true; g.posseAt = 99;
    await until(D.newRound());
    ok('The vault blast spares an outlaw beside the door', m.alive && m.hp === mh, { hp: m.hp });
    ok('The vault blast still catches a lawman beside the door', l.hp < lh, { hp: l.hp });
  }
  // ---- One man to a tile; a surrendered man cowers, holds his tile and can still be shot ----
  {   // (shared tiles in real play: balance.js counts them every game)
    const g = D.game, c = U('cole'), s = D.units.find(u => u.side === 'l' && u.alive && u.id !== 'sheriff');
    if (s) {
      park(); await tick(5);
      for (const u of [c, s]) { u.alive = true; u.down = false; u.rag = null; u.surrendered = false; }   // earlier checks may have downed and revived them
      place(c, 5, 10); place(s, 12, 10); s.hp = 2; c.ap = 2; c.ammo = 6; g.busy = false; g.round = Math.max(g.round, 2);
      // make him give up the way the game does: sheriff down, he's the last lawman and hurt
      const law = D.units.filter(u => u.side === 'l' && u.alive && u !== s); for (const u of law) u.alive = false;
      for (let n = 0; n < 12 && !s.surrendered; n++) { const p = D.checkSurrender(); await tick(120); await until(p); }
      for (const u of law) if (!u.down) u.alive = true;
      await tick(90);
      ok('A lawman can surrender (test setup)', s.surrendered, { surrendered: s.surrendered });
      ok('A surrendered man cowers: crouched and folded over', s.cur && /Crouch/.test(s.cur.getClip().name) && s.hunchW > 1, { clip: s.cur && s.cur.getClip().name, hunch: s.hunchW });
      const reach = T.reach(c, 20); ok('No one can walk onto a surrendered man\'s tile', !isFinite(reach.dist[T.K(s.i, s.j)]), null);
      ok('A surrendered man can still be shot', D.hitParts(c, s).p > 0, D.hitParts(c, s));
    }
  }
  // ---- The job opens unseen: no law fire until he's alerted; shots from hiding +15; spotted in the open up close ----
  { const g = D.game, c = U('cole'), l = D.units.find(u => u.side === 'l' && u.alive && !u.surrendered);
    park(); await tick(5);
    for (const u of D.units) if (u.side === 'l') u.surrendered = false;
    c.alive = true; c.down = false; l.alive = true; l.down = false;
    g.alarm = false; place(c, 5, 10); place(l, 9, 10); await tick(2);
    ok('A shot from hiding gets Ambush +15', part(c, l, 'Ambush') === 15, D.hitParts(c, l).parts);
    D.spotCheck(c);
    ok('Ending a move in the open within 6 tiles of a lawman gets him spotted', g.alarm === true, null);
    ok('Once spotted, no more Ambush', part(c, l, 'Ambush') === undefined, D.hitParts(c, l).parts);
    g.alarm = false; place(l, 17, 10); await tick(2); D.spotCheck(c);
    ok('Out past 6 tiles he stays unseen', g.alarm === false, null);
    // a whole law turn while unaware: nobody moves or shoots
    const hp = D.units.filter(u => u.side === 'o' && u.alive).map(u => u.hp), pos = D.units.filter(u => u.side === 'l' && u.alive).map(u => u.i + ',' + u.j).join(' ');
    const nLog = g.log.length; g.round = 1; g.side = 'o'; g.busy = false; g.over = false; g.posseAt = 99; g.vault = 0;
    await until(D.endTurn());
    const lawLines = g.log.slice(nLog).map(x => x.text).filter(t => /Shoots At|Moves|Quick Draw/.test(t) && !/^(Cole|Mae|Kid|Elias)/.test(t));
    ok('Unaware, the law holds still for its turn: no shots, no moves', !lawLines.length && D.units.filter(u => u.side === 'l' && u.alive).map(u => u.i + ',' + u.j).join(' ') === pos, lawLines);
    ok('Unaware, nobody in the gang is hurt', D.units.filter(u => u.side === 'o' && u.alive).map(u => u.hp).join() === hp.join(), null);
    ok('By the law\'s round-2 turn the alarm is up regardless', await (async () => { g.side = 'o'; g.busy = false; await until(D.endTurn()); return g.alarm; })(), g.log.slice(-4).map(x => x.text));
  }
  // ---- Gun handling: the gun hand closes round the grip, long guns rest in the left palm, revolvers stay in hand ----
  { park(); await tick(5);
    const V = D.camera.position.constructor, pose = async (u, key) => {
      const name = u.C[key]; if (!name || !u.acts[name]) return false;
      const aimP = /aim|owc/.test(key); u.aimGoal = aimP ? 1 : 0; if (aimP) u.aimAt.set(u.g.position.x, u.h * 0.7, u.g.position.z + 6);
      for (const a of Object.values(u.acts)) a.stop(); const act = u.acts[name]; act.reset(); act.setEffectiveWeight(1); act.play(); u.cur = act;
      await tick(40); return true; };
    const men = D.units.filter(u => u.alive && !u.surrendered && u.knR && u.muzzle.userData.holder.parent === u.hand),   // (a man revived by an earlier check left his gun on the ground)
      fist = [], palm = [], shown = [];
    for (const u of men) {
      u.g.rotation.y = 0; u.faceTo = 0;
      await pose(u, 'aim'); fist.push([u.id, +Math.abs(u.knR.rotation.x).toFixed(2)]);
      if (u.gun !== 'revolver') {
        const a = u.muzzle.parent.getWorldPosition(new V()), b = u.muzzle.getWorldPosition(new V()), lh = u.bones.LeftHand, sc = lh.getWorldScale(new V()).x;
        // the palm's face against the underside of the wood (the fore-end, measured from the gun's mesh), not the grip-muzzle line
        const p = lh.localToWorld(new V(0.015 / sc, 0.45 * u.knL.userData.L, 0)), ab = b.clone().sub(a), t = Math.max(0, Math.min(1, p.clone().sub(a).dot(ab) / ab.lengthSq()));
        palm.push([u.id, +p.distanceTo(D.foreEnd(u.muzzle.parent, t * ab.length())).toFixed(3), +t.toFixed(2)]);
      } else for (const key of ['cover', 'reload']) { await pose(u, key); shown.push([u.id, key, u.muzzle.userData.holder.visible]); }
      u.aimGoal = 0;
    }
    ok('Every gun hand closes round the grip (knuckles curled over 1 rad)', fist.length && fist.every(f => f[1] > 1), fist);
    ok('Long guns rest in the left palm (within 3 cm of the wood, on the fore-end)', palm.length && palm.every(p => p[1] < 0.03 && p[2] > 0.2 && p[2] < 0.8), palm);
    ok('A revolver stays in his hand in cover and reloading', shown.length && shown.every(x => x[2]), shown);
  }
  // ---- Combat log and buttons ----
  ok('The combat log names shooter, target, odds and result', D.game.log.some(l => /^Cole Shoots At Sheriff Hale \(\d+%\): (Miss|Hit|Critical|Head Shot)/.test(l.text)), D.game.log.slice(-3).map(l => l.text));
  ok('The combat log records moves, dynamite and the posse', ['Moves', 'Throws Dynamite', 'Posse Rides In'].every(w => D.game.log.some(l => l.text.includes(w))), null);
  D.game.auto = false;
  return out;
}
