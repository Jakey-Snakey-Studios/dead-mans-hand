// Dead Man's Hand: Saloon Standoff checks. Load index.html?job=saloon on the local server, then before starting:
//   await (await import('/tools/qa/saloon.js')).run()
// It starts the job itself, plays the opening draw and checks the job's own rules. Returns [{ name, pass, got }].
// It changes the game state: reload the page afterwards.
export async function run() {
  const D = window.__dmh, T = D.tiles, U = id => D.units.find(u => u.id === id), out = [];
  const ok = (name, pass, got) => out.push({ name, pass: !!pass, got });
  const tick = async n => { for (let k = 0; k < n; k++) { D.tick(1 / 60); if (k % 3 === 0) await new Promise(r => setTimeout(r, 0)); } };
  const until = async (p, max = 60 * 40) => { let done = false, val; p.then(v => { done = true; val = v; }, e => { done = true; val = 'ERR ' + e.message; }); for (let k = 0; k < max && !done; k++) { D.tick(1 / 60); if (k % 3 === 0) await new Promise(r => setTimeout(r, 0)); } return done ? val : 'TIMEOUT'; };
  const rig = v => { const r = Math.random; Math.random = () => v; return () => { Math.random = r; }; };
  const place = (u, i, j) => { u.i = i; u.j = j; u.g.position.set(T.tx(i), 0, T.tz(j)); u.g.updateMatrixWorld(true); };
  const ready = u => { D.game.side = 'o'; D.game.busy = false; D.game.over = false; u.ap = 2; D.select(u.id); };
  const errs = []; const onErr = e => errs.push(String(e.message || e.reason)); addEventListener('error', onErr); addEventListener('unhandledrejection', onErr);

  ok('The saloon is a 14 x 10 room', T.NX === 14 && T.NZ === 10, [T.NX, T.NZ]);
  ok('Face to face: no unseen opening', D.game.alarm === true, D.game.alarm);
  const boss = D.units.find(u => u.boss);
  ok('Marshal Crowe sits across the card table from Cole', boss && boss.name === 'Marshal Crowe' && Math.abs(boss.j - U('cole').j) === 2 && boss.i === U('cole').i, boss && [boss.i, boss.j]);

  // ---- The opening: the last hand, then a free Dead Eye
  D.manual(true); D.start(); await tick(60 * 6);
  ok('The draw opens a free Dead Eye for Cole', D.deadEye.on && D.game.sel && D.game.sel.id === 'cole' && !D.game.busy, { on: D.deadEye.on, sel: D.game.sel && D.game.sel.id, busy: D.game.busy });
  // mark the marshal (Cole), then Mae's best shot (tap her poster first)
  const mt = D.units.filter(u => u.side === 'l' && u.alive && !u.boss).sort((a, b) => D.hitChance(U('mae'), b) - D.hitChance(U('mae'), a))[0];
  D.tapEnemy(boss.id); D.select('mae'); D.tapEnemy(mt.id);
  ok('Two marks, by two outlaws', D.deadEye.marks.length === 2 && new Set(D.deadEye.by.values()).size === 2, D.deadEye.marks.map(m => m.id));
  let un = rig(0.01); boss.hp = 1; mt.hp = 1;
  // only the draw is rigged to hit; their answer is left to chance. Rigged until both marks are down (up to 12 s): a fixed
  // 4 s let the marshal's shot land after the rig ended one run in five, and the dice then missed him
  const fire = D.deadEyeFire(); let drawT = 0; while (drawT < 60 * 12 && (boss.alive || mt.alive)) { await tick(10); drawT += 10; } un();
  out.drawSecs = drawT / 60;
  for (const u of D.units) if (u.side === 'o') u.hp = 99;      // nobody of ours dies to the answer, so the rest can run
  await until(fire);
  ok('Both marks drop', !boss.alive && !mt.alive, { boss: boss.alive, [mt.id]: mt.alive });
  ok('The marshal down opens the pot', D.game.vault === 2, D.game.vault);
  ok('The draw is the whole opening volley: then they answer, and round 2 is ours', D.game.round === 2 && D.game.side === 'o' && D.game.log.some(l => l.text === 'Round 1 · Lawmen'), { round: D.game.round, side: D.game.side });
  for (const u of D.units) if (u.side === 'o') u.hp = 8;

  // ---- Flip a table: 1 action, full cover on its tile, and it breaks under fire
  const kid = U('kid'), tbl = D.props().find(p => p.o.flip && p.name === 'saloon_table' && p.alive);
  const c = tbl.box.getCenter(new D.THREE.Vector3()), ti = T.ti(c.x), tj = T.tj(c.z);
  let spot = null; for (const [a, b] of [[-1, 0], [1, 0], [0, 1], [0, -1]]) { const i = ti + a, j = tj + b; if (i >= 0 && j >= 0 && i < T.NX && j < T.NZ && !T.blocked[T.K(i, j)] && !D.units.some(u => u.alive && u.i === i && u.j === j)) { spot = [i, j]; break; } }
  place(kid, ...spot); ready(kid);
  const obj = D.objective(kid.id);
  ok('Next to a table: Flip Table is offered', obj && obj.id === 'flip', obj && obj.label);
  await until(D.act('objective'));
  ok('Flipping costs 1 action', kid.ap === 1, kid.ap);
  ok('The flipped table is full cover on its own tile', tbl.flipped && T.coverOf[T.K(ti, tj)] === 2 && T.blocked[T.K(ti, tj)] === 1, { flipped: tbl.flipped, cover: T.coverOf[T.K(ti, tj)] });
  { const e = tbl.box.getCenter(new D.THREE.Vector3()), off = Math.hypot(e.x - T.tx(ti), e.z - T.tz(tj));   // Jacob: it "flipped to the next tile"
    ok('The flipped table stays on its own tile (its middle within 0.35 m of the tile centre)', off < 0.35 && T.ti(e.x) === ti && T.tj(e.z) === tj, +off.toFixed(2)); }
  ok('Lying on its side, not standing', Math.abs(tbl.g.quaternion.angleTo(new D.THREE.Quaternion())) > 1.2, tbl.g.quaternion.angleTo(new D.THREE.Quaternion()).toFixed(2));
  ok('A flipped table is not offered again', !D.objective(kid.id) || D.objective(kid.id).p !== tbl, D.objective(kid.id) && D.objective(kid.id).label);
  D.chip(tbl); D.chip(tbl); D.chip(tbl);
  ok('Three hits break a flipped table', !tbl.alive && T.coverOf[T.K(ti, tj)] === 0, { alive: tbl.alive, cover: T.coverOf[T.K(ti, tj)] });

  // ---- The pot, then the front doors
  const door = T.door(), cole = U('cole');
  const near = [[door[0], door[1] + 1], [door[0], door[1] - 1], [door[0] - 1, door[1]]].find(([i, j]) => !T.blocked[T.K(i, j)] && !D.units.some(u => u.alive && u !== cole && u.i === i && u.j === j));
  place(cole, ...near); ready(cole);
  ok('Next to the pot: Grab The Pot', D.objective(cole.id) && D.objective(cole.id).id === 'loot', D.objective(cole.id) && D.objective(cole.id).label);
  await until(D.act('objective'));
  ok('The pot is $1,800 and taken', D.game.vault === 3 && D.game.loot === 1800, { vault: D.game.vault, loot: D.game.loot });
  ok('No win yet with men still standing', !D.game.over, D.game.over);
  const ex = T.exit();
  place(kid, ex[0], ex[1] + 1); ready(kid);
  ok('Only the man with the pot can walk out', !D.objective(kid.id) || D.objective(kid.id).id !== 'ride', D.objective(kid.id) && D.objective(kid.id).label);
  place(kid, 12, 8);
  place(cole, ex[0] + 1, ex[1]); ready(cole);
  ok('At the front doors: Walk Out', D.objective(cole.id) && D.objective(cole.id).id === 'ride', D.objective(cole.id) && D.objective(cole.id).label);

  // ---- The marshal's men come in the back door
  D.game.posseAt = D.game.round; const n0 = D.units.length;
  await until(D.posse());
  const men = D.units.slice(n0);
  ok('More men come in: two of them', men.length === 2, men.map(u => u.id));
  ok('Through the back door, inside the room', men.every(u => u.i === T.NX - 1 && u.alive), men.map(u => [u.i, u.j]));

  // the carrier falls: the pot drops on his tile, and comes back up
  place(cole, ex[0] + 2, ex[1]); await until(D.kill('cole', 'heavy'));
  ok('The carrier goes down: the pot drops where he fell', D.game.vault === 2 && T.door()[0] === ex[0] + 2 && T.door()[1] === ex[1] && D.game.loot === 0, { vault: D.game.vault, door: T.door(), loot: D.game.loot });
  place(kid, ex[0] + 2, ex[1] + 1); ready(kid);
  ok('Anyone can pick it back up', D.objective(kid.id) && D.objective(kid.id).id === 'loot', D.objective(kid.id) && D.objective(kid.id).label);
  await until(D.act('objective'));
  place(kid, ex[0] + 1, ex[1]); ready(kid);
  await until(D.act('objective'));
  ok('Walking out with the pot wins', D.game.over && document.querySelector('#endT').textContent === 'Pot Taken', { over: D.game.over, t: document.querySelector('#endT').textContent });
  ok('The end card tells the saloon story', /Gilded Spur/.test(document.querySelector('#endS').textContent), document.querySelector('#endS').textContent);

  removeEventListener('error', onErr); removeEventListener('unhandledrejection', onErr);
  ok('No errors', !errs.length, errs);
  return out;
}
