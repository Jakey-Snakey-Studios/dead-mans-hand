// Dead Man's Hand - Vertical Slice 0.1.0 (Jakey Snakey Studios)
// The Dry Creek bank job: turn-based XCOM-style shootout on a Wild West main street.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Sky } from 'three/addons/objects/Sky.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { clone as skClone } from 'three/addons/utils/SkeletonUtils.js';

export const VERSION = '0.1.7';
export const CHANGES = [
  ['0.1.7', 'Long guns held properly in cover and on the move: low ready across the body, both hands on the gun, the gun kept upright (no twisted wrists).',
    'No more standing up to die: lawmen shot in cover fall from the crouch, and hits in cover stay in cover.',
    'Removed the arms-out "T" death fall; head shots now drop backward clutching.'],
  ['0.1.6', 'Fix: a gut or leg hit no longer leaves the body stuck bent over; every hit now springs back.'],
  ['0.1.5', 'Hits land where the bullet does: head shots snap the head back, chest hits stagger and twist, gut shots double them over, leg shots buckle a knee.',
    'Each gun hits differently: the revolver is a sharp twitch, the rifle spins them off line, the shotgun throws them back.',
    'Deaths match the hit (head shots drop fast, gut shots crumple, shotgun kills fly back), bodies stop at walls and settle with a puff of dust when they land.'],
  ['0.1.4', 'Guns are held properly: revolvers stay holstered until the outlaw draws to aim; rifles and shotguns are carried at low ready in both hands and shouldered to fire.',
    'Dynamite works from any distance it can reach (11 tiles): tap a spot or a lawman, then tap again or press Throw. Too far tells you so.',
    'Hits and deaths have weight: flinch away from the shot, knock-back, deaths that match the direction of the shot, dropped guns and a blood pool.',
    'New targeting arc over everyone\'s heads onto a spinning reticle; the bank door is a beam of light; the bank sits on the ground; lighter characters for smoother play.'],
  ['0.1.3', 'Smoother: the move grid only redraws when it changes (fewer hitches on iPad).'],
  ['0.1.2', 'Gun handling: revolvers come up one-handed at eye line, rifles and shotguns to the shoulder with both hands, aimed at the target before every shot, with recoil.',
    'Before a shot the camera shows the target with a status card (hit chance and cover), holds for the shot and result, then returns to your outlaw.',
    'The bank door objective is now a labelled ring instead of a dashed square.'],
  ['0.1.1', 'Shot cam: the camera swings over the outlaw\'s shoulder for Dead Eye shots and shots that can drop a lawman.'],
  ['0.1.0', 'Playable: the Dry Creek bank job.',
    'Turn-based shootout: two actions each, move between cover, shoot with real hit chances, half and full cover, flanking.',
    'Blow the vault with dynamite, grab the money, and hold the street when the Pinkertons ride in.',
    'Bravado: a kill gives the shooter an action back. Dead Eye fills as you hit; spend it to mark up to three lawmen and fire them all.',
    'Overwatch, Hunker, Reload and Dynamite that wrecks cover.',
    'Recorded gunshots, ricochets and explosions; muzzle flash and gunsmoke.',
    'Downed outlaws are wounded, not killed: they sit out the next jobs.'],
  ['0.0.2', 'Style Frame: the Dry Creek bank job at golden hour.'],
  ['0.0.1', 'Project started: pitch and reference study.'],
];

const TOUCH = matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window;
const SHOWCASE = /showcase/.test(location.hash);
const $ = s => document.querySelector(s);
const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = THREE.MathUtils.clamp;

// =====================================================================
// Renderer, scene, light
// =====================================================================
const canvas = $('#c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, TOUCH ? 1.25 : 1.5));
renderer.toneMapping = THREE.AgXToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0xd8ab72, 0.0055);
const camera = new THREE.PerspectiveCamera(38, 1, 0.3, 900);

const sky = new Sky(); sky.scale.setScalar(800); scene.add(sky);
const su = sky.material.uniforms;
su.turbidity.value = 9; su.rayleigh.value = 2.2; su.mieCoefficient.value = 0.006; su.mieDirectionalG.value = 0.82;
const sunDir = new THREE.Vector3().setFromSphericalCoords(1, THREE.MathUtils.degToRad(90 - 9), THREE.MathUtils.degToRad(-78));
su.sunPosition.value.copy(sunDir);
{
  const pm = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene(); const s2 = new Sky(); s2.scale.setScalar(800);
  s2.material.uniforms.sunPosition.value.copy(sunDir); s2.material.uniforms.turbidity.value = 9; envScene.add(s2);
  scene.environment = pm.fromScene(envScene, 0.04).texture; scene.environmentIntensity = 0.55;
}
const sun = new THREE.DirectionalLight(0xffc98a, 4.2);
sun.position.copy(sunDir).multiplyScalar(60);
sun.castShadow = true;
sun.shadow.mapSize.setScalar(TOUCH ? 1024 : 2048);
Object.assign(sun.shadow.camera, { left: -34, right: 34, top: 26, bottom: -26, near: 1, far: 160 });
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
scene.add(sun, sun.target);
scene.add(new THREE.HemisphereLight(0x6f86a6, 0x7a5a3e, 0.42));

const tl = new THREE.TextureLoader();
function tex(name, srgb, rep) {
  const t = tl.load(`assets/tex/${name}.webp`); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const ground = new THREE.Mesh(new THREE.PlaneGeometry(220, 160),
  new THREE.MeshStandardMaterial({ map: tex('street_col', 1, 36), normalMap: tex('street_nrm', 0, 36), roughnessMap: tex('street_rgh', 0, 36), color: 0xe8cfae }));
ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
{
  const c = document.createElement('canvas'); c.width = 16; c.height = 256; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, 'rgba(70,45,25,0)'); gr.addColorStop(0.3, 'rgba(70,45,25,.32)'); gr.addColorStop(0.42, 'rgba(70,45,25,.12)');
  gr.addColorStop(0.58, 'rgba(70,45,25,.12)'); gr.addColorStop(0.7, 'rgba(70,45,25,.32)'); gr.addColorStop(1, 'rgba(70,45,25,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 16, 256);
  const rut = new THREE.Mesh(new THREE.PlaneGeometry(200, 7), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
  rut.rotation.x = -Math.PI / 2; rut.position.set(0, 0.01, -0.8); scene.add(rut);
}

// =====================================================================
// Audio (recorded library sounds; unlocked on first tap)
// =====================================================================
const AC = window.AudioContext || window.webkitAudioContext;
const audio = { ctx: null, buf: {}, master: null, on: true };
const SFX = ['revolver1', 'revolver2', 'revolver3', 'tail1', 'tail2', 'rifle1', 'shotgun1', 'shotgun2', 'lever1', 'ricochet1', 'ricochet2', 'ricochet3', 'wood', 'dynamite', 'horse', 'wind', 'paper'];
function audioInit() {
  if (audio.ctx) { if (audio.ctx.state === 'suspended') audio.ctx.resume(); return; }
  try { audio.ctx = new AC(); } catch (e) { return; }
  audio.master = audio.ctx.createGain(); audio.master.gain.value = 0.8; audio.master.connect(audio.ctx.destination);
  for (const n of SFX) fetch(`assets/sfx/${n}.mp3`).then(r => r.arrayBuffer()).then(b => audio.ctx.decodeAudioData(b)).then(b => { audio.buf[n] = b; if (n === 'wind') ambience(); }).catch(() => {});
}
addEventListener('pointerdown', audioInit, { passive: true });
function sfx(name, vol = 1, rate = 1, at = null) {
  if (!audio.ctx || !audio.on) return;
  const b = audio.buf[name]; if (!b) return;
  const s = audio.ctx.createBufferSource(); s.buffer = b; s.playbackRate.value = rate * (deadEye.on || deadEye.firing ? 0.75 : 1);
  const g = audio.ctx.createGain();
  let v = vol;
  if (at) { const d = at.distanceTo(focus); v *= clamp(1.4 - d / 40, 0.35, 1); }
  g.gain.value = v; s.connect(g); g.connect(audio.master); s.start();
}
function ambience() {
  const b = audio.buf.wind; if (!b) return;
  const s = audio.ctx.createBufferSource(); s.buffer = b; s.loop = true;
  const g = audio.ctx.createGain(); g.gain.value = 0.12; s.connect(g); g.connect(audio.master); s.start();
}
const GUNSFX = {
  revolver: () => { sfx('revolver' + (1 + (Math.random() * 3 | 0)), 0.9, rnd(0.95, 1.05)); sfx('tail' + (1 + (Math.random() * 2 | 0)), 0.45, rnd(0.9, 1)); },
  lever_rifle: () => { sfx('rifle1', 0.85, rnd(0.97, 1.04)); sfx('tail1', 0.4, 0.85); setTimeout(() => sfx('lever1', 0.5, 1.1), 420); },
  shotgun: () => { sfx('shotgun' + (1 + (Math.random() * 2 | 0)), 0.95, rnd(0.95, 1.03)); sfx('tail2', 0.5, 0.8); },
};

// =====================================================================
// Level layout
// =====================================================================
// h: height in metres; floor: share of height below ground (stray geometry); cover: 'full'|'half'
const PROPS = [
  ['bank', { h: 13.2, floor: 0.302, x: 0.5, z: -13.0, ry: 0, cover: 'full', bank: true }],
  ['saloon', { h: 10, x: -15.5, z: -12.5, ry: 0.02, cover: 'full', big: true }],
  ['general_store', { h: 7.2, x: 15.5, z: -12.0, ry: -0.03, cover: 'full', big: true }],
  ['sheriff_office', { h: 6, x: 29, z: -10.5, ry: -0.18 }],
  ['water_tower', { h: 12, x: -31, z: -23.5, ry: 0.4 }],
  ['telegraph_pole', { h: 8, x: -24, z: -5.8, ry: 0 }], ['telegraph_pole', { h: 8, x: 8, z: -6.3, ry: 0 }], ['telegraph_pole', { h: 8, x: 38, z: -8, ry: 0 }],
  ['cactus', { h: 5.5, x: -38, z: 2.0, ry: 0.5 }], ['cactus', { h: 4.2, x: 41, z: -1.0, ry: 2 }],
  ['outhouse', { h: 2.6, x: 23, z: -19.5, ry: 0.3 }],
  ['horse', { h: 1.75, x: -14, z: 9.5, ry: -1.9 }],
  // Outlaw side
  ['covered_wagon', { h: 3.3, x: -9.5, z: 3.8, ry: Math.PI - 0.12, cover: 'full', big: true }],
  ['crates', { h: 1.9, x: -2.6, z: 2.6, ry: 0.2, cover: 'full' }],
  ['barrels', { h: 1.15, x: 3.4, z: 3.0, ry: -0.3, cover: 'half' }],
  ['water_trough', { h: 0.85, x: 9.2, z: 2.8, ry: 0.04, cover: 'half' }],
  ['hay_bales', { h: 2.0, x: -16, z: 5.5, ry: 0.4, cover: 'full' }],
  // Middle of the street
  ['barrels', { h: 1.1, x: -5.5, z: -1.2, ry: 0.9, cover: 'half' }],
  ['crates', { h: 1.5, x: 6.2, z: -1.5, ry: -0.5, cover: 'full' }],
  ['hay_bales', { h: 1.4, x: 13.5, z: 0.8, ry: 1.3, cover: 'full' }],
  // Lawmen side
  ['stagecoach', { h: 3.0, x: -8.5, z: -4.0, ry: 0.08, cover: 'full', big: true }],
  ['hitching_post', { h: 1.15, x: 6.5, z: -5.2, ry: 0, cover: 'half' }],
  ['wanted_board', { h: 2.5, x: 14.2, z: -8.6, ry: -0.25, cover: 'half' }],
  ['barrels', { h: 1.1, x: 18.5, z: -7.3, ry: 1, cover: 'half' }],
  ['crates', { h: 1.7, x: -14, z: -7.4, ry: -0.4, cover: 'full' }],
  ['water_trough', { h: 0.85, x: -1.5, z: -5.6, ry: 0.1, cover: 'half' }],
];
// Units. aim: base hit %. gun: revolver | lever_rifle | shotgun
const ROSTER = [
  { id: 'cole', file: 'outlaw', side: 'o', name: 'Cole Harlan', role: 'Gunslinger', h: 1.82, x: -2.6, z: 4.2, gun: 'revolver', hp: 7, aim: 72 },
  { id: 'mae', file: 'sharpshooter', side: 'o', name: 'Mae Turner', role: 'Sharpshooter', h: 1.7, x: 9.3, z: 4.1, gun: 'lever_rifle', hp: 5, aim: 80 },
  { id: 'kid', file: 'young_outlaw', side: 'o', name: 'Kid Reyes', role: 'Scout', h: 1.74, x: 3.6, z: 4.5, gun: 'revolver', hp: 5, aim: 66, move: 8 },
  { id: 'elias', file: 'old_gunslinger', side: 'o', name: 'Elias Crane', role: 'Shotgunner', h: 1.78, x: -9.5, z: 6.2, gun: 'shotgun', hp: 7, aim: 64 },
  { id: 'sheriff', file: 'sheriff', side: 'l', name: 'Sheriff Hale', h: 1.85, x: -3.2, z: -6.6, gun: 'revolver', hp: 7, aim: 72 },
  { id: 'deputy', file: 'deputy', side: 'l', name: 'Deputy Pike', h: 1.8, x: 6.6, z: -6.6, gun: 'lever_rifle', hp: 5, aim: 66 },
  { id: 'pink', file: 'pinkerton', side: 'l', name: 'Agent Voss', h: 1.83, x: -9.5, z: -5.6, gun: 'revolver', hp: 6, aim: 70 },
  { id: 'heavy', file: 'pinkerton_heavy', side: 'l', name: 'Agent Brand', h: 1.95, x: 13.0, z: -7.0, gun: 'shotgun', hp: 9, aim: 62 },
];
// Reinforcements when the vault blows
const REINF = [
  { id: 'pink2', file: 'pinkerton', side: 'l', name: 'Agent Crowe', h: 1.83, x: 19, z: -3.5, gun: 'lever_rifle', hp: 6, aim: 70 },
  { id: 'deputy2', file: 'deputy', side: 'l', name: 'Deputy Shaw', h: 1.8, x: 19, z: 1.5, gun: 'revolver', hp: 5, aim: 64 },
];
const GUN = {
  revolver: { ammo: 6, dmg: [3, 4], range: 12, len: 0.3, grip: 0.12 },
  lever_rifle: { ammo: 5, dmg: [3, 5], range: 18, len: 1.02, grip: 0.36 },
  shotgun: { ammo: 2, dmg: [4, 6], range: 7, len: 0.95, grip: 0.34 },
};
const CLIP = {
  idle: 'Idle', alert: 'Alert', walk: 'Walk', run: 'Run', cover: 'CrouchLookAroundBow', aim: 'Female Crouch Pick Gun Point Forward',
  hit: 'Gunshot Reaction', die: 'dying backwards', throw: 'Crouch Pull and Throw', reload: 'Standing Reload', creload: 'Kneeling Reload',
};
const AIM_FROM = 1.05, AIM_FIRE = 1.72;
const DYN_RANGE = 11;   // tiles (XCOM grenades reach about 10 to 11)   // inside the crouch-aim clip: rise from cover, gun forward

// =====================================================================
// Loading
// =====================================================================
const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
const cache = {};
const load = f => (cache[f] ||= loader.loadAsync(`assets/models/${f}.glb`));
let toLoad = 0, loaded = 0;
function loadTick() { loaded++; const b = $('#loadFill'); if (b) b.style.width = (100 * loaded / toLoad) + '%'; }
function fitHeight(obj, h, floor = 0) {
  obj.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(obj);
  obj.scale.multiplyScalar(h / Math.max(1e-6, b.max.y - b.min.y)); obj.updateMatrixWorld(true);
  const b2 = new THREE.Box3().setFromObject(obj);
  obj.position.x -= (b2.min.x + b2.max.x) / 2; obj.position.z -= (b2.min.z + b2.max.z) / 2; obj.position.y -= b2.min.y + floor * h;
}
function prep(root) { root.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; if (o.material) o.material.envMapIntensity = 0.8; } }); }
function place(inner, x, z, ry) { const g = new THREE.Group(); g.add(inner); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g); return g; }

// =====================================================================
// Grid, cover, line of sight
// =====================================================================
const TS = 1.6, GX0 = -20.8, GZ0 = -10.4, NX = 28, NZ = 13;
const tx = i => GX0 + (i + 0.5) * TS, tz = j => GZ0 + (j + 0.5) * TS;
const ti = x => Math.floor((x - GX0) / TS), tj = z => Math.floor((z - GZ0) / TS);
const inGrid = (i, j) => i >= 0 && j >= 0 && i < NX && j < NZ;
const K = (i, j) => j * NX + i;
const blocked = new Uint8Array(NX * NZ);
const coverOf = new Int8Array(NX * NZ);
const props = [];
let doorTile = null;
function rebuildGrid() {
  gridVer++; blocked.fill(0); coverOf.fill(0);
  for (const p of props) if (p.alive && p.o.cover) {
    const b = p.box, sh = p.o.bank ? 0.6 : 0.1, pad = TS * 0.35;
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
      const x = tx(i), z = tz(j);
      if (x > b.min.x + sh - pad && x < b.max.x - sh + pad && z > b.min.z + sh - pad && z < b.max.z - sh + pad) {
        blocked[K(i, j)] = 1; coverOf[K(i, j)] = Math.max(coverOf[K(i, j)], p.o.cover === 'full' ? 2 : 1);
      }
    }
  }
  if (doorTile) { blocked[K(...doorTile)] = 0; coverOf[K(...doorTile)] = 0; }
}
const DIR4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
function coverAt(i, j, sx, sz) {
  let best = 0; const dx = sx - tx(i), dz = sz - tz(j), dl = Math.hypot(dx, dz) || 1;
  for (const [a, b] of DIR4) {
    const ni = i + a, nj = j + b; if (!inGrid(ni, nj)) continue;
    const c = coverOf[K(ni, nj)]; if (!c) continue;
    if ((a * dx + b * dz) / dl > 0.35) best = Math.max(best, c);
  }
  return best;
}
function hasCover(i, j) { let m = 0; for (const [a, b] of DIR4) if (inGrid(i + a, j + b)) m = Math.max(m, coverOf[K(i + a, j + b)]); return m; }
function los(ax, az, bx, bz) {
  const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / 0.4);
  const ai = ti(ax), aj = tj(az), bi = ti(bx), bj = tj(bz);
  for (let s = 1; s < n; s++) {
    const x = ax + (bx - ax) * s / n, z = az + (bz - az) * s / n, i = ti(x), j = tj(z);
    if (!inGrid(i, j)) continue;
    if (coverOf[K(i, j)] === 2 && Math.max(Math.abs(i - ai), Math.abs(j - aj)) > 1 && Math.max(Math.abs(i - bi), Math.abs(j - bj)) > 1) return false;
  }
  return true;
}
function reach(u, maxCost) {
  const dist = new Float32Array(NX * NZ).fill(Infinity), prev = new Int32Array(NX * NZ).fill(-1);
  const occ = new Set(units.filter(o => o.alive && o !== u).map(o => K(o.i, o.j)));
  const s = K(u.i, u.j); dist[s] = 0; const open = [s];
  while (open.length) {
    let bi = 0; for (let q = 1; q < open.length; q++) if (dist[open[q]] < dist[open[bi]]) bi = q;
    const c = open.splice(bi, 1)[0], ci = c % NX, cj = (c / NX) | 0;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
      if (!a && !b) continue; const ni = ci + a, nj = cj + b; if (!inGrid(ni, nj)) continue;
      const n = K(ni, nj); if (blocked[n] || occ.has(n)) continue;
      if (u.side === 'l' && doorTile && ni === doorTile[0] && nj === doorTile[1]) continue;
      if (a && b && (blocked[K(ci + a, cj)] || blocked[K(ci, cj + b)])) continue;
      const nd = dist[c] + (a && b ? 1.41 : 1); if (nd > maxCost || nd >= dist[n]) continue;
      dist[n] = nd; prev[n] = c; open.push(n);
    }
  }
  return { dist, prev };
}
function pathTo(r, i, j) { const out = []; let c = K(i, j); while (c >= 0) { out.unshift([c % NX, (c / NX) | 0]); c = r.prev[c]; } return out; }

// =====================================================================
// Units
// =====================================================================
const units = [];
async function makeUnit(d) {
  const gltf = await load(d.file);
  const m = skClone(gltf.scene); prep(m); fitHeight(m, d.h);
  let i = clamp(ti(d.x), 0, NX - 1), j = clamp(tj(d.z), 0, NZ - 1);
  if (blocked[K(i, j)] || units.some(o => o.alive && o.i === i && o.j === j)) { // nudge to a free tile
    outer: for (let r = 1; r < 4; r++) for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) { const ni = i + a, nj = j + b; if (inGrid(ni, nj) && !blocked[K(ni, nj)] && !units.some(o => o.alive && o.i === ni && o.j === nj)) { i = ni; j = nj; break outer; } }
  }
  const g = place(m, tx(i), tz(j), d.side === 'o' ? Math.PI : 0);
  const mixer = new THREE.AnimationMixer(m);
  const acts = {}; for (const c of gltf.animations) acts[c.name] = mixer.clipAction(c);
  const bones = {}; m.traverse(o => { if (o.isBone) bones[o.name] = o; });
  const hand = bones.RightHand;
  const u = Object.assign({}, d, { g, m, mixer, acts, hand, bones, aimW: 0, aimGoal: 0, aimAt: new THREE.Vector3(), kick: 0, springs: [], jl: new Map(), i, j, max: d.hp, ap: 2, ammo: GUN[d.gun].ammo, alive: true, down: false, ow: false, hunker: false, cur: null, muzzle: null, tag: null });
  u.muzzle = await attachGun(hand, d.gun);
  units.push(u);
  setIdle(u, true);
  mixer.update(Math.random() * 3);
  return u;
}
async function attachGun(hand, kind) {
  const fit = GUN[kind];
  const gun = (await load(kind)).scene.clone(true); prep(gun);
  gun.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(gun), sz = b.getSize(new THREE.Vector3());
  gun.scale.multiplyScalar(fit.len / Math.max(sz.x, sz.y, sz.z)); gun.updateMatrixWorld(true);
  const bb = new THREE.Box3().setFromObject(gun), c = bb.getCenter(new THREE.Vector3());
  gun.position.sub(new THREE.Vector3(bb.max.x - fit.grip * fit.len, c.y, c.z));
  const pivot = new THREE.Group(); pivot.add(gun); pivot.rotation.set(0, Math.PI, 0); pivot.position.set(0, 0.07, 0.02);
  const muzzle = new THREE.Object3D(); muzzle.position.set(-(1 - fit.grip) * fit.len, 0, 0); pivot.add(muzzle);
  hand.updateMatrixWorld(true);
  const ws = new THREE.Vector3(); hand.getWorldScale(ws);
  const holder = new THREE.Group(); holder.scale.set(1 / ws.x, 1 / ws.y, 1 / ws.z); holder.add(pivot); hand.add(holder);
  muzzle.userData.holder = holder;
  if (kind === 'revolver') holder.visible = false;   // holstered until drawn
  return muzzle;
}
function play(u, name, { loop = true, fade = 0.25, from = 0, speed = 1 } = {}) {
  const a = u.acts[name]; if (!a) return null;
  if (u.cur === a && loop && a.isRunning()) return a;
  a.reset(); a.time = from; a.timeScale = speed; a.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, Infinity); a.clampWhenFinished = !loop;
  a.enabled = true; a.setEffectiveWeight(1); a.play();
  if (u.cur && u.cur !== a) u.cur.crossFadeTo(a, fade, false); else if (fade) a.fadeIn(fade);
  u.cur = a; return a;
}
function setIdle(u, instant) {
  if (!u.alive) return;
  const c = hasCover(u.i, u.j);
  play(u, c ? CLIP.cover : (u.side === 'o' ? CLIP.idle : CLIP.alert), { fade: instant ? 0 : 0.35 });
  faceFoe(u);
}
function faceFoe(u) {
  const foes = units.filter(o => o.alive && o.side !== u.side); if (!foes.length) return;
  let best = foes[0], bd = Infinity; for (const f of foes) { const d = Math.hypot(f.g.position.x - u.g.position.x, f.g.position.z - u.g.position.z); if (d < bd) { bd = d; best = f; } }
  u.faceTo = Math.atan2(best.g.position.x - u.g.position.x, best.g.position.z - u.g.position.z);
}
let timers = [], tweens = [], clock = 0;

// ---------------------------------------------------------------------
// Aiming: the arms are posed toward the target after the animation runs.
// Revolver: one hand, arm out at eye line. Long guns: shouldered, left hand on the fore-end.
// ---------------------------------------------------------------------
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3(), _e = new THREE.Vector3();
const _q1 = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion();
function pointBone(bone, child, target, w) {
  const bp = bone.getWorldPosition(_a), cp = child.getWorldPosition(_b);
  const d0 = cp.sub(bp).normalize(), d1 = _c.copy(target).sub(bp).normalize();
  _q1.setFromUnitVectors(d0, d1);
  bone.getWorldQuaternion(_q2); _q1.multiply(_q2);
  bone.parent.getWorldQuaternion(_q3).invert(); _q3.multiply(_q1);
  bone.quaternion.slerp(_q3, w); bone.updateMatrixWorld(true);
}
function twoBoneIK(root, mid, end, target, pole, w) {
  const rp = root.getWorldPosition(new THREE.Vector3()), mp = mid.getWorldPosition(new THREE.Vector3()), ep = end.getWorldPosition(new THREE.Vector3());
  const la = rp.distanceTo(mp), lb = mp.distanceTo(ep);
  const toT = target.clone().sub(rp); const c = clamp(toT.length(), Math.abs(la - lb) + 1e-3, la + lb - 1e-3); toT.normalize();
  const cosA = clamp((la * la + c * c - lb * lb) / (2 * la * c), -1, 1), A = Math.acos(cosA);
  const n = new THREE.Vector3().crossVectors(toT, pole.clone().sub(rp)).normalize();
  if (n.lengthSq() < 1e-6) n.set(0, 1, 0);
  const elbowDir = toT.clone().applyAxisAngle(n, -A);
  let elbow = rp.clone().addScaledVector(elbowDir, la);
  if (elbow.clone().sub(rp).dot(pole.clone().sub(rp)) < 0) elbow = rp.clone().addScaledVector(toT.clone().applyAxisAngle(n, A), la);
  pointBone(root, mid, elbow, w);
  pointBone(mid, end, rp.clone().addScaledVector(toT, c), w);
}
// Pick a clip by name from what this character actually has (names vary in case and spacing)
function clipLike(u, ...names) {
  const keys = Object.keys(u.acts), norm = x => x.toLowerCase().replace(/[^a-z0-9]/g, '');
  const found = names.map(n => keys.find(k => norm(k) === norm(n))).filter(Boolean);
  return found.length ? found[(Math.random() * found.length) | 0] : null;
}
// Jolts: damped springs that rotate chosen bones about a world axis, layered on top of whatever clip is playing.
// This is the cheap stand-in for RDR2-style physical reactions: each hit zone and each gun kicks different bones.
const UP = new THREE.Vector3(0, 1, 0), _qa = new THREE.Quaternion(), _qb = new THREE.Quaternion(), _va = new THREE.Vector3();
function jolt(u, axis, bones, imp, k = 160, c = 13) { u.springs.push({ axis: axis.clone().normalize(), bones, x: 0, v: imp, k, c, age: 0 }); }
function applyFlinch(u, dt) {
  // Undo last frame's offsets on bones the clip doesn't drive (the mixer would otherwise leave them to pile up)
  const J = u.jl; for (const [b, r] of J) if (b.quaternion.equals(r.after)) b.quaternion.copy(r.before); J.clear();
  const s = u.springs; if (!s.length) return;
  for (let n = s.length - 1; n >= 0; n--) {
    const p = s[n]; p.v += (-p.k * p.x - p.c * p.v) * dt; p.x += p.v * dt; p.age += dt;
    if (p.age > 0.2 && Math.abs(p.x) < 0.002 && Math.abs(p.v) < 0.02) { s.splice(n, 1); continue; }
    for (const [name, share] of p.bones) {
      const b = u.bones[name]; if (!b) continue;
      if (!J.has(b)) J.set(b, { before: b.quaternion.clone(), after: new THREE.Quaternion() });
      _va.copy(p.axis).applyQuaternion(b.parent.getWorldQuaternion(_qa).invert()).normalize();
      b.quaternion.premultiply(_qb.setFromAxisAngle(_va, p.x * share));
    }
  }
  for (const [b, r] of J) r.after.copy(b.quaternion);
}
function axesFor(u, from) {
  const away = new THREE.Vector3(u.g.position.x - from.x, 0, u.g.position.z - from.z).normalize();
  const face = new THREE.Vector3(Math.sin(u.g.rotation.y), 0, Math.cos(u.g.rotation.y));
  return { away, lean: new THREE.Vector3().crossVectors(UP, away), fold: new THREE.Vector3().crossVectors(UP, face) };
}
// Where the bullet lands (head shots are likelier on criticals)
function hitZone(crit) {
  const r = Math.random(), head = crit ? 0.35 : 0.1;
  return r < head ? 'head' : r < head + 0.42 ? 'chest' : r < head + 0.67 ? 'gut' : 'leg';
}
const ZONE_Y = { head: 0.93, chest: 0.72, gut: 0.58, leg: 0.3 };
// Revolver: a sharp twitch. Rifle: spun off line. Shotgun: thrown back. Explosion: everything at once.
function hitReact(u, from, zone, gun) {
  const { lean, fold } = axesFor(u, from);
  const P = gun === 'shotgun' ? 1.6 : gun === 'lever_rifle' ? 1.25 : gun === 'blast' ? 1.8 : 1;
  const k = gun === 'revolver' ? 220 : 150, c = gun === 'revolver' ? 15 : 12, tw = Math.random() < 0.5 ? -1 : 1;
  if (zone === 'head') {
    jolt(u, lean, [['Head', 0.9], ['neck', 0.5], ['Spine02', 0.2]], 18 * P, 230, 12);
  } else if (zone === 'chest') {
    jolt(u, lean, [['Spine01', 0.35], ['Spine02', 0.45], ['Head', 0.25]], 13 * P, k, c);
    jolt(u, UP, [['Spine01', 0.3], ['Spine02', 0.4]], tw * (gun === 'lever_rifle' ? 15 : 8) * P, k, c);
  } else if (zone === 'gut') {
    jolt(u, fold, [['Spine', 0.35], ['Spine01', 0.45], ['Spine02', 0.3], ['Head', 0.2]], 14 * P, 100, 8);
    jolt(u, lean, [['Spine', 0.15]], 4 * P, k, c);
  } else {
    const L = Math.random() < 0.5 ? 'Left' : 'Right';
    jolt(u, fold, [[L + 'UpLeg', -0.6], [L + 'Leg', 1.1]], 14 * P, 100, 8);
    jolt(u, fold, [['Spine01', 0.25], ['Spine02', 0.25]], 5 * P, 140, 11);
    const y0 = u.g.position.y;
    tweens.push({ t0: clock, dur: 0.55, f: q => { u.g.position.y = y0 - 0.18 * Math.sin(Math.PI * Math.min(1, q * 1.6)) * (1 - q * 0.4); }, r: () => { u.g.position.y = y0; } });
  }
  if (gun === 'shotgun' || gun === 'blast') jolt(u, lean, [['Spine', 0.3], ['Spine01', 0.3]], 6 * P, 120, 10);
}
// Kept for callers that only know where the shot came from
function flinch(u, from, power = 1) { hitReact(u, from, 'chest', power > 1.5 ? 'blast' : power > 1.2 ? 'shotgun' : 'revolver'); }
// Slide away from the shot, stopping short of anything solid
function knockback(u, from, dist, dur) {
  const d = new THREE.Vector3(u.g.position.x - from.x, 0, u.g.position.z - from.z).normalize();
  const sx = u.g.position.x, sz = u.g.position.z;
  let ok = 0;
  for (let s = 0.1; s <= dist + 1e-6; s += 0.1) {
    const i = ti(sx + d.x * (s + 0.25)), j = tj(sz + d.z * (s + 0.25));
    if (!inGrid(i, j) || (blocked[K(i, j)] && !(i === u.i && j === u.j))) break; ok = s;
  }
  dist = ok;
  tweens.push({ t0: clock, dur, f: k => { const e = 1 - (1 - k) * (1 - k); u.g.position.x = sx + d.x * dist * e; u.g.position.z = sz + d.z * dist * e; } });
}
function dropGun(u) {
  const h = u.muzzle && u.muzzle.userData.holder; if (!h || !h.visible && u.gun === 'revolver') return;
  h.updateWorldMatrix(true, true);
  const wp = new THREE.Vector3(), wq = new THREE.Quaternion(), ws = new THREE.Vector3();
  h.matrixWorld.decompose(wp, wq, ws);
  scene.attach(h); h.visible = true;
  chunks.push({ m: h, v: new THREE.Vector3(rnd(-1, 1), rnd(1.5, 2.5), rnd(-1, 1)), w: new THREE.Vector3(rnd(-6, 6), rnd(-6, 6), rnd(-6, 6)), t: 0, keep: true });
}
function bloodPool(u) {
  const m = new THREE.Mesh(new THREE.CircleGeometry(1, 24), new THREE.MeshBasicMaterial({ map: TX.smoke, color: 0x3a0806, transparent: true, opacity: 0.85, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.set(u.g.position.x, 0.03, u.g.position.z); m.scale.setScalar(0.05); scene.add(m);
  tweens.push({ t0: clock + 0.8, dur: 4, f: k => m.scale.setScalar(0.05 + 0.75 * Math.sqrt(Math.max(0, k))) });
}
function applyAim(u, dt) {
  u.aimW += (u.aimGoal - u.aimW) * Math.min(1, dt * (u.aimGoal ? 7 : 5));
  u.kick *= Math.pow(0.0004, dt);
  const long = u.gun !== 'revolver';
  // Revolvers: drawn from the holster for the shot, holstered again after
  if (!long && u.muzzle && u.muzzle.userData.holder.parent !== scene) u.muzzle.userData.holder.visible = u.alive && u.aimW > 0.2;
  if (!u.alive || !u.bones.RightArm) return;
  if (!long && u.aimW < 0.01) return;
  // Long guns are always held with both hands: low ready when not aiming, shouldered when aiming
  const B = u.bones, w = long ? 1 : u.aimW;
  u.m.updateMatrixWorld(true);
  const sh = B.RightArm.getWorldPosition(new THREE.Vector3());
  const ry = u.g.rotation.y, fwd = new THREE.Vector3(Math.sin(ry), 0, Math.cos(ry));
  const rightW = new THREE.Vector3().crossVectors(fwd, UP).normalize();
  // Low ready: muzzle forward, about 30 degrees down and angled across the body, so it clears the knees in a crouch
  const carry = sh.clone().addScaledVector(fwd, 1.5).addScaledVector(rightW, -0.75); carry.y = sh.y - 0.8;
  const aimPt = carry.lerp(u.aimAt, u.aimW);
  const aim = aimPt.clone().sub(sh).normalize();
  const up = new THREE.Vector3(0, 1, 0), right = new THREE.Vector3().crossVectors(aim, up).normalize();
  let handT;
  if (!long) handT = sh.clone().addScaledVector(aim, 0.56).addScaledVector(up, 0.04);
  else {
    const ready = sh.clone().addScaledVector(fwd, 0.24).addScaledVector(rightW, -0.02).addScaledVector(up, -0.36);   // low ready, by the hip
    const shoulder = sh.clone().addScaledVector(aim, 0.22).addScaledVector(right, -0.17).addScaledVector(up, 0.03);
    handT = ready.lerp(shoulder, u.aimW);
  }
  // Recoil: the hand kicks back and up
  handT.addScaledVector(aim, -0.06 * u.kick).addScaledVector(up, 0.05 * u.kick);
  const poleR = sh.clone().addScaledVector(up, -0.6).addScaledVector(right, long ? 0.45 : 0.25).addScaledVector(aim, -0.3);
  twoBoneIK(B.RightArm, B.RightForeArm, B.RightHand, handT, poleR, w);
  // Turn the hand so the barrel lines up with the target
  const hp = B.RightHand.getWorldPosition(new THREE.Vector3()), mz = u.muzzle.getWorldPosition(new THREE.Vector3());
  const tgt = aimPt.clone().addScaledVector(up, 0.35 * u.kick);
  const d0 = mz.sub(hp).normalize(), d1 = tgt.sub(hp).normalize();
  const q = new THREE.Quaternion().setFromUnitVectors(d0, d1).multiply(B.RightHand.getWorldQuaternion(new THREE.Quaternion()));
  const lq = B.RightHand.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(q);
  B.RightHand.quaternion.slerp(lq, w); B.RightHand.updateMatrixWorld(true);
  // Keep the gun upright: roll it about the barrel so its top faces up (stops the wrist twisting)
  {
    const piv = u.muzzle.parent, hp3 = B.RightHand.getWorldPosition(new THREE.Vector3());
    const bar = u.muzzle.getWorldPosition(new THREE.Vector3()).sub(hp3).normalize();
    const gUp = new THREE.Vector3(0, 1, 0).applyQuaternion(piv.getWorldQuaternion(new THREE.Quaternion()));
    const want = UP.clone().addScaledVector(bar, -UP.dot(bar)).normalize();
    gUp.addScaledVector(bar, -gUp.dot(bar)).normalize();
    let ang = Math.acos(clamp(gUp.dot(want), -1, 1)); if (new THREE.Vector3().crossVectors(gUp, want).dot(bar) < 0) ang = -ang;
    if (Number.isFinite(ang)) {
      const rq = new THREE.Quaternion().setFromAxisAngle(bar, ang * w).multiply(B.RightHand.getWorldQuaternion(new THREE.Quaternion()));
      B.RightHand.quaternion.copy(B.RightHand.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(rq)); B.RightHand.updateMatrixWorld(true);
    }
  }
  // Left hand on the fore-end of a long gun
  if (long && B.LeftArm) {
    const hp2 = B.RightHand.getWorldPosition(new THREE.Vector3()), mz2 = u.muzzle.getWorldPosition(new THREE.Vector3());
    const fore = hp2.clone().lerp(mz2, 0.42).addScaledVector(up, -0.04);
    const poleL = B.LeftArm.getWorldPosition(new THREE.Vector3()).addScaledVector(up, -0.6).addScaledVector(right, -0.4);
    twoBoneIK(B.LeftArm, B.LeftForeArm, B.LeftHand, fore, poleL, w);
  }
}
const wait = ms => new Promise(r => timers.push({ t: clock + ms / 1000, r }));

// =====================================================================
// Combat rules
// =====================================================================
function hitChance(a, t) {
  if (!t || !a || !t.alive || !a.alive) return 0;
  const ax = a.g.position.x, az = a.g.position.z, bx = t.g.position.x, bz = t.g.position.z;
  const d = Math.hypot(bx - ax, bz - az) / TS;
  if (!los(ax, az, bx, bz)) return 0;
  const g = GUN[a.gun];
  let p = a.aim;
  const c = coverAt(t.i, t.j, ax, az);
  p -= c === 2 ? 40 : c === 1 ? 20 : 0;
  if (t.hunker && c) p -= c === 2 ? 20 : 15;
  if (d < 4) p += 15; else if (d > g.range) p -= (d - g.range) * 6;
  if (a.gun === 'shotgun' && d > 5) p -= (d - 5) * 4;
  if (deadEye.firing && a.side === 'o') p += 35;
  return Math.round(clamp(p, 0, 95));
}
const flanked = (a, t) => coverAt(t.i, t.j, a.g.position.x, a.g.position.z) === 0;
function damageRoll(a, t, crit = flanked(a, t) && Math.random() < 0.5) {
  const [lo, hi] = GUN[a.gun].dmg; let d = lo + Math.floor(Math.random() * (hi - lo + 1));
  if (crit) d += 2;
  if (a.gun === 'shotgun') { const r = Math.hypot(t.g.position.x - a.g.position.x, t.g.position.z - a.g.position.z) / TS; if (r > 4) d = Math.max(1, d - Math.floor((r - 4) / 2)); }
  return { d, crit };
}

const game = {
  state: 'title', round: 1, side: 'o', sel: null, tgt: null, mode: 'move', busy: false,
  vault: 0,     // 0 untouched, 1 charge planted, 2 blown, 3 looted
  dyn: 2, loot: 0, reinf: false, over: false, auto: SHOWCASE,
};
const deadEye = { meter: 40, on: false, marks: [], firing: false };
const enemiesOf = u => units.filter(o => o.alive && o.side !== u.side);
const alive = side => units.filter(o => o.alive && o.side === side);

async function moveUnit(u, path) {
  if (path.length < 2) return;
  const run = path.length > 3;
  play(u, run ? CLIP.run : CLIP.walk, { fade: 0.15 });
  const speed = run ? 4.2 : 2.0;
  for (let s = 1; s < path.length; s++) {
    const [i, j] = path[s]; const x = tx(i), z = tz(j);
    const sx = u.g.position.x, sz = u.g.position.z, d = Math.hypot(x - sx, z - sz);
    u.faceTo = Math.atan2(x - sx, z - sz);
    const t0 = clock, dur = d / speed;
    await new Promise(r => tweens.push({ t0, dur, f: k => { u.g.position.x = sx + (x - sx) * k; u.g.position.z = sz + (z - sz) * k; }, r }));
    u.i = i; u.j = j;
    await reactionFire(u);
    if (!u.alive) return;
  }
  setIdle(u);
}
async function reactionFire(mover) {
  for (const w of enemiesOf(mover)) {
    if (!w.ow || !mover.alive || w.ammo <= 0) continue;
    if (hitChance(w, mover) <= 0) continue;
    w.ow = false;
    floatText(w, 'Overwatch', '#f2c66d');
    await shoot(w, mover, -15);
  }
}
async function shoot(a, t, mod = 0) {
  if (!a.alive || !t.alive) return false;
  const p = clamp(hitChance(a, t) + mod, 0, 95);
  // 1) Show the target and its status before anything happens
  focusOn(t); focusSpeed = 4.5;
  callout(t, a, p);
  await wait(deadEye.firing ? 450 : 850);
  // 2) The shooter rises, turns and brings the gun up on the target
  focusOn(a, t);
  a.faceTo = Math.atan2(t.g.position.x - a.g.position.x, t.g.position.z - a.g.position.z);
  const lethal = t.hp <= GUN[a.gun].dmg[1] + (flanked(a, t) ? 2 : 0);
  if (a.side === 'o' && (deadEye.firing || (lethal && p >= 35))) shotCam(a, t);
  play(a, CLIP.alert, { fade: 0.25 });   // rise out of cover into a steady stance; the arms are posed on top
  a.aimAt.set(t.g.position.x, t.h * 0.68, t.g.position.z); a.aimGoal = 1;
  await wait(650);
  if (!a.alive) { a.aimGoal = 0; return false; }
  // 3) Fire
  const hit = Math.random() * 100 < p;
  a.ammo = Math.max(0, a.ammo - 1);
  const from = a.muzzle.getWorldPosition(new THREE.Vector3());
  const crit0 = flanked(a, t) && Math.random() < 0.5, zone = hitZone(crit0);
  const to = new THREE.Vector3(t.g.position.x, t.h * ZONE_Y[zone] * rnd(0.97, 1.03), t.g.position.z);
  if (!hit) { to.x += rnd(-1.2, 1.2); to.y += rnd(-0.4, 0.8); to.z += rnd(-1.2, 1.2); }
  muzzleFx(from, to, a.gun); GUNSFX[a.gun](); shake(a.gun === 'shotgun' ? 0.25 : 0.14);
  a.kick = a.gun === 'revolver' ? 1 : 0.7;
  await wait(70);
  let killed = false, result;
  if (hit) {
    const { d, crit } = damageRoll(a, t, crit0);
    t.hp = Math.max(0, t.hp - d);
    bloodFx(to);
    result = (crit ? 'Critical  ' : 'Hit  ') + '-' + d;
    floatText(t, (zone === 'head' ? 'Head Shot  ' : crit ? 'Critical  ' : '') + '-' + d, crit ? '#ffcf6a' : '#ff8a70');
    if (a.side === 'o' && !deadEye.firing) deadEye.meter = Math.min(100, deadEye.meter + 22);
    if (t.hp <= 0) { killed = true; result = 'Down'; hitStop(zone === 'head' ? 80 : 50); downUnit(t, a.g.position, zone, a.gun); }
    else {
      hitReact(t, a.g.position, zone, a.gun);
      knockback(t, a.g.position, a.gun === 'shotgun' ? 0.4 : zone === 'leg' ? 0.05 : 0.15, 0.25);
      // Body hits also play a recorded reaction; head and leg hits stay procedural so they read differently
      const crouchedT = t.cur && t.cur.getClip().name === CLIP.cover;   // a recorded hit would stand him up out of cover
      if (!crouchedT && (zone === 'chest' || zone === 'gut' || a.gun === 'shotgun'))
        play(t, (zone === 'gut' ? clipLike(t, 'Hit Reaction to Waist') : clipLike(t, 'Gunshot Reaction', 'Hit Reaction', 'Hit Reaction 1')) || CLIP.hit, { loop: false, fade: 0.06, speed: rnd(0.95, 1.15) });
      wait(1300).then(() => { if (t.alive) { snapToTile(t); setIdle(t); } });
    }
  } else {
    const c = coverAt(t.i, t.j, a.g.position.x, a.g.position.z);
    if (c) { sfx('wood', 0.55, rnd(0.9, 1.2), to); splinterFx(to); } else { sfx('ricochet' + (1 + (Math.random() * 3 | 0)), 0.5, rnd(0.9, 1.1), to); dustFx(to); }
    floatText(t, 'Missed', '#e8e0d0'); result = 'Missed';
  }
  callout(t, a, p, result);
  // 4) Hold on the result, lower the gun, then hand the camera back
  await wait(killed ? 1000 : 650);
  a.aimGoal = 0;
  await wait(300);
  if (a.alive) setIdle(a);
  camOverride = null; document.body.classList.remove('cine'); callout(null);
  focusSpeed = 2.2;
  if (game.side === 'o' && game.sel && game.sel.alive) focusOn(game.sel);
  hud.refresh();
  return killed;
}
function snapToTile(u) {
  const x = tx(u.i), z = tz(u.j), sx = u.g.position.x, sz = u.g.position.z;
  tweens.push({ t0: clock, dur: 0.4, f: k => { u.g.position.x = sx + (x - sx) * k; u.g.position.z = sz + (z - sz) * k; } });
}
async function downUnit(t, from, zone = 'chest', gun = 'revolver') {
  t.alive = false; t.down = true; t.ow = false; t.aimGoal = 0;
  from = from || new THREE.Vector3(t.g.position.x, 0, t.g.position.z + 1);
  // The fall matches the shot: direction, where it hit and how hard the gun hits
  const toShooter = new THREE.Vector3(from.x - t.g.position.x, 0, from.z - t.g.position.z).normalize();
  const facing = new THREE.Vector3(Math.sin(t.g.rotation.y), 0, Math.cos(t.g.rotation.y));
  const front = toShooter.dot(facing) > 0, heavy = gun === 'shotgun' || gun === 'blast';
  let clip, speed = rnd(0.95, 1.1), push = rnd(0.5, 0.9);
  // Never 'Shot and Fall Backward' (arms fly out in a T) or 'Shot and Fall Forward' (starts on the ground)
  if (!front) clip = clipLike(t, 'Shot in the Back and Fall');
  else if (heavy) { clip = clipLike(t, 'dying backwards'); push = rnd(1.3, 1.8); speed = 1.15; }
  else if (zone === 'head') { clip = clipLike(t, 'dying backwards'); speed = 1.3; push = 0.3; }
  else if (zone === 'gut' || zone === 'leg') { clip = clipLike(t, 'Fall Dead from Abdominal Injury'); push = 0.2; }
  else clip = clipLike(t, 'dying backwards', 'Shot and Slow Fall Backward');
  // From a crouch, start each fall where the body is already low, so nobody stands up to die
  const crouched = t.cur && t.cur.getClip().name === CLIP.cover;
  const from0 = !crouched ? 0 : clip === 'Fall Dead from Abdominal Injury' ? 0.85 : clip === 'Shot in the Back and Fall' ? 0.75 : heavy ? 0.7 : 0.55;
  clip = clip || CLIP.die;
  t.faceTo = undefined;
  const act = play(t, clip, { loop: false, fade: crouched ? 0.22 : 0.08, speed, from: from0 });
  hitReact(t, from, zone, gun);
  knockback(t, from, push, heavy ? 0.55 : 0.45);
  dropGun(t); bloodPool(t);
  if (t.tag) t.tag.style.display = 'none';
  // Landing: a puff of dust and a settle through the spine and head, so the body lands instead of freezing in pose
  const land = act ? (act.getClip().duration * (clip === 'Fall Dead from Abdominal Injury' ? 0.8 : 0.62) - from0) / speed : 1;
  wait(land * 1000).then(() => {
    const { fold } = axesFor(t, from);
    dustFx(new THREE.Vector3(t.g.position.x, 0, t.g.position.z)); sfx('wood', 0.25, rnd(0.55, 0.7), t.g.position);
    jolt(t, fold, [['Spine01', 0.3], ['Spine02', 0.4], ['Head', 0.6]], rnd(-5, 5), 90, 7);
    jolt(t, fold, [['LeftArm', 0.5], ['RightArm', 0.5], ['LeftForeArm', 0.4], ['RightForeArm', 0.4]], rnd(4, 7), 70, 6);
  });
  await wait(400);
}
async function throwDynamite(u, i, j) {
  game.dyn--; u.ap = 0;
  u.faceTo = Math.atan2(tx(i) - u.g.position.x, tz(j) - u.g.position.z);
  play(u, CLIP.throw, { loop: false, fade: 0.15 });
  await wait(1350);
  const from = u.hand.getWorldPosition(new THREE.Vector3()), to = new THREE.Vector3(tx(i), 0.15, tz(j));
  await lobStick(from, to);
  await explode(to, 2.4, 4);
  setIdle(u);
}
async function explode(at, radius, dmg) {
  explosionFx(at); sfx('dynamite', 1, rnd(0.95, 1.05)); shake(0.9); hitStop(60);
  for (const p of props) if (p.alive && p.o.cover && !p.o.bank && !p.o.big) {
    const c = p.box.getCenter(new THREE.Vector3()); if (Math.hypot(c.x - at.x, c.z - at.z) < radius * TS * 0.75) { p.alive = false; debrisFx(p); }
  }
  rebuildGrid();
  for (const o of units.filter(o => o.alive && Math.hypot(o.g.position.x - at.x, o.g.position.z - at.z) < radius * TS)) {
    o.hp = Math.max(0, o.hp - dmg); floatText(o, '-' + dmg, '#ffb070');
    if (o.hp <= 0) downUnit(o, at, 'chest', 'blast'); else { hitReact(o, at, 'chest', 'blast'); knockback(o, at, 0.6, 0.3); if (!(o.cur && o.cur.getClip().name === CLIP.cover)) play(o, CLIP.hit, { loop: false }); wait(1200).then(() => { if (o.alive) { snapToTile(o); setIdle(o); } }); }
  }
  for (const o of units) if (o.alive) faceFoe(o);
  await wait(900);
  hud.refresh();
}

// =====================================================================
// Effects (Kenney particle textures)
// =====================================================================
const fxTex = n => { const t = tl.load(`assets/fx/${n}.webp`); t.colorSpace = THREE.SRGBColorSpace; return t; };
const TX = { muzzle: fxTex('muzzle_04'), smoke: fxTex('smoke_04'), spark: fxTex('spark_05'), trace: fxTex('trace_05'), scorch: fxTex('scorch_01'), boom: fxTex('explflip_s') };
const sprites = [];
function sprite(map, pos, { size = 1, life = 1, grow = 1, rise = 0, color = 0xffffff, add = false, opacity = 1, sheet = 0, spin = 0, drift = null } = {}) {
  const m = sheet ? map.clone() : map;
  if (sheet) { m.repeat.set(1 / sheet, 1 / sheet); m.needsUpdate = true; }
  const mat = new THREE.SpriteMaterial({ map: m, color, transparent: true, opacity, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, rotation: Math.random() * 6.28 });
  const s = new THREE.Sprite(mat); s.position.copy(pos); s.scale.setScalar(size); scene.add(s);
  sprites.push({ s, t: 0, life, size, grow, rise, opacity, sheet, spin, drift }); return s;
}
function stepSprites(dt) {
  for (let n = sprites.length - 1; n >= 0; n--) {
    const p = sprites[n]; p.t += dt; const k = p.t / p.life;
    if (k >= 1) { scene.remove(p.s); if (p.sheet) p.s.material.map.dispose(); p.s.material.dispose(); sprites.splice(n, 1); continue; }
    p.s.scale.setScalar(p.size * (1 + (p.grow - 1) * Math.sqrt(k)));
    p.s.position.y += p.rise * dt; if (p.drift) p.s.position.addScaledVector(p.drift, dt);
    p.s.material.rotation += p.spin * dt;
    if (p.sheet) {
      const N = p.sheet * p.sheet, f = Math.min(N - 1, Math.floor(k * N));
      p.s.material.map.offset.set((f % p.sheet) / p.sheet, 1 - (1 + Math.floor(f / p.sheet)) / p.sheet);
      p.s.material.opacity = p.opacity * (k > 0.75 ? (1 - k) / 0.25 : 1);
    } else p.s.material.opacity = p.opacity * (1 - k) * (k < 0.08 ? k / 0.08 : 1);
  }
}
const flash = new THREE.PointLight(0xffb56b, 0, 14, 1.6); scene.add(flash);
let flashT = 0;
function muzzleFx(from, to, gun) {
  sprite(TX.muzzle, from, { size: gun === 'shotgun' ? 1.0 : 0.7, life: 0.07, add: true, color: 0xffd9a0 });
  flash.position.copy(from); flash.intensity = gun === 'shotgun' ? 40 : 26; flashT = 0.07;
  const dir = to.clone().sub(from).normalize();
  for (let n = 0; n < (gun === 'shotgun' ? 6 : 4); n++) {
    const p = from.clone().addScaledVector(dir, 0.25 + n * 0.18);
    sprite(TX.smoke, p, { size: rnd(0.35, 0.55), grow: rnd(3, 4.5), life: rnd(1.8, 2.6), rise: 0.12, color: 0xf4efe6, opacity: 0.75, spin: rnd(-0.4, 0.4), drift: dir.clone().multiplyScalar(0.25) });
  }
  const len = from.distanceTo(to);
  const tr = new THREE.Mesh(new THREE.PlaneGeometry(0.05, len), new THREE.MeshBasicMaterial({ map: TX.trace, color: 0xffe2b0, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  tr.position.copy(from).lerp(to, 0.5); tr.lookAt(to); tr.rotateX(Math.PI / 2); scene.add(tr);
  tweens.push({ t0: clock, dur: 0.12, f: k => { tr.material.opacity = 0.85 * (1 - k); }, r: () => { scene.remove(tr); tr.geometry.dispose(); tr.material.dispose(); } });
}
function bloodFx(at) { for (let n = 0; n < 5; n++) sprite(TX.smoke, at.clone().add(new THREE.Vector3(rnd(-.15, .15), rnd(-.1, .2), rnd(-.15, .15))), { size: rnd(0.15, 0.3), grow: 2.2, life: 0.5, color: 0x6e120c, opacity: 0.9, rise: -0.6 }); }
function dustFx(at) { const p = at.clone(); p.y = 0.1; for (let n = 0; n < 4; n++) sprite(TX.smoke, p.clone().add(new THREE.Vector3(rnd(-.3, .3), 0, rnd(-.3, .3))), { size: 0.4, grow: 3, life: 1.2, rise: 0.4, color: 0xc49a6c, opacity: 0.8 }); sprite(TX.spark, at, { size: 0.5, life: 0.12, add: true, color: 0xffc070 }); }
function splinterFx(at) { for (let n = 0; n < 6; n++) chunk(at, 0x6b4a2c, 0.06, 2.5); sprite(TX.smoke, at, { size: 0.4, grow: 2.5, life: 0.9, color: 0xb69470, opacity: 0.7, rise: 0.3 }); }
const chunks = [];
function chunk(at, color, s, power) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(s * rnd(0.6, 1.6), s * rnd(0.3, 0.8), s * rnd(1, 3)), new THREE.MeshStandardMaterial({ color, roughness: 0.9 }));
  m.position.copy(at); m.castShadow = true; scene.add(m);
  chunks.push({ m, v: new THREE.Vector3(rnd(-1, 1), rnd(0.8, 1.6), rnd(-1, 1)).multiplyScalar(power), w: new THREE.Vector3(rnd(-9, 9), rnd(-9, 9), rnd(-9, 9)), t: 0 });
}
function stepChunks(dt) {
  for (let n = chunks.length - 1; n >= 0; n--) {
    const c = chunks[n]; c.t += dt;
    if (c.m.position.y > 0.03 || c.v.y > 0) {
      c.v.y -= 9.8 * dt; c.m.position.addScaledVector(c.v, dt); c.m.rotation.x += c.w.x * dt; c.m.rotation.y += c.w.y * dt;
      if (c.m.position.y < 0.03) { c.m.position.y = 0.03; c.v.x *= 0.3; c.v.z *= 0.3; c.v.y = c.v.y < -1.5 ? -c.v.y * 0.25 : 0; c.w.multiplyScalar(0.4); }
    }
    if (c.keep) { if (c.t > 3) chunks.splice(n, 1); continue; }
    if (c.t > 14) { scene.remove(c.m); c.m.geometry.dispose(); c.m.material.dispose(); chunks.splice(n, 1); }
  }
}
function explosionFx(at) {
  sprite(TX.boom, at.clone().setY(1.6), { size: 7, life: 0.9, sheet: 3 });
  sprite(TX.muzzle, at.clone().setY(1), { size: 7, life: 0.12, add: true, color: 0xffd0a0 });
  for (let n = 0; n < 12; n++) sprite(TX.smoke, at.clone().add(new THREE.Vector3(rnd(-1.5, 1.5), rnd(0.3, 2.2), rnd(-1.5, 1.5))), { size: rnd(1.2, 2), grow: 2.6, life: rnd(2.5, 4), rise: 0.6, color: n < 5 ? 0x3a3028 : 0x7a6a58, opacity: 0.85, spin: rnd(-0.3, 0.3) });
  for (let n = 0; n < 14; n++) sprite(TX.spark, at.clone().add(new THREE.Vector3(rnd(-1, 1), rnd(0.2, 1.5), rnd(-1, 1))), { size: rnd(0.2, 0.4), life: rnd(0.4, 0.9), add: true, color: 0xffa040, drift: new THREE.Vector3(rnd(-4, 4), rnd(2, 6), rnd(-4, 4)) });
  for (let n = 0; n < 14; n++) chunk(at.clone().setY(0.4), n % 3 ? 0x5a3f28 : 0x2a2420, 0.12, 6);
  flash.position.copy(at).setY(2); flash.intensity = 160; flashT = 0.25;
  const sc = new THREE.Mesh(new THREE.PlaneGeometry(5, 5), new THREE.MeshBasicMaterial({ map: TX.scorch, transparent: true, depthWrite: false, opacity: 0.85, color: 0x222222 }));
  sc.rotation.x = -Math.PI / 2; sc.rotation.z = Math.random() * 6; sc.position.set(at.x, 0.02, at.z); scene.add(sc);
}
function debrisFx(p) {
  const c = p.box.getCenter(new THREE.Vector3());
  for (let n = 0; n < 16; n++) chunk(c.clone().setY(rnd(0.3, 1.2)), 0x6b4a2c, rnd(0.12, 0.25), 5);
  sfx('wood', 0.9, 0.85, c);
  p.g.visible = false;
}
async function lobStick(from, to) {
  const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.3, 8), new THREE.MeshStandardMaterial({ color: 0xa3281e, roughness: 0.7 }));
  scene.add(stick);
  const spark = sprite(TX.spark, from, { size: 0.3, life: 2, add: true, color: 0xffb040 });
  const d = from.distanceTo(to), dur = 0.55 + d * 0.035, peak = 1.5 + d * 0.18;
  await new Promise(r => tweens.push({ t0: clock, dur, f: k => { stick.position.lerpVectors(from, to, k); stick.position.y += Math.sin(k * Math.PI) * peak; stick.rotation.x += 0.3; stick.rotation.z += 0.2; spark.position.copy(stick.position); }, r }));
  scene.remove(stick); stick.geometry.dispose(); stick.material.dispose();
}
let shakeA = 0, hitStopT = 0;
const shake = a => { shakeA = Math.max(shakeA, a); };
const hitStop = ms => { hitStopT = ms / 1000; };
const floats = [];
// Status card over the target of a shot: hit chance, cover, then the result
let calloutOn = null;
function callout(t, a, p, result) {
  const el = document.getElementById('callout');
  calloutOn = t;
  if (!t) { el.classList.remove('on'); return; }
  const c = coverAt(t.i, t.j, a.g.position.x, a.g.position.z);
  el.className = 'on ' + (t.side === 'o' ? 'mine' : 'law') + (result ? ' res' : '');
  el.innerHTML = `<b>${t.name}</b><span class="pc">${result || p + '%'}</span><span class="cv">${result ? `${t.hp}/${t.max} Health` : (c === 2 ? 'Full Cover' : c ? 'Half Cover' : 'Flanked · No Cover') + (t.hunker ? ' · Hunkered' : '')}</span><i>${a.name}</i>`;
}
function floatText(u, text, color) {
  const d = document.createElement('div'); d.className = 'ftxt'; d.textContent = text; d.style.color = color;
  $('#tags').appendChild(d);
  floats.push({ d, p: new THREE.Vector3(u.g.position.x, u.h + 0.9, u.g.position.z), t: 0 });
}

// =====================================================================
// Overlays: move tiles, selection ring, aim line
// =====================================================================
const tileCanvas = document.createElement('canvas'); tileCanvas.width = NX * 32; tileCanvas.height = NZ * 32;
const tileTex = new THREE.CanvasTexture(tileCanvas); tileTex.colorSpace = THREE.SRGBColorSpace;
const tilePlane = new THREE.Mesh(new THREE.PlaneGeometry(NX * TS, NZ * TS), new THREE.MeshBasicMaterial({ map: tileTex, transparent: true, depthWrite: false }));
tilePlane.rotation.x = -Math.PI / 2; tilePlane.position.set(GX0 + NX * TS / 2, 0.025, GZ0 + NZ * TS / 2); tilePlane.renderOrder = 2; scene.add(tilePlane);
let curReach = null, preview = null;
let tileKey = '', gridVer = 0;
function drawTiles() {
  const u = game.sel, mine = u && u.alive && game.side === 'o' && !game.busy && u.ap > 0;
  // Only redraw (and re-upload) the grid texture when something it shows has changed
  const key = [u && u.id, u && u.i, u && u.j, u && u.ap, mine, game.mode, game.vault, gridVer, JSON.stringify(preview), units.map(o => o.alive ? o.i + ',' + o.j : '-').join(';')].join('|');
  if (key === tileKey) return; tileKey = key;
  const g = tileCanvas.getContext('2d'); g.clearRect(0, 0, tileCanvas.width, tileCanvas.height);
  curReach = null;
  if (mine && game.mode === 'move') {
    const one = u.move || 6;
    curReach = reach(u, u.ap >= 2 ? one * 2 : one);
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
      const d = curReach.dist[K(i, j)]; if (!isFinite(d) || d === 0) continue;
      const dash = d > one;
      g.fillStyle = dash ? 'rgba(232,102,46,.08)' : 'rgba(237,227,207,.08)';
      g.strokeStyle = dash ? 'rgba(232,102,46,.5)' : 'rgba(237,227,207,.45)'; g.lineWidth = 1.5;
      g.fillRect(i * 32 + 2, j * 32 + 2, 28, 28); g.strokeRect(i * 32 + 2, j * 32 + 2, 28, 28);
      const c = hasCover(i, j);
      if (c) { g.fillStyle = c === 2 ? 'rgba(120,190,255,.8)' : 'rgba(120,190,255,.45)'; g.fillRect(i * 32 + 12, j * 32 + 12, 8, 8); }
    }
  }
  if (mine && game.mode === 'dynamite') {
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
      if (Math.hypot(i - u.i, j - u.j) > DYN_RANGE) continue;
      g.fillStyle = 'rgba(232,102,46,.16)'; g.strokeStyle = 'rgba(232,102,46,.55)'; g.lineWidth = 1.5;
      g.fillRect(i * 32 + 2, j * 32 + 2, 28, 28); g.strokeRect(i * 32 + 2, j * 32 + 2, 28, 28);
    }
    if (preview && preview.blast) { const [i, j] = preview.blast; g.fillStyle = 'rgba(232,102,46,.38)'; g.strokeStyle = '#ffb070'; g.lineWidth = 3; g.beginPath(); g.arc(i * 32 + 16, j * 32 + 16, 2.4 * 32, 0, 7); g.fill(); g.stroke(); }
  }
  if (preview && preview.path && preview.path.length) {
    g.strokeStyle = '#f2c66d'; g.lineWidth = 4; g.beginPath();
    preview.path.forEach(([i, j], n) => n ? g.lineTo(i * 32 + 16, j * 32 + 16) : g.moveTo(i * 32 + 16, j * 32 + 16)); g.stroke();
    const [i, j] = preview.path[preview.path.length - 1]; g.lineWidth = 3; g.strokeRect(i * 32 + 3, j * 32 + 3, 26, 26);
  }
  tileTex.needsUpdate = true;
}
const ringMat = new THREE.MeshBasicMaterial({ color: 0xd4a940, transparent: true, opacity: 0.95, depthWrite: false });
const ring = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.74, 48), ringMat); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.03; scene.add(ring);
// Targeting arc (XCOM 2 style): a tube that rises over heads from the shooter's shoulder and drops onto a
// reticle at the target's feet, with dashes flowing toward the target. It never passes through a body.
const aimMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  uniforms: { uT: { value: 0 }, uLen: { value: 10 }, uA: { value: 1 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: `varying vec2 vUv; uniform float uT, uLen, uA;
    void main(){
      float d = fract(vUv.x * uLen * 1.6 - uT * 1.8);            // flowing dashes
      float dash = smoothstep(0.0, 0.08, d) * (1.0 - smoothstep(0.45, 0.55, d));
      float edge = 1.0 - abs(vUv.y - 0.5) * 2.0;                  // soft round edge across the tube
      float ends = smoothstep(0.0, 0.08, vUv.x) * (1.0 - smoothstep(0.93, 1.0, vUv.x));
      vec3 col = mix(vec3(1.0, 0.62, 0.25), vec3(1.0, 0.22, 0.12), vUv.x);
      float a = (0.25 + 0.75 * dash) * edge * ends * uA;
      gl_FragColor = vec4(col * (0.7 + 0.6 * dash), a);
    }`,
});
const aimLine = new THREE.Mesh(new THREE.BufferGeometry(), aimMat); aimLine.renderOrder = 5; aimLine.frustumCulled = false; scene.add(aimLine);
const reticle = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  g.strokeStyle = '#ff6a3a'; g.lineWidth = 9; g.lineCap = 'round';
  for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(64, 64, 52, k * Math.PI / 2 + 0.25, k * Math.PI / 2 + Math.PI / 2 - 0.25); g.stroke(); }
  g.lineWidth = 5; g.beginPath(); g.arc(64, 64, 30, 0, 7); g.globalAlpha = 0.5; g.stroke();
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.9), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  m.rotation.x = -Math.PI / 2; m.position.y = 0.04; m.renderOrder = 4; scene.add(m); return m;
})();
let aimKey = '';
// Objective marker over the bank door
const doorMark = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.6, 4), new THREE.MeshBasicMaterial({ color: 0xe8662e }));
doorMark.rotation.x = Math.PI; scene.add(doorMark);
// Objective beacon: a soft column of light rising from the bank door (reads as an objective, not a unit ring)
const doorRing = (() => {
  const c = document.createElement('canvas'); c.width = 4; c.height = 128; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.6, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,.9)');
  g.fillStyle = gr; g.fillRect(0, 0, 4, 128);
  const m = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.45, 3.4, 24, 1, true), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), color: 0xff8a3a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }));
  m.position.y = 1.7; scene.add(m); return m;
})();

// =====================================================================
// HUD
// =====================================================================
const hud = {
  init() {
    $('#squad').innerHTML = '';
    for (const u of units.filter(u => u.side === 'o')) {
      const d = document.createElement('button'); d.className = 'poster'; d.dataset.id = u.id;
      d.innerHTML = `<span class="w">Wanted</span><img src="assets/portraits/${u.file}.webp" alt=""><b>${u.name}</b><i>${u.role}</i><span class="hp"></span><span class="ap"></span><span class="am"></span>`;
      d.onclick = () => { if (u.alive && game.side === 'o' && !game.busy) select(u); };
      $('#squad').appendChild(d); u.poster = d;
    }
    $('#targets').innerHTML = '';
    for (const u of units) this.addTag(u);
    $('#aShoot').onclick = () => act('shoot');
    $('#aOw').onclick = () => act('overwatch');
    $('#aReload').onclick = () => act('reload');
    $('#aHunker').onclick = () => act('hunker');
    $('#aDyn').onclick = () => act('dynamite');
    $('#aDeadEye').onclick = () => act('deadeye');
    $('#aObj').onclick = () => act('objective');
    $('#endTurn').onclick = () => { if (game.side === 'o' && !game.busy) endPlayerTurn(); };
  },
  addTag(u) {
    const d = document.createElement('div'); d.className = 'tag ' + u.side; d.dataset.id = u.id;
    d.innerHTML = u.side === 'o' ? `<span class="row"><img alt=""><span class="cv"></span></span><span class="pips"></span>` : `<span class="pct"></span><span class="pips"></span><span class="nm">${u.name}</span>`;
    if (u.side === 'l') d.onclick = e => { e.stopPropagation(); tapEnemy(u); };
    $('#tags').appendChild(d); u.tag = d;
    if (u.side === 'l') {
      const c = document.createElement('button'); c.className = 'tchip'; c.dataset.id = u.id; c.innerHTML = `<img src="assets/portraits/${u.file}.webp" alt="">`;
      c.onclick = () => tapEnemy(u); $('#targets').appendChild(c); u.chip = c;
    }
  },
  refresh() {
    const s = game.sel, t = game.tgt;
    for (const u of units) {
      const pips = '<em></em>'.repeat(u.hp) + '<em class="x"></em>'.repeat(Math.max(0, u.max - u.hp));
      if (u.poster) {
        u.poster.classList.toggle('on', u === s && u.alive); u.poster.classList.toggle('dn', !u.alive); u.poster.classList.toggle('spent', u.alive && u.ap === 0);
        u.poster.querySelector('.hp').innerHTML = pips;
        u.poster.querySelector('.ap').innerHTML = '<u></u>'.repeat(u.alive ? u.ap : 0);
        u.poster.querySelector('.am').textContent = u.alive ? `${u.ammo}/${GUN[u.gun].ammo}` : 'Wounded';
      }
      if (u.chip) { u.chip.classList.toggle('on', u === t); u.chip.classList.toggle('dn', !u.alive); }
      if (u.tag) {
        u.tag.querySelector('.pips').innerHTML = u.alive ? pips : '';
        if (u.side === 'o') {
          const c = hasCover(u.i, u.j), img = u.tag.querySelector('img');
          img.src = `assets/ui/${c === 2 ? 'checked-shield' : 'shield'}.svg`; img.style.display = c ? '' : 'none';
          u.tag.querySelector('.cv').textContent = u.ow ? 'Overwatch' : u.hunker ? 'Hunkered' : c === 2 ? 'Full' : c === 1 ? 'Half' : 'Exposed';
          u.tag.classList.toggle('exposed', !c);
        } else {
          const p = s && s.alive && game.side === 'o' ? hitChance(s, u) : -1;
          u.tag.querySelector('.pct').textContent = p < 0 ? (u.ow ? 'Overwatch' : '') : p ? p + '%' : 'No Shot';
          u.tag.classList.toggle('on', u === t); u.tag.classList.toggle('marked', deadEye.marks.includes(u)); u.tag.classList.toggle('noshot', p === 0);
        }
      }
    }
    const my = game.side === 'o' && !game.busy && s && s.alive && s.ap > 0;
    const p = s && t ? hitChance(s, t) : 0;
    $('#shootPct').textContent = t && p ? p + '%' : '–';
    $('#aShoot').disabled = !(my && t && p && s.ammo > 0);
    $('#aOw').disabled = !(my && s.ammo > 0);
    $('#aReload').disabled = !(my && s.ammo < GUN[s.gun].ammo);
    $('#aHunker').disabled = !(my && hasCover(s.i, s.j));
    $('#aDyn').disabled = !(my && game.dyn > 0); $('#aDyn').classList.toggle('on', game.mode === 'dynamite');
    $('#dynN').textContent = game.dyn;
    $('#aDyn span').textContent = game.mode === 'dynamite' && preview && preview.blast ? 'Throw' : game.mode === 'dynamite' ? 'Cancel' : 'Dynamite';
    $('#aDeadEye').disabled = !((my && deadEye.meter >= 100) || deadEye.on);
    $('#aDeadEye').classList.toggle('on', deadEye.on);
    $('#reloadN').textContent = s ? `${s.ammo}/${GUN[s.gun].ammo}` : '';
    const obj = objectiveAction(s);
    $('#aObj').style.display = obj ? '' : 'none';
    if (obj) { $('#aObj span').textContent = obj.label; $('#aObj').disabled = !my; }
    $('#de .fill').style.height = deadEye.meter + '%';
    $('#de').classList.toggle('full', deadEye.meter >= 100);
    $('#endTurn').disabled = !(game.side === 'o' && !game.busy && !game.over);
    if (s) { const c = hasCover(s.i, s.j); $('#selName').textContent = s.name; $('#selRole').textContent = `${s.role} · ${c === 2 ? 'Full Cover' : c ? 'Half Cover' : 'No Cover'}`; }
    const ob = $('#job').querySelectorAll('p');
    ob[1].classList.toggle('done', game.vault >= 2); ob[2].classList.toggle('done', game.vault >= 3);
    ob[3].classList.toggle('done', game.vault >= 3 && !alive('l').length);
    ob[1].querySelector('span').textContent = game.vault === 1 ? 'Charge Lit…' : 'Blow The Vault';
    const cur = game.vault < 2 ? 1 : game.vault < 3 ? 2 : 3; ob.forEach((p, n) => p.classList.toggle('cur', n === cur));
    $('#turn b').textContent = game.side === 'l' ? 'Lawmen Turn' : 'Outlaw Turn';
    $('#turn').classList.toggle('law', game.side === 'l');
    $('#turn span').textContent = `Round ${game.round} · ${alive('l').length} Lawmen Left`;
    $('#hud').classList.toggle('enemy', game.side !== 'o');
    drawTiles(); updateAim();
  },
  place() {
    const v = new THREE.Vector3(), W = innerWidth, H = innerHeight;
    for (const u of units) {
      if (!u.tag) continue;
      v.set(u.g.position.x, u.h + (u.side === 'o' ? 0.3 : 0.45), u.g.position.z).project(camera);
      const vis = u.alive && camBlend < 0.3 && v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05;
      u.tag.style.display = vis ? '' : 'none';
      if (vis) u.tag.style.transform = `translate(${(v.x * 0.5 + 0.5) * W}px,${(-v.y * 0.5 + 0.5) * H}px) translate(-50%,-100%)`;
    }
    if (doorTile) {
      const dl = document.getElementById('doorTag');
      v.set(tx(doorTile[0]), 4.3, tz(doorTile[1]) - 0.4).project(camera);
      const vis = doorMark.visible && camBlend < 0.3 && v.z < 1 && Math.abs(v.x) < 1 && Math.abs(v.y) < 1;
      dl.style.display = vis ? '' : 'none';
      if (vis) dl.style.transform = `translate(${(v.x * 0.5 + 0.5) * W}px,${(-v.y * 0.5 + 0.5) * H}px) translate(-50%,-100%)`;
    }
    if (calloutOn) {
      const el = document.getElementById('callout');
      v.set(calloutOn.g.position.x, calloutOn.h + 0.55, calloutOn.g.position.z).project(camera);
      const x = clamp((v.x * 0.5 + 0.5) * W, 90, W - 90), y = clamp((-v.y * 0.5 + 0.5) * H, 110, H - 60);
      el.style.transform = `translate(${x}px,${y}px) translate(-50%,-100%)`;
    }
    for (let n = floats.length - 1; n >= 0; n--) {
      const f = floats[n]; f.t += 1 / 60; v.copy(f.p); v.y += f.t * 0.9; v.project(camera);
      f.d.style.transform = `translate(${(v.x * 0.5 + 0.5) * W}px,${(-v.y * 0.5 + 0.5) * H}px) translate(-50%,-100%)`;
      f.d.style.opacity = f.t < 1.2 ? 1 : Math.max(0, 1 - (f.t - 1.2) / 0.5);
      if (f.t > 1.7) { f.d.remove(); floats.splice(n, 1); }
    }
  },
};
function updateAim() {
  const s = game.sel, t = game.tgt;
  ring.visible = !!(s && s.alive && game.side === 'o');
  if (ring.visible) { ring.position.x = s.g.position.x; ring.position.z = s.g.position.z; }
  aimLine.visible = reticle.visible = !!(ring.visible && t && t.alive && hitChance(s, t) > 0 && !game.busy && game.mode === 'move');
  if (aimLine.visible) {
    reticle.position.x = t.g.position.x; reticle.position.z = t.g.position.z;
    const key = [s.g.position.x, s.g.position.z, t.g.position.x, t.g.position.z].map(v => v.toFixed(2)).join();
    if (key !== aimKey) {
      aimKey = key;
      const a = new THREE.Vector3(s.g.position.x, s.h + 0.35, s.g.position.z), b = new THREE.Vector3(t.g.position.x, 0.25, t.g.position.z);
      const d = a.distanceTo(b);
      // Leave the shooter above the head, peak over everyone, land on the reticle in front of the target's feet
      const dir = b.clone().sub(a).setY(0).normalize(); b.addScaledVector(dir, -0.7);
      const mid = a.clone().lerp(b, 0.5); mid.y = Math.max(a.y, 2.2) + 0.9 + d * 0.06;
      const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
      aimLine.geometry.dispose(); aimLine.geometry = new THREE.TubeGeometry(curve, 48, 0.055, 8, false);
      aimMat.uniforms.uLen.value = curve.getLength();
    }
  }
  doorMark.visible = doorRing.visible = !!doorTile && game.vault !== 1 && game.vault < 3;
  if (doorTile) {
    doorMark.position.set(tx(doorTile[0]), 3.8, tz(doorTile[1]) - 0.4); doorRing.position.x = tx(doorTile[0]); doorRing.position.z = tz(doorTile[1]) - 0.4;
    const col = game.vault === 2 ? 0x7fe07f : 0xe8662e; doorMark.material.color.set(col); doorRing.material.color.set(col);
    const dl = document.getElementById('doorTag'); dl.textContent = game.vault === 2 ? 'Vault Open · Grab The Money' : 'Bank Door · Plant Charge'; dl.classList.toggle('open', game.vault === 2);
  }
}
function banner(text, sub, cls = '') {
  const b = $('#banner'); b.className = 'show ' + cls; b.querySelector('b').textContent = text; b.querySelector('span').textContent = sub || '';
  clearTimeout(banner.t); banner.t = setTimeout(() => { b.className = cls; }, 1800);
}

// =====================================================================
// Player input and actions
// =====================================================================
function select(u) {
  if (!u) return;
  game.sel = u; game.mode = 'move'; preview = null;
  if (!game.tgt || !game.tgt.alive || !hitChance(u, game.tgt)) game.tgt = bestTarget(u);
  focusOn(u); hud.refresh();
}
function bestTarget(u) { let b = null, bp = 0; for (const e of enemiesOf(u)) { const p = hitChance(u, e); if (p > bp) { bp = p; b = e; } } return b || enemiesOf(u)[0] || null; }
function tapEnemy(e) {
  if (game.side !== 'o' || game.busy || !e.alive || !game.sel) return;
  if (deadEye.on) {
    if (deadEye.marks.includes(e)) deadEye.marks = deadEye.marks.filter(x => x !== e);
    else if (deadEye.marks.length < 3 && hitChance(game.sel, e) > 0) deadEye.marks.push(e);
    $('#deHint').textContent = deadEye.marks.length ? `${deadEye.marks.length} Marked · Tap Fire` : 'Tap Up To 3 Lawmen';
    $('#deFire').disabled = !deadEye.marks.length;
    hud.refresh(); return;
  }
  if (game.tgt === e && hitChance(game.sel, e) && game.sel.ap > 0) { act('shoot'); return; }
  game.tgt = e; focusOn(game.sel, e); hud.refresh();
}
function objectiveAction(u) {
  if (!u || !doorTile || !u.alive) return null;
  const near = Math.max(Math.abs(u.i - doorTile[0]), Math.abs(u.j - doorTile[1])) <= 1;
  if (game.vault === 0 && near) return { label: 'Plant Charge', id: 'plant' };
  if (game.vault === 2 && near) return { label: 'Grab The Money', id: 'loot' };
  return null;
}
async function act(what) {
  const u = game.sel; if (!u || !u.alive || game.side !== 'o' || game.busy || game.over) return;
  if (what === 'deadeye') { toggleDeadEye(); return; }
  if (u.ap <= 0) return;
  if (what === 'dynamite') {
    if (game.mode === 'dynamite' && preview && preview.blast) { throwNow(); return; }
    game.mode = game.mode === 'dynamite' ? 'move' : 'dynamite'; preview = null; hud.refresh();
    if (game.mode === 'dynamite') $('#selRole').textContent = `Tap A Spot Or A Lawman · ${DYN_RANGE} Tiles`;
    return;
  }
  game.busy = true; preview = null; game.mode = 'move'; hud.refresh();
  try {
    if (what === 'shoot' && game.tgt && hitChance(u, game.tgt) && u.ammo > 0) {
      u.hunker = false;
      const killed = await shoot(u, game.tgt);
      u.ap = 0;
      if (killed) { u.ap = 1; floatText(u, 'Bravado · +1 Action', '#f2c66d'); }
      if (!game.tgt || !game.tgt.alive) game.tgt = bestTarget(u);
    } else if (what === 'overwatch') { u.ow = true; u.ap = 0; floatText(u, 'Overwatch', '#f2c66d'); }
    else if (what === 'reload') { u.ap--; play(u, hasCover(u.i, u.j) ? CLIP.creload : CLIP.reload, { loop: false }); sfx('lever1', 0.6, 1.25); await wait(1600); u.ammo = GUN[u.gun].ammo; setIdle(u); }
    else if (what === 'hunker') { u.hunker = true; u.ap = 0; floatText(u, 'Hunkered Down', '#9cc8ff'); }
    else if (what === 'objective') {
      const o = objectiveAction(u);
      if (o && o.id === 'plant') { u.ap--; u.faceTo = Math.PI; play(u, CLIP.throw, { loop: false }); await wait(1400); game.vault = 1; floatText(u, 'Charge Lit · Blows Next Turn', '#ffb070'); setIdle(u); }
      else if (o && o.id === 'loot') { u.ap--; game.vault = 3; game.loot = 2350; floatText(u, '+$2,350', '#9fe28a'); sfx('paper', 0.8); }
    }
  } finally { game.busy = false; }
  await afterAction();
}
async function afterAction() {
  if (await checkEnd()) return;
  hud.refresh();
  const s = game.sel;
  if (game.side === 'o' && (!s || !s.alive || s.ap === 0)) {
    const nx = alive('o').find(o => o.ap > 0);
    if (nx) select(nx); else if (!game.auto) await endPlayerTurn();
  }
}
function toggleDeadEye() {
  if (deadEye.on) { deadEye.on = false; deadEye.marks = []; document.body.classList.remove('deadeye'); $('#dePanel').classList.remove('on'); hud.refresh(); return; }
  if (deadEye.meter < 100 || !game.sel || game.sel.ap <= 0) return;
  deadEye.on = true; deadEye.marks = []; document.body.classList.add('deadeye'); $('#dePanel').classList.add('on');
  $('#deHint').textContent = 'Tap Up To 3 Lawmen'; $('#deFire').disabled = true; hud.refresh();
}
async function deadEyeFire() {
  const u = game.sel; if (!deadEye.on || !deadEye.marks.length || game.busy) return;
  game.busy = true; deadEye.firing = true; deadEye.meter = 0; $('#dePanel').classList.remove('on'); hud.refresh();
  for (const t of deadEye.marks.slice()) if (t.alive && u.alive) { if (u.ammo === 0) u.ammo = 1; await shoot(u, t); }
  deadEye.firing = false; deadEye.on = false; deadEye.marks = []; document.body.classList.remove('deadeye');
  u.ap = 0; game.busy = false; await afterAction();
}
$('#deFire').onclick = deadEyeFire;
$('#deCancel').onclick = () => toggleDeadEye();

function aimDynamite(u, i, j) {
  if (Math.hypot(i - u.i, j - u.j) > DYN_RANGE) { $('#selRole').textContent = `Too Far · Dynamite Reaches ${DYN_RANGE} Tiles`; flashHint(); return; }
  if (preview && preview.blast && Math.max(Math.abs(preview.blast[0] - i), Math.abs(preview.blast[1] - j)) <= 1) { throwNow(); return; }
  preview = { blast: [i, j] }; drawTiles(); hud.refresh();
  $('#selRole').textContent = 'Tap Again Or Press Throw';
}
function throwNow() {
  const u = game.sel; if (!u || !preview || !preview.blast || game.busy) return;
  const [i, j] = preview.blast;
  game.mode = 'move'; preview = null; game.busy = true; hud.refresh();
  throwDynamite(u, i, j).then(() => { game.busy = false; afterAction(); });
}
function flashHint() { const e = $('#selRole'); e.classList.remove('warn'); void e.offsetWidth; e.classList.add('warn'); }
function tapGround(x, y) {
  const u = game.sel; if (game.side !== 'o' || game.busy || !u || !u.alive || u.ap <= 0) return;
  const ray = new THREE.Raycaster(); ray.setFromCamera(new THREE.Vector2(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1), camera);
  const hit = ray.intersectObject(ground)[0]; if (!hit) return;
  const i = ti(hit.point.x), j = tj(hit.point.z); if (!inGrid(i, j)) return;
  if (game.mode === 'dynamite') { aimDynamite(u, i, j); return; }
  if (!curReach || !isFinite(curReach.dist[K(i, j)]) || (i === u.i && j === u.j)) return;
  if (preview && preview.dest && preview.dest[0] === i && preview.dest[1] === j) {
    const path = preview.path, cost = curReach.dist[K(i, j)];
    preview = null; game.busy = true; u.hunker = false; u.ow = false;
    u.ap -= cost > (u.move || 6) ? 2 : 1; hud.refresh();
    moveUnit(u, path).then(() => { game.busy = false; if (!game.tgt || !game.tgt.alive || !hitChance(u, game.tgt)) game.tgt = bestTarget(u); afterAction(); });
    return;
  }
  preview = { path: pathTo(curReach, i, j), dest: [i, j] };
  drawTiles();
  const c = hasCover(i, j);
  $('#selRole').textContent = `${curReach.dist[K(i, j)] > (u.move || 6) ? 'Dash' : 'Move'} · ${c === 2 ? 'Full Cover' : c ? 'Half Cover' : 'No Cover'} · Tap Again To Go`;
}

// =====================================================================
// Turns and the Lawmen AI
// =====================================================================
async function endPlayerTurn() {
  if (game.side !== 'o' || game.over) return;
  if (deadEye.on) toggleDeadEye();
  game.side = 'l'; preview = null; game.mode = 'move';
  for (const u of alive('l')) { u.ap = 2; u.hunker = false; u.ow = false; }
  hud.refresh(); banner('Lawmen Turn', 'The law returns fire', 'law');
  await wait(1300);
  await enemyTurn();
}
async function startPlayerTurn() {
  game.round++; game.side = 'o';
  for (const u of alive('o')) { u.ap = 2; u.hunker = false; }
  if (game.vault === 1) {
    focus.target.set(tx(doorTile[0]), 0.6, tz(doorTile[1]) + 1);
    banner('The Vault Blows', 'Grab the money');
    await wait(900);
    await explode(new THREE.Vector3(tx(doorTile[0]), 0.3, tz(doorTile[1]) - 1.0), 1.6, 3);
    game.vault = 2;
    await reinforcements();
  }
  for (const u of alive('o')) u.ow = false;
  if (await checkEnd()) return;
  banner('Outlaw Turn', `Round ${game.round}`);
  select(alive('o').find(o => o.ap > 0));
  if (game.auto) autoOutlaws();
}
async function reinforcements() {
  if (game.reinf) return; game.reinf = true;
  banner('Pinkertons Ride In', 'Hold the street', 'law');
  sfx('horse', 0.8);
  for (const d of REINF) {
    const u = await makeUnit(d);
    hud.addTag(u); u.ap = 0;
    const ex = u.g.position.x, sx = ex + 9;
    u.g.position.x = sx; u.faceTo = -Math.PI / 2; u.g.rotation.y = -Math.PI / 2;
    play(u, CLIP.run);
    await new Promise(r => tweens.push({ t0: clock, dur: 2.0, f: k => { u.g.position.x = sx + (ex - sx) * k; }, r }));
    setIdle(u);
  }
  hud.refresh();
}
function scoreTile(u, i, j, foes) {
  let s = 0; const x = tx(i), z = tz(j);
  for (const f of foes) {
    const c = coverAt(i, j, f.g.position.x, f.g.position.z); s += c === 2 ? 14 : c === 1 ? 7 : -10;
    const d = Math.hypot(f.g.position.x - x, f.g.position.z - z) / TS;
    if (d < 3) s -= 6; if (d > 12) s -= (d - 12) * 1.5;
  }
  let shot = 0; for (const f of foes) if (los(x, z, f.g.position.x, f.g.position.z)) {
    const fc = coverAt(f.i, f.j, x, z); shot = Math.max(shot, fc === 0 ? 30 : fc === 1 ? 14 : 4);
  }
  return s / Math.max(1, foes.length) + shot + rnd(0, 3);
}
function bestShot(u) { let b = null, bp = 0; for (const f of enemiesOf(u)) { const p = hitChance(u, f); if (p > bp) { bp = p; b = f; } } return [b, bp]; }
async function aiUnit(u) {
  const foes = enemiesOf(u); if (!foes.length || !u.alive) return;
  focusOn(u); await wait(450);
  let [t, p] = bestShot(u);
  if (u.ap > 0 && (p < 45 || hasCover(u.i, u.j) === 0)) {
    const r = reach(u, u.move || 6); let bi = u.i, bj = u.j, bs = scoreTile(u, u.i, u.j, foes) + 4;
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { if (!isFinite(r.dist[K(i, j)])) continue; const s = scoreTile(u, i, j, foes); if (s > bs) { bs = s; bi = i; bj = j; } }
    if (bi !== u.i || bj !== u.j) { u.ap--; await moveUnit(u, pathTo(r, bi, bj)); if (!u.alive) return; }
    [t, p] = bestShot(u);
  }
  if (!u.alive) return;
  if (u.ammo === 0 && u.ap > 0) { u.ap--; play(u, CLIP.reload, { loop: false }); sfx('lever1', 0.5, 1.2); await wait(1500); u.ammo = GUN[u.gun].ammo; setIdle(u); }
  if (u.ap > 0 && t && p >= 20 && u.ammo > 0) { await shoot(u, t); u.ap = 0; }
  else if (u.ap > 0) { u.ow = true; u.ap = 0; floatText(u, 'Overwatch', '#ff9c7a'); }
  hud.refresh(); await wait(250);
}
async function enemyTurn() {
  for (const u of alive('l')) { if (game.over) return; await aiUnit(u); if (await checkEnd()) return; }
  await wait(400);
  await startPlayerTurn();
}
// Showcase / attract mode: the outlaws play themselves
async function autoOutlaws() {
  await wait(700);
  while (game.side === 'o' && !game.over) {
    const u = alive('o').find(o => o.ap > 0); if (!u) { await endPlayerTurn(); return; }
    select(u); await wait(450);
    const o = objectiveAction(u);
    if (o) { await act('objective'); continue; }
    const [t, p] = bestShot(u);
    if (p >= 55 && u.ammo > 0) { game.tgt = t; await act('shoot'); continue; }
    if (u.ammo === 0) { await act('reload'); continue; }
    const r = reach(u, u.move || 6); let bi = u.i, bj = u.j, bs = -1e9;
    const runner = (game.vault === 0 || game.vault === 2) && u.id === (alive('o').find(o => o.id === 'kid') ? 'kid' : alive('o')[0].id);
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
      if (!isFinite(r.dist[K(i, j)])) continue;
      let s = scoreTile(u, i, j, enemiesOf(u));
      if (runner) s -= Math.hypot(i - doorTile[0], j - doorTile[1]) * 5;
      if (s > bs) { bs = s; bi = i; bj = j; }
    }
    if ((bi !== u.i || bj !== u.j) && u.ap > 0) {
      game.busy = true; u.ap--; hud.refresh(); await moveUnit(u, pathTo(r, bi, bj)); game.busy = false;
      if (await checkEnd()) return; continue;
    }
    if (t && p > 0 && u.ammo > 0) { game.tgt = t; await act('shoot'); } else await act('overwatch');
  }
}
async function checkEnd() {
  if (game.over) return true;
  if (!alive('o').length) { finish(false); return true; }
  if (!alive('l').length && game.vault >= 3) { finish(true); return true; }
  return false;
}
function finish(won) {
  game.over = true; game.side = 'x'; hud.refresh();
  const wounded = units.filter(u => u.side === 'o' && !u.alive);
  const lawDown = units.filter(u => u.side === 'l' && !u.alive).length;
  const loot = [['Banknotes', '$' + game.loot.toLocaleString()], ['Gold Pocket Watch', '$120'], ['Schofield Revolver', '+8 Aim'], ['Box Of .44 Rounds', 'Ammo']];
  $('#endT').textContent = won ? 'Job Done' : 'Run Out Of Town';
  $('#endS').textContent = won ? 'The Dry Creek bank is cleaned out.' : 'The law holds Dry Creek. The gang scatters back to camp.';
  $('#endBody').innerHTML =
    `<div class="col"><h4>Report</h4><p>Lawmen Down <b>${lawDown}</b></p><p>Rounds <b>${game.round}</b></p>` +
    (wounded.length ? wounded.map(w => `<p class="w">${w.name} <b>Wounded · Sits Out 2 Jobs</b></p>`).join('') : '<p>No Outlaws Hurt <b>✓</b></p>') + '</div>' +
    (won ? `<div class="col"><h4>Loot</h4>${loot.map(l => `<p>${l[0]} <b>${l[1]}</b></p>`).join('')}</div>` : '');
  setTimeout(() => $('#end').classList.add('on'), 900);
  if (SHOWCASE) setTimeout(() => location.reload(), 9000);
}
$('#again').onclick = () => location.reload();

// =====================================================================
// Camera
// =====================================================================
const cam = { yaw: 0, pitch: 0, t: 0, intro: 1, zoom: 0 };
let camOverride = null, camBlend = 0;
const _cp = new THREE.Vector3(), _cl = new THREE.Vector3(), _ml = new THREE.Vector3();
function shotCam(a, t) {
  const ax = a.g.position.x, az = a.g.position.z, dx = t.g.position.x - ax, dz = t.g.position.z - az, d = Math.hypot(dx, dz) || 1;
  const fx = dx / d, fz = dz / d, rx = -fz, rz = fx;   // forward and right
  const side = Math.random() < 0.5 ? 1 : -1;
  camOverride = {
    pos: new THREE.Vector3(ax - fx * 3.4 + rx * 1.15 * side, a.h * 1.3 + 0.55, az - fz * 3.4 + rz * 1.15 * side),
    look: new THREE.Vector3(ax + dx * 0.7, 0.9, az + dz * 0.7),
  };
  document.body.classList.add('cine');
}
const focus = new THREE.Vector3(1.6, 0.6, -0.4); focus.target = focus.clone();
let focusSpeed = 2.2;
function focusOn(a, b) {
  if (!a) return;
  const p = a.g.position.clone(); if (b) p.lerp(b.g.position, 0.45);
  focus.target.set(clamp(p.x * 0.7 + 1, -12, 14), 0.6, clamp(p.z * 0.5 - 0.6, -4, 3));
}
function placeCamera(dt) {
  cam.t += dt;
  focus.lerp(focus.target, Math.min(1, dt * focusSpeed));
  const asp = innerWidth / innerHeight;
  camera.fov = asp < 1 ? 62 : asp < 1.5 ? 46 : 38;
  const yaw = 0.2 + cam.yaw + Math.sin(cam.t * 0.12) * 0.04, pitch = 0.7 + cam.pitch;
  const dist = (asp < 1.6 ? 23 : 21) - cam.zoom * 7 + cam.intro * 22;
  const p = new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).multiplyScalar(dist).add(focus);
  p.y += cam.intro * 10;
  if (shakeA > 0.001) { p.x += rnd(-1, 1) * shakeA * 0.3; p.y += rnd(-1, 1) * shakeA * 0.3; shakeA *= Math.pow(0.02, dt); }
  _cl.set(focus.x, focus.y - cam.intro * 2, focus.z - (asp > 1.9 ? 2.6 : asp > 1.6 ? 1.2 : 0));
  camBlend += ((camOverride ? 1 : 0) - camBlend) * Math.min(1, dt * (camOverride ? 3.5 : 2.5));
  if (camBlend > 0.001 && camOverride) { _cp.copy(camOverride.pos); _ml.copy(camOverride.look); }
  if (camBlend > 0.001) { p.lerp(_cp, camBlend); _cl.lerp(_ml, camBlend); camera.fov = THREE.MathUtils.lerp(camera.fov, 50, camBlend); }
  camera.position.copy(p); camera.lookAt(_cl); camera.updateProjectionMatrix();
}
{
  let down = null, pinch = null; const pts = new Map();
  canvas.addEventListener('pointerdown', e => {
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), z: cam.zoom }; down = null; return; }
    down = { x: e.clientX, y: e.clientY, yaw: cam.yaw, pitch: cam.pitch, moved: 0 };
  });
  addEventListener('pointermove', e => {
    if (pts.has(e.pointerId)) pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch && pts.size === 2) { const [a, b] = [...pts.values()]; cam.zoom = clamp(pinch.z + (Math.hypot(a.x - b.x, a.y - b.y) - pinch.d) * 0.004, -0.5, 1); return; }
    if (!down) return; const dx = e.clientX - down.x, dy = e.clientY - down.y; down.moved = Math.max(down.moved, Math.hypot(dx, dy));
    if (down.moved > 10) { cam.yaw = clamp(down.yaw - dx * 0.004, -0.6, 0.6); cam.pitch = clamp(down.pitch + dy * 0.003, -0.2, 0.3); }
  });
  const up = e => { pts.delete(e.pointerId); if (pts.size < 2) pinch = null; if (down && down.moved < 10 && e.target === canvas) pick(e.clientX, e.clientY); down = null; };
  addEventListener('pointerup', up); addEventListener('pointercancel', e => { pts.delete(e.pointerId); down = null; pinch = null; });
  canvas.addEventListener('wheel', e => { cam.zoom = clamp(cam.zoom - e.deltaY * 0.001, -0.5, 1); }, { passive: true });
}
function pick(x, y) {
  if (game.state !== 'play') return;
  let best = null, bd = 44; const v = new THREE.Vector3();
  for (const u of units) {
    if (!u.alive) continue;
    v.set(u.g.position.x, u.h * 0.55, u.g.position.z).project(camera);
    const d = Math.hypot((v.x * 0.5 + 0.5) * innerWidth - x, (-v.y * 0.5 + 0.5) * innerHeight - y);
    if (d < bd) { bd = d; best = u; }
  }
  if (best && best.side === 'o' && game.mode !== 'dynamite') { if (game.side === 'o' && !game.busy) select(best); return; }
  if (best && best.side === 'l' && game.mode !== 'dynamite') { tapEnemy(best); return; }
  if (best && best.side === 'l' && game.mode === 'dynamite' && game.side === 'o' && !game.busy && game.sel) { aimDynamite(game.sel, best.i, best.j); return; }
  tapGround(x, y);
}

// =====================================================================
// Main loop
// =====================================================================
function resize() { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();
let manual = false, last = performance.now(), introGoal = 1;
function step(dt) {
  if (hitStopT > 0) { hitStopT -= dt; dt *= 0.05; }
  const gdt = dt * (deadEye.on || deadEye.firing ? 0.35 : 1);
  clock += gdt;
  for (const u of units) {
    u.mixer.update(gdt);
    applyAim(u, gdt);
    applyFlinch(u, gdt);
    if (u.faceTo !== undefined && u.alive) { let d = u.faceTo - u.g.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); u.g.rotation.y += d * Math.min(1, gdt * 8); }
  }
  for (let n = tweens.length - 1; n >= 0; n--) { const w = tweens[n]; const k = Math.min(1, (clock - w.t0) / w.dur); w.f(k); if (k >= 1) { tweens.splice(n, 1); w.r && w.r(); } }
  for (let n = timers.length - 1; n >= 0; n--) if (clock >= timers[n].t) { const r = timers[n].r; timers.splice(n, 1); r(); }
  stepSprites(gdt); stepChunks(gdt);
  if (flashT > 0) { flashT -= dt; if (flashT <= 0) flash.intensity = 0; }
  cam.intro += (introGoal - cam.intro) * Math.min(1, dt * 1.6);
  placeCamera(dt);
  ringMat.opacity = 0.7 + 0.25 * Math.sin(cam.t * 4);
  aimMat.uniforms.uT.value = cam.t; reticle.rotation.z += dt * 1.2; reticle.scale.setScalar(1 + 0.06 * Math.sin(cam.t * 5));
  doorMark.position.y = 3.8 + Math.sin(cam.t * 3) * 0.15; doorMark.rotation.y += dt;
  doorRing.material.opacity = 0.6 + 0.3 * Math.sin(cam.t * 2.5);
}
function frame(now) {
  requestAnimationFrame(frame);
  if (manual) return;
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  step(dt); hud.place(); renderer.render(scene, camera);
}
function start() {
  if (game.state === 'play') return;
  audioInit();
  game.state = 'play'; document.body.classList.add('play'); $('#title').classList.add('gone');
  introGoal = 0;
  wait(SHOWCASE ? 50 : 1300).then(() => {
    banner('Outlaw Turn', 'Round 1 · Blow the vault, grab the money');
    select(units.find(u => u.id === 'kid'));
    if (game.auto) autoOutlaws();
  });
}
$('#ride').onclick = start;
$('#changesBtn').onclick = () => $('#changes').classList.toggle('on');
$('#changes').innerHTML = '<h3>Changes</h3>' + CHANGES.map(c => `<h4>${c[0]}</h4><ul>${c.slice(1).map(x => `<li>${x}</li>`).join('')}</ul>`).join('') + '<button class="close">Close</button>';
$('#changes .close').onclick = () => $('#changes').classList.remove('on');
$('#ver').textContent = 'Version ' + VERSION;
$('#mute').onclick = () => { audio.on = !audio.on; $('#mute').classList.toggle('off', !audio.on); };

async function build() {
  const files = new Set([...PROPS.map(p => p[0]), ...ROSTER.map(u => u.file), ...Object.keys(GUN)]);
  toLoad = files.size; await Promise.all([...files].map(f => load(f).then(loadTick)));
  for (const [f, o] of PROPS) {
    const g0 = (await load(f)).scene.clone(true); prep(g0); fitHeight(g0, o.h, o.floor || 0);
    const g = place(g0, o.x, o.z, o.ry); g.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(g);
    props.push({ g, o, box, alive: true, name: f });
    if (o.bank) doorTile = [ti(o.x), clamp(tj(box.max.z + 0.9), 0, NZ - 1)];
  }
  rebuildGrid();
  for (const d of ROSTER) await makeUnit(d);
  for (const u of units) faceFoe(u);
  hud.init(); hud.refresh();
}
build().then(() => {
  $('#loading').classList.add('gone'); document.body.classList.add('ready');
  window.__dmh.ready = true; window.__ready = true;
  if (SHOWCASE) { cam.intro = 0; start(); }
});
requestAnimationFrame(frame);

// Test hooks
window.__dmh = {
  ready: false, THREE, scene, camera, renderer, units, game, deadEye, GUN, react: hitReact, down: downUnit,
  manual(on) { manual = on; }, tick(dt) { step(dt); hud.place(); }, render() { hud.place(); renderer.render(scene, camera); },
  start, select: id => select(units.find(u => u.id === id)), target: id => { game.tgt = units.find(u => u.id === id); hud.refresh(); },
  act, endTurn: () => endPlayerTurn(), skipIntro() { cam.intro = 0; introGoal = 0; }, look(y, p) { cam.yaw = y; cam.pitch = p; },
  setCam(p, l) { manual = true; camera.position.set(...p); camera.lookAt(...l); }, hitChance,
  tiles: { tx, tz, ti, tj, K, blocked, coverOf, NX, NZ, hasCover, door: () => doorTile },
  tapTile(i, j) { const v = new THREE.Vector3(tx(i), 0, tz(j)).project(camera); tapGround((v.x * 0.5 + 0.5) * innerWidth, (-v.y * 0.5 + 0.5) * innerHeight); },
  auto(on) { game.auto = on; if (on && game.side === 'o' && !game.busy) autoOutlaws(); },
  deadEyeFire, toggleDeadEye, tapEnemy: id => tapEnemy(units.find(u => u.id === id)),
  shoot: (a, t) => shoot(units.find(u => u.id === a), units.find(u => u.id === t)),
};
window.__mi = {
  G: { get manual() { return manual; }, set manual(v) { manual = v; }, get state() { return game.over ? 'end' : game.state; } },
  get P() { const u = game.sel || units[0]; return { x: u ? u.g.position.x : 0, z: u ? u.g.position.z : 0 }; },
  get EN() { return units.filter(u => u.side === 'l' && u.alive); },
  R: renderer,
  tick(dt) { step(dt); hud.place(); renderer.render(scene, camera); },
};
