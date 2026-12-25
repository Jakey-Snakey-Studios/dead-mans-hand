/* JSS Ragdoll: physics bodies for characters on the studio's 24-bone rig (three.js r170), with muscles, on Rapier 3D (Apache 2.0, bundled in lib/rapier).
   const R = await createRagdolls({ THREE, solids, skip }); returns null if physics can't load, and the game keeps its recorded falls.
   R.track(e)                       call each frame while the death clip plays, so the body keeps the speed it already had
   R.start(e, { dir, point, force, tone }) or { blast: Vector3 }   hand the man over to physics. tone 1 = shot in the body: his muscles hold a moment, then give; 0 = a head shot, he drops like a sack
   R.follow(e, dt, advance)         a powered fall: start with { clip: true }, then call this each frame (with blast, or air: true for a rider, he flies free and only his joints follow the recording). advance(dt) moves the recorded fall on and returns how much of it has played, 0 to 1; the bodies are driven along it, knocked by the shot, and let go as he lands
   R.hit(e, point, dir, force)      shoot him again on the way down
   R.step(dt)                       once a frame, before the men are updated;  R.pose(e) puts his bones where the bodies are
   R.free(e)                        give the skeleton back to the animations
   e needs { g, bones }. The state lives in e.rag. */
const LIMBS = [
  ['pelvis', 'Hips', 12, 0.12], ['chest', 'Spine02', 24, 0.135], ['head', 'Head', 5, 0.105],
  ['LA', 'LeftArm', 2.6, 0.05], ['LF', 'LeftForeArm', 2.0, 0.042], ['RA', 'RightArm', 2.6, 0.05], ['RF', 'RightForeArm', 2.0, 0.042],
  ['LT', 'LeftUpLeg', 8, 0.075], ['LS', 'LeftLeg', 4.5, 0.055], ['RT', 'RightUpLeg', 8, 0.075], ['RS', 'RightLeg', 4.5, 0.055],
  ['LH', 'LeftHand', 0.6, 0.036], ['RH', 'RightHand', 0.6, 0.036], ['LO', 'LeftFoot', 1.2, 0.042], ['RO', 'RightFoot', 1.2, 0.042]];
/* every limb has its own collision bit, so arms, legs and other bodies knock into each other; pairs that share a joint, or sit against each other, don't */
const BIT = {}; LIMBS.forEach((l, i) => { BIT[l[0]] = 2 << i; });
const NEAR = ['pelvis chest', 'pelvis head', 'pelvis A', 'pelvis T', 'chest head', 'chest A', 'chest T', 'head A', 'A F', 'A H', 'F H', 'T S', 'T O', 'S O', 'T T'].map(p => p.split(' '));
const kindOf = k => k.length === 2 ? k[1] : k, GROUPS = {}; for (const [k] of LIMBS) { let f = 1; for (const [q] of LIMBS) { const a = kindOf(k), b = kindOf(q), same = k.length < 2 || q.length < 2 || k[0] === q[0] || a.length > 1 || b.length > 1 || a === 'T' && b === 'T'; if (!(same && NEAR.some(([x, y]) => x === a && y === b || x === b && y === a))) f |= BIT[q]; } GROUPS[k] = ((BIT[k] << 16) | f) >>> 0; }
export async function createRagdolls({ THREE, solids, skip }) {
  let RP; try { RP = await import('./rapier/rapier.js'); await RP.init(); } catch (err) { console.info('ragdolls off:', err.message); return null; }
  const V3 = THREE.Vector3, Q4 = THREE.Quaternion, world = new RP.World({ x: 0, y: -9.81, z: 0 }), live = new Set();
  const gStatic = ((1 << 16) | 0xfffe) >>> 0; world.numSolverIterations = 6;
  /* bodies don't need every rivet: snap a detailed model to a 5 cm grid and drop the triangles that vanish (30,000-triangle tables cost 20 ms a step) */
  function coarse(P, I, g) { const id = new Map(), V = [], map = new Uint32Array(P.length / 3); for (let i = 0; i < map.length; i++) { const x = Math.round(P[i * 3] / g), y = Math.round(P[i * 3 + 1] / g), z = Math.round(P[i * 3 + 2] / g), k = x + ',' + y + ',' + z; let j = id.get(k); if (j === undefined) { j = V.length / 3; id.set(k, j); V.push(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); } map[i] = j; }
    const O = [], seen = new Set(), N = V.length / 3; for (let i = 0; i < I.length; i += 3) { const a = map[I[i]], b = map[I[i + 1]], c = map[I[i + 2]]; if (a === b || b === c || a === c) continue; const [l, m, h] = [a, b, c].sort((q, w) => q - w), k = (l * N + m) * N + h; if (seen.has(k)) continue; seen.add(k); O.push(a, b, c); }
    return [new Float32Array(V), new Uint32Array(O)]; }
  /* what a falling limb pays for is triangles per patch, not in total: the most in any half-metre cube */
  function dense(V, I) { const n = new Map(); let top = 0; for (let i = 0; i < I.length; i += 3) { const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3, k = Math.floor((V[a] + V[b] + V[c]) / 1.5) + ',' + Math.floor((V[a + 1] + V[b + 1] + V[c + 1]) / 1.5) + ',' + Math.floor((V[a + 2] + V[b + 2] + V[c + 2]) / 1.5), q = (n.get(k) || 0) + 1; n.set(k, q); if (q > top) top = q; } return top; }
  let tris = 0; const heavy = [];
  { const v = new V3(); world.createCollider(RP.ColliderDesc.cuboid(400, 0.5, 400).setTranslation(0, -0.5, 0).setCollisionGroups(gStatic).setFriction(0.9));
    for (const m of new Set(solids)) { if (!m.isMesh || m.isInstancedMesh || m.isSkinnedMesh || skip && skip(m)) continue; m.updateWorldMatrix(true, false);
      const p = m.geometry.attributes.position, ix = m.geometry.index, n = ix ? ix.count : p.count; if (n < 3 || n > 240000) continue;
      const P = new Float32Array(p.count * 3), I = new Uint32Array(n); for (let i = 0; i < p.count; i++) v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld).toArray(P, i * 3); for (let i = 0; i < n; i++) I[i] = ix ? ix.getX(i) : i;
      let T = [P, I], d = dense(P, I), g = 0; const d0 = d; for (g = 0.05; d > 90 && g < 0.26; g *= 1.45) { T = coarse(P, I, g); d = dense(...T); } if (T[1].length < 3) continue; if (d0 > 90) heavy.push([m.name || (m.parent && m.parent.name), d0, d, T[1].length / 3]);
      try { world.createCollider(RP.ColliderDesc.trimesh(T[0], T[1]).setCollisionGroups(gStatic).setFriction(0.8)); tris += T[1].length / 3; } catch {} } }
  world.timestep = 1 / 60; for (let i = 0; i < 3; i++) world.step();   /* the first step sorts every wall and crate: do it behind the loading screen, not on the first death */
  const wp = (e, n) => e.bones[n].getWorldPosition(new V3());
  const basis = (y, x) => { const Y = y.clone().normalize(), Z = new V3().crossVectors(x, Y).normalize(), X = new V3().crossVectors(Y, Z); return new Q4().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z)); };
  /* the eleven bodies as the skeleton stands now: a frame each, y along the limb, x along the joint's hinge */
  function shape(e) {
    e.g.updateMatrixWorld(true); const p = {}; for (const n of ['Hips', 'Spine02', 'neck', 'Head', 'LeftArm', 'LeftForeArm', 'LeftHand', 'RightArm', 'RightForeArm', 'RightHand', 'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'LeftToeBase', 'RightUpLeg', 'RightLeg', 'RightFoot', 'RightToeBase']) p[n] = wp(e, n);
    const side = p.LeftUpLeg.clone().sub(p.RightUpLeg).normalize(), out = {}, set = (k, a, b, x) => { const d = b.clone().sub(a), L = Math.max(0.05, d.length()); out[k] = { a, b, L, c: a.clone().addScaledVector(d, 0.5), q: basis(d, x) }; };
    const hipMid = p.LeftUpLeg.clone().add(p.RightUpLeg).multiplyScalar(0.5), up = p.neck.clone().sub(p.Spine02).normalize();
    set('pelvis', hipMid, p.Spine02, side); set('chest', p.Spine02, p.neck, p.LeftArm.clone().sub(p.RightArm).normalize());
    set('head', p.neck, p.Head.clone().addScaledVector(p.Head.clone().sub(p.neck).normalize().lerp(up, 0.3), 0.17), side);
    for (const S of ['Left', 'Right']) { const c = S[0], A = p[S + 'Arm'], E = p[S + 'ForeArm'], H = p[S + 'Hand'], U = p[S + 'UpLeg'], K = p[S + 'Leg'], F = p[S + 'Foot'];
      let ax = E.clone().sub(A).normalize().cross(H.clone().sub(E).normalize()); if (ax.length() < 0.12) ax = side.clone().negate(); ax.normalize(); set(c + 'A', A, E, ax); set(c + 'F', E, H, ax); { const k = e.bones[S + 'HandMiddle1'] || e.bones[S + 'HandIndex1'], d = k ? k.getWorldPosition(new V3()).sub(H) : H.clone().sub(E); set(c + 'H', H, H.clone().addScaledVector(d.normalize(), 0.15), ax); }
      let kx = K.clone().sub(U).normalize().cross(F.clone().sub(K).normalize()); if (kx.length() < 0.12 || kx.dot(side) < 0) kx = side.clone(); kx.normalize(); set(c + 'T', U, K, kx); set(c + 'S', K, F, kx); { const d = p[S + 'ToeBase'].clone().sub(F); set(c + 'O', F, F.clone().addScaledVector(d.clone().normalize(), d.length() + 0.07), kx); } }
    return out;
  }
  function track(e, dt) { if (dt < 1e-4) return; e.ragPrev = { s: shape(e), dt }; }
  function start(e, o = {}) {
    if (e.rag) free(e); const s = shape(e), pr = e.ragPrev, rag = { b: {}, t: 0, still: 0, done: false, low: false, save: [], cones: [], limp: 0, tone: o.blast ? 0.12 : o.tone ?? 1, J: [], pin: o.clip && !o.blast && !o.air ? 1 : 0, clip: !!o.clip, air: !!(o.blast || o.air), drive: o.clip && (o.blast || o.air) ? 0.3 : 0, hurt: {}, shove: new V3() }; e.ragPrev = null;
    e.g.traverse(n => { if (n.isBone) rag.save.push([n, n.position.clone(), n.quaternion.clone()]); if (n.isSkinnedMesh) n.frustumCulled = false; });
    const blast = o.blast, mid = s.chest.c;
    /* a blast lifts the whole man, turns him over in the air and throws his arms and legs about */
    let push = null, spin = null; if (blast) { push = mid.clone().sub(blast).setY(0); if (push.lengthSq() > 1e-4) push.normalize(); if (o.dir) push.addScaledVector(o.dir.clone().setY(0), 0.55); if (push.lengthSq() < 1e-3) push.set(0, 0, -1); push.normalize(); spin = new V3(0, 1, 0).cross(push).multiplyScalar(o.clip ? 1.5 + Math.random() * 1.3 : 3.4 + Math.random() * 2.4); spin.y = (Math.random() - 0.5) * (o.clip ? 2.4 : 5); push.multiplyScalar(2.6 + 2.6 * Math.max(0, 1 - mid.distanceTo(blast) / 3)); push.y = 4 + Math.random() * 0.9; }
    for (const [k, bone, mass, r] of LIMBS) { const q = s[k], v = new V3(), w = new V3();
      if (pr && pr.s[k]) { v.subVectors(q.c, pr.s[k].c).divideScalar(pr.dt).clampLength(0, 3.5); const dq = q.q.clone().multiply(pr.s[k].q.clone().invert()); if (dq.w < 0) dq.set(-dq.x, -dq.y, -dq.z, -dq.w); w.set(dq.x, dq.y, dq.z).multiplyScalar(2 / pr.dt).clampLength(0, 6); }
      if (o.vel) v.add(o.vel);
      if (blast) { v.add(push).add(new V3().crossVectors(spin, q.c.clone().sub(mid))); w.copy(spin); const f = k.length === 2 ? (k[1] === 'A' || k[1] === 'T' ? 1.6 : 3.2) * (o.clip ? 0.3 : 1) : 0; v.x += (Math.random() - 0.5) * 2 * f; v.y += Math.random() * f; v.z += (Math.random() - 0.5) * 2 * f; w.x += (Math.random() - 0.5) * 6 * f; w.z += (Math.random() - 0.5) * 6 * f; }
      const rb = world.createRigidBody(RP.RigidBodyDesc.dynamic().setTranslation(q.c.x, q.c.y, q.c.z).setRotation(q.q).setLinvel(v.x, v.y, v.z).setAngvel(w).setLinearDamping(0.08).setAngularDamping(blast ? 0.7 : rag.clip ? 1.8 : 1.1).setCcdEnabled(k.length > 2)); if (k.length === 2) rb.setSoftCcdPrediction(0.12);   /* the trunk is checked along its whole path; limbs look 12 cm ahead, at a tenth of the cost */
      const add = d => world.createCollider(d.setCollisionGroups(GROUPS[k]).setFriction(k[1] === 'O' ? 1.3 : k[1] === 'H' ? 0.6 : 0.95).setRestitution(0.02), rb), hh = Math.max(0.01, q.L / 2 - r * (k === 'chest' ? 0.4 : 0.8));
      if (k === 'pelvis') add(RP.ColliderDesc.capsule(0.07, 0.105).setRotation({ x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 }).setMass(mass));
      else if (k === 'chest') { add(RP.ColliderDesc.capsule(hh, r).setMass(mass * 0.7)); add(RP.ColliderDesc.capsule(0.1, 0.1).setTranslation(0, q.L * 0.25, 0).setRotation({ x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 }).setMass(mass * 0.3)); }
      else add(RP.ColliderDesc.capsule(hh, r).setMass(mass));
      const B = e.bones[bone]; const bq = B.getWorldQuaternion(new Q4()); rag.b[k] = { rb, L: q.L, off: q.q.clone().invert().multiply(bq), bone: B, mid: q.c.clone().sub(wp(e, bone)).applyQuaternion(bq.clone().invert()) }; }
    { const h = rag.b.pelvis; h.pos = wp(e, 'Hips').sub(s.pelvis.c).applyQuaternion(s.pelvis.q.clone().invert()); }
    /* chest turns the whole spine: the lowest joint takes it, the ones above ride along */
    const loc = (k, p) => { const v = p.clone().sub(s[k].c).applyQuaternion(s[k].q.clone().invert()); return { x: v.x, y: v.y, z: v.z }; };
    /* a ball joint with muscles: its motor pulls the limb toward a pose held in the parent's frame (rest: [direction, hinge axis]) */
    const ball = (a, b, p, ref, max, rest) => { const J = world.createImpulseJoint(RP.JointData.spherical(loc(a, p), loc(b, p)), rag.b[a].rb, rag.b[b].rb, true); J.setContactsEnabled(false); const now = s[a].q.clone().invert().multiply(s[b].q); J.setFrameX1(now); for (const x of AXES) J.rawSet.jointConfigureMotorModel(J.handle, x, 0); rag.J.push({ J, a, k: b, now, to: rest ? basis(rest[0].clone().normalize(), rest[1]) : now }); if (ref) rag.cones.push([rag.b[a].rb, rag.b[b].rb, ref.normalize(), max]); };   /* no cone on wrists and ankles: they are too light for it, a soft motor keeps them straight */
    const hinge = (a, b, p, to) => { const J = world.createImpulseJoint(RP.JointData.revolute(loc(a, p), loc(b, p), { x: 1, y: 0, z: 0 }), rag.b[a].rb, rag.b[b].rb, true); J.setContactsEnabled(false); J.setLimits(-0.03, 2.4); J.configureMotorModel(RP.MotorModel.AccelerationBased); const da = s[a].b.clone().sub(s[a].a).normalize(), db = s[b].b.clone().sub(s[b].a).normalize(); rag.J.push({ J, a, k: b, h: true, now: da.angleTo(db), to }); };
    const X = new V3(1, 0, 0), side = Math.random() * 0.5 - 0.25;
    ball('pelvis', 'chest', s.chest.a, new V3(0, 1, 0.1), 0.7, [new V3(side, 1, 0.14), X]); ball('chest', 'head', s.head.a, new V3(0, 1, 0.12), 0.75, [new V3(side, 1, 0.22), X]);
    for (const [c, x] of [['L', 1], ['R', -1]]) { ball('chest', c + 'A', s[c + 'A'].a, new V3(0.55 * x, -0.55, 0.6), 1.65, [new V3(0.25 * x, -1, 0.35), X.clone().negate()]); hinge(c + 'A', c + 'F', s[c + 'F'].a, 1.5); ball(c + 'F', c + 'H', s[c + 'H'].a, null, 0);
      ball('pelvis', c + 'T', s[c + 'T'].a, new V3(0.18 * x, -1, 0.55), 1.05, [new V3(0.14 * x, -1, 0.12 + Math.random() * 0.4), X]); hinge(c + 'T', c + 'S', s[c + 'S'].a, 0.35 + Math.random() * 0.6); ball(c + 'S', c + 'O', s[c + 'O'].a, null, 0); }
    e.rag = rag; live.add(e);
    if (rag.clip) { rag.now = rag.save.map(([n, p, q]) => [n, p.clone(), q.clone()]); rag.root = new V3(); if (blast) {} else if (o.air) { if (o.dir) { for (const k in rag.b) { const v = rag.b[k].rb.linvel(), g = (k === 'chest' || k === 'head' ? 1.3 : k[1] === 'T' || k[1] === 'S' || k[1] === 'O' ? 0.6 : 1) * o.force; rag.b[k].rb.setLinvel({ x: v.x + o.dir.x * g, y: v.y + 0.5, z: v.z + o.dir.z * g }, true); } hit(e, o.point || mid, o.dir, o.force); } } else if (o.dir) { rag.shove.copy(o.dir).setY(0).multiplyScalar(0.7 * o.force); hit(e, o.point || mid, o.dir, o.force); } }
    else if (!blast && o.dir) { for (const k in rag.b) { const v = rag.b[k].rb.linvel(), g = k === 'chest' || k === 'head' ? 1.5 : k[1] === 'A' || k[1] === 'F' || k[1] === 'H' ? 1.2 : k === 'pelvis' ? 0.7 : 0.15; rag.b[k].rb.setLinvel({ x: v.x + o.dir.x * g * o.force, y: v.y, z: v.z + o.dir.z * g * o.force }, true); }   /* the top of him goes, the feet stay */ hit(e, o.point || mid, o.dir, o.force); }
  }
  function hit(e, p, dir, force = 1) { const R = e.rag; if (!R || R.done) return; let best = null, bd = 9, at = ''; for (const k in R.b) { const t = R.b[k].rb.translation(), d = Math.hypot(t.x - p.x, t.y - p.y, t.z - p.z); if (d < bd) { bd = d; best = R.b[k].rb; at = k; } } R.hurt[at] = 1; if (at.length === 2) for (const k in R.b) if (k[0] === at[0] && k.length === 2 && 'AFH'.includes(k[1]) === 'AFH'.includes(at[1])) R.hurt[k] = 1;   /* the limb he is shot in stops obeying for a moment */
    const J = Math.min(34, best.mass() * 2.6) * force; best.applyImpulseAtPoint({ x: dir.x * J, y: dir.y * J + J * 0.18, z: dir.z * J }, bd < 0.5 ? p : best.translation(), true); R.still = 0; }
  const a1 = new V3(), a2 = new V3(), qa = new Q4(), qb = new Q4();
  function limits(R) { for (const [A, B, ref, max] of R.cones) { a1.copy(ref).applyQuaternion(qa.copy(A.rotation())); a2.set(0, 1, 0).applyQuaternion(qb.copy(B.rotation())); const an = a1.angleTo(a2); if (an <= max) continue; const ax = a2.cross(a1); if (ax.lengthSq() < 1e-6) continue; ax.normalize();
      const wa = A.angvel(), wb = B.angvel(), sp = (wb.x - wa.x) * ax.x + (wb.y - wa.y) * ax.y + (wb.z - wa.z) * ax.z, I = Math.min(0.05 * B.mass(), 0.5), J = Math.max(-1.5, Math.min(1.5, ((an - max) * 14 - sp) * I * 0.35)); if (J <= 0) continue;
      B.applyTorqueImpulse({ x: ax.x * J, y: ax.y * J, z: ax.z * J }, true); A.applyTorqueImpulse({ x: -ax.x * J, y: -ax.y * J, z: -ax.z * J }, true); } }
  /* the muscles. First they hold the pose he was shot in, then he folds, then they let go. Falling on his face he puts his hands out */
  /* the powered fall. The recorded fall is the plan: every frame it is read off the skeleton as a place, a turn and a speed for each body, and step() steers the bodies toward it.
     The clips had their travel over the ground taken out, so it is put back from the planted foot: the lowest one stays where it is and the rest of him moves */
  const FEET = ['LeftToeBase', 'RightToeBase', 'LeftFoot', 'RightFoot'], WEAR = { pelvis: 1, chest: 1, head: 0.7, T: 0.8, S: 0.7, O: 0.6, A: 0.3, F: 0.2, H: 0.1 };
  function follow(e, dt, advance) { const R = e.rag; if (!R || R.done || !R.clip || dt < 1e-4) return;
    for (const [n, p, q] of R.now) { n.position.copy(p); n.quaternion.copy(q); } const done = advance(dt); for (const r of R.now) { r[1].copy(r[0].position); r[2].copy(r[0].quaternion); } e.g.updateMatrixWorld(true);
    const hip = wp(e, 'Hips').y - e.g.position.y; R.top = Math.max(R.top || 0, hip); R.fall = hip / R.top;
    if (R.fall > 0.45) { let lo = null, ly = 9; for (const n of FEET) { const p = wp(e, n); if (n.endsWith('Foot')) p.y -= 0.07; if (p.y < ly) { ly = p.y; lo = [n, p]; } } if (R.foot && R.foot[0] === lo[0]) { const d = R.foot[1].clone().sub(lo[1]).setY(0).clampLength(0, 2.2 * dt); R.root.add(d); } R.foot = lo; }
    R.root.addScaledVector(R.shove, dt); R.shove.multiplyScalar(Math.max(0, 1 - dt * 6));
    for (const k in R.b) { const b = R.b[k], q = b.bone.getWorldQuaternion(new Q4()), c = b.mid.clone().applyQuaternion(q).add(b.bone.getWorldPosition(new V3())).add(R.root); q.multiply(dq.copy(b.off).invert());
      b.v = b.c ? c.clone().sub(b.c).divideScalar(dt).clampLength(0, 6) : new V3(); b.w = b.q ? turn(b.q, q).divideScalar(dt).clampLength(0, 12) : new V3(); b.c = c; b.q = q; }
    for (const m of R.J) { const rel = R.b[m.a].q.clone().invert().multiply(R.b[m.k].q); if (m.h) m.want = Math.max(0, Math.min(2.35, 2 * Math.atan2(rel.x * Math.sign(rel.w || 1), Math.abs(rel.w)))); else m.want = rel; }
    /* thrown or shot off a horse: nothing steers him through the air, but his joints go through a real man's fall, so he looks alive until he hits the ground */
    if (R.air) { const vy = R.b.chest.rb.linvel().y; if (vy < -1.4) R.dropping = true; if (R.dropping && vy > -0.7) R.landed = true; if (R.landed) R.drive = Math.max(0, R.drive - dt * 0.9); R.fall = R.landed ? 0.2 : 0.8; }
    /* on his way down the hold turns light, so he lands with his own weight but still lies down the way the recording does; it ends when he is flat, or at once when something solid is in his way */
    const t = R.b.pelvis.rb.translation(), off = Math.hypot(t.x - R.b.pelvis.c.x, t.z - R.b.pelvis.c.z); if (off > 0.3) R.loose = true; const to = R.loose || R.fall < 0.3 && done > 0.8 ? 0 : R.fall < 0.55 ? 0.3 : 1; if (R.pin > to) R.pin = Math.max(to, R.pin - dt * (R.loose ? 8 : 3.5));
    for (const k in R.hurt) R.hurt[k] = Math.max(0, R.hurt[k] - dt * 3);
    if (R.fall < 0.4) for (const c of 'LR') if (R.b[c + 'O'].c.y - e.g.position.y > 0.4 || R.b[c + 'S'].c.y - e.g.position.y > 0.45) for (const k of 'TSO') R.hurt[c + k] = 1.17;   /* some of the actors kick a leg up as they land: ours stays down */ }
  const turn = (a, b) => { const d = b.clone().multiply(a.clone().invert()); if (d.w < 0) d.set(-d.x, -d.y, -d.z, -d.w); return new V3(d.x, d.y, d.z).multiplyScalar(2); };
  function steer(R, h) { for (const k in R.b) { const b = R.b[k]; if (!b.c) continue; const w = R.pin * (WEAR[k] ?? WEAR[k[1]]) * (1 - 0.85 * (R.hurt[k] || 0)); if (w < 0.01) continue; const f = 1 - Math.exp(-w * h * 60), t = b.rb.translation(), v = b.rb.linvel(), g = 12;
      b.rb.setLinvel({ x: v.x + (b.v.x + (b.c.x - t.x) * g - v.x) * f, y: v.y + (b.v.y + (b.c.y - t.y) * g - v.y) * f, z: v.z + (b.v.z + (b.c.z - t.z) * g - v.z) * f }, true);
      const a = b.rb.angvel(), d = turn(qb.copy(b.rb.rotation()), b.q); b.rb.setAngvel({ x: a.x + (b.w.x + d.x * g - a.x) * f, y: a.y + (b.w.y + d.y * g - a.y) * f, z: a.z + (b.w.z + d.z * g - a.z) * f }, true); } }
  const AXES = [3, 4, 5],   /* the turning axes; ball joints only have motors on the raw set in the packed 0.21.0 build */ ease = (a, b, t) => { const u = Math.max(0, Math.min(1, (t - a) / (b - a))); return u * u * (3 - 2 * u); }, mq = new Q4(), CATCH = {}; for (const [c, x] of [['L', 1], ['R', -1]]) CATCH[c + 'A'] = basis(new V3(0.3 * x, -0.1, 1).normalize(), new V3(-1, 0, 0));
  function muscles(R) { if (R.clip) { const p = Math.max(R.pin, R.drive); for (const m of R.J) { if (m.want === undefined) continue; const u = 1 - 0.85 * (R.hurt[m.k] || 0), K = (18 + 380 * p) * u, D = 7 + 30 * p; if (m.h) m.J.configureMotorPosition(m.want, K, D); else { m.J.setFrameX1(m.want); for (const x of AXES) m.J.rawSet.jointConfigureMotorPosition(m.J.handle, x, 0, K, D); } } return; }
    const t = R.t, hold = R.tone * (1 - ease(0.2, 0.85, t)), fold = ease(0.05, 0.5, t); a1.set(0, 0, 1).applyQuaternion(qa.copy(R.b.chest.rb.rotation())); const vy = R.b.chest.rb.linvel().y, save = R.tone > 0.5 && t < 1.6 && a1.y < -0.3 && vy < -0.6 ? 1 : 0; R.save_ = Math.max(save, (R.save_ || 0) - 0.06);
    const K0 = 170 * hold, D0 = 1.2 + 15 * Math.sqrt(hold);
    for (const m of R.J) { const end = m.k[1] === 'H' || m.k[1] === 'O'; if (end) { for (const x of AXES) m.J.rawSet.jointConfigureMotorPosition(m.J.handle, x, 0, 90, 14); continue; } const arm = m.k[1] === 'A' || m.k[1] === 'F', leg = m.k[1] === 'T' || m.k[1] === 'S', s = arm ? R.save_ : 0, K = Math.max(K0 * (leg ? 0.55 * (1 - 0.7 * fold) : arm ? 0.7 : 1), 150 * s), D = Math.max(D0, 14 * s);
      if (m.h) m.J.configureMotorPosition(m.now + (((s > 0.3 ? 0.55 : m.to) - m.now) * fold), K, D); else { m.J.setFrameX1(mq.copy(m.now).slerp(s > 0.3 && CATCH[m.k] || m.to, fold)); for (const x of AXES) m.J.rawSet.jointConfigureMotorPosition(m.J.handle, x, 0, K * 2, D); } } }
  /* flow: how fast the ground runs past (the moving train); whoever lands on it is carried off with it */
  function step(dt, flow = 0) {
    if (!live.size || dt <= 0) return; const n = Math.max(1, Math.ceil(dt * 100)); world.timestep = dt / n;
    for (const e of live) muscles(e.rag); for (let i = 0; i < n; i++) { for (const e of live) { const R = e.rag; if (R.pin > 0) steer(R, dt / n); if (R.pin < 0.5) limits(R); } world.step(); }
    for (const e of live) { const R = e.rag; R.t += dt; let sp = 0; const pv = R.b.pelvis.rb.translation(); R.low = pv.y < 0.45;
      if (flow > 1) for (const k in R.b) { const rb = R.b[k].rb, y = rb.translation().y; if (y < 0.3) { const v = rb.linvel(); rb.setLinvel({ x: v.x + (-flow - v.x) * Math.min(1, dt * 7), y: v.y, z: v.z }, true); } if (R.low) R.wasLow = true; if (R.wasLow) { const v = rb.linvel(); if (v.y > 0.9) rb.setLinvel({ x: v.x, y: 0.9, z: v.z * 0.9 }, true); } }   /* rolling along the ground he may hop, never fly up again */
      for (const k in R.b) { const v = R.b[k].rb.linvel(); sp = Math.max(sp, Math.hypot(v.x + (flow > 1 && R.low ? flow : 0), v.y, v.z)); }
      /* nobody dies propped on his knees: a body that comes to rest half upright gets tipped over sideways */
      if (R.pin > 0) sp = 1; else if (R.t > 0.7 && sp < (R.clip ? 0.3 : 0.9) && (R.tips || 0) < 3) { const ch = R.b.chest.rb, c = ch.translation(), foot = Math.min(R.b.LO.rb.translation().y, R.b.RO.rb.translation().y); if (c.y - foot > 0.26 && R.t > (R.tipAt || 0)) { R.tips = (R.tips || 0) + 1; R.tipAt = R.t + 0.55; const sd = new V3(1, 0, 0).applyQuaternion(qa.copy(ch.rotation())).setY(0); if (sd.lengthSq() < 0.05) sd.set(1, 0, 0); sd.normalize().multiplyScalar(R.side ||= Math.random() < 0.5 ? -1 : 1); for (const k of ['chest', 'head', 'pelvis']) { const m = R.b[k].rb.mass() * 1.7; R.b[k].rb.applyImpulse({ x: sd.x * m, y: 0, z: sd.z * m }, true); } sp = 1; } }
      R.still = sp < 0.12 ? R.still + dt : 0; if (R.still > 0.35 || R.t > (flow > 1 ? 7 : R.clip ? 6 : 5)) { pose(e); drop(e); } }
  }
  const pq = new Q4(), dq = new Q4(), t3 = new V3();
  function pose(e) { const R = e.rag; if (!R || R.done) return; const h = R.b.pelvis, tr = h.rb.translation(); pq.copy(h.rb.rotation()); t3.copy(h.pos).applyQuaternion(pq).add(tr);
    const H = h.bone; H.parent.updateWorldMatrix(true, false); H.position.copy(H.parent.worldToLocal(t3));
    for (const k in R.b) { const b = R.b[k]; dq.copy(b.rb.rotation()).multiply(b.off); b.bone.parent.updateWorldMatrix(true, false); b.bone.parent.getWorldQuaternion(pq); b.bone.quaternion.copy(pq.invert().multiply(dq)); b.bone.updateMatrix(); }
    e.g.updateMatrixWorld(true); }
  function drop(e) { const R = e.rag; if (R.done) return; for (const k in R.b) world.removeRigidBody(R.b[k].rb); R.done = true; live.delete(e); }
  function free(e) { const R = e.rag; if (!R) return; drop(e); for (const [n, p, q] of R.save) { n.position.copy(p); n.quaternion.copy(q); } e.g.traverse(n => { if (n.isSkinnedMesh) n.frustumCulled = true; }); e.rag = null; e.ragPrev = null; }
  return { start, track, follow, hit, step, pose, free, live, tris, heavy, world };
}
