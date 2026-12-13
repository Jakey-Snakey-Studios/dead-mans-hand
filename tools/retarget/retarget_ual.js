// Retarget clips from the Quaternius Universal Animation Library (Rigify DEF- bones, one GLB holding every clip)
// onto a Meshy rig. Same method as retarget.js (Mixamo FBX): align the target's bones to the source rest pose by
// bone->child direction, then carry each frame's world rotation change across. Hips keep their bob, lose travel.
async function retargetUAL(GLB, SRC, CLIPS, prefix = 'P ') {
  const T = THREE;
  const MAP = { Hips: 'Hips', Spine: 'Spine02', Spine1: 'Spine01', Spine2: 'Spine', Neck: 'neck', Head: 'Head' };
  for (const s of ['Left', 'Right']) for (const b of ['Shoulder', 'Arm', 'ForeArm', 'Hand', 'UpLeg', 'Leg', 'Foot', 'ToeBase']) MAP[s + b] = s + b;
  // UAL (Rigify) source bone for each Mixamo-style key; GLTFLoader drops the dots ('DEF-spine.001' -> 'DEF-spine001')
  const SRCB = { Hips: 'DEF-hips', Spine: 'DEF-spine001', Spine1: 'DEF-spine002', Spine2: 'DEF-spine003', Neck: 'DEF-neck', Head: 'DEF-head' };
  for (const [s, x] of [['Left', 'L'], ['Right', 'R']]) Object.assign(SRCB, { [s + 'Shoulder']: 'DEF-shoulder' + x, [s + 'Arm']: 'DEF-upper_arm' + x, [s + 'ForeArm']: 'DEF-forearm' + x, [s + 'Hand']: 'DEF-hand' + x, [s + 'UpLeg']: 'DEF-thigh' + x, [s + 'Leg']: 'DEF-shin' + x, [s + 'Foot']: 'DEF-foot' + x, [s + 'ToeBase']: 'DEF-toe' + x });
  const CHILD = { Hips: 'Spine', Spine: 'Spine1', Spine1: 'Spine2', Spine2: 'Neck', Neck: 'Head', LeftShoulder: 'LeftArm', LeftArm: 'LeftForeArm', LeftForeArm: 'LeftHand', RightShoulder: 'RightArm', RightArm: 'RightForeArm', RightForeArm: 'RightHand', LeftUpLeg: 'LeftLeg', LeftLeg: 'LeftFoot', LeftFoot: 'LeftToeBase', RightUpLeg: 'RightLeg', RightLeg: 'RightFoot', RightFoot: 'RightToeBase' };
  const ORDER = ['Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head', 'LeftShoulder', 'LeftArm', 'LeftForeArm', 'LeftHand', 'RightShoulder', 'RightArm', 'RightForeArm', 'RightHand', 'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'LeftToeBase', 'RightUpLeg', 'RightLeg', 'RightFoot', 'RightToeBase'];
  const clean = n => n.replace(/\./g, '');
  const wq = o => o.getWorldQuaternion(new T.Quaternion()), wp = o => o.getWorldPosition(new T.Vector3());

  const h = await glb(GLB), hs = h.scene; hs.updateMatrixWorld(true);
  const tb = {}; hs.traverse(o => { if (o.isBone) tb[o.name] = o; });
  for (const k of ORDER) if (!tb[MAP[k]]) throw new Error('target bone missing: ' + MAP[k]);
  const srcG = await glb(SRC), s = srcG.scene; s.updateMatrixWorld(true);
  const sb = {}; s.traverse(o => { if (o.isBone || o.type === 'Object3D') sb[clean(o.name)] = o; });
  const S = {}; for (const k of ORDER) { S[k] = sb[SRCB[k]]; if (!S[k]) throw new Error('source bone missing: ' + SRCB[k]); }

  // Source rest = the node defaults in the file (before any clip is applied)
  const Qs0 = {}; for (const k of ORDER) Qs0[k] = wq(S[k]);
  const srcHipY = wp(S.Hips).y;
  // Pose the target to the source rest, top-down, by lining up each bone->child direction
  for (const k of ORDER) {
    const c = CHILD[k]; if (!c || k === 'Hips') continue;
    const tB = tb[MAP[k]], tC = tb[MAP[c]];
    const sd = wp(S[c]).sub(wp(S[k])).normalize(), td = wp(tC).sub(wp(tB)).normalize();
    const W = new T.Quaternion().setFromUnitVectors(td, sd).multiply(wq(tB));
    tB.quaternion.copy(wq(tB.parent).invert().multiply(W)); tB.updateMatrixWorld(true);
  }
  hs.updateMatrixWorld(true);
  const Qt0 = {}; for (const k of ORDER) Qt0[k] = wq(tb[MAP[k]]);
  const tgtHipY = wp(tb.Hips).y, tgtHip0 = tb.Hips.position.clone(), k2 = tgtHipY / srcHipY;

  const mx = new T.AnimationMixer(s), clips = [];
  for (const name of CLIPS) {
    const clip = srcG.animations.find(a => a.name === name); if (!clip) throw new Error('clip missing: ' + name);
    mx.stopAllAction(); const a = mx.clipAction(clip); a.reset().play();
    const fps = 30, N = Math.max(2, Math.round(clip.duration * fps) + 1), times = [], qv = {}, hp = [];
    for (const k of ORDER) qv[k] = [];
    for (let i = 0; i < N; i++) {
      const t = Math.min(clip.duration, i / fps); times.push(t); mx.setTime(t); s.updateMatrixWorld(true);
      for (const k of ORDER) {
        const tB = tb[MAP[k]];
        const Wt = wq(S[k]).multiply(Qs0[k].clone().invert()).multiply(Qt0[k]);
        tB.quaternion.copy(wq(tB.parent).invert().multiply(Wt)); tB.updateMatrixWorld(true);
        qv[k].push(...tB.quaternion.toArray());
      }
      hp.push(wp(S.Hips));
    }
    // Hips: vertical bob and sway scaled to the target, travel removed (these clips are all in place)
    const P0 = hp[0], P1 = hp[N - 1], par = tb.Hips.parent; par.updateMatrixWorld(true);
    const rot = new T.Matrix4().extractRotation(par.matrixWorld.clone().invert()), sc = new T.Vector3();
    par.matrixWorld.decompose(new T.Vector3(), new T.Quaternion(), sc);
    const pv = [];
    for (let i = 0; i < N; i++) {
      const u = i / (N - 1), p = hp[i];
      const v = new T.Vector3((p.x - (P0.x + (P1.x - P0.x) * u)) * k2, (p.y - srcHipY) * k2, (p.z - (P0.z + (P1.z - P0.z) * u)) * k2).applyMatrix4(rot).divide(sc).add(tgtHip0);
      pv.push(v.x, v.y, v.z);
    }
    const tracks = [new T.VectorKeyframeTrack('Hips.position', times, pv)];
    for (const k of ORDER) tracks.push(new T.QuaternionKeyframeTrack(MAP[k] + '.quaternion', times, qv[k]));
    const ac = new T.AnimationClip(prefix + name.replace(/_/g, ' ').replace(/ Loop$/, ''), clip.duration, tracks); ac.optimize(); clips.push(ac);
  }
  return { clips: clips.map(c => { const j = T.AnimationClip.toJSON(c); for (const t of j.tracks) { t.times = t.times.map(v => +v.toFixed(3)); t.values = t.values.map(v => +v.toFixed(4)); } return j; }) };
}
