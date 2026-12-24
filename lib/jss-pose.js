/* JSS Pose: how a man holds and points a pistol, on Mixamo-named skeletons (three.js r170).
   The recorded clip owns the body. This only (1) closes the hands, (2) fixes the gun in the palm, (3) turns the spine so the barrel finds its target,
   (4) brings the support hand to the gun with a real elbow: the hinge keeps its side, so an arm never twists.
   setup(e) once, in the bind pose; then each frame after the mixer: hands(e), aim(e, target, weight, twoHands).
   e needs { g, bones, holder (inside RightHand, scaled to world units), gun (inside holder; barrel along -x, up +y) }. */
/* tidySleeves(THREE, skinnedMesh, bones): scans with the arms hanging close often have bits of coat or poncho tied to the arm, so they tear into dark shards when he raises
   his gun. Anything too far from the arm to be sleeve goes back to moving with the nearest piece of the trunk. Hands are left alone. Once per geometry, about 20 ms */
export function tidySleeves(THREE, o, B, R0 = 0.085, R1 = 0.115) {const g=o.geometry;if(g.userData.tidy)return g.userData.tidy;const p=g.attributes.position,si=g.attributes.skinIndex,sw=g.attributes.skinWeight,n=p.count,V3=THREE.Vector3,bones=o.skeleton.bones,inv=o.skeleton.boneInverses,at=k=>{const i=bones.indexOf(B[k]);return new V3().setFromMatrixPosition(inv[i].clone().invert())};
 const v=new V3(),P=[];for(let i=0;i<n;i++)P.push(v.fromBufferAttribute(p,i).clone().applyMatrix4(o.bindMatrix));
 const unit=at('LeftUpLeg').distanceTo(at('LeftLeg'))/.42;/* bind-space units per metre */
 const isArm=bones.map(b=>/^(Left|Right)(Arm|ForeArm|Hand)/.test(b.name)?b.name[0]:'');const seg={};for(const S of['Left','Right'])seg[S[0]]=[at(S+'Arm'),at(S+'ForeArm'),at(S+'Hand')];
 const L=new THREE.Line3(),c=new V3(),dseg=(q,a,b)=>{L.set(a,b);L.closestPointToPoint(q,true,c);return c.distanceTo(q)};
 const W=[];for(let i=0;i<n;i++){const w={};for(let k=0;k<4;k++){const j=si.getComponent(i,k),x=sw.getComponent(i,k);if(x>0)w[j]=(w[j]||0)+x}W.push(w)}
 const arm=w=>{let s=0;for(const j in w)if(isArm[j])s+=w[j];return s};const A=W.map(arm);
 /* torso vertices on a grid, for the nearest clean one */
 const cell=.06*unit,G=new Map(),key=q=>Math.floor(q.x/cell)+','+Math.floor(q.y/cell)+','+Math.floor(q.z/cell);for(let i=0;i<n;i++)if(A[i]<.02){const k=key(P[i]);G.has(k)?G.get(k).push(i):G.set(k,[i])}
 const near=q=>{const x=Math.floor(q.x/cell),y=Math.floor(q.y/cell),z=Math.floor(q.z/cell);let b=-1,bd=1e9;for(let r=0;r<4&&b<0;r++)for(let a=-r;a<=r;a++)for(let e=-r;e<=r;e++)for(let f=-r;f<=r;f++){const l=G.get((x+a)+','+(y+e)+','+(z+f));if(l)for(const i of l){const d=P[i].distanceToSquared(q);if(d<bd){bd=d;b=i}}}return b};
 let ch=0;const pal=[];for(let i=0;i<n;i++){if(A[i]<.02)continue;{let h=0;for(const j in W[i])if(/Hand/.test(bones[j].name))h+=W[i][j];if(h>.12)continue}let d=1e9;for(const s of['L','R']){d=Math.min(d,dseg(P[i],seg[s][0],seg[s][1]),dseg(P[i],seg[s][1],seg[s][2].clone().lerp(seg[s][1],-.6)))}d/=unit;const keep=1-Math.max(0,Math.min(1,(d-R0)/(R1-R0)));if(keep>.99)continue;const t=near(P[i]);if(t<0)continue;const w={};for(const j in W[i])w[j]=W[i][j]*(isArm[j]?keep:1);const lost=A[i]*(1-keep);for(const j in W[t])w[j]=(w[j]||0)+W[t][j]*lost;const top=Object.entries(w).sort((a,b)=>b[1]-a[1]).slice(0,4),s=top.reduce((a,q)=>a+q[1],0);pal.push([i,top.map(([j,x])=>[+j,x/s])]);ch++}
 for(const[i,t]of pal)for(let k=0;k<4;k++){si.setComponent(i,k,t[k]?t[k][0]:0);sw.setComponent(i,k,t[k]?t[k][1]:0)}si.needsUpdate=sw.needsUpdate=true;return g.userData.tidy={changed: ch}}
export function createPoser({ THREE, palmAt = 0.74, palmOut = 0.03, palmUp = 0.034, side = 0 }) {
  const V3 = THREE.Vector3, Q4 = THREE.Quaternion, M4 = THREE.Matrix4, D = Math.PI / 180;
  const CURL = { Right: { Index: [28, 45, 25], Middle: [62, 80, 45], Ring: [66, 80, 45], Pinky: [70, 78, 42] }, Left: { Index: [48, 55, 30], Middle: [54, 60, 34], Ring: [58, 60, 34], Pinky: [60, 60, 34] } };
  const at = b => b.getWorldPosition(new V3()), wq = b => b.getWorldQuaternion(new Q4());
  const basis = (x, y) => { const z = new V3().crossVectors(x, y).normalize(); return new Q4().setFromRotationMatrix(new M4().makeBasis(x, new V3().crossVectors(z, x), z)); };
  /* turn a bone by q in world space */
  const turn = (b, q) => { const p = wq(b.parent); b.quaternion.copy(p.clone().invert().multiply(q).multiply(p).multiply(b.quaternion)); b.updateMatrixWorld(true); };
  const setWorld = (b, q) => { b.quaternion.copy(wq(b.parent).invert().multiply(q)); b.updateMatrixWorld(true); };
  function setup(e) {
    const B = e.bones; if (!B.RightHand || !B.RightHandIndex1) return null; e.g.updateMatrixWorld(true); const P = { curl: [], hand: {} };
    const fwd = new V3(0, 0, 1).applyQuaternion(wq(e.g));
    for (const S of ['Right', 'Left']) { const H = B[S + 'Hand'], W = at(H), I = at(B[S + 'HandIndex1']), pk = B[S + 'HandPinky1'], md = B[S + 'HandMiddle1'];
      const K = md ? at(md) : I, f = K.clone().sub(W), reach = f.length(); f.normalize();
      const a = pk ? I.clone().sub(at(pk)) : fwd.clone(); a.addScaledVector(f, -a.dot(f)).normalize();   /* across the knuckles, toward the thumb (no little finger: these men are bound palms down, so that is forward) */
      const n = S === 'Right' ? new V3().crossVectors(a, f) : new V3().crossVectors(f, a);   /* out of the palm */
      const inv = wq(H).invert(); P.hand[S] = { reach, f: f.clone().applyQuaternion(inv), n: n.clone().applyQuaternion(inv), a: a.clone().applyQuaternion(inv), q: basis(f, a).premultiply(inv) };
      const C = { ...CURL[S] }; if (!md) C.Index = S === 'Right' ? C.Middle : C.Middle;   /* one finger chain carries the whole hand */
      for (const F in C) C[F].forEach((deg, i) => { const b = B[S + 'Hand' + F + (i + 1)]; if (!b) return; const next = B[S + 'Hand' + F + (i + 2)] || b.children.find(c => c.isBone), d = next ? at(next).sub(at(b)).normalize() : f;
        const ax = new V3().crossVectors(d, n).normalize().applyQuaternion(wq(b).invert()); P.curl.push([b, b.quaternion.clone().multiply(new Q4().setFromAxisAngle(ax, deg * D))]); }); }
    /* the gun sits in the closed hand and never leaves it */
    const R = P.hand.Right; P.gunQ = new Q4().setFromRotationMatrix(new M4().makeBasis(R.f.clone().negate(), R.a, new V3().crossVectors(R.f.clone().negate(), R.a)));
    P.gunP = R.f.clone().multiplyScalar(R.reach * palmAt).addScaledVector(R.n, palmOut).addScaledVector(R.a, palmUp);
    { const hd = B.Head; P.face = fwd.clone().applyQuaternion(wq(hd).invert()); }
    P.spine = ['Spine02', 'Spine01', 'Spine'].map(k => B[k]).filter(Boolean).sort((x, y) => depth(x) - depth(y));
    P.foot = {}; for (const S of ['Left', 'Right']) { const b = B[S + 'Foot'], t = B[S + 'ToeBase']; if (b) P.foot[S] = { up: new V3(0, 1, 0).applyQuaternion(wq(b).invert()), h: at(b).y - at(e.g).y, toe: t ? t.quaternion.clone() : null }; }
    return e.P = P;
  }
  const depth = b => { let n = 0; for (; b; b = b.parent) n++; return n; };
  function hands(e) { const P = e.P; for (const [b, q] of P.curl) b.quaternion.copy(q); if (e.gun.parent === e.holder) { e.gun.position.copy(P.gunP); e.gun.quaternion.copy(P.gunQ); e.gun.scale.setScalar(1); } }
  const dir = (e, S, k) => e.P.hand[S][k].clone().applyQuaternion(wq(e.bones[S + 'Hand'])), UP = new V3(0, 1, 0);
  /* bend past `max` between forearm and hand is taken out of the wrist */
  function ease(e, S, max, w) { const B = e.bones, fa = at(B[S + 'Hand']).sub(at(B[S + 'ForeArm'])).normalize(), f = dir(e, S, 'f'), an = f.angleTo(fa); if (an > max) turn(B[S + 'Hand'], new Q4().slerp(new Q4().setFromUnitVectors(f, fa), w * (an - max) / an)); }
  /* the revolver stays upright: roll the hand about the barrel, half of it from the forearm, less the steeper he points it */
  function level(e, w) { const f = dir(e, 'Right', 'f'), a = dir(e, 'Right', 'a'), u = UP.clone().addScaledVector(f, -f.y), flat = u.length(); if (flat < 0.35) return; u.normalize(); const an = Math.atan2(new V3().crossVectors(a, u).dot(f), a.dot(u)) * w * Math.min(1, (flat - 0.35) * 2.5);
    const B = e.bones, fa = at(B.RightHand).sub(at(B.RightForeArm)).normalize(); turn(B.RightForeArm, new Q4().setFromAxisAngle(fa, an * 0.5)); const b = dir(e, 'Right', 'f'), c = dir(e, 'Right', 'a'), v = UP.clone().addScaledVector(b, -b.y).normalize(); turn(B.RightHand, new Q4().setFromAxisAngle(b, Math.atan2(new V3().crossVectors(c, v).dot(b), c.dot(v)) * w * Math.min(1, (flat - 0.35) * 2.5))); }
  /* every armed frame, after the mixer and before aim() */
  function hold(e, w = 1) { hands(e); e.g.updateMatrixWorld(true); ease(e, 'Right', 24 * D, w); ease(e, 'Left', 34 * D, w); level(e, 0.85 * w); }
  const barrel = e => e.P.hand.Right.f.clone().applyQuaternion(wq(e.bones.RightHand));
  /* two-bone reach: the elbow stays in the plane it already bends in, and both bones turn with that plane */
  function reach(U, F, H, T, w, drop = 0.25, bend = null) {
    const s = at(U), k = at(F), h = at(H), l1 = k.distanceTo(s), l2 = h.distanceTo(k), d = T.clone().sub(s), L = Math.min(d.length(), (l1 + l2) * 0.985); d.normalize();
    const pole = bend ? bend.clone() : k.clone().sub(s).addScaledVector(new V3(0, -1, 0), drop * l1); pole.addScaledVector(d, -pole.dot(d)); if (pole.lengthSq() < 1e-6) pole.set(0, -1, 0); pole.normalize();
    const c = Math.max(-1, Math.min(1, (l1 * l1 + L * L - l2 * l2) / (2 * l1 * L))), E = s.clone().addScaledVector(d, l1 * c).addScaledVector(pole, l1 * Math.sqrt(1 - c * c)), W = s.clone().addScaledVector(d, L);
    const u0 = k.clone().sub(s).normalize(), f0 = h.clone().sub(k).normalize(), n0 = new V3().crossVectors(u0, f0), u1 = E.clone().sub(s).normalize(), f1 = W.clone().sub(E).normalize(), n1 = new V3().crossVectors(u1, f1);
    if (n0.lengthSq() < 1e-4) n0.copy(n1).applyQuaternion(new Q4().setFromUnitVectors(u1, u0)); const qU = wq(U), qF = wq(F);
    const map = (a0, b0, a1, b1, q) => basis(a1, b1.clone().normalize()).multiply(basis(a0, b0.clone().normalize()).invert()).multiply(q);
    const u = map(u0, n0, u1, n1, qU), f = map(f0, n0, f1, n1, qF); setWorld(U, qU.slerp(u, w)); setWorld(F, qF.copy(wq(F)).slerp(f, w));
  }
  const cap = (q, max) => { const a = 2 * Math.acos(Math.min(1, Math.abs(q.w))); return a > max ? new Q4().slerp(q, max / a) : q; };
  function look(e, target, w = 1) { const P = e.P, B = e.bones; { const nk = B.neck || B.Neck, hd = B.Head, look = target.clone().sub(at(hd)).normalize(), q = cap(new Q4().setFromUnitVectors(P.face.clone().applyQuaternion(wq(hd)), look), 40 * D); const half = new Q4().slerp(q, 0.5 * w * 0.9); if (nk) turn(nk, half); turn(hd, half); } }
  function aim(e, target, w = 1, two = 1, kick = 0) {
    const P = e.P, B = e.bones; if (!P || w < 0.002) return; e.g.updateMatrixWorld(true);
    for (let pass = 0; pass < 2; pass++) { const g = at(e.gun), d = target.clone().sub(g).normalize(); d.applyAxisAngle(UP, side);
      const q = cap(new Q4().setFromUnitVectors(barrel(e), d), 55 * D), part = new Q4().slerp(q, w / P.spine.length); for (const b of P.spine) turn(b, part); }
    /* what the back can't reach, the shoulder does (a rider firing across his saddle) */
    { const q = cap(new Q4().setFromUnitVectors(barrel(e), target.clone().sub(at(e.gun)).normalize().applyAxisAngle(UP, side)), 60 * D); turn(B.RightArm, new Q4().slerp(q, w)); }
    if (kick > 0.01) { const s = new V3().crossVectors(barrel(e), UP).normalize(); turn(B.RightArm, new Q4().setFromAxisAngle(s, 0.1 * kick)); turn(B.RightForeArm, new Q4().setFromAxisAngle(s, 0.2 * kick)); }
    /* he keeps his eyes on you */
    look(e, target, w);
    if (two > 0.01 && B.LeftArm && B.LeftForeArm && B.LeftHand) { const R = P.hand.Right, L = P.hand.Left, rq = wq(B.RightHand), f = R.f.clone().applyQuaternion(rq), n = R.n.clone().applyQuaternion(rq), a = R.a.clone().applyQuaternion(rq);
      /* the left palm closes over the right hand's fingers from the outside: fingers forward and across, thumb up */
      const come = at(B.RightHand).addScaledVector(f, R.reach * 0.4).sub(at(B.LeftForeArm)).normalize(), lf = f.clone().multiplyScalar(0.5).addScaledVector(n, -0.45).addScaledVector(come, 0.55).normalize(), hq = basis(lf, a).multiply(L.q.clone().invert());
      const grip = at(B.RightHand).addScaledVector(f, R.reach * 0.86).addScaledVector(n, 0.062).addScaledVector(a, -0.022);
      const wr = grip.sub(L.f.clone().multiplyScalar(L.reach * 0.8).addScaledVector(L.n, 0.012).applyQuaternion(hq));
      const k = w * two; reach(B.LeftArm, B.LeftForeArm, B.LeftHand, wr, k);
      /* half of the hand's roll belongs to the forearm, or the wrist wrings like a cloth */
      { const ax = at(B.LeftHand).sub(at(B.LeftForeArm)).normalize(), dq = hq.clone().multiply(wq(B.LeftHand).invert()); if (dq.w < 0) dq.set(-dq.x, -dq.y, -dq.z, -dq.w); const tw = 2 * Math.atan2(dq.x * ax.x + dq.y * ax.y + dq.z * ax.z, dq.w); turn(B.LeftForeArm, new Q4().setFromAxisAngle(ax, tw * 0.5 * k)); }
      setWorld(B.LeftHand, wq(B.LeftHand).slerp(hq, k)); }
  }
  /* arms down by his sides, gun along the thigh: a duel's wait */
  function lower(e, w = 1) { const B = e.bones; if (w < 0.01) return; const q = wq(e.g), R = at(B.RightArm).sub(at(B.LeftArm)).setY(0).normalize(), F = new V3(0, 0, 1).applyQuaternion(q); e.g.updateMatrixWorld(true);
    for (const [S, k] of [['Right', 1], ['Left', -1]]) { const s = at(B[S + 'Arm']), L = s.distanceTo(at(B[S + 'ForeArm'])) + at(B[S + 'ForeArm']).distanceTo(at(B[S + 'Hand'])); reach(B[S + 'Arm'], B[S + 'ForeArm'], B[S + 'Hand'], s.addScaledVector(UP, -L * 0.88).addScaledVector(R, k > 0 ? 0.27 : -0.14).addScaledVector(F, k > 0 ? 0.2 : 0.1), w, 0, F.clone().multiplyScalar(-1).addScaledVector(R, k * 0.35));   /* elbows point back and a little out, never in */
      ease(e, S, 12 * D, w);
      /* the palm faces the thigh, thumb forward; half of the roll comes from the forearm (his free hand used to hang palm up) */
      if (S === 'Left') for (const [b, part] of [[B.LeftForeArm, 0.55], [B.LeftHand, 1]]) { const f = dir(e, S, 'f'), a = dir(e, S, 'a'), v = F.clone().addScaledVector(R, 0.25); v.addScaledVector(f, -v.dot(f)); if (v.lengthSq() < 0.05) break; v.normalize(); const ax = b === B.LeftForeArm ? at(B.LeftHand).sub(at(B.LeftForeArm)).normalize() : f; turn(b, new Q4().setFromAxisAngle(ax, Math.atan2(new V3().crossVectors(a, v).dot(f), a.dot(v)) * part * w)); } } }
  /* a foot that carries weight lies flat: a clip made for another skeleton left toes pointing up. ground = floor height in the world */
  function feet(e, ground, w = 1) { const P = e.P, B = e.bones; if (!P || !P.foot || w < 0.01) return; for (const S of ['Left', 'Right']) { const K = P.foot[S], b = B[S + 'Foot']; if (!K) continue; const h = at(b).y - ground, k = w * Math.max(0, Math.min(1, 1 - (h - K.h - 0.03) / 0.08)); if (k < 0.01) continue; const u = K.up.clone().applyQuaternion(wq(b)); if (u.y < 0.4) continue; turn(b, new Q4().slerp(new Q4().setFromUnitVectors(u, UP), k)); const t = B[S + 'ToeBase']; if (t) t.quaternion.slerp(K.toe, k); } }
  /* degrees each wrist and elbow is bent, for the checks */
  function report(e) { const B = e.bones, o = {}; for (const S of ['Right', 'Left']) { const s = at(B[S + 'Arm']), k = at(B[S + 'ForeArm']), h = at(B[S + 'Hand']), f = e.P.hand[S].f.clone().applyQuaternion(wq(B[S + 'Hand'])); o[S] = { wrist: Math.round(h.clone().sub(k).angleTo(f) / D), elbow: Math.round(k.clone().sub(s).angleTo(h.clone().sub(k)) / D) }; } return o; }
  return { setup, hands, hold, aim, lower, look, feet, report, barrel };
}
