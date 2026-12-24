/* JSS Nav: a floor map built from the scenery itself, and routes that stay clear of it.
   const N = createNav({ THREE, solids, skip, open: [{ x, z, r }] })   open = doorways that are drawn shut but swing (always walkable)
   near: [[x, z], ...] = only map scenery within 4 m of these
   N.gap(x, z)            metres to the nearest thing a body would touch (0 = inside it, up to 0.6)
   N.line(a, b)           the tightest gap along a straight walk
   N.route(a, b)          [[x, z], ...] from a to b (b included), rounding every obstacle; null if there is no way
   N.near(x, z, gap, max) the closest spot with that much room
   N.floor(x, z)          height of the ground or porch there
   decks: [{ x, z, y }] = a spot on each raised porch; the map finds how far each one reaches. What counts as in the way is anything between knee and hat height above the floor. */
export function createNav({ THREE, solids, skip, open = [], decks = [], cell = 0.1, low = 0.38, high = 1.7, reach = 0.6, near: want = null }) {
  const bins = new Map(), deck = new Map(), LOW = Math.ceil(low * 10), bin = y => Math.round(y * 10), base = decks.length ? 0.1 : low, hit = { has: k => { const b = bins.get(k); if (!b) return false; const d = deck.get(k); return (b >> (d === undefined ? LOW : bin(d) + 3)) !== 0; } }, K = (i, j) => (i + 32768) * 65536 + (j + 32768), c = v => Math.round(v / cell), R = Math.round(reach / cell);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3(), box = new THREE.Box3();
  for (const m of new Set(solids)) { if (!m.isMesh || m.isInstancedMesh || m.isSkinnedMesh || skip && skip(m)) continue; m.updateWorldMatrix(true, false); if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); box.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld); if (box.max.y < base || box.min.y > high || want && !want.some(q => q[0] > box.min.x - 4 && q[0] < box.max.x + 4 && q[1] > box.min.z - 4 && q[1] < box.max.z + 4)) continue;
    const p = m.geometry.attributes.position, ix = m.geometry.index, n = ix ? ix.count : p.count, W = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) a.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld).toArray(W, i * 3);
    for (let t = 0; t < n; t += 3) { const A = (ix ? ix.getX(t) : t) * 3, B = (ix ? ix.getX(t + 1) : t + 1) * 3, C = (ix ? ix.getX(t + 2) : t + 2) * 3; if (Math.max(W[A + 1], W[B + 1], W[C + 1]) < base || Math.min(W[A + 1], W[B + 1], W[C + 1]) > high) continue;
      a.fromArray(W, A); b.fromArray(W, B).sub(a); d.fromArray(W, C).sub(a); const L = Math.max(b.length(), d.length(), b.distanceTo(d)), s = Math.min(400, Math.max(1, Math.ceil(L / (cell * 0.7))));
      for (let i = 0; i <= s; i++) for (let j = 0; j <= s - i; j++) { const u = i / s, v = j / s, y = a.y + b.y * u + d.y * v; if (y < base || y > high) continue; const k = K(c(a.x + b.x * u + d.x * v), c(a.z + b.z * u + d.z * v)); bins.set(k, (bins.get(k) || 0) | (1 << bin(y))); } } }
  for (const o of open) for (let i = -Math.ceil(o.r / cell); i <= o.r / cell; i++) for (let j = -Math.ceil(o.r / cell); j <= o.r / cell; j++) if (Math.hypot(i, j) * cell <= o.r) bins.delete(K(c(o.x) + i, c(o.z) + j));
  /* a porch: every spot joined to the given one that has a floor at its height */
  for (const D of decks) { const lv = 7 << (bin(D.y) - 1), Q = [[c(D.x), c(D.z), 0]], seen = new Set([K(c(D.x), c(D.z))]); while (Q.length) { const [i, j, miss] = Q.pop(), k = K(i, j), on = ((bins.get(k) || 0) & lv) !== 0; if (!on && miss > 6) continue; if (on || miss) deck.set(k, D.y); for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const kk = K(i + x, j + y); if (seen.has(kk) || Math.hypot(i + x - c(D.x), j + y - c(D.z)) > 90) continue; const n = ((bins.get(kk) || 0) & lv) !== 0; if (!n && on && miss === 0 && Q.length) { if (Math.hypot(i + x - c(D.x), j + y - c(D.z)) > 7) continue; } seen.add(kk); Q.push([i + x, j + y, n ? 0 : miss + 1]); } } }
  const floor = (x, z) => deck.get(K(c(x), c(z))) || 0;
  const G = new Map(), gapC = (i, j) => { const k = K(i, j); let g = G.get(k); if (g !== undefined) return g; g = reach; for (let x = -R; x <= R; x++) for (let y = -R; y <= R; y++) { const h = Math.hypot(x, y) * cell; if (h < g && hit.has(K(i + x, j + y))) g = h; } G.set(k, g); return g; };
  const gap = (x, z) => gapC(c(x), c(z));
  function line(p, q) { const L = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.ceil(L / (cell * 0.8))); let g = reach; for (let i = 0; i <= n; i++) g = Math.min(g, gap(p[0] + (q[0] - p[0]) * i / n, p[1] + (q[1] - p[1]) * i / n)); return g; }
  function near(x, z, want = 0.34, max = 1.2) { let best = null, bd = 1e9; const n = Math.ceil(max / cell); for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) { const h = Math.hypot(i, j) * cell; if (h < bd && h <= max && gapC(c(x) + i, c(z) + j) >= want) { bd = h; best = [(c(x) + i) * cell, (c(z) + j) * cell]; } } return best; }
  /* A*, dearer the closer it hugs a wall; then pull the string tight */
  function route(p, q, { body = 0.24, like = 0.45, far = 7 } = {}) {
    const S = gap(...p) >= body ? p : near(p[0], p[1], body, 0.9), E = gap(...q) >= body ? q : near(q[0], q[1], body, 0.9); if (!S || !E) return null;
    const si = c(S[0]), sj = c(S[1]), ei = c(E[0]), ej = c(E[1]), x0 = Math.min(si, ei) - far / cell, x1 = Math.max(si, ei) + far / cell, y0 = Math.min(sj, ej) - far / cell, y1 = Math.max(sj, ej) + far / cell;
    const open = [[0, si, sj]], cost = new Map([[K(si, sj), 0]]), from = new Map(), done = new Set(); let found = false;
    const push = e => { open.push(e); let i = open.length - 1; while (i) { const h = i - 1 >> 1; if (open[h][0] <= open[i][0]) break; [open[h], open[i]] = [open[i], open[h]]; i = h; } }, pop = () => { const t = open[0], l = open.pop(); if (open.length) { open[0] = l; let i = 0; for (;;) { let m = i; for (const h of [2 * i + 1, 2 * i + 2]) if (h < open.length && open[h][0] < open[m][0]) m = h; if (m === i) break; [open[m], open[i]] = [open[i], open[m]]; i = m; } } return t; };
    while (open.length) { const [, i, j] = pop(), k = K(i, j); if (done.has(k)) continue; done.add(k); if (i === ei && j === ej) { found = true; break; } const g0 = cost.get(k);
      for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) { if (!x && !y) continue; const a = i + x, b = j + y; if (a < x0 || a > x1 || b < y0 || b > y1) continue; const g = gapC(a, b); if (g < body) continue; const kk = K(a, b), n = g0 + Math.hypot(x, y) * (1 + Math.max(0, like - g) * 5); if (n < (cost.get(kk) ?? 1e9)) { cost.set(kk, n); from.set(kk, [i, j]); push([n + Math.hypot(a - ei, b - ej), a, b]); } } }
    if (!found) return null; const P = [[ei, ej]]; while (from.has(K(...P[0]))) { P.unshift(from.get(K(...P[0]))); if (P.length > 4000) return null; } const W = P.map(([i, j]) => [i * cell, j * cell]); W[W.length - 1] = [...E];
    const O = S === p ? [] : [[...S]], tight = (m, n) => { let g = reach; for (let i = m; i <= n; i++) g = Math.min(g, gap(...W[i])); return g; }; let at = 0; while (at < W.length - 1) { let n = W.length - 1; while (n > at + 1 && line(W[at], W[n]) < Math.min(tight(at, n) - 0.001, 0.36)) n--; O.push(W[n]); at = n; } return O;
  }
  return { gap, line, near, route, floor, cells: bins.size, decks: deck.size };
}
