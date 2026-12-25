/* The gun in your hand (Jacob: "lets see the high caliber revolver like we do for the rest of the guns, same mechanics and polish").
   Same rules as Hollis Street and Steel Badge: held low on the right, nothing holding it, and the barrel's line always meets the crosshair.
   It has its own small scene and camera and is drawn after the world, so it can never cut into a wall. Recoil, reload and swaps move the gun
   about its grip and add to the aim. Each gun: len = its length in metres, ry = the turn that points its barrel away from you,
   grip = where the hand would be, as fractions of its box (0 back, 1 muzzle; 0 bottom, 1 top), at = where that point sits before your eye. */
import * as THREE from 'three';

export const HELD = {
  revolver: { model: 'colt_walker', len: 0.42, ry: Math.PI, grip: [0.14, 0.45], at: [0.155, -0.2, -0.4], kick: 26, climb: 0.46, back: 0.07, flash: 0.12, steel: [1.15, 1.9, 0.34] },
  rifle: { model: 'lever_rifle', len: 0.98, ry: -Math.PI / 2, grip: [0.3, 0.5], at: [0.17, -0.2, -0.36], kick: 9, climb: 0.2, back: 0.1, flash: 0.13 },
  shotgun: { model: 'coach_gun', len: 0.86, ry: Math.PI / 2, grip: [0.28, 0.5], at: [0.17, -0.2, -0.36], kick: 26, climb: 0.34, back: 0.16, flash: 0.22 },
  dynamite: { model: 'dynamite', len: 0.2, ry: 0, grip: [0.5, 0.4], at: [0.2, -0.17, -0.5], stick: true },
};
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = k => k * k * (3 - 2 * k);

export function createHeld({ renderer, load, flashTex, glowTex, kinds = HELD }) {
  const S = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.01, 10), hold = new THREE.Group(); S.add(hold);
  const hemi = new THREE.HemisphereLight(0xb8c4e0, 0x4a3422, 0.7), key = new THREE.DirectionalLight(0xffd9a8, 2.4), rim = new THREE.DirectionalLight(0x9ab4ff, 1.0);
  key.position.set(-1.2, 2, 1.2); rim.position.set(1.5, 0.7, -1); S.add(hemi, key, rim);
  const guns = {}, st = { yaw: 0, pit: 0, rec: 0, rv: 0, q: 0, swap: 1, cur: null, want: 'revolver', show: 0, ft: 0, fd: 1, fs: 0.1, toss: 0, bob: 0 };

  /* the flash: a star, a white-hot core and a warm glow at the bore, and a light on the gun's own metal */
  const F = new THREE.Group(), sp = (map, color, ro) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, color, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, fog: false })); s.renderOrder = ro; F.add(s); return s; };
  const glow = sp(glowTex, 0xff8a30, 8), star = sp(flashTex, 0xffe2b0, 9), core = sp(glowTex, 0xfff4d8, 10), light = new THREE.PointLight(0xffa050, 0, 1.2, 2); F.visible = false; S.add(light); star.center.set(0.5, 0.2);   /* the flame's root sits on the bore */

  function build(kind, src) {
    const K = kinds[kind], g = src.clone(true), turn = new THREE.Group(), gun = new THREE.Group(); g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); g.visible = true; turn.add(g); turn.rotation.y = K.ry; gun.add(turn); gun.updateMatrixWorld(true);
    g.traverse(o => { o.visible = true; if (o.isMesh) { o.frustumCulled = false; o.castShadow = o.receiveShadow = false; o.layers.set(0); if (K.steel) { const M = o.material = o.material.clone(); M.color.setScalar(K.steel[0]); M.envMapIntensity = K.steel[1]; M.roughness = 1; const lo = K.steel[2].toFixed(2); M.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\nroughnessFactor = ${lo} + (1.0 - ${lo}) * roughnessFactor;`); }; M.customProgramCacheKey = () => 'held' + lo; } } });   /* blued steel, brushed: as it came it was a black mirror */
    const b = new THREE.Box3().setFromObject(gun, true), sz = b.getSize(new THREE.Vector3()), k = K.len / (K.stick ? Math.max(sz.x, sz.y, sz.z) : sz.z); turn.scale.setScalar(k);
    /* the grip goes to the origin, the barrel along -z */
    turn.position.set(-(b.min.x + b.max.x) / 2 * k, -(b.min.y + sz.y * K.grip[1]) * k, -(b.max.z - sz.z * K.grip[0]) * k); gun.updateMatrixWorld(true); b.setFromObject(gun, true);
    /* the bore, from the gun's own points: the front 6 mm, the middle of its height */
    const v = new THREE.Vector3(), lo = new THREE.Vector3(9, 9, 9), hi = new THREE.Vector3(-9, -9, -9); let n = 0;
    gun.traverse(o => { if (!o.isMesh) return; const c = o.geometry.attributes.position.count; for (let i = 0; i < c; i++) { o.getVertexPosition(i, v).applyMatrix4(o.matrixWorld); if (v.z < b.min.z + 0.006) { lo.min(v); hi.max(v); n++; } } });
    const muzzle = n > 3 ? lo.add(hi).multiplyScalar(0.5) : new THREE.Vector3(0, b.max.y * 0.8, b.min.z); muzzle.z = b.min.z - 0.004;
    gun.rotation.order = 'YXZ'; gun.visible = false; hold.add(gun); const part = nm => { let r = null; g.traverse(o => { if (o.name.toLowerCase().startsWith(nm)) r = r || o; }); if (r) r.userData.r0 = r.quaternion.clone(); return r; };
    return guns[kind] = { K, gun, muzzle, cylinder: part('cylinder'), hammer: part('hammer'), spin: 0 };
  }
  const ready = Promise.all(Object.keys(kinds).map(async kind => { const m = await load(kinds[kind].model).catch(() => null); if (m) build(kind, m); }));

  function fire(kind) {
    const G = guns[kind]; if (!G || st.show < 0.05) return; st.q = 0;
    if (G.K.stick) { st.toss = 1; return; }
    st.rv += G.K.kick; G.spin += Math.PI / 3; F.removeFromParent(); G.gun.add(F); F.position.copy(G.muzzle); S.updateMatrixWorld(); G.gun.localToWorld(light.position.copy(G.muzzle).setZ(G.muzzle.z + 0.06));
    F.visible = true; st.fd = st.ft = 0.055 + Math.random() * 0.015; st.fs = G.K.flash * (0.9 + Math.random() * 0.25); st.lean = (Math.random() - 0.5) * 0.4; flash(0);
  }
  function flash(dt) {
    if (!F.visible) return; st.ft -= dt; const k = Math.max(0, st.ft / st.fd), o = 1 - k, s = st.fs;
    { const G = guns[st.cur]; if (G) { S.updateMatrixWorld(); const a = G.gun.localToWorld(_a.copy(G.muzzle)).project(cam), b = G.gun.localToWorld(_b.copy(G.muzzle).setZ(G.muzzle.z + 0.12)).project(cam); star.material.rotation = Math.atan2(a.y - b.y, (a.x - b.x) * cam.aspect) - Math.PI / 2 + st.lean; } }   /* along the barrel as you see it */
    star.material.opacity = Math.min(1, k * 1.6); star.scale.setScalar(s * (1.3 + o * 0.6)); core.material.opacity = k; core.scale.setScalar(s * 0.6 * (1 - o * 0.5)); glow.material.opacity = 0.16 * k; glow.scale.setScalar(s * (2.2 + o)); light.intensity = 3 * k * k;
    if (st.ft <= 0) { F.visible = false; light.intensity = 0; }
  }
  /* x, y: the crosshair in pixels. on: false while a menu is up or the light gun's border is on. down: 0 to 1, behind cover */
  function step(dt, { x, y, kind, on = true, down = 0, move = 0 }) {
    st.want = guns[kind] ? kind : 'revolver'; if (!guns[st.want]) return;
    if (st.cur !== st.want) { st.swap += dt / 0.13; if (st.swap >= 1 || !st.cur) { if (st.cur) guns[st.cur].gun.visible = false; st.cur = st.want; guns[st.cur].gun.visible = true; st.swap = 1; st.rec = st.rv = st.toss = st.q = 0; F.visible = false; light.intensity = 0; } } else st.swap = Math.max(0, st.swap - dt / 0.2);
    st.show += ((on ? 1 : 0) - st.show) * (1 - Math.exp(-dt * 14)); const G = guns[st.cur], K = G.K, m = G.gun;
    /* a stiff spring for the kick, in small steps so it is the same at any frame rate */
    for (let t = Math.min(dt, 0.1); t > 0; t -= 0.004) { const h = Math.min(t, 0.004); st.rv += (-st.rec * 420 - st.rv * 30) * h; st.rec += st.rv * h; }
    st.q = Math.max(0, st.q - dt / 0.5); st.toss = Math.max(0, st.toss - dt / 0.5); st.bob += dt * (1.2 + move * 7);
    const nx = clamp(x / innerWidth * 2 - 1, -1, 1), ny = clamp(1 - y / innerHeight * 2, -1, 1), far = 5, tv = Math.tan(cam.fov * Math.PI / 360), a = 1 - Math.exp(-dt * 30), p = hold.position;
    const low = ease(st.swap) * 0.42 + down * 0.4 + (1 - st.show) * 0.5, wide = Math.min(1, cam.aspect / 1.7);
    p.set(K.at[0] * wide + nx * 0.02 + Math.cos(st.bob) * 0.002 * (1 + move * 2), K.at[1] + ny * 0.008 + Math.abs(Math.sin(st.bob)) * 0.003 * (1 + move * 2) - low, K.at[2]);
    const dx = nx * tv * cam.aspect * far - p.x, dy = ny * tv * far - (p.y + low) - (K.stick ? 0 : G.muzzle.y), dz = far + p.z, soft = K.stick ? 0.25 : 1;
    st.yaw += (Math.atan2(-dx, dz) * soft - st.yaw) * a; st.pit += (Math.atan2(dy, Math.hypot(dx, dz)) * soft - st.pit) * a; hold.rotation.set(st.pit, st.yaw, 0, 'YXZ');
    if (K.stick) { const t = st.toss, thrown = t > 0.45; m.visible = !thrown; m.position.set(0, thrown ? 0 : -t * 0.7, 0); m.rotation.set(-0.35 + t, 0.3, -0.25); }
    else { const r = st.rec, d = st.q > 0 ? Math.sin(Math.min(1, (1 - st.q) * 1.05) * Math.PI) ** 0.7 : 0; m.position.set(-d * 0.03, d * 0.03 + r * 0.02, r * K.back + d * 0.03); m.rotation.set(r * K.climb + d * 0.6, d * 0.35, -r * 0.06 + d * 0.45); }
    if (G.cylinder) { G.turned = (G.turned || 0) + (G.spin - (G.turned || 0)) * (1 - Math.exp(-dt * 26)); G.cylinder.rotation.z = G.turned; }
    if (G.hammer) G.hammer.rotation.x = -Math.min(1, Math.max(0, st.rec) * 1.4) * 0.7;
    flash(dt);
  }
  /* over the finished world, on its own depth */
  /* behind the loading card: every gun and the flash drawn once, so the first shot and the first pickup build nothing new */
  let warming = false; function warm() { warming = true; }
  function draw() { if (warming) { warming = false; const was = Object.values(guns).map(G => [G.gun, G.gun.visible]), sh = st.show, c = st.cur, fv = F.visible; for (const [g] of was) g.visible = true; if (guns.revolver) guns.revolver.gun.add(F); F.visible = true; hold.position.set(0, -0.1, -0.6); S.traverse(o => { if (o.isMesh || o.isSprite) { o.userData.fc = o.frustumCulled; o.frustumCulled = false; } }); st.show = 1; st.cur = c || 'revolver'; draw(); S.traverse(o => { if (o.userData.fc !== undefined) { o.frustumCulled = o.userData.fc; delete o.userData.fc; } }); st.show = sh; st.cur = c; F.visible = fv; for (const [g, v] of was) g.visible = v; return; }
    if (st.show < 0.02 || !st.cur) return; const ac = renderer.autoClear, su = renderer.shadowMap.autoUpdate; renderer.autoClear = false; renderer.shadowMap.autoUpdate = false; renderer.clearDepth(); renderer.render(S, cam); renderer.autoClear = ac; renderer.shadowMap.autoUpdate = su; }
  /* where the muzzle sits on the screen (-1 to 1), for smoke in the world */
  function muzzle(out) { const G = guns[st.cur]; if (!G || G.K.stick || st.show < 0.05) return null; S.updateMatrixWorld(); return G.gun.localToWorld(out.copy(G.muzzle)).project(cam); }
  return { S, cam, guns, st, ready, build, fire, step, draw, warm, muzzle, reload() { st.q = 1; const G = guns.revolver; if (G) G.spin += Math.PI * 2; }, resize() { cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); },
    light(env, k, warm) { S.environment = env; S.environmentIntensity = k; key.color.set(warm ? 0xffd9a8 : 0xc8d4f0); hemi.intensity = warm ? 0.7 : 0.55; } };
}
