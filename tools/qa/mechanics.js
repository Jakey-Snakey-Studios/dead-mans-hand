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
  park();

  // ---- Odds ----
  const fc = coverSpot(2), hc = coverSpot(1);
  ok('Found a full-cover and a half-cover test spot', fc && hc, { fc, hc });
  if (fc) {
    place(sher, ...fc); place(cole, fc[0] + 6, fc[1]);
    ok('Full cover facing the shooter: −40', part(cole, sher, 'Full Cover') === -40, D.hitParts(cole, sher).parts);
    place(cole, fc[0] - 6, fc[1]);
    ok('Shooter behind him: Flanked, no cover', part(cole, sher, 'Flanked') !== undefined && part(cole, sher, 'Full Cover') === undefined, D.hitParts(cole, sher).parts);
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
    place(cole, hc[0] + 2, hc[1] + 1);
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
    // Overwatch: the watcher fires on a lawman who moves in sight, once
    await tick(60); park(); dep.hp = 99;
    place(cole, i, j); place(dep, i + 7, j + 1); ready(cole); cole.ammo = 6; D.target(null);
    await until(D.act('overwatch'));
    ok('Overwatch: on watch, turn spent, gun up', cole.ow && cole.ap === 0 && cole.owAim, { ow: cole.ow, ap: cole.ap, owAim: cole.owAim });
    D.game.side = 'l'; un = rig(0.99);
    await until(D.move(dep.id, i + 5, j + 1)); un();
    ok('Overwatch: fires when a lawman moves in sight, then stands down', cole.ammo === 5 && !cole.ow, { ammo: cole.ammo, ow: cole.ow });
    // Dynamite: 4 damage inside the blast, nothing outside, outlaws included
    park(); await tick(30);
    const live = D.units.filter(u => u.side === 'l' && u.alive);
    const [l1, l2] = live; if (l1 && l2) {
      place(kid, i, j); place(l1, i + 8, j); place(l2, i + 8, j + 5); place(mae, i + 9, j + 1); ready(kid); kid.ap = 2; l1.hp = l2.hp = mae.hp = 20;
      await until(D.throwAt(kid.id, i + 8, j));
      ok('Dynamite: −4 in the blast, none outside', l1.hp === 16 && l2.hp === 20, { inBlast: l1.hp, outside: l2.hp });
      ok('Dynamite: hurts outlaws caught in the blast too', mae.hp === 16, { mae: mae.hp });
      ok('Dynamite: uses the turn', kid.ap === 0, { ap: kid.ap });
    }
  }
  return out;
}
