// Dead Man's Hand - Style Frame 0.0.2 (Jakey Snakey Studios)
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Sky } from 'three/addons/objects/Sky.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

export const VERSION = '0.0.2';
export const CHANGES = [
  ['0.0.2', 'Style Frame: The Dry Creek bank job at golden hour.',
    'Meshy cast: four outlaws in cover, the sheriff, his deputy and two Pinkertons.',
    'Main street: bank, saloon, general store, sheriff\'s office and water tower.',
    'First HUD: turn banner, wanted-poster squad, actions, hit chance and the Dead Eye meter.',
    'Tap a portrait to pick an outlaw, tap a lawman to aim, tap Dead Eye to see the sepia shift.'],
  ['0.0.1', 'Project started: pitch and reference study.'],
];

const TOUCH = matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window;
const SHOWCASE = /showcase/.test(location.hash);
const $ = s => document.querySelector(s);

// ---------- Renderer, scene, camera ----------
const canvas = $('#c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, TOUCH ? 1.5 : 2));
renderer.toneMapping = THREE.AgXToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0xd8ab72, 0.0055);
const camera = new THREE.PerspectiveCamera(38, 1, 0.3, 900);

// Golden-hour sky, low sun from the west
const sky = new Sky(); sky.scale.setScalar(800); scene.add(sky);
const su = sky.material.uniforms;
su.turbidity.value = 9; su.rayleigh.value = 2.2; su.mieCoefficient.value = 0.006; su.mieDirectionalG.value = 0.82;
const sunDir = new THREE.Vector3().setFromSphericalCoords(1, THREE.MathUtils.degToRad(90 - 9), THREE.MathUtils.degToRad(-78));
su.sunPosition.value.copy(sunDir);
{
  const pm = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene(); const s2 = new Sky(); s2.scale.setScalar(800);
  Object.assign(s2.material.uniforms.sunPosition.value, sunDir); s2.material.uniforms.turbidity.value = 9; envScene.add(s2);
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

// ---------- Ground ----------
const tl = new THREE.TextureLoader();
function tex(name, srgb, rep) {
  const t = tl.load(`assets/tex/${name}.webp`); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const ground = new THREE.Mesh(new THREE.PlaneGeometry(220, 160),
  new THREE.MeshStandardMaterial({ map: tex('street_col', 1, 36), normalMap: tex('street_nrm', 0, 36), roughnessMap: tex('street_rgh', 0, 36), color: 0xe8cfae }));
ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
// Wagon ruts down the middle of the street: a darker, smoother band
{
  const c = document.createElement('canvas'); c.width = 16; c.height = 256; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, 'rgba(70,45,25,0)'); gr.addColorStop(0.3, 'rgba(70,45,25,.32)'); gr.addColorStop(0.42, 'rgba(70,45,25,.12)');
  gr.addColorStop(0.58, 'rgba(70,45,25,.12)'); gr.addColorStop(0.7, 'rgba(70,45,25,.32)'); gr.addColorStop(1, 'rgba(70,45,25,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 16, 256);
  const rut = new THREE.Mesh(new THREE.PlaneGeometry(200, 7), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, fog: true }));
  rut.rotation.x = -Math.PI / 2; rut.position.set(0, 0.01, -0.8); scene.add(rut);
}

// ---------- Layout ----------
// h: target height in metres; floor: fraction of height that sits below the ground (stray geometry); x, z, ry
const PROPS = [
  ['bank', { h: 10.5, floor: 0.17, x: 0.5, z: -13.0, ry: 0 }],
  ['saloon', { h: 10, x: -15.5, z: -12.5, ry: 0.02 }],
  ['general_store', { h: 7.2, x: 15.5, z: -12.0, ry: -0.03 }],
  ['sheriff_office', { h: 6, x: 29, z: -10.5, ry: -0.18 }],
  ['water_tower', { h: 12, x: -31, z: -23.5, ry: 0.4 }],
  ['telegraph_pole', { h: 8, x: -24, z: -5.8, ry: 0 }], ['telegraph_pole', { h: 8, x: 8, z: -6.3, ry: 0 }], ['telegraph_pole', { h: 8, x: 38, z: -4.8, ry: 0 }],
  ['cactus', { h: 5.5, x: -38, z: 2.0, ry: 0.5 }], ['cactus', { h: 4.2, x: 41, z: -1.0, ry: 2 }],
  ['outhouse', { h: 2.6, x: 23, z: -19.5, ry: 0.3 }],
  // Outlaw cover (south side)
  ['covered_wagon', { h: 3.3, x: -9.5, z: 3.8, ry: Math.PI - 0.12, cover: 'full' }],
  ['crates', { h: 1.9, x: -2.6, z: 2.6, ry: 0.2, cover: 'full' }],
  ['barrels', { h: 1.15, x: 3.4, z: 3.0, ry: -0.3, cover: 'half' }],
  ['water_trough', { h: 0.85, x: 9.2, z: 2.8, ry: 0.04, cover: 'half' }],
  ['hay_bales', { h: 2.0, x: -16, z: 5.5, ry: 0.4 }],
  ['horse', { h: 1.75, x: -14, z: 9.5, ry: -1.9 }],
  // Lawmen cover (north side)
  ['stagecoach', { h: 3.0, x: -8.5, z: -4.0, ry: 0.08 }],
  ['hitching_post', { h: 1.15, x: 6.5, z: -5.2, ry: 0 }],
  ['wanted_board', { h: 2.5, x: 14.2, z: -8.6, ry: -0.25 }],
  ['barrels', { h: 1.1, x: 18.5, z: -7.3, ry: 1 }],
  ['crates', { h: 1.7, x: -21, z: -7.8, ry: -0.4 }],
];
// Units. side: 'o' outlaw, 'l' lawman. clip: animation to loop. gun: weapon model
const UNITS = [
  { id: 'cole', file: 'outlaw', side: 'o', name: 'Cole Harlan', role: 'Gunslinger', h: 1.82, x: -2.6, z: 4.2, ry: Math.PI + 0.15, clip: 'Idle', gun: 'revolver', hp: 6, max: 7, cover: 'full' },
  { id: 'mae', file: 'sharpshooter', side: 'o', name: 'Mae Turner', role: 'Sharpshooter', h: 1.7, x: 9.3, z: 4.1, ry: Math.PI - 0.1, clip: 'Idle', gun: 'lever_rifle', hp: 5, max: 5, cover: 'half' },
  { id: 'kid', file: 'young_outlaw', side: 'o', name: 'Kid Reyes', role: 'Scout', h: 1.74, x: 3.6, z: 4.5, ry: Math.PI + 0.25, clip: 'Idle', gun: 'revolver', hp: 3, max: 5, cover: 'half' },
  { id: 'elias', file: 'old_gunslinger', side: 'o', name: 'Elias Crane', role: 'Shotgunner', h: 1.78, x: -6.8, z: 5.6, ry: Math.PI - 0.5, clip: 'Idle', gun: 'shotgun', hp: 7, max: 7, cover: 'full' },
  { id: 'sheriff', file: 'sheriff', side: 'l', name: 'Sheriff Hale', h: 1.85, x: 0.8, z: -5.0, ry: 0.05, clip: 'Cowboy Quick Draw Shooting', gun: 'revolver' },
  { id: 'deputy', file: 'deputy', side: 'l', name: 'Deputy Pike', h: 1.8, x: 6.6, z: -6.4, ry: -0.2, clip: 'Idle', gun: 'lever_rifle' },
  { id: 'pink', file: 'pinkerton', side: 'l', name: 'Agent Voss', h: 1.83, x: -9.5, z: -5.2, ry: 0.35, clip: 'Idle', gun: 'revolver' },
  { id: 'heavy', file: 'pinkerton_heavy', side: 'l', name: 'Agent Brand', h: 1.95, x: 11.6, z: -6.6, ry: -0.35, clip: 'Idle', gun: 'shotgun' },
];
// Hit chance by [outlaw][lawman]
const HIT = { cole: { sheriff: 72, deputy: 64, pink: 58, heavy: 41 }, mae: { sheriff: 81, deputy: 77, pink: 52, heavy: 69 },
  kid: { sheriff: 66, deputy: 70, pink: 44, heavy: 55 }, elias: { sheriff: 38, deputy: 27, pink: 61, heavy: 19 } };
// Weapon fit in the right hand (local to the RightHand bone): length in metres, Euler rotation, offset in hand-space metres
const GUNFIT = {
  // grip: where the hand closes, as a fraction of length from the butt end (+X in the Meshy models)
  revolver: { len: 0.3, grip: 0.12, rot: [0, Math.PI, 0], off: [0, 0.07, 0.02] },
  lever_rifle: { len: 1.02, grip: 0.36, rot: [0, Math.PI, 0], off: [0, 0.08, 0.02] },
  shotgun: { len: 0.95, grip: 0.34, rot: [0, Math.PI, 0], off: [0, 0.08, 0.02] },
};
// Optional tuning from the address bar: ?gr=x,y,z (degrees) for every weapon
{ const q = new URLSearchParams(location.search).get('gr'); if (q) { const r = q.split(',').map(v => +v * Math.PI / 180); for (const k in GUNFIT) GUNFIT[k].rot = r; } }

// ---------- Loading ----------
const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
const cache = {};
const load = f => (cache[f] ||= loader.loadAsync(`assets/models/${f}.glb`));
let toLoad = 0, loaded = 0;
const bar = $('#loadFill');
function tick() { loaded++; if (bar) bar.style.width = (100 * loaded / toLoad) + '%'; }

function fitHeight(obj, h, floor = 0) {
  obj.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(obj);
  const s = h / Math.max(1e-6, b.max.y - b.min.y);
  obj.scale.multiplyScalar(s); obj.updateMatrixWorld(true);
  const b2 = new THREE.Box3().setFromObject(obj);
  const cx = (b2.min.x + b2.max.x) / 2, cz = (b2.min.z + b2.max.z) / 2;
  obj.position.x -= cx; obj.position.z -= cz; obj.position.y -= b2.min.y + floor * h;
}
function prep(root) {
  root.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; if (o.material) o.material.envMapIntensity = 0.8; } });
}
function place(inner, x, z, ry) {
  const g = new THREE.Group(); g.add(inner); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g); return g;
}

const mixers = [], units = {};
const coverPts = [];
async function build() {
  const files = new Set([...PROPS.map(p => p[0]), ...UNITS.map(u => u.file), ...UNITS.map(u => u.gun)]);
  toLoad = files.size; await Promise.all([...files].map(f => load(f).then(tick)));
  for (const [f, o] of PROPS) {
    const g = (await load(f)).scene.clone(true); prep(g); fitHeight(g, o.h, o.floor || 0);
    place(g, o.x, o.z, o.ry);
  }
  const { clone: skClone } = await import('three/addons/utils/SkeletonUtils.js');
  for (const u of UNITS) {
    const gltf = await load(u.file);
    const m = skClone(gltf.scene); prep(m); fitHeight(m, u.h);
    const g = place(m, u.x, u.z, u.ry);
    const mixer = new THREE.AnimationMixer(m);
    const clip = gltf.animations.find(a => a.name === u.clip) || gltf.animations[0];
    const act = mixer.clipAction(clip); act.play(); act.time = Math.random() * clip.duration;
    mixers.push(mixer);
    let hand = null; m.traverse(o => { if (o.isBone && o.name === 'RightHand') hand = o; });
    if (hand && u.gun) attachGun(hand, u.gun);
    units[u.id] = Object.assign({ g, m, mixer, gltf, hand, head: null }, u);
    m.traverse(o => { if (o.isBone && o.name === 'Head') units[u.id].head = o; });
  }
}
async function attachGun(hand, kind) {
  const fit = GUNFIT[kind];
  const gun = (await load(kind)).scene.clone(true); prep(gun);
  // Normalise: longest axis = fit.len metres, centred on its grip end
  gun.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(gun), sz = b.getSize(new THREE.Vector3());
  gun.scale.multiplyScalar(fit.len / Math.max(sz.x, sz.y, sz.z));
  gun.updateMatrixWorld(true);
  const bb = new THREE.Box3().setFromObject(gun), c = bb.getCenter(new THREE.Vector3());
  gun.position.sub(new THREE.Vector3(bb.max.x - fit.grip * fit.len, c.y, c.z));
  const pivot = new THREE.Group(); pivot.add(gun);
  pivot.rotation.set(...fit.rot); pivot.position.set(...fit.off);
  // Cancel the bone's world scale so metres stay metres
  hand.updateMatrixWorld(true);
  const ws = new THREE.Vector3(); hand.getWorldScale(ws);
  const holder = new THREE.Group(); holder.scale.set(1 / ws.x, 1 / ws.y, 1 / ws.z);
  holder.add(pivot); hand.add(holder);
  pivot.position.multiplyScalar(1); // offsets are in metres inside the holder
}

// ---------- Tactical overlays ----------
const ringMat = new THREE.MeshBasicMaterial({ color: 0xd4a940, transparent: true, opacity: 0.95, depthWrite: false });
const ring = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.74, 48), ringMat); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.03; scene.add(ring);
const moveTiles = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d');
  const N = 15, cs = 512 / N;
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const dx = i - 7, dz = j - 7, d = Math.hypot(dx, dz); if (d > 6.2) continue;
    const blue = d > 4.1; // dash range
    g.fillStyle = blue ? 'rgba(232,102,46,.06)' : 'rgba(237,227,207,.07)';
    g.strokeStyle = blue ? 'rgba(232,102,46,.38)' : 'rgba(237,227,207,.34)'; g.lineWidth = 2;
    g.fillRect(i * cs + 3, j * cs + 3, cs - 6, cs - 6); g.strokeRect(i * cs + 3, j * cs + 3, cs - 6, cs - 6);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(15, 15), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, fog: false }));
  m.rotation.x = -Math.PI / 2; m.position.y = 0.025; scene.add(m); return m;
})();
const aimGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, 0, 1)]);
const aimLine = new THREE.Line(aimGeo, new THREE.LineDashedMaterial({ color: 0xe8662e, dashSize: 0.5, gapSize: 0.28, transparent: true, opacity: 0.95, depthTest: false }));
aimLine.renderOrder = 5; scene.add(aimLine);

let sel = 'cole', tgt = 'sheriff', deadEye = false;
function chest(u, out) { return out.set(u.x, u.h * 0.72, u.z); }
function updateTactical() {
  const u = units[sel], t = units[tgt]; if (!u || !t) return;
  ring.position.x = u.x; ring.position.z = u.z;
  moveTiles.position.x = Math.round(u.x); moveTiles.position.z = Math.round(u.z);
  const a = chest(u, new THREE.Vector3()), b = chest(t, new THREE.Vector3());
  aimGeo.setFromPoints([a, b]); aimLine.computeLineDistances();
  hud.refresh();
}

// ---------- HUD ----------
const hud = {
  init() {
    const sq = $('#squad');
    for (const u of UNITS.filter(u => u.side === 'o')) {
      const d = document.createElement('button'); d.className = 'poster'; d.dataset.id = u.id;
      d.innerHTML = `<span class="w">Wanted</span><img src="assets/portraits/${u.file}.webp" alt=""><b>${u.name}</b><i>${u.role}</i>` +
        `<span class="hp">${'<em></em>'.repeat(u.hp)}${'<em class="x"></em>'.repeat(u.max - u.hp)}</span><span class="ap"><u></u><u></u></span>`;
      d.onclick = () => { sel = d.dataset.id; if (!HIT[sel][tgt]) tgt = 'sheriff'; updateTactical(); };
      sq.appendChild(d);
    }
    const tg = $('#targets');
    for (const u of UNITS.filter(u => u.side === 'l')) {
      const d = document.createElement('button'); d.className = 'tchip'; d.dataset.id = u.id;
      d.innerHTML = `<img src="assets/portraits/${u.file}.webp" alt="">`; d.title = u.name;
      d.onclick = () => { tgt = d.dataset.id; updateTactical(); };
      tg.appendChild(d);
    }
    $('#aDeadEye').onclick = () => setDeadEye(!deadEye);
    for (const b of document.querySelectorAll('#actions button:not(#aDeadEye)')) b.onclick = () => { b.classList.remove('pulse'); void b.offsetWidth; b.classList.add('pulse'); };
    // Floating tags over units
    const tags = $('#tags');
    for (const u of UNITS) {
      const d = document.createElement('div'); d.className = 'tag ' + (u.side === 'o' ? 'o' : 'l'); d.dataset.id = u.id;
      d.innerHTML = u.side === 'o'
        ? `<img src="assets/ui/${u.cover === 'full' ? 'checked-shield' : 'shield'}.svg" alt=""><span>${u.cover === 'full' ? 'Full' : 'Half'}</span>`
        : `<span class="pct"></span><span class="nm">${u.name}</span>`;
      if (u.side === 'l') d.onclick = () => { tgt = u.id; updateTactical(); };
      tags.appendChild(d); u.tag = d;
    }
  },
  refresh() {
    for (const b of document.querySelectorAll('.poster')) b.classList.toggle('on', b.dataset.id === sel);
    for (const b of document.querySelectorAll('.tchip')) b.classList.toggle('on', b.dataset.id === tgt);
    const p = HIT[sel][tgt];
    $('#shootPct').textContent = p + '%';
    for (const u of UNITS) if (u.side === 'l') {
      u.tag.classList.toggle('on', u.id === tgt);
      u.tag.querySelector('.pct').textContent = HIT[sel][u.id] + '%';
    }
    const su = UNITS.find(u => u.id === sel);
    $('#selName').textContent = su.name; $('#selRole').textContent = su.role + ' · ' + (su.cover === 'full' ? 'Full Cover' : 'Half Cover');
  },
  place() {
    const v = new THREE.Vector3(), W = innerWidth, H = innerHeight;
    for (const u of UNITS) {
      const un = units[u.id]; if (!un || !u.tag) continue;
      v.set(u.x, u.h + (u.side === 'o' ? 0.35 : 0.55), u.z).project(camera);
      const vis = v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1;
      u.tag.style.display = vis ? '' : 'none';
      u.tag.style.transform = `translate(${(v.x * 0.5 + 0.5) * W}px,${(-v.y * 0.5 + 0.5) * H}px) translate(-50%,-100%)`;
    }
  },
};
function setDeadEye(on) {
  deadEye = on; document.body.classList.toggle('deadeye', on);
  $('#aDeadEye').classList.toggle('on', on);
}

// ---------- Camera ----------
const camState = { yaw: 0, pitch: 0, t: 0, intro: 1 };
const FOCUS = new THREE.Vector3(1.6, 0.6, -0.4);
function placeCamera(dt) {
  camState.t += dt;
  const asp = innerWidth / innerHeight;
  camera.fov = asp < 1 ? 62 : asp < 1.5 ? 46 : 38; camera.updateProjectionMatrix();
  const drift = Math.sin(camState.t * 0.12) * 0.05;
  const yaw = 0.2 + camState.yaw + drift, pitch = 0.7 + camState.pitch;
  const dist = (innerWidth / innerHeight < 1.6 ? 23 : 21) + camState.intro * 22;
  const p = new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).multiplyScalar(dist).add(FOCUS);
  p.y += camState.intro * 10;
  camera.position.copy(p); camera.lookAt(FOCUS.x, FOCUS.y - camState.intro * 2, FOCUS.z);
}
// Drag to look around a little
{
  let down = null;
  canvas.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY, yaw: camState.yaw, pitch: camState.pitch, moved: 0 }; });
  addEventListener('pointermove', e => {
    if (!down) return; const dx = e.clientX - down.x, dy = e.clientY - down.y; down.moved = Math.max(down.moved, Math.hypot(dx, dy));
    camState.yaw = THREE.MathUtils.clamp(down.yaw - dx * 0.004, -0.55, 0.55);
    camState.pitch = THREE.MathUtils.clamp(down.pitch + dy * 0.003, -0.2, 0.3);
  });
  addEventListener('pointerup', e => {
    if (down && down.moved < 8) pick(e.clientX, e.clientY);
    down = null;
  });
}
function pick(x, y) {
  let best = null, bd = 70;
  const v = new THREE.Vector3();
  for (const u of UNITS) {
    v.set(u.x, u.h * 0.6, u.z).project(camera);
    const d = Math.hypot((v.x * 0.5 + 0.5) * innerWidth - x, (-v.y * 0.5 + 0.5) * innerHeight - y);
    if (d < bd) { bd = d; best = u; }
  }
  if (!best) return;
  if (best.side === 'o') sel = best.id; else tgt = best.id;
  updateTactical();
}

// ---------- Main loop ----------
function resize() {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();

let manual = false, last = performance.now(), introGoal = 1;
function step(dt) {
  const ts = deadEye ? 0.25 : 1;
  for (const m of mixers) m.update(dt * ts);
  camState.intro += (introGoal - camState.intro) * Math.min(1, dt * 1.6);
  placeCamera(dt * ts);
  ringMat.opacity = 0.7 + 0.25 * Math.sin(camState.t * 4);
}
function frame(now) {
  requestAnimationFrame(frame);
  if (manual) return;
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  step(dt); hud.place(); renderer.render(scene, camera);
}

function start() {
  document.body.classList.add('play'); $('#title').classList.add('gone');
  introGoal = 0;
}
$('#ride').onclick = start;
$('#changesBtn').onclick = () => $('#changes').classList.toggle('on');
$('#changes').innerHTML = '<h3>Changes</h3>' + CHANGES.map(c => `<h4>${c[0]}</h4><ul>${c.slice(1).map(x => `<li>${x}</li>`).join('')}</ul>`).join('') + '<button class="close">Close</button>';
$('#changes .close').onclick = () => $('#changes').classList.remove('on');
$('#ver').textContent = 'Style Frame ' + VERSION;

hud.init();
build().then(() => {
  updateTactical();
  $('#loading').classList.add('gone');
  document.body.classList.add('ready');
  if (SHOWCASE) {
    start(); camState.intro = 0;
    const ids = ['cole', 'mae', 'kid', 'elias'], ts = ['sheriff', 'deputy', 'pink', 'heavy']; let i = 0;
    setInterval(() => { i++; sel = ids[i % 4]; tgt = ts[(i * 3) % 4]; updateTactical(); setDeadEye(i % 5 === 3); }, 3200);
  }
  window.__dmh.ready = true;
});
requestAnimationFrame(frame);

// Test hook
window.__dmh = {
  ready: false, THREE, scene, camera, renderer, units, HIT,
  manual(on) { manual = on; },
  tick(dt) { step(dt); hud.place(); },
  render() { hud.place(); renderer.render(scene, camera); },
  start, setDeadEye, select(o, t) { if (o) sel = o; if (t) tgt = t; updateTactical(); },
  skipIntro() { camState.intro = 0; introGoal = 0; },
  look(yaw, pitch) { camState.yaw = yaw; camState.pitch = pitch; },
  setCam(p, l) { manual = true; camera.position.set(...p); camera.lookAt(...l); },
};
