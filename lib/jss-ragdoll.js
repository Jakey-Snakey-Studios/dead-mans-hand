/* JSS Ragdoll: physics bodies for characters on the studio's 24-bone rig (three.js r170), on Rapier 3D (Apache 2.0, bundled in lib/rapier).
   const R = await createRagdolls({ THREE, solids, skip }); returns null if physics can't load, and the game keeps its recorded falls.
   R.track(e)                       call each frame while the death clip plays, so the body keeps the speed it already had
   R.start(e, { dir, point, force }) or { blast: Vector3 }   hand the man over to physics
   R.hit(e, point, dir, force)      shoot him again on the way down
   R.step(dt)                       once a frame, before the men are updated;  R.pose(e) puts his bones where the bodies are
   R.free(e)                        give the skeleton back to the animations
   e needs { g, bones }. The state lives in e.rag. */
const LIMBS = [
  ['pelvis', 'Hips', 12, 0.12], ['chest', 'Spine02', 24, 0.135], ['head', 'Head', 5, 0.105],
  ['LA', 'LeftArm', 2.6, 0.05], ['LF', 'LeftForeArm', 2.0, 0.042], ['RA', 'RightArm', 2.6, 0.05], ['RF', 'RightForeArm', 2.0, 0.042],
  ['LT', 'LeftUpLeg', 8, 0.075], ['LS', 'LeftLeg', 4.5, 0.055], ['RT', 'RightUpLeg', 8, 0.075], ['RS', 'RightLeg', 4.5, 0.055]];
export async function createRagdolls({ THREE, solids, skip }) {
  let RP; try { RP = await import('./rapier/rapier.js'); await RP.init(); } catch (err) { console.info('ragdolls off:', err.message); return null; }
  const V3 = THREE.Vector3, Q4 = THREE.Quaternion, world = new RP.World({ x: 0, y: -9.81, z: 0 }), live = new Set();
  const GROUND = 0x0001, BODY = 0x0002, gStatic = (GROUND << 16) | BODY, gBody = (BODY << 16) | GROUND;
  /* bodies don't need every rivet: snap a detailed model to a 5 cm grid and drop the triangles that vanish (30,000-triangle tables cost 20 ms a step) */
  function coarse(P, I, g) { const id = new Map(), V = [], map = new Uint32Array(P.length / 3); for (let i = 0; i < map.length; i++) { const x = Math.round(P[i * 3] / g), y = Math.round(P[i * 3 + 1] / g), z = Math.round(P[i * 3 + 2] / g), k = x + ',' + y + ',' + z; let j = id.get(k); if (j === undefined) { j = V.length / 3; id.set(k, j); V.push(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); } map[i] = j; }
    const O = [], seen = new Set(), N = V.length / 3; for (let i = 0; i < I.length; i += 3) { const a = map[I[i]], b = map[I[i + 1]], c = map[I[i + 2]]; if (a === b || b === c || a === c) continue; const [l, m, h] = [a, b, c].sort((q, w) => q - w), k = (l * N + m) * N + h; if (seen.has(k)) continue; seen.add(k); O.push(a, b, c); }
    return [new Float32Array(V), new Uint32Array(O)]; }
  let tris = 0;
  { const v = new V3(); world.createCollider(RP.ColliderDesc.cuboid(400, 0.5, 400).setTranslation(0, -0.5, 0).setCollisionGroups(gStatic).setFriction(0.9));
    for (const m of new Set(solids)) { if (!m.isMesh || m.isInstancedMesh || m.isSkinnedMesh || skip && skip(m)) continue; m.updateWorldMatrix(true, false);
      const p = m.geometry.attributes.position, ix = m.geometry.index, n = ix ? ix.count : p.count; if (n < 3 || n > 240000) continue;
      const P = new Float32Array(p.count * 3), I = new Uint32Array(n); for (let i = 0; i < p.count; i++) v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld).toArray(P, i * 3); for (let i = 0; i < n; i++) I[i] = ix ? ix.getX(i) : i;
      const T = n > 2400 ? coarse(P, I, n > 30000 ? 0.07 : 0.05) : [P, I]; if (T[1].length < 3) continue;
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
      let ax = E.clone().sub(A).normalize().cross(H.clone().sub(E).normalize()); if (ax.length() < 0.12) ax = side.clone().negate(); ax.normalize(); set(c + 'A', A, E, ax); set(c + 'F', E, H.clone().addScaledVector(H.clone().sub(E).normalize(), 0.09), ax);
      let kx = K.clone().sub(U).normalize().cross(F.clone().sub(K).normalize()); if (kx.length() < 0.12 || kx.dot(side) < 0) kx = side.clone(); kx.normalize(); set(c + 'T', U, K, kx); set(c + 'S', K, F, kx); out[c + 'S'].toe = p[S + 'ToeBase']; }
    return out;
  }
  function track(e, dt) { if (dt < 1e-4) return; e.ragPrev = { s: shape(e), dt }; }
  function start(e, o = {}) {
    if (e.rag) free(e); const s = shape(e), pr = e.ragPrev, rag = { b: {}, t: 0, still: 0, done: false, low: false, save: [], cones: [], limp: 0 }; e.ragPrev = null;
    e.g.traverse(n => { if (n.isBone) rag.save.push([n, n.position.clone(), n.quaternion.clone()]); if (n.isSkinnedMesh) n.frustumCulled = false; });
    const blast = o.blast, mid = s.chest.c;
    /* a blast lifts the whole man, turns him over in the air and throws his arms and legs about */
    let push = null, spin = null; if (blast) { push = mid.clone().sub(blast).setY(0); if (push.lengthSq() > 1e-4) push.normalize(); if (o.dir) push.addScaledVector(o.dir.clone().setY(0), 0.55); if (push.lengthSq() < 1e-3) push.set(0, 0, -1); push.normalize(); spin = new V3(0, 1, 0).cross(push).multiplyScalar(3.4 + Math.random() * 2.4); spin.y = (Math.random() - 0.5) * 5; push.multiplyScalar(2.6 + 2.6 * Math.max(0, 1 - mid.distanceTo(blast) / 3)); push.y = 4 + Math.random() * 0.9; }
    for (const [k, bone, mass, r] of LIMBS) { const q = s[k], v = new V3(), w = new V3();
      if (pr && pr.s[k]) { v.subVectors(q.c, pr.s[k].c).divideScalar(pr.dt).clampLength(0, 3.5); const dq = q.q.clone().multiply(pr.s[k].q.clone().invert()); if (dq.w < 0) dq.set(-dq.x, -dq.y, -dq.z, -dq.w); w.set(dq.x, dq.y, dq.z).multiplyScalar(2 / pr.dt).clampLength(0, 6); }
      if (o.vel) v.add(o.vel);
      if (blast) { v.add(push).add(new V3().crossVectors(spin, q.c.clone().sub(mid))); w.copy(spin); const f = k.length === 2 ? (k[1] === 'F' || k[1] === 'S' ? 3.2 : 1.6) : 0; v.x += (Math.random() - 0.5) * 2 * f; v.y += Math.random() * f; v.z += (Math.random() - 0.5) * 2 * f; w.x += (Math.random() - 0.5) * 6 * f; w.z += (Math.random() - 0.5) * 6 * f; }
      const rb = world.createRigidBody(RP.RigidBodyDesc.dynamic().setTranslation(q.c.x, q.c.y, q.c.z).setRotation(q.q).setLinvel(v.x, v.y, v.z).setAngvel(w).setLinearDamping(0.08).setAngularDamping(blast ? 0.7 : 1.6).setCcdEnabled(true));
      const add = d => world.createCollider(d.setCollisionGroups(gBody).setFriction(0.95).setRestitution(0.02), rb), hh = Math.max(0.01, q.L / 2 - r * (k === 'chest' ? 0.4 : 0.8));
      if (k === 'pelvis') add(RP.ColliderDesc.capsule(0.07, 0.105).setRotation({ x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 }).setMass(mass));
      else if (k === 'chest') { add(RP.ColliderDesc.capsule(hh, r).setMass(mass * 0.7)); add(RP.ColliderDesc.capsule(0.1, 0.1).setTranslation(0, q.L * 0.25, 0).setRotation({ x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 }).setMass(mass * 0.3)); }
      else add(RP.ColliderDesc.capsule(hh, r).setMass(mass));
      if (q.toe) { const t = q.toe.clone().sub(q.c).applyQuaternion(q.q.clone().invert()); add(RP.ColliderDesc.ball(0.045).setTranslation(t.x, t.y, t.z).setMass(0.4)); }
      const B = e.bones[bone]; rag.b[k] = { rb, L: q.L, off: q.q.clone().invert().multiply(B.getWorldQuaternion(new Q4())), bone: B }; }
    { const h = rag.b.pelvis; h.pos = wp(e, 'Hips').sub(s.pelvis.c).applyQuaternion(s.pelvis.q.clone().invert()); }
    /* chest turns the whole spine: the lowest joint takes it, the ones above ride along */
    const loc = (k, p) => { const v = p.clone().sub(s[k].c).applyQuaternion(s[k].q.clone().invert()); return { x: v.x, y: v.y, z: v.z }; };
    const ball = (a, b, p, ref, max) => { world.createImpulseJoint(RP.JointData.spherical(loc(a, p), loc(b, p)), rag.b[a].rb, rag.b[b].rb, true); rag.cones.push([rag.b[a].rb, rag.b[b].rb, ref.normalize(), max]); };
    const hinge = (a, b, p) => { const J = world.createImpulseJoint(RP.JointData.revolute(loc(a, p), loc(b, p), { x: 1, y: 0, z: 0 }), rag.b[a].rb, rag.b[b].rb, true); J.setLimits(-0.03, 2.4); };
    ball('pelvis', 'chest', s.chest.a, new V3(0, 1, 0.1), 0.7); ball('chest', 'head', s.head.a, new V3(0, 1, 0.12), 0.75);
    for (const [c, x] of [['L', 1], ['R', -1]]) { ball('chest', c + 'A', s[c + 'A'].a, new V3(0.55 * x, -0.55, 0.6), 1.65); hinge(c + 'A', c + 'F', s[c + 'F'].a); ball('pelvis', c + 'T', s[c + 'T'].a, new V3(0.18 * x, -1, 0.55), 1.05); hinge(c + 'T', c + 'S', s[c + 'S'].a); }
    e.rag = rag; live.add(e);
    if (!blast && o.dir) { for (const k in rag.b) { const v = rag.b[k].rb.linvel(); rag.b[k].rb.setLinvel({ x: v.x + o.dir.x * 0.55 * o.force, y: v.y, z: v.z + o.dir.z * 0.55 * o.force }, true); } hit(e, o.point || mid, o.dir, o.force); }
  }
  function hit(e, p, dir, force = 1) { const R = e.rag; if (!R || R.done) return; let best = null, bd = 9; for (const k in R.b) { const t = R.b[k].rb.translation(), d = Math.hypot(t.x - p.x, t.y - p.y, t.z - p.z); if (d < bd) { bd = d; best = R.b[k].rb; } }
    const J = Math.min(34, best.mass() * 2.6) * force; best.applyImpulseAtPoint({ x: dir.x * J, y: dir.y * J + J * 0.18, z: dir.z * J }, bd < 0.5 ? p : best.translation(), true); R.still = 0; }
  const a1 = new V3(), a2 = new V3(), qa = new Q4(), qb = new Q4();
  function limits(R) { for (const [A, B, ref, max] of R.cones) { a1.copy(ref).applyQuaternion(qa.copy(A.rotation())); a2.set(0, 1, 0).applyQuaternion(qb.copy(B.rotation())); const an = a1.angleTo(a2); if (an <= max) continue; const ax = a2.cross(a1); if (ax.lengthSq() < 1e-6) continue; ax.normalize();
      const wa = A.angvel(), wb = B.angvel(), sp = (wb.x - wa.x) * ax.x + (wb.y - wa.y) * ax.y + (wb.z - wa.z) * ax.z, I = Math.min(0.05 * B.mass(), 0.5), J = Math.max(-1.5, Math.min(1.5, ((an - max) * 14 - sp) * I * 0.35)); if (J <= 0) continue;
      B.applyTorqueImpulse({ x: ax.x * J, y: ax.y * J, z: ax.z * J }, true); A.applyTorqueImpulse({ x: -ax.x * J, y: -ax.y * J, z: -ax.z * J }, true); } }
  /* flow: how fast the ground runs past (the moving train); whoever lands on it is carried off with it */
  function step(dt, flow = 0) {
    if (!live.size || dt <= 0) return; const n = Math.max(1, Math.ceil(dt * 100)); world.timestep = dt / n;
    for (let i = 0; i < n; i++) { for (const e of live) limits(e.rag); world.step(); }
    for (const e of live) { const R = e.rag; R.t += dt; let sp = 0; const pv = R.b.pelvis.rb.translation(); R.low = pv.y < 0.45;
      if (flow > 1) for (const k in R.b) { const rb = R.b[k].rb, y = rb.translation().y; if (y < 0.3) { const v = rb.linvel(); rb.setLinvel({ x: v.x + (-flow - v.x) * Math.min(1, dt * 7), y: v.y, z: v.z }, true); } }
      for (const k in R.b) { const v = R.b[k].rb.linvel(); sp = Math.max(sp, Math.hypot(v.x + (flow > 1 && R.low ? flow : 0), v.y, v.z)); }
      /* nobody dies propped on his knees: a body that comes to rest half upright gets tipped over sideways */
      if (R.t > 0.7 && sp < 0.9 && (R.tips || 0) < 3) { const ch = R.b.chest.rb, c = ch.translation(), foot = Math.min(R.b.LS.rb.translation().y, R.b.RS.rb.translation().y); if (c.y - foot > 0.26 && R.t > (R.tipAt || 0)) { R.tips = (R.tips || 0) + 1; R.tipAt = R.t + 0.55; const sd = new V3(1, 0, 0).applyQuaternion(qa.copy(ch.rotation())).setY(0); if (sd.lengthSq() < 0.05) sd.set(1, 0, 0); sd.normalize().multiplyScalar(R.side ||= Math.random() < 0.5 ? -1 : 1); for (const k of ['chest', 'head', 'pelvis']) { const m = R.b[k].rb.mass() * 1.7; R.b[k].rb.applyImpulse({ x: sd.x * m, y: 0, z: sd.z * m }, true); } sp = 1; } }
      R.still = sp < 0.12 ? R.still + dt : 0; if (R.still > 0.35 || R.t > (flow > 1 ? 7 : 5)) { pose(e); drop(e); } }
  }
  const pq = new Q4(), dq = new Q4(), t3 = new V3();
  function pose(e) { const R = e.rag; if (!R || R.done) return; const h = R.b.pelvis, tr = h.rb.translation(); pq.copy(h.rb.rotation()); t3.copy(h.pos).applyQuaternion(pq).add(tr);
    const H = h.bone; H.parent.updateWorldMatrix(true, false); H.position.copy(H.parent.worldToLocal(t3));
    for (const k in R.b) { const b = R.b[k]; dq.copy(b.rb.rotation()).multiply(b.off); b.bone.parent.updateWorldMatrix(true, false); b.bone.parent.getWorldQuaternion(pq); b.bone.quaternion.copy(pq.invert().multiply(dq)); b.bone.updateMatrix(); }
    e.g.updateMatrixWorld(true); }
  function drop(e) { const R = e.rag; if (R.done) return; for (const k in R.b) world.removeRigidBody(R.b[k].rb); R.done = true; live.delete(e); }
  function free(e) { const R = e.rag; if (!R) return; drop(e); for (const [n, p, q] of R.save) { n.position.copy(p); n.quaternion.copy(q); } e.g.traverse(n => { if (n.isSkinnedMesh) n.frustumCulled = true; }); e.rag = null; e.ragPrev = null; }
  return { start, track, hit, step, pose, free, live, tris, world };
}
