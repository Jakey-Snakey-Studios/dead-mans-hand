// Dead Man's Hand: pacing check. The bots play both sides and this counts real seconds (60 ticks = 1 s, whatever slow
// motion does to the game clock) for each side's turn, and per shot and per move from the log.
// Run in the game page (local server), before starting:  await (await import('/tools/qa/pace.js')).run({ secs: 300 })
export async function run({ secs = 300 } = {}) {
  const D = window.__dmh; D.manual(true); await D.start(); D.skipIntro();
  for (let k = 0; k < 120; k++) D.tick(1 / 60);
  D.auto(true);
  const turns = [], log = D.game.log; let side = D.game.side, t0 = 0, f = 0, seen = log.length;
  const ev = { shots: 0, moves: 0 };
  for (; f < secs * 60 && !D.game.over; f++) {
    D.tick(1 / 60); if (f % 3 === 0) await new Promise(r => setTimeout(r, 0));
    for (; seen < log.length; seen++) { const x = log[seen].text || ''; if (/Moves/.test(x)) ev.moves++; if (/\(\d+%/.test(x)) ev.shots++; }
    if (D.game.side !== side) { turns.push({ side, round: D.game.round, secs: +((f - t0) / 60).toFixed(1) }); side = D.game.side; t0 = f; }
  }
  const sum = s => +turns.filter(t => t.side === s).reduce((a, t) => a + t.secs, 0).toFixed(1);
  return { over: D.game.over, rounds: D.game.round, total: +(f / 60).toFixed(1), outlaws: sum('o'), lawmen: sum('l'),
    perRound: +(f / 60 / Math.max(1, D.game.round)).toFixed(1), ...ev, turns };
}
