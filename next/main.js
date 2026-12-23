// Dead Man's Hand: style frame / Virtua Cop pass (milestone 1 of the overhaul, docs/overhaul-plan.md).
// Played like a Sega light-gun game in our own western world: the camera rides a rail through the Gilded Spur saloon,
// stopping at three areas. A lock-on ring shrinks over each man about to fire (green, yellow, red: then he fires and you
// lose a life). Shoot the gun out of a hand for a Justice Shot, shoot off-screen to reload, never shoot townsfolk,
// shoot the Winchester for a rapid-fire rifle (until it runs dry), the tonic for a life, dynamite out of the air.
// Query: ?demo (bot plays, loops), ?manual (clock stepped by tools via window.__dm), ?mute, ?family (no blood),
//        ?sinden (white border), ?cover (Time Crisis cover button; off by default, Virtua Cop has none)
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { clone as skClone } from 'three/addons/utils/SkeletonUtils.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const VERSION = '0.19.0';
const Q = new URLSearchParams(location.search);
const DEMO = Q.has('demo') || /showcase/.test(location.hash), MANUAL = Q.has('manual'), MUTE = Q.has('mute');
/* arcade flow: the page opens in attract mode (title over the demo playing itself); a shot starts the game */
let ATTRACT = !DEMO && !MANUAL;
if (ATTRACT) { document.getElementById('title').classList.add('on'); document.body.classList.add('attract', 'menu'); }
const FAMILY = Q.has('family'), TOUCH = matchMedia('(pointer:coarse)').matches || ('ontouchstart' in window && !matchMedia('(any-pointer:fine)').matches),   /* a touch-screen Windows laptop has a fine pointer too: it is a PC */ COVER = Q.has('cover');
if (TOUCH) document.body.classList.add('touch');
/* PC first (studio rule): desktop high tier = full draw resolution up to 2x, 4096 shadow maps, 16x anisotropy, no frame lock (0.16.1). ?pc / ?nopc force it. */
const PC = Q.has('pc') || (!TOUCH && !Q.has('nopc'));
if (PC) document.body.classList.add('kb');
if (COVER) document.body.classList.add('cover');
/* 0.19.0 settings, remembered: music, sound, crosshair, light gun border (?sinden still turns the border on) */
const store = (k, d) => { try { const v = localStorage.getItem('dmh-' + k); return v == null ? d : v === '1'; } catch (e) { return d; } };
const SET = { music: store('music', true), sound: store('sound', true), cross: store('cross', true), border: Q.has('sinden') || store('border', false) };
if (Q.has('post')) document.body.classList.add('post');
{ const v = document.createElement('div'); v.id = 'ver'; v.textContent = 'v' + VERSION; document.body.appendChild(v); }
const A = '../assets/';
const rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const pick = a => a[(Math.random() * a.length) | 0];
const sstep = t => t * t * (3 - 2 * t);

// ---------- tuning (Normal) ----------
const T = {
  ring: 1.45,         /* seconds from the sight appearing to the shot (VC2 measured 1.2-1.7) */
  maxRings: 2,        // never more than two rings closing at once
  recover: [1.3, 2.2],
  coverTime: 0.17,
  lives: 5, rounds: 6,
  invuln: 1.2,
  rifle: 18, rifleRate: 0.14,
};
/* Easy (for Jakey) and Normal (Virtua Cop 2 as measured). Picked by shooting a plaque on the title; remembered. ?easy / ?normal force one. */
const MODES = {
  normal: { ring: 1.45, maxRings: 2, invuln: 1.2, hit: 1.0, dyn: 1.0, autoReload: false },
  easy:   { ring: 2.6,  maxRings: 1, invuln: 2.0, hit: 1.3, dyn: 1.45, autoReload: true },
};
let MODE = Q.has('easy') ? 'easy' : Q.has('normal') ? 'normal' : (localStorage.getItem('dmh-mode') || 'normal');
function setMode(m) { MODE = MODES[m] ? m : 'normal'; const k = MODES[MODE]; T.ring = k.ring; T.maxRings = k.maxRings; T.invuln = k.invuln; try { localStorage.setItem('dmh-mode', MODE); } catch (e) {}
}
setMode(MODE);

// ---------- renderer, scene, camera ----------
const canvas = document.getElementById('c');
/* arcade path by default: one straight render with the canvas's own MSAA, no post stack (it cost 3x the scene itself);
   ?post brings back bloom and the shader grade for capture on a strong GPU */
const POST = Q.has('post');
/* ?arcade: every model converted to one look, the Model 2 way: Gouraud (Lambert) shading, one small cleaned colour texture each,
   no normal or shine maps, the same colour treatment for everything. ?arcade=flat adds faceted flat shading. */
const ARCADE = !Q.has('classic'), ARCADE_FLAT = Q.get('arcade') === 'flat';   /* the arcade look is the default; ?classic for the old one */
const justEl = document.getElementById('justice');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: !POST, powerPreference: 'high-performance', preserveDrawingBuffer: MANUAL });
/* resolution adapts to the device: start near 1 pixel per screen point, drop if frames run long, climb back if there is room */
const DPR_MAX = Math.min(devicePixelRatio, TOUCH ? 1.25 : PC ? 2 : 1.5);
let DPR = DPR_MAX;
renderer.setPixelRatio(DPR);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
/* the room never moves, so its shadows are drawn once at load, not every frame (they were 3/4 of the frame); the men get blob shadows */
renderer.shadowMap.autoUpdate = false;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.4;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.localClippingEnabled = true;
const BAR_TOP = 1.13, BAR_CLIP = new THREE.Plane(new THREE.Vector3(0, -1, 0), BAR_TOP);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0d0a08);
scene.fog = new THREE.FogExp2(0x1e1a1c, 0.012);
const camera = new THREE.PerspectiveCamera(52, 16 / 9, 0.05, 80);

// environment for reflections: a warm, dim box room with lamp patches, prefiltered once
{
  const es = new THREE.Scene(), box = new THREE.Mesh(new THREE.BoxGeometry(20, 8, 20), new THREE.MeshBasicMaterial({ color: 0x2a1a10, side: THREE.BackSide }));
  es.add(box);
  for (const [x, y, z, c, s] of [[0, 3.8, 0, 0xffb060, 3], [-6, 2, -6, 0xff9a40, 1.4], [6, 2, -6, 0xff9a40, 1.4], [-9.9, 2.2, 3, 0x5a78b0, 3], [0, 2.5, -9.9, 0x405a90, 4]]) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(s, s), new THREE.MeshBasicMaterial({ color: c })); p.position.set(x, y, z); p.lookAt(0, 1.5, 0); es.add(p);
  }
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(es, 0.03).texture; pm.dispose();
}

// ---------- post: 4x MSAA (clean edges, no crawl in motion), bloom on hot sources only, a clean bright grade ----------
const rt = new THREE.WebGLRenderTarget(16, 16, { type: THREE.HalfFloatType, samples: 4 });
const composer = new EffectComposer(renderer, rt);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.42, 0.5, 0.95); composer.addPass(bloom);
const grade = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, hurt: { value: 0 }, slow: { value: 0 } },
  vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `uniform sampler2D tDiffuse;uniform float hurt,slow;varying vec2 vUv;
  void main(){vec4 c=texture2D(tDiffuse,vUv);
    float l=dot(c.rgb,vec3(.299,.587,.114));
    c.rgb=mix(vec3(l),c.rgb,1.15-slow*.6);                        // clean, saturated colour; slow motion drains it toward sepia
    c.rgb=mix(c.rgb,vec3(l)*vec3(1.08,.9,.68),slow*.45);
    vec2 d=vUv-.5;c.rgb*=clamp(1.-dot(d,d)*.6,0.,1.);              // a light vignette only
    c.rgb=mix(c.rgb,vec3(.55,.02,.0),hurt*smoothstep(.15,.75,length(d)*1.4));
    gl_FragColor=c;}`,
});
composer.addPass(grade);
composer.addPass(new OutputPass());

function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setPixelRatio(DPR); composer.setPixelRatio(DPR); renderer.setSize(w, h, false); composer.setSize(w, h);
  bloom.resolution.set(w / 2, h / 2);
  camera.aspect = w / h; camera.fov = w / h < 1.2 ? 66 : 47; camera.updateProjectionMatrix();
  rc.width = w * DPR; rc.height = h * DPR;
}

// ---------- loading ----------
const gl = new GLTFLoader(); gl.setMeshoptDecoder(MeshoptDecoder);
const gcache = {}, tcache = {}, acache = {};
/* arcade budget: props come from models/lo/, cut to a few thousand triangles each (the chairs alone were 80k) */
const LO = new Set(['saloon_chair', 'poker_table', 'saloon_table', 'grandfather_clock', 'bottles', 'lantern', 'barrels', 'crates', 'wanted_board', 'lever_rifle', 'bar_counter']);
/* GitHub Pages sometimes answers 503 for a moment: try each file up to 4 times before giving up */
const retry = (fn, tries = 4) => fn().catch(e => tries > 1 ? new Promise(r => setTimeout(r, 600 * (5 - tries))).then(() => retry(fn, tries - 1)) : Promise.reject(e));
/* 0.16.0 asset pass: on PC the town's buildings and street props load from models/hd/ (same meshes, 1024 px textures instead of 512),
   so signs, planks and brickwork stay sharp at 1080p */
const HD = new Set(['bank', 'barrels', 'cactus', 'covered_wagon', 'crates', 'general_store', 'hay_bales', 'hitching_post', 'horse', 'lantern', 'outhouse', 'poker_table', 'saloon', 'sheriff_office', 'stagecoach', 'telegraph_pole', 'wanted_board', 'water_tower', 'water_trough', 'chandelier', 'cash_register', 'iron_gate', 'gothic_cabinet', 'drawer_cabinet', 'bank_desk', 'bench', 'wall_clock', 'oil_lamp', 'strongbox', 'gold_crate', 'vintage_cabinet', 'locomotive', 'boxcar', 'boulder', 'boulders', 'log_pile', 'logs', 'shrub', 'wood_crate', 'barrel']);
const loadGLB = n => (gcache[n] ||= retry(() => gl.loadAsync(`${A}models/${PC && HD.has(n) ? 'hd/' : LO.has(n) ? 'lo/' : ''}${n}.glb`)));
const texL = new THREE.TextureLoader();
function tex(n, srgb = true, rep = [1, 1]) {
  const t = texL.load(`${A}tex/${n}.webp`); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = PC ? 16 : 8; return t;
}
const fxTex = n => (tcache[n] ||= (() => { const t = texL.load(`${A}fx/${n}.webp`); t.colorSpace = THREE.SRGBColorSpace; return t; })());
const animJSON = (file, kind) => (acache[file + kind] ||= retry(() => fetch(`${A}anim/${file}_${kind}.json`).then(r => r.status >= 500 ? Promise.reject(new Error(r.status)) : r)).then(r => r.ok ? r.json() : null).then(j => j ? j.clips.map(c => THREE.AnimationClip.parse(c)) : []).catch(() => []));

function prep(root, char) {
  root.traverse(o => {
    if (!o.isMesh) return; o.castShadow = !char; o.receiveShadow = true;
    const m = o.material; if (!m) return;
    if (m.transmission > 0) { o.material = new THREE.MeshStandardMaterial({ color: m.color, map: m.map, transparent: true, opacity: 0.62, roughness: 0.3, metalness: 0, depthWrite: false }); o.castShadow = false; }
    o.material.envMapIntensity = char ? 0.4 : 0.7;
    if (char) { o.material.metalness = Math.min(o.material.metalness ?? 0, 0.1); }
  });
}
// place a model by height (h) or by its longest side (size), optionally stretched along x (len) or z (depth)
async function place(name, o) {
  const g = (await loadGLB(name)).scene.clone(true); prep(g);
  const b = new THREE.Box3().setFromObject(g), s = b.getSize(new THREE.Vector3());
  const k = o.size ? o.size / Math.max(s.x, s.y, s.z) : o.h / s.y; g.scale.setScalar(k); if (o.len) g.scale.x = o.len / s.x;
  if (o.depth) g.scale.z = o.depth / s.z;
  const c = b.getCenter(new THREE.Vector3());
  const piv = new THREE.Group(); g.position.set(-c.x * g.scale.x, -b.min.y * k, -c.z * g.scale.z); piv.add(g);
  piv.position.set(o.x, o.y || 0, o.z); piv.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0); scene.add(piv); piv.updateMatrixWorld(true);
  return piv;
}

/* a real door over a dark doorway, facing +z; it swings open (toward +z) just before a man whose 'doors' entry starts at it steps out */
const holeM = new THREE.MeshBasicMaterial({ color: 0x0a0705, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
/* Review 3 (Jacob: door almost fixed): an open street door shows a dim lamp-lit room, not a flat black hole */
const doorwayM = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 128; const x = c.getContext('2d');
  x.fillStyle = '#0b0806'; x.fillRect(0, 0, 64, 128);
  const gl = x.createRadialGradient(40, 38, 2, 40, 38, 58); gl.addColorStop(0, 'rgba(150,92,40,0.75)'); gl.addColorStop(0.45, 'rgba(70,40,18,0.45)'); gl.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gl; x.fillRect(0, 0, 64, 128);
  const fl = x.createLinearGradient(0, 92, 0, 128); fl.addColorStop(0, 'rgba(40,26,14,0)'); fl.addColorStop(1, 'rgba(78,50,28,0.9)'); x.fillStyle = fl; x.fillRect(0, 92, 64, 36);
  x.fillStyle = 'rgba(20,12,7,0.85)'; x.fillRect(6, 70, 30, 30);   /* a counter in the shadows */
  x.fillStyle = 'rgba(255,190,110,0.9)'; x.fillRect(39, 30, 3, 5);   /* the lamp */
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshBasicMaterial({ map: t, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }); })();
const doorCasingM = new THREE.MeshStandardMaterial({ color: 0xc9b48e, roughness: 0.8 }), doorPanelM = new THREE.MeshStandardMaterial({ color: 0x4a2f1d, roughness: 0.75 }),
  doorKnobM = new THREE.MeshStandardMaterial({ color: 0xb08a3a, roughness: 0.35, metalness: 0.8 });
function addDoor(cx, y0, y1, w, z, leafM, M = { cas: doorCasingM, pnl: doorPanelM, knob: doorKnobM }) {
  /* Review 2 (Jacob: broken door texture, door looks bad): a dark recess, a painted casing over the seam with the building, and a
     panelled leaf with rails, stiles and a handle instead of a flat plank slab */
  const h = y1 - y0, hole = new THREE.Mesh(new THREE.PlaneGeometry(w, h), M.hole || holeM); hole.position.set(cx, y0 + h / 2, z + 0.012); hole.userData.doorPart = 'hole'; scene.add(hole);
  /* 0.16.0 (Jacob, Review 4: door texture collision with building): every street building already has its own proud door frame, so the
     painted casing we laid over it fought that frame (z-fighting, a pale band over the bank's lintel). The casing is gone: each door is
     measured to the model's real opening (depth rays, 21 Dec 2026) and the doorway and leaf sit inside it, the doorway pulled forward
     in the depth test so it never flickers against the model's own door painted behind it. */
  if (M.cas) { const cas = M.cas, t = 0.1;
    for (const [bw, bh, x, y] of [[t, h + t, cx - w / 2 - t / 2 + 0.02, y0 + (h + t) / 2], [t, h + t, cx + w / 2 + t / 2 - 0.02, y0 + (h + t) / 2], [w + 2 * t, t, cx, y1 + t / 2 - 0.01]]) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, 0.07), cas); m.position.set(x, y, z + 0.05); m.userData.doorPart = 'cas'; scene.add(m); } }
  const piv = new THREE.Group(); piv.position.set(cx - w / 2 + 0.01, 0, z + 0.04);
  const lw = w - 0.02, leaf = new THREE.Group(); leaf.position.set(lw / 2, y0 + h / 2, 0);
  const slab = new THREE.Mesh(new THREE.BoxGeometry(lw, h - 0.01, 0.045), leafM); leaf.add(slab);
  /* four sunk panels framed by raised rails and stiles */
  const pw = lw * 0.34, ph = (h - 0.36) / 2;
  for (const px of [-lw * 0.22, lw * 0.22]) for (const py of [ph / 2 + 0.06, -ph / 2 - 0.06]) {
    const pnl = new THREE.Mesh(new THREE.BoxGeometry(pw, ph, 0.012), M.pnl); pnl.position.set(px, py, 0.026); leaf.add(pnl); }
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), M.knob); knob.position.set(lw * 0.4, -0.05, 0.05); leaf.add(knob);
  piv.add(leaf); piv.userData.doorPart = 'leaf'; scene.add(piv);
  streetDoors.push({ piv, cx, z, y: y0, open: 0 });
}

// ---------- audio (recorded only) ----------
const AC = new (window.AudioContext || window.webkitAudioContext)();
const master = AC.createGain(); master.gain.value = MUTE || !SET.sound ? 0 : 0.9; master.connect(AC.destination);
const duckF = AC.createBiquadFilter(); duckF.type = 'lowpass'; duckF.frequency.value = 20000; duckF.connect(master);
const bufs = {};
const sfxFiles = ['bp1', 'bp2', 'bp3', 'bp4', 'rev_close1', 'rev_close2', 'rev_far1', 'rev_far2', 'rev_far3', 'cyl', 'sa_cock', 'click1', 'click2', 'ricochet1', 'ricochet2', 'ricochet3', 'whiz1', 'whiz2', 'wood', 'metal1', 'metal2', 'glass1', 'creak1', 'creak2', 'shells1', 'marlin1', 'marlin2', 'marlin3', 'lever1', 'lever_cyc', 'dynamite', 'paper'];
function loadSfx() { return Promise.all(sfxFiles.map(n => retry(() => fetch(`${A}sfx/${n}.mp3`).then(r => r.ok ? r.arrayBuffer() : Promise.reject(new Error(r.status)))).then(b => AC.decodeAudioData(b)).then(d => { bufs[n] = d; }).catch(() => {}))); }
function sfx(n, vol = 1, rate = 1, dry = false) {
  const b = bufs[n]; if (!b || MUTE) return;
  const s = AC.createBufferSource(); s.buffer = b; s.playbackRate.value = rate * clamp(0.55 + 0.45 * game.slowTarget, 0.55, 1);
  const g = AC.createGain(); g.gain.value = vol; s.connect(g); g.connect(dry ? master : duckF); s.start();
}
let music = null;
function startMusic() {
  if (MUTE || music || !SET.music || game.paused) return; music = new Audio(`${A}music/saloon.mp3`); music.loop = true; music.volume = 0.32;
  music.play().catch(() => {});
}

// ---------- the room: the Gilded Spur at night ----------
const breakables = [], solids = [], lampLights = [], doors = [], streetDoors = [], panes = [];
const ROOM = { x0: -7, x1: 7, z0: -14, z1: 1.6, h: 4.8 };
function buildRoom() {
  const { x0, x1, z0, z1, h } = ROOM, W = x1 - x0, D = z1 - z0;
  const floorM = new THREE.MeshStandardMaterial({ map: tex('sal_floor_col', true, [W / 1.6, D / 1.6]), normalMap: tex('sal_floor_nrm', false, [W / 1.6, D / 1.6]), roughnessMap: tex('sal_floor_rgh', false, [W / 1.6, D / 1.6]), color: 0xa89584 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, D), floorM); floor.rotation.x = -Math.PI / 2; floor.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2); floor.receiveShadow = true; scene.add(floor); solids.push(floor);
  const wallM = rep => new THREE.MeshStandardMaterial({ map: tex('sal_wall_col', true, rep), normalMap: tex('sal_wall_nrm', false, rep), color: 0x9c8a7a, roughness: 0.92 });
  const panelM = rep => new THREE.MeshStandardMaterial({ map: tex('sal_panel_col', true, rep), normalMap: tex('sal_panel_nrm', false, rep), color: 0x9a7356, roughness: 0.8 });
  const trimM = new THREE.MeshStandardMaterial({ color: 0x3a2314, roughness: 0.55 });
  const plankM = rep => new THREE.MeshStandardMaterial({ map: tex('planks_col', true, rep), normalMap: tex('planks_nrm', false, rep), roughnessMap: tex('planks_rgh', false, rep), color: 0x8a6a4e });
  const box = (w, hh, d, m, x, y, z, shadow = true) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, hh, d), m); b.position.set(x, y, z); b.castShadow = shadow; b.receiveShadow = true; scene.add(b); solids.push(b); return b; };
  function wall(len, openings, place) {
    const g = new THREE.Group(); const WT = 0.25, DADO = 1.05; let s = 0;
    const seg = (a, b, y0, y1) => { if (b - a < 0.01 || y1 - y0 < 0.01) return;
      if (y0 < DADO) { const yy = Math.min(y1, DADO); const m = new THREE.Mesh(new THREE.BoxGeometry(b - a, yy - y0, WT), panelM([(b - a) / 1.4, (yy - y0) / 1.4])); m.position.set((a + b) / 2, (y0 + yy) / 2, 0); g.add(m); }
      if (y1 > DADO) { const yy = Math.max(y0, DADO); const m = new THREE.Mesh(new THREE.BoxGeometry(b - a, y1 - yy, WT), wallM([(b - a) / 2.2, (y1 - yy) / 2.2])); m.position.set((a + b) / 2, (yy + y1) / 2, 0); g.add(m); }
      if (y0 < DADO && y1 > DADO) { const m = new THREE.Mesh(new THREE.BoxGeometry(b - a, 0.09, WT + 0.06), trimM); m.position.set((a + b) / 2, DADO, 0); g.add(m); }
    };
    for (const o of [...openings, { a: len, b: len, top: 0, sill: 0 }]) { seg(s, o.a, 0, h); if (o.b > o.a) { seg(o.a, o.b, o.top, h); if (o.sill) seg(o.a, o.b, 0, o.sill); } s = o.b; }
    g.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; solids.push(m); } });
    place(g); scene.add(g); g.updateMatrixWorld(true); return g;
  }
  const winL = { a: 1.6, b: 3.4, top: 3.0, sill: 1.1 }, door = { a: 5.9, b: 8.1, top: 2.9, sill: 0 }, winR = { a: 10.6, b: 12.4, top: 3.0, sill: 1.1 };
  wall(W, [winL, door, winR], g => { g.position.set(x0, 0, z0); });
  wall(D, [{ a: 6.2, b: 7.8, top: 3.0, sill: 1.1 }], g => { g.rotation.y = -Math.PI / 2; g.position.set(x0, 0, z0); });
  wall(D, [{ a: 4.0, b: 5.4, top: 2.6, sill: 0 }], g => { g.rotation.y = -Math.PI / 2; g.position.set(x1, 0, z0); });
  wall(W, [], g => { g.position.set(x0, 0, z1); });
  // window glass: old wavy panes in the front windows, there to be shot out (and for a man to fire through)
  const glassM = new THREE.MeshStandardMaterial({ color: 0x9fb4c8, roughness: 0.15, metalness: 0, transparent: true, opacity: 0.22, depthWrite: false });
  for (const w of [winL, winR]) {
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(w.b - w.a, w.top - w.sill), glassM); pane.position.set(x0 + (w.a + w.b) / 2, (w.top + w.sill) / 2, z0 + 0.02); scene.add(pane);
    const bars = new THREE.Group(); for (const [bw, bh] of [[0.05, w.top - w.sill], [w.b - w.a, 0.05]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, 0.05), trimM); bars.add(b); }
    bars.position.copy(pane.position); scene.add(bars);
    const brk = { g: pane, extra: bars, kind: 'pane', alive: true, box: new THREE.Box3().setFromObject(pane).expandByScalar(0.03) }; breakables.push(brk); panes.push(brk);
  }
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(W, D), plankM([W / 2, D / 2])); ceil.rotation.x = Math.PI / 2; ceil.position.set(0, h, (z0 + z1) / 2); scene.add(ceil);
  const beamM = new THREE.MeshStandardMaterial({ map: tex('planks_col', true, [0.3, 3]), color: 0x4a2e1c, roughness: 0.7 });
  for (let z = z0 + 1.6; z < z1; z += 2.6) box(W, 0.28, 0.24, beamM, 0, h - 0.14, z, false);
  for (const x of [-3.6, 3.6]) for (const z of [-9.4]) {   // (the mid-room posts came out: they stood in the rail's line of fire)
 box(0.26, h, 0.26, beamM, x, h / 2, z); }
  // the balcony along the far wall
  const bal = plankM([W / 2, 0.6]);
  box(W, 0.14, 1.6, bal, 0, 2.95, z0 + 0.8);
  box(W, 0.1, 0.1, trimM, 0, 3.92, z0 + 1.55, false);
  for (let x = x0 + 0.3; x < x1; x += 0.42) box(0.05, 0.92, 0.05, trimM, x, 3.45, z0 + 1.55, false);
  /* upstairs: three hotel-room doors along the balcony, so men come out of somewhere instead of popping up behind the rail */
  const roomDoorM = new THREE.MeshStandardMaterial({ map: tex('sal_panel_col', true, [0.7, 1.4]), color: 0x6e4c34, roughness: 0.7 });
  for (const cx of [-5.2, 0.9, 4.6]) { addDoor(cx, 3.02, 4.62, 0.95, z0, roomDoorM); box(1.15, 0.1, 0.08, trimM, cx, 4.67, z0 + 0.05, false); for (const sx of [-1, 1]) box(0.08, 1.62, 0.08, trimM, cx + sx * 0.53, 3.83, z0 + 0.05, false); }
  const batM = new THREE.MeshStandardMaterial({ map: tex('sal_panel_col', true, [0.8, 1]), color: 0x8a6446, roughness: 0.75 });
  const dx0 = x0 + door.a, dx1 = x0 + door.b;
  for (const [hx, sd] of [[dx0, 1], [dx1, -1]]) {
    const piv = new THREE.Group(); piv.position.set(hx, 0, z0 + 0.05);
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.3, 0.05), batM); leaf.position.set(sd * 0.53, 1.35, 0); piv.add(leaf);
    piv.rotation.y = sd * -0.12; scene.add(piv); doors.push({ piv, sd, open: 0 });
  }
  buildStreet(plankM, trimM); buildBank(); buildTrain();
  const moon = new THREE.SpotLight(0x8fb0f0, 60, 26, 0.6, 0.6, 1.1); moon.position.set(-3.5, 5.5, z0 - 4); moon.target.position.set(-1, 0, -7);
  moon.castShadow = true; moon.shadow.mapSize.setScalar(PC ? 2048 : 1024); moon.shadow.bias = -0.0004; scene.add(moon, moon.target);
  for (const [x, z, ry] of [[x0 + 2.5, z0 + 0.2, 0], [x0 + 11.5, z0 + 0.2, 0], [x0 + 0.2, z0 + 7.0, Math.PI / 2]]) shaft(x, z, ry);
  lightPool(new THREE.Vector3(0.2, 0, -6.5), UP, 3.4, 0xffb060, 0.28);   /* under the big hanging lamp */
  lightPool(new THREE.Vector3(0.2, h - 0.01, -6.5), UP.clone().negate(), 1.6, 0xffc27a, 0.3);
  /* soft dark where walls meet floor and ceiling (cheap ambient occlusion) */
  const aoTex = (() => { const c = document.createElement('canvas'); c.width = 4; c.height = 64; const x = c.getContext('2d'); const g = x.createLinearGradient(0, 64, 0, 0); g.addColorStop(0, '#000000a0'); g.addColorStop(1, '#00000000'); x.fillStyle = g; x.fillRect(0, 0, 4, 64); return new THREE.CanvasTexture(c); })();
  const aoM = new THREE.MeshBasicMaterial({ map: aoTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, fog: false });
  const strip = (len, hh, pos, ry, flip) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(len, hh), aoM); m.position.copy(pos); m.rotation.y = ry; if (flip) m.rotation.z = Math.PI; scene.add(m); };
  for (const [y, hh, flip] of [[0.35, 0.7, false], [h - 0.45, 0.9, true]]) {
    strip(W, hh, new THREE.Vector3(0, y, z0 + 0.135), 0, flip); strip(W, hh, new THREE.Vector3(0, y, z1 - 0.135), Math.PI, flip);
    strip(D, hh, new THREE.Vector3(x0 + 0.135, y, (z0 + z1) / 2), Math.PI / 2, flip); strip(D, hh, new THREE.Vector3(x1 - 0.135, y, (z0 + z1) / 2), -Math.PI / 2, flip);
  }
  /* and on the floor along the walls */
  const fl = (w, d, x, z, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), aoM); m.rotation.set(-Math.PI / 2, 0, ry); m.position.set(x, 0.006, z); scene.add(m); };
  fl(W, 0.6, 0, z0 + 0.42, 0); fl(W, 0.6, 0, z1 - 0.42, Math.PI); fl(D, 0.6, x0 + 0.42, (z0 + z1) / 2, -Math.PI / 2); fl(D, 0.6, x1 - 0.42, (z0 + z1) / 2, Math.PI / 2);
}
/* ---------- outside: Main Street at night, seen through the doors and windows ---------- */
/* moonlight painted into the outside materials (a cool glow of their own texture) instead of another light */
function moonlit(m, k = 0.4) { m.emissive = new THREE.Color(0x56688f); m.emissiveMap = m.map || null; m.emissiveIntensity = k; return m; }
/* the street doors, measured inside each model's own frame: centre x, sill, head, width, face z (store, bank, jail) */
const DOORS = [[-9.5, 0.46, 2.25, 0.94, -28.835], [0.6, 0.21, 2.13, 1.32, -29.71], [9.05, 0.26, 2.43, 1.02, -29.19]];   /* the bank door takes in the transom above it: the model's door is too short for a man and its transom glass has a broken triangle */
function buildStreet(plankM, trimM) {
  const { x0, x1, z0 } = ROOM;
  /* sky dome: gradient, stars, moon and a ring of mesas, all in one cheap shader */
  const skyM = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 vP;
    float hsh(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453);}
    void main(){vec3 d=normalize(vP);float e=d.y,az=atan(d.x,d.z);
      vec3 c=mix(vec3(.16,.17,.28),vec3(.025,.035,.09),smoothstep(-.02,.55,e));
      vec3 q=floor(d*260.);float h=hsh(q);c+=step(.9965,h)*smoothstep(.04,.35,e)*vec3(.85,.88,1.)*(.5+.5*hsh(q+1.));
      vec3 md=normalize(vec3(-.32,.3,-1.));float m=dot(d,md);c+=vec3(.95,.95,1.)*smoothstep(.99955,.9998,m)+vec3(.25,.3,.48)*pow(max(m,0.),40.)*.7;
      float n=sin(az*2.3+.7)+.6*sin(az*5.1+2.)+.3*sin(az*9.7);float hz=.025+.055*smoothstep(.55,.8,n)+.012*sin(az*23.)*smoothstep(.55,.8,n)+.008*sin(az*13.);
      if(e<hz)c=mix(vec3(.035,.035,.065),vec3(.07,.065,.1),clamp(e/hz,0.,1.));
      gl_FragColor=vec4(c,1.);}` });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(62, 32, 16), skyM); sky.position.set(0, 0, -8);   /* drawn after the room, so hidden sky pixels are skipped */ scene.add(sky); LIT.sky = sky;
  /* the street: packed dirt out to the buildings across the way */
  const dirt = new THREE.MeshStandardMaterial({ map: tex('street_col', true, [30, 20]), normalMap: tex('street_nrm', false, [30, 20]), roughnessMap: tex('street_rgh', false, [30, 20]), color: 0x8a7a68 }); moonlit(dirt, 0.45);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(120, 80), dirt); ground.rotation.x = -Math.PI / 2; ground.position.set(0, -0.02, -20); ground.receiveShadow = true; scene.add(ground); solids.push(ground);
  /* the saloon's own boardwalk and porch roof outside the batwings */
  const add = (w, hh, d, m, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, hh, d), m); b.position.set(x, y, z); b.receiveShadow = true; scene.add(b); solids.push(b); return b; };
  add(18, 0.14, 2.2, moonlit(plankM([9, 1.1]), 0.3), 0, 0.07, z0 - 1.25);
  lightPool(new THREE.Vector3(0, 0.15, z0 - 0.9), UP, 2.2, 0xffa850, 0.35);   /* lamplight spilling out of the batwings */
  const postM = new THREE.MeshStandardMaterial({ map: tex('planks_col', true, [0.3, 2]), color: 0x5a3a26, roughness: 0.8 });
  for (const x of [-8, -3.2, 3.2, 8]) add(0.18, 3.1, 0.18, postM, x, 1.55, z0 - 2.25);
  add(18, 0.12, 2.5, moonlit(plankM([9, 1.2]), 0.2), 0, 3.15, z0 - 1.2);
  add(18, 0.2, 0.12, trimM, 0, 3.0, z0 - 2.3);
  /* the street buildings' doors are painted on, so men had nothing to come out of: each gets a real door leaf over a dark doorway.
     A door swings open just before its man steps out (positions measured by raycasting the models' doorways). */
  const leafM = new THREE.MeshStandardMaterial({ map: tex('planks_col', true, [0.35, 0.8]), color: 0x8a5d3b, roughness: 0.8 }); moonlit(leafM, 0.35); const outM = { pnl: doorPanelM.clone(), knob: doorKnobM.clone(), hole: doorwayM }; outM.pnl.map = leafM.map; outM.pnl.color = new THREE.Color(0x5a3a24);   /* plain colours take the moonlight tint as purple: keep it faint */
  for (const [cx, y0, y1, w, z] of DOORS) addDoor(cx, y0, y1, w, z, leafM, outM);
  /* alleys past the side windows: the neighbours' plank walls */
  const sideM = new THREE.MeshStandardMaterial({ map: tex('boards_col', true, [5, 3]), color: 0x6e5a4a, roughness: 0.9 }); moonlit(sideM, 0.3);
  for (const [x, ry] of [[x0 - 2.6, Math.PI / 2], [x1 + 2.6, -Math.PI / 2]]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(16, 6.5), sideM); w.rotation.y = ry; w.position.set(x, 3.2, z0 + 7); scene.add(w); solids.push(w); }
}
function shaft(x, z, ry) {
  const geo = new THREE.BoxGeometry(1.6, 1.9, 5.5); geo.translate(0, 0, 2.75);
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: game.u },
    vertexShader: 'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform float t;varying vec3 vP;void main(){float a=smoothstep(5.5,0.,vP.z)*smoothstep(.95,.2,abs(vP.x)/.8)*smoothstep(1.,.3,abs(vP.y)/.95);a*=.04+.015*sin(vP.z*3.+t*.6);gl_FragColor=vec4(vec3(.55,.66,.95)*a,1.);}' });
  const s = new THREE.Mesh(geo, m); s.position.set(x, 2.05, z); s.rotation.set(-0.42, ry, 0); if (ry) s.rotation.set(0, ry, -0.42); s.renderOrder = 5; scene.add(s);
}

// props: the bar, tables, and everything that breaks or can be picked up
async function dressRoom() {
  // the bar comes with clutter baked onto its top; a clipping plane just above the counter leaves it clean for our own bottles.
  // Three lengths of the same counter at true proportions (its top is 75% of the model's height, bottles included)
  for (const [x, ry] of [[-2.66, Math.PI], [0, Math.PI], [2.66, Math.PI]]) { const b = await place('bar_counter', { h: 1.49, x, z: -0.78, ry, depth: 0.85 }); b.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.roughness = Math.max(0.6, o.material.roughness); o.material.envMapIntensity = 0.25; o.material.clippingPlanes = [BAR_CLIP]; o.material.clipShadows = true; o.userData.clipY = BAR_TOP; } }); solidify(b); }
  const LAYOUT = [
    ['bottles', { h: 0.32, x: -1.05, z: -0.72, y: 1.12, ry: 0.6, brk: 'glass' }],
    ['bottles', { h: 0.3, x: 1.35, z: -0.7, y: 1.12, ry: 2.2, brk: 'glass' }],
    ['poker_table', { h: 0.92, x: 2.2, z: -5.0, ry: 0.25 }],
    ['saloon_table', { h: 0.8, x: -2.4, z: -6.0, ry: 0.3 }],
    ['saloon_table', { h: 0.8, x: 4.4, z: -9.0, ry: 1.1 }],
    ['saloon_table', { h: 0.8, x: -1.2, z: -9.8, ry: 2.0 }],
    ['saloon_chair', { h: 1.0, x: -3.3, z: -5.5, ry: 1.9 }], ['saloon_chair', { h: 1.0, x: 3.3, z: -4.2, ry: -2.2 }], ['saloon_chair', { h: 1.0, x: 1.3, z: -5.8, ry: 0.7 }],
    ['saloon_chair', { h: 1.0, x: 5.3, z: -9.6, ry: -1.0 }],
    ['barrels', { h: 1.1, x: -4.75, z: -8.15, ry: 0.3 }],
    /* balcony dressing: cover for the dynamite man, crates, and lamps between the room doors */
    ['barrels', { h: 1.0, x: -3.0, z: -12.95, y: 3.02, ry: 0.4 }], ['crates', { h: 0.9, x: 6.1, z: -13.3, y: 3.02, ry: 0.2 }], ['crates', { h: 0.7, x: -6.3, z: -13.4, y: 3.02, ry: -0.3 }],
    ['lantern', { h: 0.36, x: -1.9, z: -13.8, y: 4.05, lamp: 0xff9a40, floorY: 3.02 }], ['lantern', { h: 0.36, x: 2.8, z: -13.8, y: 4.05, lamp: 0xff9a40, floorY: 3.02 }], ['crates', { h: 1.4, x: 6.0, z: -12.2, ry: 0.15 }],
    ['grandfather_clock', { h: 2.3, x: -6.55, z: -3.0, ry: Math.PI / 2 }],
    ['bottles', { h: 0.3, x: 2.65, z: -4.7, y: 0.92, ry: 1.0, brk: 'glass' }],
    ['bottles', { h: 0.28, x: -2.75, z: -5.85, y: 0.8, ry: 0.2, brk: 'glass' }],
    ['bottles', { h: 0.28, x: 4.2, z: -8.8, y: 0.8, ry: 0.9, brk: 'glass' }],
    ['lantern', { h: 0.4, x: 1.85, z: -5.25, y: 0.92, lamp: 0xffa24a, brk: 'lamp' }],
    ['lantern', { h: 0.4, x: 4.6, z: -9.25, y: 0.8, lamp: 0xff9a40, brk: 'lamp' }],
    ['lantern', { h: 0.38, x: -1.95, z: -5.9, y: 0.8, lamp: 0xffa24a, brk: 'lamp' }],
    ['lantern', { h: 0.45, x: -6.75, z: -7.0, y: 2.1, lamp: 0xff9040, ry: Math.PI / 2 }],
    ['lantern', { h: 0.45, x: 6.75, z: -6.5, y: 2.1, lamp: 0xff9040, ry: -Math.PI / 2 }],
    ['lantern', { h: 0.45, x: -2.5, z: -13.75, y: 2.2, lamp: 0xff9040 }],
    ['lantern', { h: 0.45, x: 2.5, z: -13.75, y: 2.2, lamp: 0xff9040 }],
    ['wanted_board', { h: 1.2, x: 6.8, z: -2.8, y: 1.0, ry: -Math.PI / 2 }],
    // pickups (Virtua Cop's power weapons and life items, in our world): a Winchester on the card table, a doctor's tonic on the barrels
    ['lever_rifle', { size: 1.0, x: 1.85, z: -4.75, y: 0.95, ry: 0.5, brk: 'rifle' }],
    ['bottles', { h: 0.2, x: -4.75, z: -8.15, y: 1.1, ry: 0.4, brk: 'life', tint: 0x6fd08a }],
    // Main Street, through the doors: the store, the bank and the jail across the way, a horse at the rail
    ['general_store', { h: 5.4, out: 0.45, x: -9.5, z: -31, ry: 0 }], ['bank', { h: 10.35, out: 0.45, y: -3.365, x: 0.6, z: -32.05, ry: 0 }], ['sheriff_office', { h: 4.8, out: 0.45, x: 9.6, z: -30.6, ry: 0 }],
    ['hitching_post', { h: 1.1, out: 0.45, x: -4.2, z: -17.2, ry: 0 }], ['water_trough', { h: 0.7, out: 0.45, x: 4.6, z: -17.0, ry: 0.05 }],
    ['horse', { h: 1.75, out: 0.45, x: -4.4, z: -18.3, ry: Math.PI / 2 }],
    ['telegraph_pole', { h: 6.5, out: 0.45, x: -6.2, z: -26.5, ry: 0.1 }], ['telegraph_pole', { h: 6.5, out: 0.45, x: 13, z: -26.5, ry: 0.1 }],
    ['water_tower', { h: 10, out: 0.45, x: 17, z: -42, ry: 0.6 }], ['cactus', { h: 2.4, out: 0.45, x: -18, z: -36, ry: 1 }], ['cactus', { h: 1.8, out: 0.45, x: 21, z: -30, ry: 2 }],
    ['lantern', { h: 0.45, x: -3.2, z: -16.0, y: 2.2, lamp: 0xff9a40, floorY: 0.15 }], ['lantern', { h: 0.45, x: 3.2, z: -16.0, y: 2.2, lamp: 0xff9a40, floorY: 0.15 }],
    /* Main Street cover for the street stops (outlaws rise from behind these) */
    ['covered_wagon', { h: 2.7, out: 0.45, x: -5.6, z: -23.6, ry: 1.45 }], ['hay_bales', { h: 1.0, out: 0.45, x: 3.0, z: -22.0, ry: 0.2 }],
    ['barrels', { h: 1.1, out: 0.45, x: -3.4, z: -27.2, ry: 0.6 }], ['crates', { h: 1.4, out: 0.45, x: 6.2, z: -25.8, ry: -0.3 }],
    /* Review 2 (Jacob: empty street, big open space): a fuller town from models already loaded (shared geometry, ~20 more draws).
       Kept off the men's paths and the townsfolk's run lanes (z -24.6 and -26.2). */
    ['stagecoach', { h: 2.6, out: 0.45, x: -10.8, z: -21.2, ry: 1.25 }], ['hay_bales', { h: 0.9, out: 0.45, x: -7.6, z: -20.4, ry: 1.1 }],
    ['barrels', { h: 1.0, out: 0.45, x: -8.3, z: -19.2, ry: 2.0 }], ['crates', { h: 1.1, out: 0.45, x: -6.9, z: -18.9, ry: 0.5 }],
    ['water_trough', { h: 0.7, out: 0.45, x: -12.6, z: -27.8, ry: 0 }], ['barrels', { h: 1.1, out: 0.45, x: 12.4, z: -28.4, ry: 1.0 }],
    ['hitching_post', { h: 1.1, out: 0.45, x: 11.0, z: -21.6, ry: 0 }], ['horse', { h: 1.75, out: 0.45, x: 11.4, z: -22.6, ry: -Math.PI / 2 }],
    ['general_store', { h: 5.4, out: 0.45, x: -18.6, z: -30.0, ry: -1.25 }], ['sheriff_office', { h: 4.8, out: 0.45, x: 19.5, z: -29.4, ry: 1.25 }],   /* side-on: no second set of signs */
    ['general_store', { h: 5.8, out: 0.45, x: 6.0, z: -41.0, ry: 1.5 }], ['sheriff_office', { h: 5.0, out: 0.45, x: -6.5, z: -40.0, ry: -1.5 }],
    /* 0.16.0 (Jacob, Review 4: more things for men to hide behind): two more crate stacks on Main Street and two in the saloon, each
       placed between a stop's camera and the man crouched behind it, so he is fully out of sight until he rises */
    ['crates', { h: 1.35, out: 0.45, x: -2.6, z: -25.2, ry: 0.35 }], ['crates', { h: 1.3, out: 0.45, x: 4.4, z: -26.9, ry: -0.2 }],
    ['crates', { h: 1.3, x: -2.5, z: -10.5, ry: 0.6 }], ['barrels', { h: 1.2, x: -4.0, z: -12.5, ry: 1.1 }],
    ['outhouse', { h: 2.4, out: 0.45, x: 5.6, z: -34.0, ry: 0.3 }], ['telegraph_pole', { h: 6.5, out: 0.45, x: 4.8, z: -36.5, ry: 0.1 }],
    ['cactus', { h: 2.0, out: 0.45, x: -13, z: -44, ry: 0.5 }], ['cactus', { h: 2.6, out: 0.45, x: 12, z: -47, ry: 2.4 }], ['water_tower', { h: 9, out: 0.45, x: -22, z: -48, ry: 1.2 }],
  ];
  for (const [n, o] of LAYOUT) {
    const p = await place(n, o);
    if (o.tint) p.traverse(m => { if (m.isMesh) { m.material = m.material.clone(); m.material.color = new THREE.Color(o.tint); } });
    if (o.lamp) lamp(p, o.lamp, o.floorY || 0);
    if (o.out) p.traverse(m => { if (m.isMesh) m.material = moonlit(m.material.clone(), o.out); });
    if (o.brk) {
      const b = { g: p, kind: o.brk, alive: true, box: new THREE.Box3().setFromObject(p) };
      if (o.brk === 'rifle' || o.brk === 'life') { b.box.expandByScalar(0.08); const s = new THREE.Sprite(glowMat(o.brk === 'life' ? 0x8fffb0 : 0xffd27a)); s.position.copy(b.box.getCenter(new THREE.Vector3())); s.scale.setScalar(0.5); scene.add(s); b.spark = s; }
      breakables.push(b);
    } else solidify(p);
  }
  const key = new THREE.PointLight(0xffb36b, 30, 16, 1.6); key.position.set(0.2, 3.7, -6.5); key.castShadow = true; key.shadow.mapSize.setScalar(1024);   /* a point light's shadow is 6 faces packed 4x2: 4096 here meant a 16384x8192 map (~0.5 GB) */ key.shadow.bias = -0.002; key.shadow.radius = 4; scene.add(key);
  const fill = new THREE.PointLight(0xff9a55, 2.5, 7, 2); fill.position.set(0, 3.4, 1.2); scene.add(fill);
  scene.add(new THREE.HemisphereLight(0x7a8cb0, 0x2a1810, 1.0));
  // the room is lit for the lawmen: a cool rim from the street side and a soft warm front light, so every man reads
  const rim = new THREE.SpotLight(0x9ab8ff, 45, 12, 0.42, 0.9, 1.2); rim.position.set(0.5, 2.7, -13.5); rim.target.position.set(0, 0.5, -6); scene.add(rim, rim.target);
  LIT.key = key; LIT.fill = fill; LIT.rim = rim; LIT.home = [key.position.clone(), fill.position.clone(), rim.position.clone(), rim.target.position.clone(), fill.intensity, key.intensity, key.distance, key.color.getHex()];
  const front = new THREE.DirectionalLight(0xffd2a0, 0.9); front.position.set(-2, 3, 2); front.target.position.set(0, 1, -9); scene.add(front, front.target);
  const glow = new THREE.Sprite(glowMat(0xffc27a)); glow.position.copy(key.position); glow.scale.setScalar(0.9); scene.add(glow);
  const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.0), new THREE.MeshStandardMaterial({ color: 0x222222, metalness: 0.8, roughness: 0.4 })); chain.position.set(0.2, 4.3, -6.5); scene.add(chain);
  const hood = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.28, 18, 1, true), new THREE.MeshStandardMaterial({ color: 0x2c3a2c, metalness: 0.6, roughness: 0.45, side: THREE.DoubleSide })); hood.position.set(0.2, 3.85, -6.5); scene.add(hood);
}
function solidify(g) { g.traverse(o => { if (o.isMesh) solids.push(o); }); }
let _glowTex;
const blobMat = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, opacity: 0.55, map: (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); const g = x.createRadialGradient(32, 32, 2, 32, 32, 31); g.addColorStop(0, '#000f'); g.addColorStop(1, '#0000'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })() });
const blobGeo = new THREE.PlaneGeometry(0.9, 0.9).rotateX(-Math.PI / 2);
function glowMat(c) {
  if (!_glowTex) { const cv = document.createElement('canvas'); cv.width = cv.height = 64; const x = cv.getContext('2d'); const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, '#fff'); gr.addColorStop(0.25, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); _glowTex = new THREE.CanvasTexture(cv); }
  return new THREE.SpriteMaterial({ map: _glowTex, color: c, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true });
}
/* light painted onto surfaces, the arcade way: a soft additive pool on the floor or wall instead of a real light */
const poolTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); const g = x.createRadialGradient(64, 64, 0, 64, 64, 63); g.addColorStop(0, '#fff'); g.addColorStop(0.35, '#ffffff80'); g.addColorStop(1, '#fff0'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
function lightPool(pos, normal, r, c, op) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2), new THREE.MeshBasicMaterial({ map: poolTex, color: c, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, fog: false }));
  m.position.copy(pos).addScaledVector(normal, 0.01); m.lookAt(m.position.clone().add(normal)); m.userData.op = op; scene.add(m); return m;
}
const UP = new THREE.Vector3(0, 1, 0);
function lamp(p, c, floorY = 0) {
  p.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.emissive = new THREE.Color(c); o.material.emissiveIntensity = 0.8; } });
  const b = new THREE.Box3().setFromObject(p), ctr = b.getCenter(new THREE.Vector3());
  /* no light per lamp (21 lights ran on every pixel): the glow sprite and emissive carry it */
  const L = { intensity: 0 };
  const s = new THREE.Sprite(glowMat(c)); s.position.copy(ctr); s.scale.setScalar(0.55); scene.add(s);
  const pools = [lightPool(new THREE.Vector3(ctr.x, floorY, ctr.z), UP, ctr.y > 1.5 ? 1.9 : 1.4, c, ctr.y > 1.5 ? 0.22 : 0.3)];
  const { x0, x1, z0 } = ROOM;
  if (Math.abs(ctr.x - x0) < 0.6) pools.push(lightPool(new THREE.Vector3(x0 + 0.13, ctr.y, ctr.z), new THREE.Vector3(1, 0, 0), 1.3, c, 0.35));
  else if (Math.abs(ctr.x - x1) < 0.6) pools.push(lightPool(new THREE.Vector3(x1 - 0.13, ctr.y, ctr.z), new THREE.Vector3(-1, 0, 0), 1.3, c, 0.35));
  else if (Math.abs(ctr.z - z0) < 0.6) pools.push(lightPool(new THREE.Vector3(ctr.x, ctr.y, z0 + 0.13), new THREE.Vector3(0, 0, 1), 1.3, c, 0.35));
  lampLights.push({ L, s, base: 4.5, ph: Math.random() * 9, p, pools });
}

/* ---------- 0.17.0 (next): Stage 2, the Bank Vault, inside Dry Creek Savings ----------
   A closed set of its own, 70 m east of Main Street where the town can't see it: the camera walks up the bank steps, the screen dips
   to black and the stage opens inside the lobby doors (the cut Virtua Cop makes between scenes). Lobby with a brass teller cage,
   the back office, and a round steel vault door that the gang blows open. Props: Poly Haven (CC0). Surfaces: Poly Haven (CC0). */
const BX = 70, BANK = { x0: -6, x1: 6, z1: 2, zc: -6.9, zv: -14.5, zs: -21, sx: 3.5, h: 5.2, hs: 3.3 };
const vault = { piv: null, open: 0, want: 0 }, LIT = {};
/* box UVs in metres, so one material per surface tiles evenly over every size of box (one texture upload each, not one per wall) */
function uvBox(w, h, d, s) {
  const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) { const k = f * 4 + i; uv.setXY(k, uv.getX(k) * dims[f][0] / s, uv.getY(k) * dims[f][1] / s); }
  return g;
}
function buildBank() {
  const { x0, x1, z1, zc, zv, zs, sx, h, hs } = BANK;
  const M = (n, color, rough = 0.85, extra = {}) => { const m = new THREE.MeshStandardMaterial({ map: tex(n + '_col'), normalMap: tex(n + '_nrm', false), roughnessMap: tex(n + '_rgh', false), color, roughness: rough, ...extra }); m.userData.tiled = true; return m; };
  const floorM = M('bank_floor', 0xd8d0c4, 0.6), panelM = M('bank_panel', 0x7e7f74, 0.7)   /* a cool multiply takes the red out of the mahogany */, plasterM = M('bank_wall', 0xe8dcb4, 0.95),
    stoneM = M('vault_wall', 0x9a8f84, 0.95), sfloorM = M('vault_floor', 0x8c857c, 0.9), steelM = new THREE.MeshStandardMaterial({ color: 0x34423c, roughness: 0.35, metalness: 0.6 });   /* a vault door is painted steel, dark green, with brass trim */
  const trimM = new THREE.MeshStandardMaterial({ color: 0x3a2314, roughness: 0.5 }), brassM = new THREE.MeshStandardMaterial({ color: 0xc09a48, roughness: 0.3, metalness: 0.85 });
  const tinM = new THREE.MeshStandardMaterial({ map: tex('tin_col', true, [6, 8]), color: 0xb8b0a0, roughness: 0.5, metalness: 0.3 }); tinM.userData.tiled = true;
  const box = (w, hh, d, m, x, y, z, s = 1.6, solid = true, shadow = true) => { const b = new THREE.Mesh(uvBox(w, hh, d, s), m); b.position.set(BX + x, y, z); b.castShadow = shadow; b.receiveShadow = true; scene.add(b); if (solid) solids.push(b); return b; };
  const T = 0.25, DADO = 1.25;
  /* a wall from a to b along x (at z) or along z (at x), panelled below the dado rail and plastered above, with openings {a, b, top, sill} */
  function wall(axis, at, a, b, ops = [], hh = h, lo = panelM, hi = plasterM) {
    const seg = (p, q, y0, y1) => { if (q - p < 0.01 || y1 - y0 < 0.01) return; const mid = (p + q) / 2, L = q - p;
      const put = (ya, yb, m) => { if (yb - ya < 0.01) return; axis === 'x' ? box(L, yb - ya, T, m, mid, (ya + yb) / 2, at) : box(T, yb - ya, L, m, at, (ya + yb) / 2, mid); };
      if (lo === hi) put(y0, y1, lo); else { put(y0, Math.min(y1, DADO), lo); put(Math.max(y0, DADO), y1, hi);
        if (y0 < DADO && y1 > DADO) axis === 'x' ? box(L, 0.08, T + 0.06, trimM, mid, DADO, at, 1, false) : box(T + 0.06, 0.08, L, trimM, at, DADO, mid, 1, false); } };
    let s = a; for (const o of [...ops.sort((p, q) => p.a - q.a), { a: b, b, top: 0 }]) { seg(s, o.a, 0, hh); if (o.b > o.a) { seg(o.a, o.b, o.top, hh); if (o.sill) seg(o.a, o.b, 0, o.sill); } s = o.b; }
  }
  /* floors and ceilings */
  const flat = (w, d, m, x, y, z, down, s) => { const g = new THREE.PlaneGeometry(w, d), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / s, uv.getY(i) * d / s);
    const p = new THREE.Mesh(g, m); p.rotation.x = down ? Math.PI / 2 : -Math.PI / 2; p.position.set(BX + x, y, z); p.receiveShadow = true; scene.add(p); if (!down) solids.push(p); return p; };
  flat(x1 - x0, z1 - zv, floorM, 0, 0, (z1 + zv) / 2, false, 1.4);
  flat(x1 - x0, z1 - zv, tinM, 0, h, (z1 + zv) / 2, true, 1);
  flat(2 * sx, zv - zs, sfloorM, 0, 0, (zv + zs) / 2, false, 1.2);
  flat(2 * sx, zv - zs, stoneM, 0, hs, (zv + zs) / 2, true, 1.6);
  for (let z = z1 - 2; z > zv; z -= 3.2) box(x1 - x0, 0.22, 0.22, trimM, 0, h - 0.11, z, 1, false, false);   /* ceiling beams */
  /* the lobby: front doors behind the camera, a side hall through an arch on the left, frosted windows on the right */
  wall('x', z1, x0, x1);
  wall('z', x0, zv, z1, [{ a: -4.3, b: -2.0, top: 2.75 }]);
  wall('z', x1, zv, z1, [{ a: -2.7, b: -1.1, top: 3.3, sill: 1.2 }, { a: -6.1, b: -4.5, top: 3.3, sill: 1.2 }]);
  const frostM = new THREE.MeshStandardMaterial({ color: 0x0a0c10, emissive: 0x5d7398, emissiveIntensity: 0.55, roughness: 0.2 });
  const nightM = new THREE.MeshBasicMaterial({ color: 0x101a2c, fog: false });
  for (const [a, b] of [[-2.7, -1.1], [-6.1, -4.5]]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(b - a, 2.1), frostM); p.rotation.y = -Math.PI / 2; p.position.set(BX + x1 + 0.02, 2.25, (a + b) / 2); scene.add(p);
    const bars = new THREE.Group(); for (const [w, hh, d] of [[0.06, 2.1, 0.05], [0.06, 0.05, b - a]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, hh, d), trimM); bars.add(m); } bars.position.set(BX + x1 - 0.02, 2.25, (a + b) / 2); scene.add(bars);
    const night = new THREE.Mesh(new THREE.PlaneGeometry(b - a + 0.4, 2.6), nightM); night.rotation.y = -Math.PI / 2; night.position.set(BX + x1 + 0.5, 2.25, (a + b) / 2); scene.add(night);   /* the street at night, seen once the pane is shot out */
    breakables.push({ g: p, extra: bars, kind: 'pane', alive: true, box: new THREE.Box3().setFromObject(p).expandByScalar(0.03) }); }
  /* the side hall beyond the arch: dark, so a man walking in from it comes out of the shadows */
  const hallM = new THREE.MeshStandardMaterial({ color: 0x2a2018, roughness: 0.9 });
  box(0.2, 3, 6.6, hallM, x0 - 2.6, 1.5, -4.75); box(2.6, 3, 0.2, hallM, x0 - 1.3, 1.5, -1.55); box(2.6, 3, 0.2, hallM, x0 - 1.3, 1.5, -8.05); box(2.6, 0.2, 6.6, hallM, x0 - 1.3, 3.0, -4.75, 1, false);
  flat(2.6, 6.6, floorM, x0 - 1.3, 0.002, -4.75, false, 1.4);
  /* the vault wall: plaster either side, a steel face round the vault door, the strongroom behind */
  const VW = 2.3, VR = 1.3, VY = 1.32;   /* the doorway's foot sits at the floor, so men walk out of it cleanly */   /* steel face half-width, door radius, door centre height */
  wall('x', zv, x0, -VW); wall('x', zv, VW, x1); wall('x', zv, -VW, VW, [{ a: -VW, b: VW, top: 4.3 }]);
  { const sh = new THREE.Shape(); sh.moveTo(-VW, 0); sh.lineTo(VW, 0); sh.lineTo(VW, 4.3); sh.lineTo(-VW, 4.3); sh.lineTo(-VW, 0);
    const hole = new THREE.Path(); hole.absarc(0, VY, VR + 0.04, 0, Math.PI * 2, true); sh.holes.push(hole);
    const g = new THREE.ExtrudeGeometry(sh, { depth: T + 0.1, bevelEnabled: false, curveSegments: 40 }); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 1.4, uv.getY(i) / 1.4);
    const face = new THREE.Mesh(g, steelM); face.position.set(BX, 0, zv - (T + 0.1) / 2); face.castShadow = face.receiveShadow = true; scene.add(face); solids.push(face);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(VR + 0.1, 0.09, 12, 48), steelM); ring.position.set(BX, VY, zv + T / 2 + 0.06); scene.add(ring);
    for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, r = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), brassM); r.position.set(BX + Math.cos(a) * (VR + 0.32), VY + Math.sin(a) * (VR + 0.32), zv + T / 2 + 0.06); if (r.position.y > 0.05) scene.add(r); } }
  /* the round door itself, hinged on the right: it swings out toward us when the gang blows it */
  { const piv = new THREE.Group(); piv.position.set(BX + VR + 0.05, VY, zv + T / 2 + 0.22);
    const d = new THREE.Group(); d.position.set(-(VR + 0.05), 0, 0); piv.add(d);
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(VR, VR, 0.36, 48), steelM); disc.rotation.x = Math.PI / 2; disc.castShadow = true; d.add(disc);
    const lip = new THREE.Mesh(new THREE.TorusGeometry(VR - 0.06, 0.05, 10, 48), steelM); lip.position.z = 0.19; d.add(lip);
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, b = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.08, 10), brassM); b.rotation.x = Math.PI / 2; b.position.set(Math.cos(a) * (VR - 0.22), Math.sin(a) * (VR - 0.22), 0.2); d.add(b); }
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.12, 20), brassM); hub.rotation.x = Math.PI / 2; hub.position.z = 0.24; d.add(hub);
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.035, 10, 32), brassM); wheel.position.z = 0.3; d.add(wheel);
    for (let i = 0; i < 4; i++) { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.92, 8), brassM); s.rotation.z = i * Math.PI / 4; s.position.z = 0.3; d.add(s); }
    /* the locking bolts round the rim, seen when it swings open */
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2, b = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.24, 10), brassM); b.rotation.z = a - Math.PI / 2; b.position.set(Math.cos(a) * (VR + 0.06), Math.sin(a) * (VR + 0.06), -0.06); d.add(b); }
    const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.05, 24), brassM); dial.rotation.x = Math.PI / 2; dial.position.set(0, 0.72, 0.21); d.add(dial);
    for (const y of [0.75, -0.75]) { const hg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.42, 12), steelM); hg.position.set(VR + 0.05, y, -0.05); piv.add(hg); }
    scene.add(piv); vault.piv = piv; piv.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; solids.push(o); } }); }
  /* the strongroom: stone, an iron gate across the back with the safe and the gold behind it */
  wall('z', -sx, zs, zv, [], hs, stoneM, stoneM); wall('z', sx, zs, zv, [], hs, stoneM, stoneM); wall('x', zs, -sx, sx, [], hs, stoneM, stoneM);
  box(sx - 1.5, hs, T, stoneM, -(sx + 1.5) / 2, hs / 2, -19.3); box(sx - 1.5, hs, T, stoneM, (sx + 1.5) / 2, hs / 2, -19.3); box(3.0, hs - 2.9, T, stoneM, 0, 2.9 + (hs - 2.9) / 2, -19.3);
  /* the teller counter across the lobby: panelled front, a dark top, a gate gap on the right, and a brass cage with three windows */
  const CG = [3.3, 4.7], CH = 1.05, CD = 0.75;   /* a normal counter: men stand behind it chest-high; nobody hides behind it (a crouched man's hat would show over any counter low enough to shoot over) */
  for (const [a, b] of [[x0, CG[0]], [CG[1], x1]]) { box(b - a, CH, CD, panelM, (a + b) / 2, CH / 2, zc); box(b - a + 0.04, 0.06, CD + 0.1, trimM, (a + b) / 2, CH + 0.03, zc, 1); }
  /* the tellers' platform: 20 cm up behind the counter, as real banks had, so a man at a window stands chest-high over it */
  const plankFM = new THREE.MeshStandardMaterial({ map: tex('planks_col'), color: 0x8a6a4e, roughness: 0.7 }); plankFM.userData.tiled = true;
  box(CG[0] - x0, 0.2, 1.2, plankFM, (x0 + CG[0]) / 2, 0.1, zc - CD / 2 - 0.6, 1.2); box(CG[0] - x0, 0.03, 0.05, trimM, (x0 + CG[0]) / 2, 0.2, zc - CD / 2 - 1.2, 1, false);
  const WIN = [-3.5, -0.8, 1.9], rods = [];
  for (let x = x0 + 0.1; x < x1 - 0.05; x += 0.12) { if (x > CG[0] - 0.05 && x < CG[1] + 0.05) continue; const inWin = WIN.some(c => Math.abs(x - c) < 0.36); rods.push([x, inWin]); }
  const rodG = new THREE.CylinderGeometry(0.011, 0.011, 1, 6), rodI = new THREE.InstancedMesh(rodG, brassM, rods.length * 2), m4 = new THREE.Matrix4();
  rods.forEach(([x, w], i) => { const y0 = CH + 0.06, y1 = 2.6; if (w) { m4.makeScale(1, 0.1, 1).setPosition(BX + x, y0 + 0.05, zc); rodI.setMatrixAt(i * 2, m4); m4.makeScale(1, y1 - 2.05, 1).setPosition(BX + x, (2.05 + y1) / 2, zc); rodI.setMatrixAt(i * 2 + 1, m4); }
    else { m4.makeScale(1, y1 - y0, 1).setPosition(BX + x, (y0 + y1) / 2, zc); rodI.setMatrixAt(i * 2, m4); m4.makeScale(0, 0, 0); rodI.setMatrixAt(i * 2 + 1, m4); } });
  scene.add(rodI);
  for (const [a, b] of [[x0, CG[0]], [CG[1], x1]]) { box(b - a, 0.1, 0.12, trimM, (a + b) / 2, 2.65, zc, 1, false); box(b - a, 0.035, 0.05, brassM, (a + b) / 2, 2.05, zc, 1, false); }
  for (const x of [x0 + 0.05, -4.6, -2.15, 0.55, CG[0], CG[1], x1 - 0.05]) box(0.1, 2.7 - CH, 0.1, trimM, x, CH + (2.7 - CH) / 2, zc, 1, false);
  for (const c of WIN) { const arch = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.022, 8, 20, Math.PI), brassM); arch.position.set(BX + c, 2.05, zc); scene.add(arch); }
  /* a dark band where the walls meet the floor (the same cheap ambient occlusion as the saloon) */
  const aoTex = (() => { const c = document.createElement('canvas'); c.width = 4; c.height = 64; const x = c.getContext('2d'); const g = x.createLinearGradient(0, 64, 0, 0); g.addColorStop(0, '#000000a0'); g.addColorStop(1, '#00000000'); x.fillStyle = g; x.fillRect(0, 0, 4, 64); return new THREE.CanvasTexture(c); })();
  const aoM = new THREE.MeshBasicMaterial({ map: aoTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, fog: false });
  const fl = (w, d, x, z, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), aoM); m.rotation.set(-Math.PI / 2, 0, ry); m.position.set(BX + x, 0.006, z); scene.add(m); };
  fl(x1 - x0, 0.6, 0, zv + 0.42, 0); fl(z1 - zv, 0.6, x0 + 0.42, (z1 + zv) / 2, -Math.PI / 2); fl(z1 - zv, 0.6, x1 - 0.42, (z1 + zv) / 2, Math.PI / 2); fl(x1 - x0, 0.5, 0, zc - 0.62, 0); fl(x1 - x0, 0.5, 0, zc + 0.62, Math.PI);
  /* office doors either side of the vault, in the wall men come out of */
  const offM = new THREE.MeshStandardMaterial({ map: tex('sal_panel_col', true, [0.7, 1.4]), color: 0x5e4030, roughness: 0.7 });
  for (const cx of [-4.6, 4.6]) addDoor(BX + cx, 0, 2.3, 1.0, zv + T / 2 + 0.01, offM);
  lightPool(new THREE.Vector3(BX, 0, -5.2), UP, 3.6, 0xffc888, 0.25); lightPool(new THREE.Vector3(BX, h - 0.01, -5.2), UP.clone().negate(), 1.8, 0xffd29a, 0.3); lightPool(new THREE.Vector3(BX, h - 0.01, -10.4), UP.clone().negate(), 1.6, 0xffd29a, 0.28);
  { const rugM = new THREE.MeshStandardMaterial({ map: tex('bank_rug_col', true, [1.3, 0.9]), color: 0xb86a50, roughness: 0.95 }); rugM.userData.tiled = true;
    const edge = new THREE.Mesh(new THREE.PlaneGeometry(3.5, 2.5), new THREE.MeshStandardMaterial({ color: 0x3a1c12, roughness: 0.95 })); edge.rotation.set(-Math.PI / 2, 0, 0.08); edge.position.set(BX - 0.4, 0.004, -10.2); edge.receiveShadow = true; scene.add(edge);
    const rug = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2.2), rugM); rug.rotation.set(-Math.PI / 2, 0, 0.08); rug.position.set(BX - 0.4, 0.007, -10.2); rug.receiveShadow = true; scene.add(rug); } lightPool(new THREE.Vector3(BX, 0, -10.4), UP, 3.2, 0xffc888, 0.22); lightPool(new THREE.Vector3(BX, 0, -17.2), UP, 2.2, 0xffa860, 0.3);
}
async function dressBank() {
  const P = (n, o) => [n, { ...o, x: BX + o.x }];
  const LAY = [
    P('chandelier', { h: 1.2, x: 0, z: -5.2, y: BANK.h - 1.2, lamp: 0xffc888, floorY: -9 }), P('chandelier', { h: 1.1, x: 0, z: -10.4, y: BANK.h - 1.1, lamp: 0xffc888, floorY: -9 }),
    P('cash_register', { h: 0.38, x: -4.14, z: -6.95, y: 1.08, ry: Math.PI }), P('cash_register', { h: 0.38, x: -1.44, z: -6.95, y: 1.08, ry: Math.PI }), P('cash_register', { h: 0.38, x: 2.54, z: -6.95, y: 1.08, ry: Math.PI }),
    P('oil_lamp', { h: 0.5, x: -2.15, z: -6.75, y: 1.08, lamp: 0xffb060, floorY: 1.08, brk: 'lamp' }), P('oil_lamp', { h: 0.5, x: 0.55, z: -6.75, y: 1.08, lamp: 0xffb060, floorY: 1.08, brk: 'lamp' }),
    P('lantern', { h: 0.42, x: -5.8, z: -7.3, y: 2.2, lamp: 0xff9a40, ry: Math.PI / 2, brk: 'lamp' }), P('lantern', { h: 0.42, x: 5.8, z: -3.6, y: 2.2, lamp: 0xff9a40, ry: -Math.PI / 2, brk: 'lamp' }),
    P('lantern', { h: 0.42, x: -5.8, z: -9.0, y: 2.2, lamp: 0xff9a40, ry: Math.PI / 2, brk: 'lamp' }), P('lantern', { h: 0.42, x: 5.8, z: -8.0, y: 2.2, lamp: 0xff9a40, ry: -Math.PI / 2, brk: 'lamp' }),   /* wall lamps: warm pools down the side walls, and every one can be shot out */
    /* lobby: a tall writing desk to hide behind, benches, the clock */
    P('bank_desk', { h: 1.0, len: 1.6, depth: 0.7, x: 5.4, z: -2.4, ry: -Math.PI / 2, tint: 0x8a6a50 }),
    P('bench', { h: 0.9, x: -5.5, z: -0.6, ry: Math.PI / 2 }), P('bench', { h: 0.9, x: -5.5, z: -5.4, ry: Math.PI / 2 }),
    P('grandfather_clock', { h: 2.3, x: 5.62, z: 0.8, ry: -Math.PI / 2 }), P('wall_clock', { size: 0.75, x: 0, z: BANK.zv + 0.2, y: 4.45, brk: 'glass' }),
    P('wanted_board', { h: 1.1, x: -5.82, z: -5.6, y: 1.55, ry: Math.PI / 2 }),
    /* back office: two heavy desks men duck behind, cabinets on the walls */
    P('bank_desk', { h: 0.95, len: 1.9, depth: 0.85, x: -5.3, z: -8.6, ry: Math.PI / 2, tint: 0x8a6a50 }), P('bank_desk', { h: 0.95, len: 1.2, depth: 0.8, x: -3.6, z: -13.9, ry: 0, tint: 0x8a6a50 }),
    /* coin crates waiting for the Wells Fargo wagon: 1.35 m, tall enough that a crouched man is fully hidden */
    P('crates', { h: 1.35, len: 1.6, x: -2.0, z: -12.0, ry: 0.1 }), P('lever_rifle', { size: 1.0, x: -2.0, z: -11.9, y: 1.37, ry: 0.4, brk: 'rifle' }),   /* a Winchester on the coin crates */ P('crates', { h: 1.35, x: 2.2, z: -11.3, ry: -0.15 }),
    P('gothic_cabinet', { h: 2.3, x: -5.45, z: -11.0, ry: Math.PI / 2 }), P('vintage_cabinet', { h: 2.1, x: 5.6, z: -10.2, ry: -Math.PI / 2 }),
    P('drawer_cabinet', { h: 1.6, x: -5.5, z: -13.0, ry: Math.PI / 2 }), P('drawer_cabinet', { h: 1.6, x: 5.55, z: -13.7, ry: -Math.PI / 2 }),
    P('strongbox', { h: 0.4, x: -5.3, z: -8.9, y: 0.95, ry: 1.4 }),
    /* the strongroom: crates of gold in front of the gate, the safe and more gold behind it, a lamp on the wall */
    P('crates', { h: 1.35, x: 1.5, z: -17.9, ry: 0.2 }), P('gold_crate', { h: 0.3, x: -2.2, z: -18.6, ry: 0.1 }), P('gold_crate', { h: 0.3, x: -2.2, z: -18.6, y: 0.3, ry: -0.05 }), P('bottles', { h: 0.22, x: -2.0, z: -18.5, y: 0.6, ry: 0.4, brk: 'life', tint: 0x6fd08a }),   /* a doctor's tonic on the gold */
    P('iron_gate', { h: 2.9, x: 0, z: -19.3 }),
    P('vault_door', { h: 1.1, x: -1.9, z: -20.3, ry: 0.3 }), P('strongbox', { h: 0.55, x: 1.9, z: -20.65, ry: -0.2 }), P('gold_crate', { h: 0.3, x: -0.3, z: -20.45, ry: 0 }),
    P('lantern', { h: 0.4, x: -3.3, z: -16.4, y: 2.1, lamp: 0xff9a40, floorY: 0, ry: Math.PI / 2 }), P('lantern', { h: 0.4, x: 3.3, z: -16.4, y: 2.1, lamp: 0xff9a40, floorY: 0, ry: -Math.PI / 2 }),
  ];
  for (const [n, o] of LAY) { const p = await place(n, o); if (o.tint) p.traverse(m => { if (m.isMesh) { m.material = m.material.clone(); m.material.color = new THREE.Color(o.tint); } }); if (o.lamp) lamp(p, o.lamp, o.floorY === -9 ? 0 : o.floorY || 0);
    if (o.brk) { const b = { g: p, kind: o.brk, alive: true, box: new THREE.Box3().setFromObject(p) };
      if (o.brk === 'rifle' || o.brk === 'life') { b.box.expandByScalar(0.08); const sp = new THREE.Sprite(glowMat(o.brk === 'life' ? 0x8fffb0 : 0xffd27a)); sp.position.copy(b.box.getCenter(new THREE.Vector3())); sp.scale.setScalar(0.5); scene.add(sp); b.spark = sp; }
      breakables.push(b); }
    else if (n !== 'iron_gate' && n !== 'chandelier' && n !== 'oil_lamp' && n !== 'lantern') solidify(p); }
}

/* the three stops inside, in the bank's own coordinates (x across the lobby, z toward the front doors) */
const bk = a => a.length === 3 ? [a[0] + BX, a[1], a[2]] : a.length === 2 ? [a[0] + BX, a[1]] : a;
function bankArea(A) { const o = { ...A, pos: bk(A.pos), look: bk(A.look), drift: bk(A.drift), rail: A.rail.map(bk), lookRail: A.lookRail.map(bk),
  wave: A.wave.map(w => ({ ...w, from: bk(w.from), to: w.to && bk(w.to), path: w.path && w.path.map(p => p.length === 3 ? [p[0] + BX, p[1], p[2]] : bk(p)) })) };
  if (A.key) o.key = bk(A.key); if (A.fillAt) o.fillAt = bk(A.fillAt); return o; }
const BANK_AREAS = [
  bankArea({ name: 'The Lobby', stage: 'Bank Vault', cut: { door: [0.6, 1.64, -28.3], doorLook: [0.6, 1.8, -32] },
    pos: [-0.1, 1.64, -3.2], look: [-0.3, 1.45, -9.0], drift: [0.0, 1.64, -3.5], driftT: 9,
    rail: [[0, 1.64, 1.5], [-0.1, 1.64, -0.8], [-0.1, 1.64, -3.2]], lookRail: [[0, 1.6, -8], [-0.1, 1.5, -8.6], [-0.3, 1.45, -9.0]], railTime: 2.2,
    key: [0.2, 3.6, -5.0], fillAt: [0, 3.0, -8], fillI: 3.5,
    wave: [
      { file: 'deputy', at: 0.6, enter: 'doors', from: [-4.6, -14.95], path: [[-4.6, -13.8], [-4.2, -12.4], [-3.6, -9.3], [-3.5, -8.9, 0], [-3.5, -8.4, 0.2]], to: [-3.5, -7.8] },   /* out of the back office to the left teller window */
      { file: 'outlaw', at: 1.6, enter: 'step', from: [-7.3, -6.9], path: [[-7.2, -3.4], [-6.0, -3.15]], to: [-1.5, -5.9], quick: true },   /* in from the dark side hall through the arch */
      { file: 'sheriff', at: 2.8, enter: 'doors', from: [-4.6, -14.95], path: [[-4.6, -13.8], [-4.4, -11.0], [-1.0, -9.3], [-0.8, -8.9, 0], [-0.8, -8.4, 0.2]], to: [-0.8, -7.8] },   /* out of the back office, up to the middle window */
      { file: 'young_outlaw', at: 3.4, enter: 'doors', from: [4.6, -14.95], path: [[4.6, -13.8], [3.6, -12.6], [3.3, -10.2], [2.0, -9.3], [1.9, -8.9, 0], [1.9, -8.4, 0.2]], to: [1.9, -7.8] },   /* to the right teller window */
      { file: 'old_gunslinger', at: 4.4, enter: 'doors', from: [4.6, -14.95], path: [[4.6, -13.8], [3.6, -13.2], [3.9, -9.4], [4.0, -6.0]], to: [1.5, -6.0] },   /* out through the counter gate */
      { file: 'pinkerton_heavy', at: 5.8, enter: 'doors', from: [4.6, -14.95], path: [[4.6, -13.8], [3.6, -13.2], [3.9, -9.4], [4.0, -6.0]], to: [0.8, -5.0] },   /* through the gate, right up close */
      { file: 'deputy', at: 6.8, enter: 'step', from: [-7.3, -6.9], path: [[-7.2, -3.4], [-6.0, -3.15]], to: [-0.9, -5.2] },
    ] }),
  bankArea({ name: 'The Back Office', pos: [2.8, 1.64, -8.2], look: [-0.6, 1.3, -14.0], drift: [2.6, 1.64, -7.9], driftT: 9,
    rail: [[-0.1, 1.64, -3.2], [2.6, 1.64, -4.6], [4.0, 1.64, -6.3], [4.0, 1.64, -7.5], [2.8, 1.64, -8.2]], lookRail: [[-0.3, 1.45, -9], [3.5, 1.5, -12], [1, 1.4, -13.5], [-0.6, 1.3, -14.0]], railTime: 2.4,
    key: [0.5, 4.0, -9.8], fillAt: [1, 3.0, -11], fillI: 2.5,
    wave: [
      { file: 'deputy', at: 0.9, enter: 'rise', from: [-2.0, -13.0] },   /* behind the coin crates */
      { file: 'outlaw', at: 1.6, enter: 'doors', from: [-4.6, -14.95], path: [[-4.6, -13.8]], to: [-4.0, -12.0] },
      { file: 'pinkerton_heavy', at: 2.6, enter: 'doors', from: [4.6, -14.95], path: [[4.6, -13.8]], to: [2.6, -12.7] },   /* in from the right, off frame */
      { file: 'old_gunslinger', at: 3.4, enter: 'rise', from: [2.0, -12.2] },   /* behind the second crate stack, close and big */
      { file: 'young_outlaw', at: 4.6, enter: 'doors', from: [-4.6, -14.95], path: [[-4.6, -12.9]], to: [-3.2, -11.6], throwAfter: true },
      { file: 'sheriff', at: 5.8, enter: 'rise', from: [-2.0, -13.0] },
    ] }),
  bankArea({ name: 'The Vault', pos: [0.2, 1.64, -10.2], look: [0, 1.4, -17], drift: [-0.2, 1.64, -10.0], driftT: 10, blow: true,
    rail: [[2.8, 1.64, -8.2], [1.6, 1.64, -9.3], [0.2, 1.64, -10.2]], lookRail: [[-0.6, 1.3, -14.0], [0, 1.45, -14.5], [0, 1.4, -17]], railTime: 1.4,
    key: [0.4, 3.4, -11.6], fillAt: [0, 2.6, -17.2], fillI: 9,
    wave: [
      { file: 'deputy', at: 1.5, enter: 'step', from: [2.7, -16.6], path: [[0.5, -15.9]], to: [0.3, -15.2] },   /* out of the smoke, through the round doorway */
      { file: 'outlaw', at: 2.2, enter: 'rise', from: [1.5, -18.85] },   /* behind the gold crates in the strongroom */
      { file: 'sheriff', at: 2.8, enter: 'doors', from: [-4.6, -14.95], path: [[-4.6, -12.95]], to: [-0.9, -12.95] },   /* along the vault wall, between the desk and the crates */
      { file: 'pinkerton_heavy', at: 3.4, enter: 'step', from: [-2.7, -16.8], path: [[-0.5, -16.3]], to: [-0.6, -17.3] },
      { file: 'young_outlaw', at: 4.2, enter: 'step', from: [2.9, -19.9], path: [[0.9, -19.8]], to: [0.5, -19.75] },   /* behind the iron gate, by the safe */
      { file: 'old_gunslinger', at: 5.0, enter: 'step', from: [2.7, -16.6], path: [[0.6, -15.9]], to: [0.8, -15.0], throwAfter: true },   /* out of the vault with a lit stick */
      { file: 'deputy', at: 6.0, enter: 'step', from: [-2.7, -16.8], path: [[-0.3, -16.0]], to: [-0.1, -15.3] },
    ] }),
];

const fadeEl = document.createElement('div'); fadeEl.style.cssText = 'position:fixed;inset:0;background:#000;opacity:0;pointer-events:none;z-index:6'; document.body.appendChild(fadeEl);
function setLights(A, now) {
  if (!LIT.key || !A.key) return;
  LIT.want = { key: V(A.key), fill: V(A.fillAt), fi: A.fillI, ki: A.keyI || LIT.home[5], kd: A.keyD || LIT.home[6] };
  if (now) { LIT.key.position.copy(LIT.want.key); LIT.fill.position.copy(LIT.want.fill); LIT.fill.intensity = A.fillI; LIT.key.intensity = LIT.want.ki; LIT.key.distance = LIT.want.kd; LIT.key.color.set(A.keyC || LIT.home[7]); if (A.rim) { LIT.rim.position.copy(V(A.rim[0])); LIT.rim.target.position.copy(V(A.rim[1])); } else { LIT.rim.position.set(BX + 0.5, 2.7, BANK.zv + 0.9); LIT.rim.target.position.set(BX, 0.5, -4); } LIT.rim.target.updateMatrixWorld(); LIT.want = null; renderer.shadowMap.needsUpdate = true; }
}
function homeLights() { if (!LIT.home) return; const [k, f, r, rt, fi] = LIT.home; LIT.key.position.copy(k); LIT.fill.position.copy(f); LIT.rim.position.copy(r); LIT.rim.target.position.copy(rt); LIT.rim.target.updateMatrixWorld(); LIT.fill.intensity = fi; LIT.key.intensity = LIT.home[5]; LIT.key.distance = LIT.home[6]; LIT.key.color.set(LIT.home[7]); LIT.want = null; renderer.shadowMap.needsUpdate = true; }
/* the walk up the bank steps, the dip to black, and the cut inside; nobody moves until the picture is back */
function updateCut(dtReal) {
  const c = game.cut; if (!c) return; c.t += dtReal; game.areaT = 0;
  if (c.phase === 'out') { fadeEl.style.opacity = clamp((c.t - 0.9) / 0.5, 0, 1);
    if (c.t >= 1.5) { const A = c.A; c.phase = 'in'; c.t = 0; game.rail = { pos: new THREE.CatmullRomCurve3(A.rail.map(V)), look: new THREE.CatmullRomCurve3(A.lookRail.map(V)), t: 0, T: A.railTime };
      view.pos.copy(V(A.rail[0])); view.look.copy(V(A.lookRail[0])); setLights(A, true);
      if (A.stage) { $('stagecard').innerHTML = '<small>Stage ' + (A.stageNo || 2) + '</small><b>' + A.stage + '</b>'; $('stagecard').classList.add('on'); game.cardT = 2.4; } sfx('creak1', 0.6, 0.8); } }
  else { fadeEl.style.opacity = 1 - clamp(c.t / 0.5, 0, 1); if (c.t > 0.5) { fadeEl.style.opacity = 0; game.cut = null; } }
}
function updateBank(dt, dtReal) {
  if (game.cardT > 0 && (game.cardT -= dtReal) <= 0) $('stagecard').classList.remove('on');
  if (game.blowAt != null && !game.cut && game.areaT >= game.blowAt) { game.blowAt = null;
    const p = new THREE.Vector3(BX - 0.2, 1.1, BANK.zv + 0.55); explode(p, false);
    for (let i = 0; i < 4; i++) smokePuff(p.clone().add(new THREE.Vector3(rnd(-0.9, 0.9), rnd(-0.2, 1.2), rnd(0, 0.7))), rnd(1.1, 1.6));
    vault.want = 1; setTimeout(() => sfx('creak1', 0.9, 0.45), 120); }
  const was = vault.open; vault.open += (vault.want - vault.open) * (1 - Math.exp(-dt * (vault.want ? 2.4 : 50)));
  if (vault.piv) { vault.piv.rotation.y = vault.open * 2.3; vault.piv.updateMatrixWorld(true); }   /* rays (men's line of sight, our bullets) see the door where it is now */
  if (Math.abs(vault.open - was) > 1e-4) renderer.shadowMap.needsUpdate = true;
  if (LIT.want) { const w = LIT.want, k = 1 - Math.exp(-dt * 2.5); LIT.key.position.lerp(w.key, k); LIT.fill.position.lerp(w.fill, k); LIT.fill.intensity += (w.fi - LIT.fill.intensity) * k; LIT.key.intensity += (w.ki - LIT.key.intensity) * k; LIT.key.distance += (w.kd - LIT.key.distance) * k; renderer.shadowMap.needsUpdate = true;
    if (LIT.key.position.distanceTo(w.key) < 0.01 && LIT.fill.position.distanceTo(w.fill) < 0.01) LIT.want = null; }
}

/* ---------- 0.18.0 (next): Stage 3, The 4:10 Express (Jacob named it), held up at the Ten Mile water stop ----------
   The express is held at a desert water tank at night. A closed set of its own, 150 m east of Main Street under its own sky
   (the dome writes depth, so nothing of the town or the bank shows past it). Three stops: on the ground beside the train, inside the
   express car (its own closed set behind the camera, reached through a dip to black), and up on the express car roof looking down the
   train at the tender and the cab. Locomotive and boxcar from Sketchfab (CC BY), rocks, crates and textures from Poly Haven (CC0). */
const TX = 150, TZ = 0, MX = -1, TRAIN = { rail: 0.43, tz: -9, loco: -6.25, car1: 7.2, car2: 17.2, carH: 4.0, iz: 60, ix0: -4.7, ix1: 4.7, iw: 2.8, ih: 2.7 };
/* MX = -1 mirrors the set east-west (all its numbers are written engine-west): the scanned engine's clean LIBERTY 14 side then faces us */
const tw = a => a.length === 3 ? [MX * a[0] + TX, a[1], a[2] + TZ] : [MX * a[0] + TX, a[1] + TZ];
const trainFx = { smokeT: 0, stack: null, lamp: null };
function buildTrain() {
  const M = (n, color, rough = 0.85, s = [1, 1]) => { const m = new THREE.MeshStandardMaterial({ map: tex(n + '_col', true, s), normalMap: tex(n + '_nrm', false, s), roughnessMap: tex(n + '_rgh', false, s), color, roughness: rough }); m.userData.tiled = true; return m; };
  const box = (w, h, d, m, x, y, z, s = 1.6, solid = true) => { const b = new THREE.Mesh(uvBox(w, h, d, s), m); b.position.set(TX + MX * x, y, TZ + z); b.castShadow = true; b.receiveShadow = true; scene.add(b); if (solid) solids.push(b); return b; };
  /* sky of its own, drawn first and writing depth: it is the far wall of this set */
  if (LIT.sky) { const s = new THREE.Mesh(LIT.sky.geometry, LIT.sky.material.clone()); s.material.depthWrite = true; s.renderOrder = -1; s.position.set(TX, 0, TZ - 8); scene.add(s); }
  /* desert floor, the same packed dirt as Main Street under the moon */
  const dirt = new THREE.MeshStandardMaterial({ map: tex('street_col', true, [30, 28]), normalMap: tex('street_nrm', false, [30, 28]), roughnessMap: tex('street_rgh', false, [30, 28]), color: 0x8a7a68 }); moonlit(dirt, 0.45);
  const g = new THREE.Mesh(new THREE.PlaneGeometry(120, 110), dirt); g.rotation.x = -Math.PI / 2; g.position.set(TX, -0.02, TZ - 12); g.receiveShadow = true; scene.add(g); solids.push(g);
  /* the line: a gravel bed, ties every 0.6 m and two rails */
  const { rail, tz } = TRAIN;
  const ballM = moonlit(M('ballast', 0x9a8f80, 0.95), 0.35); const bed = box(96, 0.24, 3.8, ballM, 0, 0.1, tz, 2.0); bed.castShadow = false;
  const tieM = moonlit(M('planks', 0x6a5440, 0.9), 0.3), tieG = uvBox(2.6, 0.14, 0.24, 1.2), n = 160, ties = new THREE.InstancedMesh(tieG, tieM, n), mm = new THREE.Matrix4();
  for (let i = 0; i < n; i++) { mm.makeRotationY((Math.sin(i * 12.9) * 0.5) * 0.03); mm.setPosition(TX - 48 + i * 0.6, 0.29, TZ + tz + Math.sin(i * 7.7) * 0.03); ties.setMatrixAt(i, mm); }
  ties.receiveShadow = true; scene.add(ties);
  const steelM = new THREE.MeshStandardMaterial({ color: 0x5a5650, roughness: 0.35, metalness: 0.8 });
  for (const s of [-0.72, 0.72]) { const r = box(96, 0.07, 0.07, steelM, 0, rail - 0.035, tz + s, 1, false); r.castShadow = false; const w = box(96, 0.05, 0.14, steelM, 0, 0.385, tz + s, 1, false); w.castShadow = false; }
  /* the interior of the express car: plank walls, a plank floor, ribs and a lamp; end doorways open on dark vestibules */
  const { iz, ix0, ix1, iw, ih } = TRAIN, wallM = M('car_wall', 0x9c8a78, 0.85), floorM = M('car_floor', 0x8d7a66, 0.8), ribM = new THREE.MeshStandardMaterial({ color: 0x2b1d12, roughness: 0.7 });
  const zA = iz - iw / 2, zB = iz + iw / 2, L = ix1 - ix0, T = 0.15;
  box(L + 0.4, T, iw + 0.4, floorM, 0, -T / 2, iz, 1.4);
  const roof = box(L + 0.4, T, iw + 0.4, wallM, 0, ih + T / 2, iz, 1.4); roof.castShadow = false;
  box(L, ih, T, wallM, 0, ih / 2, zA - T / 2, 1.4);   /* the far side wall (right, looking forward) */
  /* the door side: a closed sliding door in the middle, wall either side */
  box(L, ih, T, wallM, 0, ih / 2, zB + T / 2, 1.4);
  for (const x of [ix0, ix1]) {   /* end walls with a doorway 0.9 wide, 2.05 high, in the middle */
    const s = x < 0 ? -1 : 1, X = x + s * T / 2;
    box(T, ih, (iw - 0.9) / 2, wallM, X, ih / 2, zA + (iw - 0.9) / 4, 1.4); box(T, ih, (iw - 0.9) / 2, wallM, X, ih / 2, zB - (iw - 0.9) / 4, 1.4);
    box(T, ih - 2.05, 0.9, wallM, X, 2.05 + (ih - 2.05) / 2, iz, 1.4);
    /* the dark platform beyond the doorway: a box a man walks in from */
    const v = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.4, 2.6), new THREE.MeshBasicMaterial({ color: 0x07060a, side: THREE.BackSide })); v.position.set(TX + MX * (X + s * 0.85), 1.2, TZ + iz); scene.add(v);
  }
  for (let x = ix0 + 0.9; x < ix1; x += 1.2) { box(0.12, 0.12, iw, ribM, x, ih - 0.06, iz, 1, false); for (const z of [zA + 0.04, zB - 0.04]) box(0.12, ih - 0.12, 0.08, ribM, x, (ih - 0.12) / 2, z, 1, false); }
  for (const x of [0.4, -3.4]) { const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.2), ribM); rod.position.set(TX + MX * x, ih - 0.1, TZ + iz); scene.add(rod); }   /* the lamps hang from hooks */
}
async function dressTrain() {
  const P = (n, o) => [n, { ...o, x: TX + MX * o.x, z: TZ + o.z, ry: MX * (o.ry || 0) }];
  const { rail, tz, loco, car1, car2, carH, iz, ix0 } = TRAIN, zA = iz - TRAIN.iw / 2, zB = iz + TRAIN.iw / 2;
  const LAY = [
    /* the train, west to east: engine and tender, the express car, a freight car */
    P('locomotive', { h: 4.4, x: loco, z: tz, y: rail, out: 0.2, raw: true }),   /* a scanned engine and tender, its colours as photographed */
    P('boxcar', { h: carH, x: car1, z: tz, y: rail, ry: Math.PI / 2, out: 0.25, raw: true, tint: 0xa8b0a0 }),   /* faded a touch to sit with the weathered engine */
    P('boxcar', { h: carH, x: car2, z: tz, y: rail, ry: -Math.PI / 2, out: 0.25, raw: true, tint: 0x9a6a52 }),
    P('water_tower', { h: 7.5, x: -19.5, z: -14.2, out: 0.35 }),
    /* cover on our side of the line */
    P('boulder', { h: 1.45, x: 0.2, z: -3.4, ry: 0.6, out: 0.4, raw: true, tint: 0x9a8e84 }), P('boulders', { size: 1.9, x: -2.8, z: -2.2, ry: 2.2, out: 0.4, raw: true, tint: 0x9a8e84 }),
    P('crates', { h: 1.35, x: 7.8, z: -4.3, ry: -0.25, out: 0.3 }), P('wood_crate', { size: 1.0, x: 9.0, z: -3.4, ry: 0.4, out: 0.3 }),
    P('log_pile', { h: 0.95, x: 4.5, z: -4.6, ry: 0.12, out: 0.3 }), P('logs', { h: 0.7, x: -9.0, z: -3.0, ry: 1.25, out: 0.3 }), P('log_pile', { h: 1.5, x: 8.0, z: -15.0, ry: -0.2, out: 0.35 }),   /* cordwood for the engine, stacked at the water stop */
    P('barrels', { h: 1.0, x: 4.8, z: -6.8, ry: 0.4, out: 0.3 }),
    /* the desert beyond */
    P('boulder', { h: 3.2, x: -9, z: -24, ry: 1.1, out: 0.5 }), P('boulder', { h: 2.4, x: 14, z: -22, ry: 2.0, out: 0.5 }), P('boulders', { size: 3, x: 22, z: -18, ry: 0.4, out: 0.5 }),
    P('boulder', { h: 2.0, x: -24, z: -4, ry: 0.3, out: 0.5 }), P('boulder', { h: 2.6, x: 26, z: -4, ry: 2.6, out: 0.5 }),
    P('cactus', { h: 3.2, x: -14, z: -20, out: 0.5 }), P('cactus', { h: 2.4, x: 4, z: -19, ry: 1.3, out: 0.5 }), P('cactus', { h: 2.8, x: 19, z: 0.5, ry: 2.2, out: 0.5 }), P('cactus', { h: 2.2, x: -13, z: 1.0, ry: 0.7, out: 0.5 }),
    P('shrub', { size: 1.8, x: -6, z: -3.5, out: 0.5 }), P('shrub', { size: 1.8, x: 12.5, z: -4.4, ry: 1.0, out: 0.5 }), P('shrub', { size: 2.0, x: 0, z: -14, ry: 2.0, out: 0.5 }),
    P('telegraph_pole', { h: 6.5, x: -28, z: -13.5, out: 0.4 }), P('telegraph_pole', { h: 6.5, x: -6, z: -13.5, out: 0.4 }), P('telegraph_pole', { h: 6.5, x: 16, z: -13.5, out: 0.4 }), P('telegraph_pole', { h: 6.5, x: 38, z: -13.5, out: 0.4 }),
    /* inside the express car: coin crates and mail sacks to hide behind, the express safe at the far end */
    P('crates', { h: 1.35, x: -1.0, z: zA + 0.55, ry: 0.05 }), P('wood_crate', { size: 0.9, x: -0.2, z: zA + 0.45, ry: -0.1 }),
    P('gold_crate', { h: 0.3, x: -0.15, z: zA + 0.45, y: 0.4, ry: 0.1 }),
    P('crates', { h: 1.2, x: -1.4, z: zB - 0.55, ry: -0.05, len: 1.4 }),
    P('vault_door', { h: 1.15, x: ix0 + 0.55, z: zA + 0.5, ry: Math.PI / 2 }), P('strongbox', { h: 0.5, x: ix0 + 0.5, z: zB - 0.45, ry: 1.4 }),
    P('barrel', { h: 0.95, x: 2.8, z: zA + 0.4, tint: 0x9a7a5a }), P('wood_crate', { size: 0.85, x: 3.4, z: zB - 0.35, ry: 1.57 }),
    P('lever_rifle', { size: 1.0, x: -1.4, z: zB - 0.55, y: 1.22, ry: 0.3, brk: 'rifle' }),
    P('bottles', { h: 0.22, x: 2.8, z: zA + 0.4, y: 0.95, ry: 0.4, brk: 'life', tint: 0x6fd08a }),
    P('lantern', { h: 0.4, x: 0.4, z: iz, y: TRAIN.ih - 0.55, lamp: 0xffb060, floorY: 0, brk: 'lamp' }), P('lantern', { h: 0.4, x: -3.4, z: iz, y: TRAIN.ih - 0.55, lamp: 0xffb060, floorY: 0, brk: 'lamp' }),
  ];
  for (const [n, o] of LAY) { const p = await place(n, o);
    if (o.tint) p.traverse(m => { if (m.isMesh) { m.material = m.material.clone(); m.material.color = new THREE.Color(o.tint); } });
    if (o.out) p.traverse(m => { if (m.isMesh) m.material = moonlit(m.material.clone(), o.out); });
    if (o.raw) p.traverse(m => { if (m.isMesh) m.material.userData.tiled = true; });   /* a painted colour atlas: the arcade saturation boost turned the engine pink and lime */
    if (o.lamp) lamp(p, o.lamp, o.floorY || 0);
    if (o.brk) { const b = { g: p, kind: o.brk, alive: true, box: new THREE.Box3().setFromObject(p) };
      if (o.brk === 'rifle' || o.brk === 'life') { b.box.expandByScalar(0.08); const sp = new THREE.Sprite(glowMat(o.brk === 'life' ? 0x8fffb0 : 0xffd27a)); sp.position.copy(b.box.getCenter(new THREE.Vector3())); sp.scale.setScalar(0.5); scene.add(sp); b.spark = sp; }
      breakables.push(b); }
    else if (n !== 'lantern' && n !== 'shrub') solidify(p);
    if (n === 'locomotive') { const b = new THREE.Box3().setFromObject(p);
      /* the headlamp: a hot glow and a pool of light on the line ahead; the stack puffs while the engine stands */
      const s = new THREE.Sprite(glowMat(0xffd9a0)); s.position.set(b.max.x - 0.8, rail + 3.15, TZ + tz); s.scale.setScalar(1.4); scene.add(s); trainFx.lamp = s;
      lightPool(new THREE.Vector3(b.max.x + 3.5, 0.25, TZ + tz), UP, 3.2, 0xffd9a0, 0.28);
      trainFx.stack = new THREE.Vector3(b.max.x - 2.5, b.max.y + 0.1, TZ + tz); }
  }
}
/* ground stops are in the set's own coordinates: x along the line (engine west), z toward us */
function trainArea(A) { const o = { ...A, pos: tw(A.pos), look: tw(A.look), drift: tw(A.drift), rail: A.rail.map(tw), lookRail: A.lookRail.map(tw),
  wave: A.wave.map(w => ({ ...w, from: tw(w.from), to: w.to && tw(w.to), leap: w.leap && tw(w.leap), path: w.path && w.path.map(tw) })) };
  for (const k of ['key', 'fillAt']) if (A[k]) o[k] = tw(A[k]); if (A.rim) o.rim = A.rim.map(tw); if (A.cut) o.cut = { ...A.cut, door: A.cut.door, doorLook: A.cut.doorLook }; return o; }
const TI = TRAIN.iz, TR = 4.09;   /* the express car's roof walk (measured) */   /* the express car's roof walk */
const TRAIN_AREAS = [
  trainArea({ name: 'The Water Stop', stage: 'The 4:10 Express', stageNo: 3, cut: { door: [BX + 0.1, 1.64, -17.2], doorLook: [BX, 1.5, -20] },
    pos: [4.0, 1.64, 2.0], look: [3.6, 2.1, -9.0], drift: [4.2, 1.64, 1.8], driftT: 9,
    rail: [[3.0, 1.64, 14], [3.6, 1.64, 7], [4.0, 1.64, 2.0]], lookRail: [[2.5, 2.2, -9], [3.0, 2.1, -9], [3.6, 2.1, -9.0]], railTime: 2.6,
    key: [4.0, 8.0, -1.0], fillAt: [4.0, 3.0, 0.5], fillI: 4, keyI: 45, keyD: 30, keyC: 0xc4ceec, rim: [[6, 5.5, -17], [5, 1, -5]],
    wave: [
      { file: 'deputy', at: 0.6, enter: 'step', roof: true, y: 2.4, from: [10.2, -11.5], path: [[10.2, -10.3, TR], [8.4, -8.3, TR]] },   /* climbs the far side of the express car onto its roof */
      { file: 'outlaw', at: 1.5, enter: 'step', from: [5.4, -11.9], path: [[1.95, -11.7], [1.95, -7.0]], to: [1.4, -5.0], quick: true },   /* along the far side of the express car and out through the gap */   /* out of the gap behind the tender */
      { file: 'pinkerton', at: 2.6, enter: 'rise', from: [-0.95, -5.1] },   /* behind the boulder */
      { file: 'sheriff', at: 3.4, enter: 'step', from: [-18, -6.0], path: [[-8, -5.9]], to: [-0.2, -6.8] },   /* round the front of the engine */
      { file: 'young_outlaw', at: 4.6, enter: 'rise', from: [8.4, -5.35], throwAfter: true },   /* behind the crates */
      { file: 'old_gunslinger', at: 5.6, enter: 'step', roof: true, y: TR, from: [17.5, -9.0], path: [[13.2, -8.6, TR]], leap: [8.6, -6.6] },   /* across the freight car roof and down */
      { file: 'pinkerton_heavy', at: 6.6, enter: 'step', from: [13.6, -11.9], path: [[12.2, -11.9], [12.2, -6.2]], to: [5.8, -6.0] },   /* through the gap between the cars, right up close */
      { file: 'deputy', at: 7.8, enter: 'rise', from: [-0.95, -5.1] },
    ] }),
  trainArea({ name: 'The Express Car', cut: { door: [TX - 7.2, 1.64, -6.2], doorLook: [TX - 7.2, 1.7, -9] },
    pos: [3.6, 1.64, TI + 0.2], look: [-4.7, 1.25, TI], drift: [3.7, 1.64, TI + 0.25], driftT: 9,
    rail: [[3.9, 1.64, TI + 1.0], [3.8, 1.64, TI + 0.6], [3.6, 1.64, TI + 0.2]], lookRail: [[0, 1.4, TI + 1.4], [-2, 1.3, TI + 0.6], [-4.7, 1.25, TI]], railTime: 1.6,
    key: [0.4, 2.45, TI], fillAt: [2.8, 2.2, TI], fillI: 3, keyI: 26, keyD: 12, rim: [[-4.3, 2.4, TI - 0.6], [0, 0.6, TI]],
    wave: [
      { file: 'deputy', at: 0.5, enter: 'rise', from: [-2.0, TI - 0.85], quick: true },   /* behind the coin crates, right */
      { file: 'outlaw', at: 1.4, enter: 'step', from: [-5.7, TI + 1.05], path: [[-5.3, TI + 0.2], [-4.4, TI]], to: [-3.1, TI + 0.2] },   /* in through the front doorway */
      { file: 'pinkerton', at: 2.6, enter: 'rise', from: [-2.4, TI + 0.85] },   /* behind the mail crates, left */
      { file: 'pinkerton_heavy', at: 3.8, enter: 'step', from: [-5.7, TI + 1.05], path: [[-5.3, TI + 0.2], [-4.4, TI]], to: [-1.9, TI - 0.1] },
      { file: 'young_outlaw', at: 5.0, enter: 'step', from: [-5.7, TI + 1.05], path: [[-5.3, TI + 0.2], [-4.4, TI]], to: [-3.2, TI + 0.2], throwAfter: true },
      { file: 'sheriff', at: 6.0, enter: 'step', from: [-5.7, TI + 1.05], path: [[-5.3, TI + 0.2], [-4.4, TI]], to: [-2.6, TI + 0.5] },
    ] }),
  trainArea({ name: 'The Engine', cut: { door: [TX + 3.8, 1.64, TZ + TI], doorLook: [TX + 6, 1.6, TZ + TI] },
    pos: [5.6, TR + 1.5, -9.0], look: [-6.5, 2.7, -8.6], drift: [5.7, TR + 1.5, -9.0], driftT: 9,
    rail: [[8.6, TR - 0.6, -7.8], [7.2, TR + 1.2, -8.6], [5.6, TR + 1.5, -9.0]], lookRail: [[-2, 3.2, -6], [-5, 2.9, -7.6], [-6.5, 2.7, -8.6]], railTime: 1.8,
    key: [-3, 8.5, -5], fillAt: [3.5, TR + 2.5, -8], fillI: 3, keyI: 70, keyD: 30, rim: [[-8, 6, -17], [-5, 1.5, -7]],
    wave: [
      { file: 'outlaw', at: 0.6, enter: 'step', roof: true, y: 0, from: [3.0, -11.6], path: [[0.8, -11.4, 0], [-0.2, -10.4, 1.46], [-0.6, -9.3, 1.46]] },   /* climbs into the tender from the far side */
      { file: 'deputy', at: 1.6, enter: 'step', from: [-6, 6], path: [[-7, -1.5]], to: [-5.6, -5.0] },   /* on the ground, our side */
      { file: 'pinkerton', at: 2.6, enter: 'step', from: [-6, -26], path: [[-7, -17]], to: [-4.6, -14.4] },   /* in from the dark on the far side */
      { file: 'sheriff', at: 3.6, enter: 'step', from: [-12, -28], path: [[-13, -17]], to: [-9.5, -14.2] },
      { file: 'old_gunslinger', at: 4.8, enter: 'step', from: [-5, 4], path: [[-4.8, -1], [-4.6, -4.4]], to: [-3.4, -5.6], throwAfter: true },   /* our side, beside the tender */
      { file: 'pinkerton_heavy', at: 6.0, enter: 'step', from: [-14, -34], path: [[-15, -18]], to: [-11, -14.6] },
      { file: 'young_outlaw', at: 7.0, enter: 'step', roof: true, y: 0, from: [3.2, -6.4], path: [[0.8, -6.6, 0], [-0.2, -7.6, 1.46], [-1.0, -8.6, 1.46]] },   /* climbs into the tender from our side */
    ] }),
];
function updateTrain(dt) {
  const a = AREAS[game.area]; if (!a || !a.train || !trainFx.stack) return;
  if ((trainFx.smokeT -= dt) <= 0) { trainFx.smokeT = rnd(0.45, 0.8); smokePuff(trainFx.stack.clone().add(new THREE.Vector3(rnd(-0.2, 0.2), 0, rnd(-0.2, 0.2))), rnd(1.0, 1.5)); }
  if (trainFx.lamp) trainFx.lamp.material.opacity = 0.85 + Math.sin(game.t * 17) * 0.05;
}
for (const A of TRAIN_AREAS) A.train = true;

// ---------- people: lawmen and townsfolk ----------
const men = [];   // the pool; a man is reused from area to area
const CAST = { deputy: 'Deputy', pinkerton: 'Pinkerton', sheriff: 'Sheriff', sharpshooter: 'Townswoman', outlaw: 'Outlaw', young_outlaw: 'Young Outlaw', old_gunslinger: 'Old Gunslinger', pinkerton_heavy: 'Heavy' };
/* two men have no pistol set of their own: they borrow one from a man on the same 26-bone rig, hips scaled to their own height so they neither sink nor float */
/* 0.14: every man now has his own Mixamo rig and clips; nobody borrows another's set */
const ANIM_FROM = {};
async function makeMan(file) {
  const gltf = await loadGLB(file); const g = skClone(gltf.scene); prep(g, true);
  const bones = {}; g.traverse(o => { if (o.isBone) bones[o.name] = o; });
  const clips = [...(await Promise.all((file === 'sharpshooter' ? ['react'] : bones.RightHandIndex1 ? ['pistol', 'mpistol', 'hit', 'react', 'death', 'throw'] : ['pistol', 'mpistol', 'hit', 'react', 'death']).map(k => k === 'pistol' && ANIM_FROM[file] ? animJSON(ANIM_FROM[file], k).then(cs => cs.map(c => { const n = c.clone(), hy = bones.Hips.position.y; for (const t of n.tracks) if (t.name === 'Hips.position') { const sc = hy / t.values[1]; for (let i = 1; i < t.values.length; i += 3) t.values[i] *= sc; } return n; })) : animJSON(file, k)))).flat(), ...gltf.animations.filter(c => /^(Run|Crouch Pull and Throw|Walk)$/.test(c.name)).map(c => c.clone())];
  /* one-shot clips (deaths, reacts, throws) were sampled with the last key wrapped round to frame 0, so a dead man stood back up
     when his clip ended (Jacob, Review 2): hold the second-last key instead */
  for (const c of clips) if (/Death|React|Throw|Hit|To Crouch/.test(c.name)) for (const t of c.tracks) { const n = t.times.length, w = t.values.length / n; if (n > 2) for (let k = 0; k < w; k++) t.values[(n - 1) * w + k] = t.values[(n - 2) * w + k]; }
  /* 0.16.3 (Review 5: runners still broken): clips play in place. Keep only the hips channel that points UP in the world and
     pin the two flat ones. The old pin assumed local Y was up, but on the gunmen's rigs local Y points FORWARD, so their run
     clip kept 2.1-2.45 m of travel per half-second loop: the body surged ahead of the man and snapped back twice a second
     (the flashing, too-fast runner), and every walk and run lost its up-and-down bob. */
  { g.updateMatrixWorld(true); const hq = bones.Hips.parent.getWorldQuaternion(new THREE.Quaternion()); let up = 1, best = -1;
    for (let i = 0; i < 3; i++) { const d = new THREE.Vector3(+(i === 0), +(i === 1), +(i === 2)).applyQuaternion(hq); if (Math.abs(d.y) > best) { best = Math.abs(d.y); up = i; } }
    for (const c of clips) if (/Walk|Run|Idle|Aim|Kneeling/.test(c.name)) for (const t of c.tracks) if (t.name === 'Hips.position') { const v = t.values; for (let k = 0; k < v.length; k += 3) for (let i = 0; i < 3; i++) if (i !== up) v[k + i] = v[i]; } }
  const mixer = new THREE.AnimationMixer(g); const act = {};
  for (const c of clips) act[c.name] = mixer.clipAction(c);
  /* Review 3 (Jacob: still running fast in place): how fast each walk or run clip's planted foot slides back, in m/s,
     so the walk state can play the clip at the speed the man really covers ground (no skating) */
  const foot = {};
  if (bones.LeftFoot) { const tm = new THREE.AnimationMixer(g), V = new THREE.Vector3(), H = new THREE.Vector3();
    for (const c of clips) if (/Walk|Run/.test(c.name)) { const a = tm.clipAction(c); a.play(); const N = 40, s = [];
      for (let i = 0; i <= N; i++) { tm.setTime(c.duration * i / N); g.updateMatrixWorld(true); bones.LeftFoot.getWorldPosition(V); bones.Hips.getWorldPosition(H); s.push([V.z - H.z, V.y]); }
      a.stop(); const ys = s.map(q => q[1]).sort((x, y) => x - y), thr = ys[Math.floor(N * 0.4)], v = [];
      for (let i = 1; i <= N; i++) if (s[i][1] <= thr && s[i - 1][1] <= thr) v.push(Math.abs(s[i - 1][0] - s[i][0]) / (c.duration / N));
      v.sort((x, y) => x - y); if (v.length && v[v.length >> 1] > 0.3) foot[c.name] = v[v.length >> 1]; }
    tm.uncacheRoot(g); }
  /* 0.14: Mixamo auto-rigged men have finger bones. Their dynamite throw is Mixamo's overhand throw, and their gun hand
     closes into the grip from Mixamo's Pistol Idle (first frame), set every frame over whatever clip plays */
  if (!act['Crouch Pull and Throw'] && act['R Goalkeeper Overhand Throw']) act['Crouch Pull and Throw'] = act['R Goalkeeper Overhand Throw'];
  let grip = null; const pid = clips.find(c => c.name === 'R Pistol Idle');
  if (pid && bones.RightHandIndex2) {
    /* the clip only carries thumb and index: take each hand's finger-bend axis from its Index2 and curl every finger
       (gun hand: three fingers wrapped round the grip, index on the trigger; support hand: a looser cup) */
    grip = []; const D2R = Math.PI / 180;
    const CURL = { Right: { Index: [20, 40, 25], Middle: [75, 90, 55], Ring: [80, 90, 55], Pinky: [85, 85, 50] },
                   Left: { Index: [45, 55, 35], Middle: [55, 65, 40], Ring: [60, 65, 40], Pinky: [65, 65, 40] } };
    for (const side of ['Right', 'Left']) {
      const tr = pid.tracks.find(t => t.name === side + 'HandIndex2.quaternion'); if (!tr) continue;
      const q = new THREE.Quaternion().fromArray(tr.values, 0); if (q.w < 0) q.set(-q.x, -q.y, -q.z, -q.w);
      const ax = new THREE.Vector3(q.x, q.y, q.z).normalize();
      /* a mitten hand (Mixamo found only thumb and index, the other fingers skinned to the index) wraps the whole hand round the grip */
      if (!bones[side + 'HandMiddle1']) CURL[side].Index = CURL[side].Middle;
      for (const f in CURL[side]) CURL[side][f].forEach((deg, i) => { const bn = side + 'Hand' + f + (i + 1); if (bones[bn]) grip.push([bones[bn], new THREE.Quaternion().setFromAxisAngle(ax, deg * D2R)]); });
      for (const t of pid.tracks) { const bn = t.name.split('.')[0]; if (bn.startsWith(side + 'HandThumb') && bones[bn]) grip.push([bones[bn], new THREE.Quaternion().fromArray(t.values, 0)]); }
    }
  }
  const gun = (await loadGLB('revolver')).scene.clone(true); prep(gun);
  const gb = new THREE.Box3().setFromObject(gun), gs = gb.getSize(new THREE.Vector3()); const LEN = 0.34, GRIP = 0.12;
  gun.scale.multiplyScalar(LEN / Math.max(gs.x, gs.y, gs.z)); gun.updateMatrixWorld(true);
  const bb = new THREE.Box3().setFromObject(gun), c = bb.getCenter(new THREE.Vector3());
  gun.position.sub(new THREE.Vector3(bb.max.x - GRIP * LEN, c.y, c.z));
  const pivot = new THREE.Group(); pivot.add(gun);
  const muzzle = new THREE.Object3D(); muzzle.position.set(-(1 - GRIP) * LEN, 0.03, 0); pivot.add(muzzle);
  const hand = bones.RightHand; g.updateMatrixWorld(true); const ws = new THREE.Vector3(); hand.getWorldScale(ws);
  const holder = new THREE.Group(); holder.scale.set(1 / ws.x, 1 / ws.y, 1 / ws.z); holder.add(pivot); hand.add(holder);
  // his hidden key light lives in the scene, not inside him: hiding a light changes the light count and recompiles every material
  const key = new THREE.Mesh(blobGeo, blobMat); key.renderOrder = 1; key.visible = false; scene.add(key);
  g.visible = false; scene.add(g);
  const m = { key, g, bones, grip, foot, mixer, act, gun: pivot, holder, muzzle, cur: null, name: CAST[file] || 'Lawman', file, state: 'off', alive: false, area: -1 };
  men.push(m); return m;
}
function play(e, name, { fade = 0.25, once = false, speed = 1 } = {}) {
  const a = e.act[name]; if (!a) return null; if (e.cur === a && !once) return a;
  a.reset(); a.enabled = true; a.setEffectiveTimeScale(speed); a.setEffectiveWeight(1);
  a.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, Infinity); a.clampWhenFinished = once;
  if (e.cur && e.cur !== a) e.cur.crossFadeTo(a, fade, false); a.play(); e.cur = a; return a;
}

// ---------- the stage: a rail through the saloon with three stops (Virtua Cop's structure) ----------
// Each area: where the camera stops and looks, the rail that brings it there, and who comes on (times from the start of the rail).
// enter: doors (walk in through the batwings), step (run in from a side door), rise (stand up from behind cover),
//        window (shoots out a pane and fires through it), throw (rises and lobs dynamite, then draws), run (a townsperson: never shoot)
const AREAS = [
  { name: 'Behind The Bar', pos: [0, 1.58, 0.6], look: [0, 1.22, -12], wave: [
    { file: 'deputy', at: 0.6, enter: 'doors', from: [-2.4, -15.6], path: [[-0.2, -15.6], [0, -14.4]], to: [0.5, -7.6] },   /* 0.16.0: along the porch outside and in through the batwings, never popping up in the doorway */
    { file: 'pinkerton', at: 2.0, enter: 'rise', from: [-2.7, -11.3] },   /* 0.16.0: behind the new crate stack (Review 4 audit: his hat showed over the old spot) */
    { file: 'sheriff', at: 3.4, enter: 'rise', from: [-4.75, -8.95] },
      { file: 'young_outlaw', at: 4.8, enter: 'doors', from: [2.4, -15.6], path: [[0.2, -15.6], [0, -14.4]], to: [-1.2, -9.0] },
      { file: 'old_gunslinger', at: 5.6, enter: 'step', from: [7.8, -9.3], to: [5.2, -11.6] },   /* 0.16.0: out of the side door (his hat showed over the old cover) */
      { file: 'pinkerton_heavy', at: 6.6, enter: 'doors', from: [-2.4, -15.6], path: [[-0.2, -15.6], [0, -14.4]], to: [0.8, -10.2] },
      { file: 'outlaw', at: 7.4, enter: 'step', from: [7.8, -9.3], to: [4.4, -8.6] },
  ] },
  { name: 'The Floor', pos: [4.6, 1.64, -3.0], look: [-3.0, 1.25, -11], drift: [3.7, 1.64, -4.3], driftT: 9,
    rail: [[0, 1.58, 0.6], [2.6, 1.62, 0.95], [4.75, 1.64, 0.05], [4.95, 1.64, -1.9], [4.6, 1.64, -3.0]], lookRail: [[0, 1.22, -12], [3, 1.4, -8], [1, 1.35, -12], [-3.0, 1.25, -11]], railTime: 1.5,
    wave: [
      { file: 'pinkerton', at: 1.6, enter: 'step', from: [7.8, -9.3], to: [2.4, -8.2], quick: true },   /* an ambush once the camera has stopped (Review 3: he ran behind the post as the camera swung) */
      { file: 'deputy', at: 3.4, enter: 'window', from: [-4.5, -15.0] },
      /* 0.16.3: townsfolk runner cut (Jacob, Review 5, third report). Her model's own Run clip swings both arms straight out and reads as a lurch close up. Bring townsfolk back with a Mixamo run (BACKLOG). */
      { file: 'sheriff', at: 4.6, enter: 'rise', from: [-3.05, -11.1] },   /* behind the new crate stack (he used to crouch in plain view) */
      { file: 'deputy', at: 6.0, enter: 'doors', from: [2.4, -15.6], path: [[0.2, -15.6], [0, -14.4]], to: [-0.6, -11.8] },
      { file: 'young_outlaw', at: 5.2, enter: 'step', from: [7.8, -9.3], to: [3.6, -10.4] },
      { file: 'pinkerton_heavy', at: 7.2, enter: 'doors', from: [-2.4, -15.6], path: [[-0.2, -15.6], [0, -14.4]], to: [1.0, -11.5] },
      { file: 'outlaw', at: 8.0, enter: 'rise', from: [-4.55, -13.1] },   /* behind the new barrels by the front wall */
    ] },
  /* The Balcony stop is gone (Jacob, Review 2): men upstairs seemed to come from nowhere. The balcony stays as scenery. */
  /* Main Street: out through the batwings, down the street to the bank (stage lengthened 20 Dec 2026) */
  { name: 'Out The Batwings', pos: [0, 1.64, -19.0], look: [0, 1.45, -30], drift: [0.5, 1.64, -20.4], driftT: 10,
    rail: [[3.4, 1.64, -7.4], [1.2, 1.64, -10.5], [0, 1.64, -13.0], [0, 1.64, -14.8], [0, 1.64, -16.8], [0, 1.64, -19.0]], lookRail: [[0, 2.6, -13.2], [0, 1.6, -16], [0, 1.5, -25], [0, 1.45, -30]], railTime: 2.5,
    wave: [
      { file: 'outlaw', at: 0.6, enter: 'rise', from: [3.0, -22.9] },
      /* 0.16.3: townsfolk runner cut (Jacob, Review 5, third report). Her model's own Run clip swings both arms straight out and reads as a lurch close up. Bring townsfolk back with a Mixamo run (BACKLOG). */
      { file: 'deputy', at: 1.8, enter: 'doors', from: [-9.5, -29.25], to: [-1.6, -27.6] },   /* stops in the open, not behind the wagon */
      { file: 'pinkerton', at: 3.2, enter: 'rise', from: [-3.9, -28.6] },   /* off the deputy's path */
      { file: 'outlaw', at: 5.2, enter: 'throw', from: [-2.9, -25.95] },   /* 0.16.0: crouched out of sight behind the new crate stack, he rises to throw */
      { file: 'sheriff', at: 6.4, enter: 'doors', from: [9.05, -29.6], to: [7.4, -26.8] },
      { file: 'young_outlaw', at: 4.0, enter: 'rise', from: [7.3, -26.5] },   /* beside the crate stack, not inside it */
      { file: 'old_gunslinger', at: 7.4, enter: 'doors', from: [0.6, -30.2], to: [0.2, -27.8] },
      { file: 'pinkerton', at: 8.4, enter: 'doors', from: [-9.5, -29.25], to: [-5.0, -26.8] },
    ] },
  { name: 'Main Street', pos: [-0.8, 1.64, -22.8], look: [3, 1.6, -29], drift: [-0.2, 1.64, -23.7], driftT: 8,
    rail: [[0, 1.64, -19.0], [-1.0, 1.64, -21.0], [-0.8, 1.64, -22.8]], lookRail: [[0, 1.45, -30], [2, 1.5, -29.5], [3, 1.6, -29]], railTime: 1.4,
    wave: [
      { file: 'deputy', at: 0.7, enter: 'rise', from: [7.3, -26.5] },   /* beside the crate stack (Review 3: his gun went into the crates) */
      { file: 'outlaw', at: 1.6, enter: 'doors', from: [0.6, -30.2], to: [1.0, -27.6] },
      { file: 'old_gunslinger', at: 2.4, enter: 'step', roof: true, y: 3.97, from: [9.0, -32.4], path: [[9.0, -31.0, 4.79], [8.8, -28.3, 3.35]], leap: [9.8, -24.8] },   /* 0.16.0: over the jail's roof ridge, down the slope and a leap to the street */
      { file: 'pinkerton', at: 3.0, enter: 'step', from: [14, -27.2], to: [9.9, -27.6], quick: true },   /* Review 3: he used to run behind the crates and through the man there */
      { file: 'deputy', at: 4.4, enter: 'throw', from: [5.5, -27.7] },   /* behind the new crate stack by the bank steps */
      { file: 'outlaw', at: 5.6, enter: 'doors', from: [0.6, -30.2], to: [-0.2, -27.4] },
      { file: 'pinkerton_heavy', at: 6.8, enter: 'doors', from: [9.05, -29.6], to: [6.9, -27.7] },
      { file: 'outlaw', at: 8.0, enter: 'rise', from: [7.3, -26.5] },
    ] },
  { name: 'The Bank', pos: [0.4, 1.64, -24.2], look: [0.6, 2.0, -31], drift: [0.5, 1.64, -25.1], driftT: 11,
    rail: [[-0.8, 1.64, -22.8], [0.4, 1.64, -24.2]], lookRail: [[3, 1.6, -29], [1.5, 1.8, -30], [0.6, 2.0, -31]], railTime: 1.3,
    wave: [
      { file: 'outlaw', at: 0.6, enter: 'doors', from: [0.6, -30.2], to: [0.6, -28.6] },
      { file: 'pinkerton', at: 1.4, enter: 'rise', from: [-3.4, -28.1] },
      { file: 'deputy', at: 2.4, enter: 'step', from: [5.8, -31.0], to: [4.2, -28.6] },   /* out of the alley between the bank and the jail */
      { file: 'sheriff', at: 4.2, enter: 'doors', from: [0.6, -30.2], to: [1.0, -28.2], throwAfter: true },   /* 0.16.0: out of the bank door with a lit stick */
      { file: 'pinkerton', at: 6.2, enter: 'doors', from: [0.6, -30.2], to: [-0.1, -27.7] },
      { file: 'young_outlaw', at: 3.2, enter: 'step', from: [-7.5, -27.4], to: [-2.6, -28.3] },   /* 0.16.0: runs in off the street from the left (the alley start was in plain view) */
      { file: 'pinkerton_heavy', at: 7.4, enter: 'doors', from: [0.6, -30.2], to: [1.2, -28.75] },   /* porch stops kept in the clear lane between the benches and rails (Jacob: clipping) */
    ] },
];
AREAS.push(...BANK_AREAS, ...TRAIN_AREAS);   /* 0.17.0 (next): Stage 2, the Bank Vault, follows the street */
function spawn(e, w) {
  e.w = w; e.state = 'wait'; e.t = 0; e.ring = 0; e.alive = true; e.armed = w.enter !== 'run'; e.hostile = w.enter !== 'run'; e.hits = 0; e.g.visible = false;
  e.gy = w.y || 0; e.pi = 0; e.lp = null; e.to = null; e.losAt = -9; e.vt = 0; e.juggle = 0; e.fl = null; e.vy = 0; e.lift = 0; e.hatGone = false; e.gaveUp = false; e.threw = false; e.fired = false; e.area = game.area;
  if (e.gun.parent !== e.holder) e.holder.add(e.gun);
  e.gun.position.set(0, 0.07, 0.02); e.gun.rotation.set(0, Math.PI, 0); e.gun.visible = e.armed;
  e.g.position.set(w.from[0], w.y || 0, w.from[1]); faceUs(e, 1);
  play(e, 'P Pistol Idle', { fade: 0 });
}
function faceUs(e, k) { const dx = camera.position.x - e.g.position.x, dz = camera.position.z - e.g.position.z; const want = Math.atan2(dx, dz); let d = want - e.g.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); e.g.rotation.y += d * k; }
const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion();
// point the revolver at us: rotate the hand so the barrel lines up on the camera (the clips' aim is generic)
/* Aim and grip from joint POSITIONS, never from bone rotations (Meshy hand bones point the wrong way: lesson from the Jacob character).
   1) gun arm straightened toward the player, other arm lowered, weighted in while he aims;
   2) the revolver set in world space every frame: barrel along the forearm (wrist minus elbow), top toward world up, handle in the palm. */
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _m4 = new THREE.Matrix4(), _m5 = new THREE.Matrix4();
function pointBone(b, child, tgt, w) {
  b.getWorldPosition(_a); child.getWorldPosition(_b);
  const d0 = _b.sub(_a).normalize(), d1 = _c.copy(tgt).sub(_a).normalize();
  _q.setFromUnitVectors(d0, d1).multiply(b.getWorldQuaternion(_q2));
  b.quaternion.slerp(b.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(_q), w); b.updateMatrixWorld(true);
}
function aimGun(e, w) {
  const B = e.bones; if (!B.RightArm || !B.RightForeArm || !B.RightHand) return;
  e.g.updateMatrixWorld(true);
  if (w > 0.001 && e.armed) {
    /* Virtua Cop 2 (measured): on foot they aim square to the camera, two hands together at face height, gun at the player */
    /* readable shooter's stance (Jacob: guns still not held right): hands at chest height, arms out toward the player,
       and the barrel turned ~12 deg off dead-on so the gun shows its length instead of only its grip */
    const neck = (B.Neck || B.Head).getWorldPosition(new THREE.Vector3()), cam0 = camera.position.clone().add(new THREE.Vector3(0, -0.3, 0));
    const toCam = cam0.clone().sub(neck).normalize(), side = new THREE.Vector3().crossVectors(toCam, new THREE.Vector3(0, 1, 0)).normalize();
    const tgt = cam0.clone().addScaledVector(side, cam0.distanceTo(neck) * 0.21);
    const meet = neck.clone().addScaledVector(toCam, 0.42).add(new THREE.Vector3(0, -0.24, 0));   /* where the hands meet: out in front of the chest */
    pointBone(B.RightArm, B.RightForeArm, meet, w); pointBone(B.RightForeArm, B.RightHand, tgt, w);
    if (B.LeftArm && B.LeftForeArm && B.LeftHand) {
      /* support hand cups under the grip, not pressed flat against the gun hand */
      pointBone(B.LeftArm, B.LeftForeArm, meet.clone().add(new THREE.Vector3(0, -0.05, 0)), w); pointBone(B.LeftForeArm, B.LeftHand, B.RightHand.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, -0.07, 0)).addScaledVector(toCam, -0.03), w);
    }
  }
  gripGun(e);
}
/* where the grip sits from the wrist, along the forearm line and up, on hands with real fingers (tuned by eye) */
const GRIP_AT = [0, 0.035];
function gripGun(e) {
  const pv = e.gun; if (pv.parent !== e.holder || !e.g.visible) return;
  /* these rigs have no finger bones, so the hands are always open: a smaller hand closed around the grip reads as a fist */
  if (e.armed && e.grip) { for (const [b, q] of e.grip) b.quaternion.copy(q); e.bones.RightHand.updateMatrixWorld(true); }
  else if (e.armed) { e.bones.RightHand.scale.setScalar(0.8); if (e.bones.LeftHand) e.bones.LeftHand.scale.setScalar(0.85); }
  const W = e.bones.RightHand.getWorldPosition(new THREE.Vector3()), F = e.bones.RightForeArm.getWorldPosition(new THREE.Vector3());
  const bar = W.clone().sub(F).normalize();
  let up = new THREE.Vector3(0, 1, 0); up.addScaledVector(bar, -up.dot(bar)); if (up.lengthSq() < 1e-4) up = e.g.getWorldDirection(new THREE.Vector3()); up.normalize();
  const x = bar.clone().negate(), z = new THREE.Vector3().crossVectors(x, up);
  let palm;
  if (e.grip) {
    /* the handle goes through the middle of the closed fist: the centre of the curled fingers' knuckles and tips, nudged up
       so the cylinder sits on top of the fist and the handle runs down through it */
    const B = e.bones, C = new THREE.Vector3(); let n = 0;
    for (const k of ['RightHandIndex1', 'RightHandIndex3', 'RightHandMiddle1', 'RightHandMiddle3', 'RightHandRing1', 'RightHandRing3']) if (B[k]) { C.add(B[k].getWorldPosition(_c)); n++; }
    palm = n ? C.multiplyScalar(1 / n).addScaledVector(up, GRIP_AT[1]).addScaledVector(bar, GRIP_AT[0]) : W.clone().addScaledVector(bar, 0.08);
  } else palm = W.clone().addScaledVector(bar, 0.06).addScaledVector(up, 0.02);   /* grip pushed into the (smaller) palm */
  _m4.makeBasis(x, up, z).setPosition(palm);
  e.holder.updateMatrixWorld(true); _m5.copy(e.holder.matrixWorld).invert().multiply(_m4);
  _m5.decompose(pv.position, pv.quaternion, pv.scale);
}
// fairness (Virtua Cop's rule): nobody starts a shot at you from outside the frame
const losRay = new THREE.Raycaster();
/* nearest solid along a ray, testing props nearest-first and stopping at the first real hit.
   intersectObjects tested every triangle of everything the ray passed (bank, jail and store through the saloon wall): ~10 ms per shot indoors. */
const _sb = new THREE.Box3(), _sp = new THREE.Vector3(), _sc = [], _sh = [];
function nearestSolid(rc, filter) {
  _sc.length = 0; const o = rc.ray.origin;
  for (const m of solids) { const g = m.geometry; if (!g) continue; if (!g.boundingBox) g.computeBoundingBox(); _sb.copy(g.boundingBox).applyMatrix4(m.matrixWorld);
    let dd; if (_sb.containsPoint(o)) dd = 0; else { if (!rc.ray.intersectBox(_sb, _sp)) continue; dd = _sp.distanceTo(o); } if (dd <= rc.far) _sc.push([dd, m]); }
  _sc.sort((a, b) => a[0] - b[0]);
  let best = null;
  for (const [dd, m] of _sc) { if (best && dd > best.distance) break; _sh.length = 0; m.raycast(rc, _sh); for (const h of _sh) if ((!filter || filter(h)) && (!best || h.distance < best.distance)) best = h; }
  return best;
}
/* on screen AND a clear shot at his chest: a man never raises his sight from where the player can't hit him (Virtua Cop rule: every shooter is shootable) */
function clearTo(w) { const d = w.clone().sub(camera.position), L = d.length(); losRay.set(camera.position, d.divideScalar(L)); losRay.far = L - 0.3; return nearestSolid(losRay) === null; }
function inView(e) { const w = e.bones.Spine02.getWorldPosition(new THREE.Vector3()), c = w.clone().project(camera); if (!(c.z < 1 && Math.abs(c.x) < 0.88 && Math.abs(c.y) < 0.9)) return false;
  /* the clear-shot ray tests every prop triangle: run it 5 times a second per man, not every frame (it caused 10-15 ms stutters in the saloon) */
  if (game.t - (e.losAt ?? -9) < 0.2) return e.los; e.losAt = game.t;
  return (e.los = clearTo(w) || clearTo(e.bones.Head.getWorldPosition(new THREE.Vector3()))); }
function ringsActive() { return men.filter(e => e.alive && e.state === 'aim').length; }
function startAim(e) { e.state = 'aim'; e.t = 0; e.ring = 0; e.ringTime = e.w.quick && !e.fired ? T.ring * 0.75 : T.ring; play(e, 'P Pistol Aim Neutral', { fade: 0.2 }); sfx('sa_cock', 0.55); }
function vanish(e, k) { if (k > 1.1) { e.g.visible = false; e.state = 'off'; } else e.g.visible = Math.floor(k * (6 + k * 10)) % 2 === 0; }   /* slower blink-out that quickens at the end (Jacob: not so fast, for effect) */
function updateEnemy(e, dt) {
  if (e.state === 'off') return;
  e.t += dt;
  const w = e.w;
  switch (e.state) {
    case 'wait':
      if (game.areaT >= w.at) {
        e.g.visible = true; e.t = 0;
        if (w.roof) { e.state = 'rise'; play(e, 'P Crouch Idle', { fade: 0 }); }
        else if (w.enter === 'doors') { e.state = 'walk'; play(e, 'R Pistol Walk', { fade: 0 }); sfx(pick(['creak1', 'creak2']), 0.7); }
        else if (w.enter === 'step') { e.state = 'walk'; play(e, 'R Pistol Run', { fade: 0 }); sfx(pick(['creak1', 'creak2']), 0.6); }
        else if (w.enter === 'run') { e.state = 'walk'; play(e, 'Run', { fade: 0 }); const q = w.path ? w.path[0] : w.to; e.g.rotation.y = Math.atan2(q[0] - e.g.position.x, q[1] - e.g.position.z); }
        else if (w.enter === 'window') { e.state = 'rise'; play(e, 'P Crouch Idle', { fade: 0 }); }   /* 0.16.0: crouched under the sill, he comes up and smashes the pane */
        else { e.state = 'rise'; play(e, 'P Crouch Idle', { fade: 0 }); }
      }
      break;
    case 'walk': {
      /* 0.16.0: a walk can follow waypoints ([x, z] or [x, z, y] for roof slopes) before its last stop, and end in a leap off a roof.
         Townsfolk jog at a pace that reads (Jacob, Review 4: runners ran too fast): their clip plays at the speed they cover ground. */
      const sp = e.to ? 1.4 : w.enter === 'doors' ? 2.1 : w.enter === 'run' ? 2.5 : w.roof ? 2.0 : 3.4;
      const P = w.path && e.pi < w.path.length ? w.path[e.pi] : null, last = !P;
      const to = P ? new THREE.Vector3(P[0], P[2] ?? e.gy, P[1]) : e.to ? new THREE.Vector3(e.to[0], e.gy, e.to[1]) : w.to ? new THREE.Vector3(w.to[0], e.gy, w.to[1]) : e.g.position.clone();
      const d = to.clone().sub(e.g.position), dy = d.y; d.y = 0; const L = d.length();
      if (L < 0.05) {
        e.g.position.y = to.y; e.gy = to.y;
        if (!last) { e.pi++; break; }
        if (w.leap && !e.to) { e.state = 'leap'; e.t = 0; e.lp = { a: e.g.position.clone(), b: new THREE.Vector3(w.leap[0], 0, w.leap[1]) }; play(e, 'P Crouch Idle', { fade: 0.12 }); sfx('whiz1', 0.25, 0.6); break; }
        if (w.enter === 'run') { e.state = 'off'; e.g.visible = false; e.alive = false; break; }
        e.state = 'settle'; e.t = 0; play(e, 'P Pistol Idle', { fade: 0.3 }); break; }
      const st = Math.min(L, sp * dt); e.g.position.addScaledVector(d.normalize(), st); e.g.position.y += dy * st / L; e.gy = e.g.position.y;
      { const fs = e.cur && e.foot[e.cur.getClip().name]; if (fs) e.cur.timeScale = clamp(sp / fs, 0.6, 1.4); }   /* feet match the ground he covers */
      const want = Math.atan2(d.x, d.z); let dd = want - e.g.rotation.y; dd = Math.atan2(Math.sin(dd), Math.cos(dd)); e.g.rotation.y += dd * Math.min(1, dt * 8);
      break; }
    case 'leap': {
      /* 0.16.0: off a roof edge and down to the street: a crouched jump on an arc, a thump of dust, then he comes up shooting */
      const T0 = 0.7, k = Math.min(1, e.t / T0), a = e.lp.a, b = e.lp.b;
      e.g.position.set(a.x + (b.x - a.x) * k, a.y * (1 - k * k) + 1.6 * k * (1 - k), a.z + (b.z - a.z) * k); faceUs(e, Math.min(1, dt * 6));
      if (k >= 1) { e.gy = 0; e.g.position.y = 0; dust(e.g.position.clone().setY(0.05), 0.6); sfx('wood', 0.5, 0.6); e.state = 'rise'; e.t = 0.25; }
      break; }
    case 'rise':
      if (e.t > 0.6) {
        e.t = 0;
        if (w.roof && !e.lp && e.pi === 0) { e.state = 'walk'; play(e, 'R Pistol Walk', { fade: 0.3 }); break; }
        if (w.enter === 'window') { const p = panes[0]; if (p.alive) breakIt(p, null, 0, 0, true); }
        if (w.enter === 'throw' && !e.threw) { e.state = 'throwing'; e.gun.visible = false; play(e, 'Crouch Pull and Throw', { fade: 0.2, once: true }); }
        else { e.state = 'settle'; play(e, 'P Pistol Idle', { fade: 0.35 }); }
      }
      faceUs(e, Math.min(1, dt * 6));
      break;
    case 'throwing': {
      faceUs(e, Math.min(1, dt * 6));
      const dur = e.cur ? e.cur.getClip().duration : 2;
      if (!e.threw && e.t > dur * 0.62) { e.threw = true; throwDynamite(e); }
      if (e.t > dur * 0.95) { e.state = 'settle'; e.t = 0; e.gun.visible = e.armed; play(e, 'P Pistol Idle', { fade: 0.3 }); }
      break; }
    case 'settle':
      faceUs(e, Math.min(1, dt * 6));
      if (w.throwAfter && !e.threw && e.t > 0.25) { e.state = 'throwing'; e.t = 0; e.gun.visible = false; play(e, 'Crouch Pull and Throw', { fade: 0.2, once: true }); break; }
      if (e.armed && !e.gun.visible && e.gun.parent === e.holder) e.gun.visible = true;   /* hit mid-throw: the pistol comes back out */
      if (e.t > (w.quick ? 0.15 : 0.45) && ringsActive() < T.maxRings && !game.rail && inView(e)) startAim(e);
      /* safety net: a man with no clear shot for 3 s ducks away and counts as gone, so an area can never stall */
      else if (!game.rail && e.t > 1.5 && !e.to && !inView(e) && onScreen(e.g.position.clone().setY(e.gy + 1.2))) sidestep(e);   /* 0.16.0: blocked but on screen: he steps into the open */
      else if (!game.rail && e.t > 3 && !inView(e) && !onScreen(e.g.position.clone().setY(e.gy + 1.2))) { e.state = 'off'; e.g.visible = false; e.alive = false; checkClear(); }
      break;
    case 'aim':
      faceUs(e, Math.min(1, dt * 8));
      e.ring = e.t / e.ringTime;
      if (e.ring >= 1) fireAtUs(e);
      break;
    case 'recover':
      faceUs(e, Math.min(1, dt * 6));
      if (e.armed && !e.gun.visible && e.gun.parent === e.holder) e.gun.visible = true;
      if (e.t > e.wait && ringsActive() < T.maxRings && inView(e)) startAim(e);
      else if (!game.rail && e.t > e.wait + 3 && !inView(e)) { e.state = 'off'; e.g.visible = false; e.alive = false; checkClear(); }   /* same safety net as settle: never stall an area */
      break;
    case 'react':
      if (e.t > 0.9) { e.state = 'recover'; e.t = 0; e.wait = 0.4; play(e, 'P Pistol Idle', { fade: 0.3 }); }
      break;
    case 'civhit':
      if (e.t > 0.8) { e.state = 'walk'; play(e, 'Run', { fade: 0.2 }); }
      break;
    case 'disarmed':
      if (e.t > 1.0 && !e.gaveUp) { e.gaveUp = true; play(e, 'P Crouch Idle', { fade: 0.5 }); }
      if (e.t > 4.2) vanish(e, e.t - 4.2);
      break;
    case 'dead':
      /* like the arcade: the body lies a moment, blinks, and is gone */
      /* the blink-out waits until he is down: a man shot again while falling restarts his death clip */
      if (e.t > 3.0 && (!e.cur || e.cur.paused || e.t > 6)) { e.vt = (e.vt || 0) + dt; vanish(e, e.vt); }
      break;
  }
  e.mixer.update(dt); applyFlinch(e, dt);
  if (e.ringDead > 0) e.ringDead -= dt;
  if (e.vy || e.lift) { e.lift = (e.lift || 0) + (e.vy || 0) * dt; e.vy = (e.vy || 0) - 9.8 * dt; if (e.lift <= 0) { e.lift = 0; e.vy = 0; } e.g.position.y = (e.gy || 0) + e.lift; if (e.state === 'dead' && e.lift > 0.05) e.t = Math.min(e.t, 1.0); }
  e.key.position.set(e.g.position.x, (e.gy || 0) + 0.015, e.g.position.z); e.key.visible = e.g.visible;
  const aimW = e.state === 'aim' ? 1 : e.state === 'recover' || e.state === 'settle' ? 0.6 : 0;
  e.aimW = lerp(e.aimW || 0, aimW, Math.min(1, dt * 10)); aimGun(e, e.aimW);
}
/* a man with no clear shot steps 1.3 m sideways, across the camera's view, toward the middle of the screen */
function sidestep(e) { const c = e.g.position.clone().project(camera), r = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0); r.y = 0; r.normalize().multiplyScalar(c.x > 0 ? -1.3 : 1.3);
  e.to = [e.g.position.x + r.x, e.g.position.z + r.z]; e.state = 'walk'; e.t = 0; play(e, 'R Pistol Walk', { fade: 0.2 }); }
function fireAtUs(e) {
  e.state = 'recover'; e.t = 0; e.wait = rnd(...T.recover); e.ring = 0; e.fired = true;
  play(e, 'P Pistol Shoot', { fade: 0.05, once: true });
  setTimeout(() => { if (e.alive && e.state === 'recover') play(e, 'P Pistol Aim Neutral', { fade: 0.3 }); }, 500);
  const mp = e.muzzle.getWorldPosition(new THREE.Vector3());
  muzzleFlash(mp, 0.7); smokePuff(mp, 0.5);
  sfx(pick(['rev_far1', 'rev_far2', 'rev_far3']), 0.85, rnd(0.95, 1.05));
  if (COVER && player.cover > 0.5) {
    const p = camera.position.clone().add(new THREE.Vector3(rnd(-0.6, 0.6), 0.3, -0.9));
    splinters(p, new THREE.Vector3(0, 1, 0.6), 14); dust(p, 0.5); sfx('wood', 0.9, rnd(0.9, 1.1));
    return;
  }
  if (player.invuln > 0 || game.results) { sfx(pick(['whiz1', 'whiz2']), 0.8); return; }
  hurtPlayer('Hit!');
}

// ---------- dynamite: lobbed from the balcony; shoot it out of the air ----------
const sticks = [];
const stickGeo = new THREE.CylinderGeometry(0.025, 0.025, 0.2, 10), stickM = new THREE.MeshStandardMaterial({ color: 0xa3261c, roughness: 0.6 });
function throwDynamite(e) {
  const p0 = e.bones.RightHand.getWorldPosition(new THREE.Vector3());
  const target = camera.position.clone().add(new THREE.Vector3(rnd(-0.3, 0.3), -0.35, -0.9));
  /* a slow, high lob (3 s) so there is time to see it and shoot it */
  const flight = 3.0 * MODES[MODE].dyn, G = 0.5 / (MODES[MODE].dyn * MODES[MODE].dyn),   /* Easy: slower, same arc height */ v = target.clone().sub(p0).divideScalar(flight); v.y += 0.5 * G * flight;
  const m = new THREE.Mesh(stickGeo, stickM); m.position.copy(p0); scene.add(m);
  const spark = new THREE.Sprite(glowMat(0xffc060)); spark.scale.setScalar(0.18); m.add(spark); spark.position.y = 0.12;
  sticks.push({ m, v, t: 0, flight, alive: true, spark, G }); sfx('paper', 0.5, 1.4);
}
function updateSticks(dt) {
  for (const s of sticks) {
    if (!s.alive) continue; s.t += dt; s.v.y -= s.G * dt; s.m.position.addScaledVector(s.v, dt);
    s.m.rotation.x += dt * 9; s.m.rotation.z += dt * 5; s.spark.material.opacity = 0.6 + Math.random() * 0.4; s.spark.scale.setScalar(0.12 + Math.random() * 0.1);
    if (s.t >= s.flight) { s.alive = false; explode(s.m.position, true); scene.remove(s.m); }
  }
}
function explode(p, atUs) {
  sfx('dynamite', 1, 1, true); shake(atUs ? 0.45 : 0.25); hitStop(0.05);
  for (let i = 0; i < 6; i++) { const sp = sprite(i < 3 ? 'kx_fire' : 'kx_smoke', i < 3 ? 0xffc890 : 0x9a8a7a, i < 3 ? THREE.AdditiveBlending : THREE.NormalBlending); sp.position.copy(p); const v = new THREE.Vector3(rnd(-1, 1), rnd(0.2, 1.4), rnd(-1, 1)); const s0 = rnd(0.8, 1.6); addFx(sp, rnd(0.5, 1.0), (f, k, dt) => { sp.position.addScaledVector(v, dt); sp.scale.setScalar(s0 * (0.5 + k)); sp.material.opacity = 1 - k; }); }
  const L = flashPool[flashI++ % flashPool.length]; L.position.copy(p); L.userData.t = 0.2;
  splinters(p, new THREE.Vector3(0, 1, 0), 16);
  if (atUs) { if (COVER && player.cover > 0.5) { sfx('wood', 0.9); return; } if (player.invuln <= 0) hurtPlayer('Boom!'); }
}

// ---------- player and game ----------
const player = { cover: 0, coverWant: false, rounds: T.rounds, lives: T.lives, invuln: 0, kick: 0, shake: 0 };
const game = { u: { value: 0 }, t: 0, area: 0, areaT: 0, score: 0, combo: 1, hitsRow: 0, slow: 1, slowTarget: 1, stop: 0, cleared: false, clearT: 0, weapon: 'revolver', rifle: 0, fireCool: 0, rail: null, stats: null, results: false, resultsT: 0, log: [] };
const aim = { x: innerWidth / 2, y: innerHeight * 0.45, out: false, outT: 0, down: false, held: false };
function newStats() { return { shots: 0, hits: 0, justice: 0, heads: 0, civ: 0, hurt: 0, t0: game.t }; }
function crack() {
  const el = document.createElement('canvas'), S = 200; el.width = el.height = S; el.className = 'crack'; const x = el.getContext('2d'); x.strokeStyle = '#f4fbff'; x.lineCap = 'round';
  for (let i = 0; i < 11; i++) { let a = Math.random() * 6.28, px = S / 2, py = S / 2; x.lineWidth = 2.2; x.beginPath(); x.moveTo(px, py); for (let j = 0; j < 5; j++) { a += rnd(-0.5, 0.5); px += Math.cos(a) * rnd(14, 30); py += Math.sin(a) * rnd(14, 30); x.lineTo(px, py); } x.stroke(); }
  x.lineWidth = 1.4; for (let r = 18; r < 70; r += 22) { x.beginPath(); x.arc(S / 2, S / 2, r + rnd(-4, 4), 0, 6.28); x.stroke(); }
  x.fillStyle = '#fff'; x.beginPath(); x.arc(S / 2, S / 2, 7, 0, 6.28); x.fill();
  el.style.left = rnd(30, 70) + '%'; el.style.top = rnd(30, 65) + '%'; document.body.appendChild(el); pops.push({ d: el, t: 0.35 });
}
function hurtPlayer(msg) {
  player.lives--; player.invuln = T.invuln; game.combo = Math.max(1, game.combo - 2); game.hitsRow = 0; game.stats.hurt++;
  sfx(pick(['whiz1', 'whiz2']), 0.9); sfx('metal1', 0.4, 0.6); game.hurt = 1; hud.lives(); hud.combo(); crack();   /* glass crack only, no red (Jacob), no shake, no pause */
  popup(innerWidth / 2, innerHeight * 0.5, msg, 'bad');
  if (player.lives <= 0) { player.lives = T.lives; hud.lives(); popup(innerWidth / 2, innerHeight * 0.42, 'Continue', 'j'); }   // prototype: free continue
}
/* 0.16.3 (Jacob, Review 5: too much shake). What moves the camera now:
   your revolver shot  - kick 0.35 (view tips up ~0.5 deg, settles in 0.05 s), no shake (was kick 1 + shake 0.18)
   your rifle shot     - kick 0.5 (~0.7 deg), no shake (was kick 1.3 + shake 0.24)
   dynamite            - shake 0.45 at you / 0.25 nearby (was 0.9 / 0.5): at most ~1.2 cm of sway, gone in 0.2 s
   nothing else: no shake on hits, enemy fire, bullets into your cover (was 0.12) or a man landing (was 0.08).
   The sway is a smooth wobble, the same at 60 or 165 fps (it was a fresh random jolt every frame, harsher on fast screens). */
function shake(a) { player.shake = Math.max(player.shake, a); }
function reload() {
  if (game.weapon === 'rifle') return;   // a picked-up rifle can't be reloaded: use it until it runs dry
  if (player.rounds === T.rounds) return;
  player.rounds = T.rounds; sfx('cyl', 0.9); setTimeout(() => sfx('sa_cock', 0.6), 160); hud.cyl(); hud.reload(false);
}
const ray = new THREE.Raycaster(), _ndc = new THREE.Vector2();
function aimRay(sx, sy) { _ndc.set(sx / innerWidth * 2 - 1, -(sy / innerHeight) * 2 + 1); camera.updateMatrixWorld(); ray.setFromCamera(_ndc, camera); return ray.ray; }
function shoot(sx, sy) {
  if (game.stop > 0 || game.results) return;
  if (COVER && player.cover > 0.35) return;
  const rifle = game.weapon === 'rifle';
  if (!rifle && player.rounds <= 0) { sfx(pick(['click1', 'click2']), 0.9); hud.reload(true); return; }
  if (rifle) { game.rifle--; sfx(pick(['marlin1', 'marlin2', 'marlin3']), 1, rnd(0.97, 1.03), true); setTimeout(() => sfx('lever_cyc', 0.45), 90); player.kick = 0.5; }
  else { player.rounds--; sfx(pick(['bp1', 'bp2', 'bp3', 'bp4']), 1, rnd(0.96, 1.04), true); sfx(pick(['rev_close1', 'rev_close2']), 0.35, 1, true); player.kick = 0.35; }
  game.fireCool = T.rifleRate; game.stats.shots++; hud.cyl();
  const gp = new THREE.Vector3(0.32, -0.3, -0.7).applyMatrix4(camera.matrixWorld); smokePuff(gp, 0.35, true);
  const hit = resolveShot(aimRay(sx, sy));
  game.log.push(hit ? (hit.enemy ? hit.enemy.file + ':' + hit.zone : hit.stick ? 'dynamite' : hit.brk ? hit.brk.kind : 'world') : 'none');
  if (!hit) missed();
  else if (hit.stick) { hit.stick.alive = false; scene.remove(hit.stick.m); explode(hit.stick.m.position, false); scorePts(800, sx, sy, 'Dynamite!', 'j'); game.stats.hits++; }
  else if (hit.enemy) { if (hit.enemy.alive) hitEnemy(hit.enemy, hit.zone, hit.point, sx, sy); else juggleHit(hit.enemy, hit.zone, hit.point, sx, sy); }
  else if (hit.brk) breakIt(hit.brk, hit.point, sx, sy);
  else { impact(hit.point, hit.normal); missed(); }
  if (rifle && game.rifle <= 0) { game.weapon = 'revolver'; hud.cyl(); popup(innerWidth / 2, innerHeight * 0.6, 'Out Of Rifle Rounds'); }
  if (game.weapon === 'revolver' && player.rounds <= 0) { hud.reload(true); if (MODES[MODE].autoReload && !DEMO) setTimeout(reload, 450); }   /* Easy: the gun reloads itself */
}
/* measured: score shows as a small number in the corner (by the score), never at the enemy */
function scorePts(base, sx, sy, label, cls = '') { const pts = base * game.combo; game.score += pts; hud.score(); const u = clamp(innerHeight * 0.01481, 11, 40), used = new Set(pops.map(q => q.row)); let n = 0; while (used.has(n)) n++;   /* the first free row, so two scores never print on top of each other */
  popup(innerWidth - 1.7 * u, (7.4 + n * 2) * u, label ? `${label} ${pts}` : `${pts}`, 'c ' + cls); pops[pops.length - 1].row = n; return pts; }
function missed() { if (game.hitsRow > 0) { game.combo = Math.max(1, game.combo - 1); game.hitsRow = 0; hud.combo(); } }
const ZONES = [
  ['hat', 'Head', 0.25, 0.15], ['head', 'Head', 0.08, 0.13], ['gun', null, 0, 0.13], ['hand', 'RightHand', 0, 0.1],
  ['chest', 'Spine02', 0, 0.22], ['chest', 'Spine01', 0, 0.21], ['body', 'Hips', 0, 0.2],
  ['leg', 'LeftLeg', 0, 0.12], ['leg', 'RightLeg', 0, 0.12], ['leg', 'LeftUpLeg', -0.2, 0.13], ['leg', 'RightUpLeg', -0.2, 0.13],
  ['arm', 'LeftForeArm', 0, 0.08], ['arm', 'RightForeArm', 0, 0.08],
];
const _s = new THREE.Sphere();
function resolveShot(r) {
  let best = null;
  const consider = (t, o) => { if (t != null && (!best || t < best.t)) best = { t, ...o }; };
  for (const s of sticks) { if (!s.alive) continue; _s.center.copy(s.m.position); _s.radius = (TOUCH ? 0.45 : 0.38) * MODES[MODE].hit; const p = r.intersectSphere(_s, new THREE.Vector3()); if (p) consider(p.distanceTo(r.origin) - 0.3, { stick: s, point: p }); }
  for (const e of men) {
    const falling = !e.alive && e.state === 'dead' && (e.t < 1.5 || (e.lift || 0) > 0.05) && (e.juggle || 0) < 8 && e.hostile;   /* arcade multi-hit: keep shooting a falling man */
    if ((!e.alive && !falling) || !e.g.visible || !e.hostile) continue; e.g.updateMatrixWorld(true);   /* townsfolk can't be hit (Jacob): bullets pass through them */
    for (const [zone, bone, up, rad] of ZONES) {
      if ((zone === 'gun' || zone === 'hand') && (falling || !e.armed || !e.gun.visible)) continue;
      if (falling && zone === 'hat') continue;
      if (zone === 'gun') { e.gun.getWorldPosition(_v); e.muzzle.getWorldPosition(_w); _s.center.copy(_v).lerp(_w, 0.45); }
      else { const b = e.bones[bone]; if (!b) continue; b.getWorldPosition(_s.center); _s.center.y += up; }
      /* generous hit areas (Jacob: easier to hit); the hat stays close so it doesn't steal headshots */
      _s.radius = rad * (zone === 'hat' ? 1.1 : 1.3) * (TOUCH ? 1.3 : 1) * MODES[MODE].hit;
      /* far men keep a fair on-screen size: body zones never smaller than about 2.2% of the screen height */
      if (zone === 'chest' || zone === 'body' || zone === 'head') _s.radius = Math.max(_s.radius, _s.center.distanceTo(r.origin) * Math.tan(camera.fov * Math.PI / 360) * 2 * 0.022 * (zone === 'head' ? 0.7 : 1));
      const p = r.intersectSphere(_s, new THREE.Vector3()); if (p) consider(p.distanceTo(r.origin) - (zone === 'gun' || zone === 'hand' || zone === 'hat' ? 0.15 : 0), { enemy: e, zone: zone === 'hand' ? 'gun' : zone, point: p });
    }
  }
  for (const b of breakables) { if (!b.alive) continue; const p = r.intersectBox(b.box, new THREE.Vector3()); if (p) consider(p.distanceTo(r.origin), { brk: b, point: p }); }
  ray.far = 60; const h0 = nearestSolid(ray, h => !(h.object.userData.clipY && h.point.y > h.object.userData.clipY)), hs = h0 ? [h0] : [];
  if (hs[0]) consider(hs[0].distance + 0.01, { point: hs[0].point, normal: hs[0].face ? hs[0].face.normal.clone().transformDirection(hs[0].object.matrixWorld) : new THREE.Vector3(0, 0, 1) });
  return best;
}
const SCORE = { head: 500, chest: 300, body: 300, arm: 300, gun: 1000, leg: 150, hat: 250 };
/* impact: every hit snaps the torso back along the line of the shot (a decaying procedural jolt on the spine) */
function flinch(e, dir, amp) { e.fl = { t: 0, axis: new THREE.Vector3(0, 1, 0).cross(dir).normalize(), amp: Math.min(0.9, ((e.fl && e.fl.t < 0.25) ? e.fl.amp * 0.5 : 0) + amp) }; }
function applyFlinch(e, dt) {
  const f = e.fl; if (!f) return; f.t += dt; if (f.t > 0.6) { e.fl = null; return; }
  const ang = f.amp * Math.exp(-f.t * 8) * (1 - Math.exp(-f.t * 70)); e.g.updateMatrixWorld(true);
  for (const [n, k] of [['Spine01', 0.55], ['Spine02', 0.45]]) {
    const b = e.bones[n]; if (!b) continue;
    const pw = b.parent.getWorldQuaternion(new THREE.Quaternion());
    _q.setFromAxisAngle(f.axis, ang * k); b.quaternion.premultiply(pw.clone().invert().multiply(_q).multiply(pw)); b.updateMatrixWorld(true);
  }
}
/* every hit (measured): body flat white for 2 frames, pale-cyan 8-spike starburst ~0.1 s */
const burstTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.translate(64, 64); x.fillStyle = '#eaffff';
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + (i % 2) * 0.2, L = i % 2 ? 40 : 62; x.beginPath(); x.moveTo(Math.cos(a - 0.16) * 8, Math.sin(a - 0.16) * 8); x.lineTo(Math.cos(a) * L, Math.sin(a) * L); x.lineTo(Math.cos(a + 0.16) * 8, Math.sin(a + 0.16) * 8); x.fill(); }
  const g = x.createRadialGradient(0, 0, 0, 0, 0, 20); g.addColorStop(0, '#fff'); g.addColorStop(1, '#9fe8ff00'); x.fillStyle = g; x.fillRect(-20, -20, 40, 40); return new THREE.CanvasTexture(c); })();
const burstMat = new THREE.SpriteMaterial({ map: burstTex, color: 0xbff4ff, transparent: true, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false });
function starburst(p) { const sp = new THREE.Sprite(burstMat.clone()); sp.position.copy(p); sp.material.rotation = Math.random() * 6; const s0 = rnd(0.55, 0.75); sp.scale.setScalar(s0); addFx(sp, 0.12, (f, k) => { sp.scale.setScalar(s0 * (0.8 + k * 0.5)); sp.material.opacity = 1 - k * k; }); }
/* 0.16.0 (Jacob, Review 4: "we just changed the white flash with an impact mark on hit, do that here like we are doing it in steel badge").
   Ported from Steel Badge 0.7.0: no more white body flash. Every hit throws an arcade hit spark at the point it strikes: a jagged
   yellow-white starburst with orange spikes (four variants), sized from its distance to about 12% of the screen height, a warm halo,
   hot sparks and a little blood mist. */
const impactMats = (() => { const out = []; let sd = 7; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  for (let v = 0; v < 4; v++) { const N = 256, h = N / 2, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), k = [h, h];
    const spikes = (n, L0, L1, w, col) => { g.fillStyle = col; const a0 = R() * 6.28;
      for (let i = 0; i < n; i++) { const a = a0 + i * 6.2832 / n + (R() - 0.5) * 0.35, L = h * (L0 + (L1 - L0) * R()), ww = w * (0.7 + R() * 0.6);
        g.beginPath(); g.moveTo(k[0] + Math.cos(a - ww) * h * 0.1, k[1] + Math.sin(a - ww) * h * 0.1); g.lineTo(k[0] + Math.cos(a) * L, k[1] + Math.sin(a) * L); g.lineTo(k[0] + Math.cos(a + ww) * h * 0.1, k[1] + Math.sin(a + ww) * h * 0.1); g.closePath(); g.fill(); } };
    const r = g.createRadialGradient(h, h, 0, h, h, h * 0.62); r.addColorStop(0, 'rgba(255,170,60,0.55)'); r.addColorStop(1, 'rgba(255,90,20,0)'); g.fillStyle = r; g.beginPath(); g.arc(h, h, h * 0.62, 0, 6.29); g.fill();
    spikes(9 + v, 0.45, 0.7, 0.2, 'rgba(255,110,30,0.9)'); spikes(6 + (v & 1), 0.62, 0.97, 0.13, 'rgba(255,215,80,1)'); spikes(6 + (v & 1), 0.3, 0.5, 0.11, 'rgba(255,250,215,1)');
    const w = g.createRadialGradient(h, h, 0, h, h, h * 0.26); w.addColorStop(0, 'rgba(255,255,255,1)'); w.addColorStop(0.55, 'rgba(255,245,200,0.95)'); w.addColorStop(1, 'rgba(255,200,90,0)'); g.fillStyle = w; g.beginPath(); g.arc(h, h, h * 0.26, 0, 6.29); g.fill();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    out.push(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending })); }
  return out; })();
const haloMat = new THREE.SpriteMaterial({ map: burstTex, color: 0xff8c33, transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending });
function impactHit(p, head = false, dir = null) {
  const s = Math.max(0.4, camera.position.distanceTo(p) * (head ? 0.12 : 0.11));   /* about 12% of the screen height at our 47 deg view */
  const one = (life, s0, s1, a1) => { const sp = new THREE.Sprite(pick(impactMats).clone()); sp.position.copy(p); sp.renderOrder = 8; sp.material.rotation = Math.random() * 6.28; const vr = rnd(-3, 3);
    addFx(sp, life, (f, k, dt) => { sp.scale.setScalar(s0 + (s1 - s0) * Math.sqrt(k)); sp.material.opacity = 1 - k * (1 - a1); sp.material.rotation += vr * dt; }); };
  one(0.11, s * 0.55, s * 1.15, 0); one(0.06, s * 0.35, s * 0.5, 0.4);
  const gl = new THREE.Sprite(haloMat.clone()); gl.position.copy(p); gl.renderOrder = 7; addFx(gl, 0.14, (f, k) => { gl.scale.setScalar(s * (1.1 + 0.4 * k)); gl.material.opacity = 0.5 * (1 - k); });
  sparks(p, head ? 7 : 5);
  for (let i = 0; i < (head ? 4 : 3); i++) { const sp = sprite('smoke_04', 0x7a0c08, THREE.NormalBlending, 0); sp.position.copy(p);
    const v = new THREE.Vector3(rnd(-0.8, 0.8), rnd(0.2, 1.5), rnd(-0.8, 0.8)); if (dir) v.addScaledVector(dir, rnd(0.5, 2)); const life = rnd(0.22, 0.4);
    addFx(sp, life, (f, k, dt) => { v.y -= 4 * dt; v.multiplyScalar(1 - 3 * dt); sp.position.addScaledVector(v, dt); sp.scale.setScalar(s * (0.25 + 0.35 * k)); sp.material.opacity = 0.85 * (1 - k); }); }
}
function juggleHit(e, zone, p, sx, sy) {
  const dir = p.clone().sub(camera.position).normalize();
  e.juggle = (e.juggle || 0) + 1; e.t = Math.min(e.t, 0.9);   /* each hit keeps him in the air a moment longer */
  game.stats.hits++; game.hitsRow++; if (game.hitsRow % 2 === 0) game.combo = Math.min(8, game.combo + 1); hud.combo();
  flinch(e, dir, 0.6); impactHit(p, zone === 'head' || zone === 'hat', dir); e.ringDead = 0.3;   /* staggers in place (measured): no lift, no slide */
  blood(p, dir, 0.7); sfx('wood', 0.2, 0.9); hitStop(0.03);
  scorePts(100 * e.juggle, sx, sy, e.juggle > 1 ? `x${e.juggle}` : 'Bonus', e.juggle >= 3 ? 'j' : '');
}
function hitEnemy(e, zone, p, sx, sy) {
  const dir = p.clone().sub(camera.position).normalize();
  if (e.hostile) flinch(e, dir, zone === 'head' ? 0.55 : zone === 'gun' ? 0.2 : 0.4);
  impactHit(zone === 'gun' ? e.gun.getWorldPosition(new THREE.Vector3()) : p, zone === 'head' || zone === 'hat', dir); if (e.hostile) e.ringDead = 0.3;
  if (!e.hostile) {
    // a townsperson: never shoot townsfolk
    game.stats.civ++; game.combo = 1; game.hitsRow = 0; hud.combo(); game.score = Math.max(0, game.score - 1000); hud.score();
    e.state = 'civhit'; e.t = 0; play(e, 'R Standing React Small From Front', { fade: 0.08, once: true }); dust(p, 0.3);
    if (player.invuln <= 0) hurtPlayer("Don't Shoot Townsfolk!"); else popup(sx, sy - 20, "Don't Shoot Townsfolk!", 'bad');
    return;
  }
  game.stats.hits++; game.hitsRow++; if (game.hitsRow % 2 === 0) game.combo = Math.min(8, game.combo + 1); hud.combo();
  if (zone === 'gun') {
    e.armed = false; e.state = 'disarmed'; e.t = 0; e.ring = 0; game.stats.justice++;
    flyGun(e, dir); sparks(p, 10); sfx(pick(['ricochet1', 'ricochet2', 'ricochet3']), 0.9); sfx('metal2', 0.8);
    play(e, 'R Standing React Large From Front', { fade: 0.08, once: true });
    scorePts(1000, sx, sy, '', 'j'); hitStop(0.09); game.justT = 1.5;   /* measured: JUSTICE SHOT blinks ~1.5 s */
    e.alive = false; checkClear();
    return;
  }
  if (zone === 'hat' && !e.hatGone) {
    e.hatGone = true; flyHat(e, dir); e.state = 'react'; e.t = 0; e.ring = 0; play(e, 'R Standing React Small From Front', { fade: 0.08, once: true });
    scorePts(250, sx, sy, 'Hat!'); sfx('whiz1', 0.6); return;
  }
  if (zone === 'leg' && game.weapon !== 'rifle') { e.hits++; e.state = 'react'; e.t = 0; e.ring = 0; play(e, 'R Standing React Large From Front', { fade: 0.06, once: true }); blood(p, dir, 0.6); scorePts(150, sx, sy); if (e.hits < 2) return; }
  e.alive = false; e.state = 'dead'; e.ring = 0;
  const head = zone === 'head' || zone === 'hat'; if (head) game.stats.heads++;
  play(e, head ? pick(['R Death From Front Headshot', 'R Standing React Death Backward']) : pick(['R Death From The Front', 'R Standing React Death Backward', 'R Standing React Death Left', 'R Standing React Death Right']), { fade: 0.06, once: true });
  blood(p, dir, head ? 1.2 : 1); sfx('wood', 0.25, 0.7);
  scorePts(SCORE[zone], sx, sy, head ? 'Headshot' : '', head ? 'j' : '');
  hitStop(0.06); if (e.armed) dropGun(e);
  checkClear();
}
function hostilesLeft() { return men.some(m => m.area === game.area && m.hostile && (m.alive || m.state === 'wait')); }
function checkClear() {
  if (hostilesLeft() || game.cleared) return;
  game.cleared = true; game.clearT = 0;
  if (game.area === AREAS.length - 1) game.slowTarget = 0.22;   /* the stage's last man falls in slow motion; between stops the camera just moves on */
}
function hitStop(s) { game.stop = Math.max(game.stop, s); }

// ---------- effects ----------
const fx = [];
function addFx(o, life, up) { scene.add(o); fx.push({ o, t: 0, life, up }); }
function sprite(texName, color, blend = THREE.NormalBlending, op = 1) { return new THREE.Sprite(new THREE.SpriteMaterial({ map: fxTex(texName), color, blending: blend, depthWrite: false, transparent: true, opacity: op })); }
// flash lights are a fixed pool that stays in the scene: adding a light changes the light count and recompiles every material (a 150 ms hitch)
const flashPool = [0].map(() => { const L = new THREE.PointLight(0xffb060, 0, 7, 2); L.userData.t = 0; return L; });
let flashI = 0;
function muzzleFlash(p, s) {
  const sp = sprite('muzzle_04', 0xffd29a, THREE.AdditiveBlending); sp.position.copy(p); sp.scale.setScalar(s); sp.material.rotation = Math.random() * 6;
  addFx(sp, 0.07, (f, k) => { sp.material.opacity = 1 - k; });
  const L = flashPool[flashI++ % flashPool.length]; L.position.copy(p); L.userData.t = 0.07;
}
function smokePuff(p, s, ours = false) {
  for (let i = 0; i < (ours ? 3 : 4); i++) {
    const sp = sprite('smoke_04', 0xcfc3b4, THREE.NormalBlending, 0); sp.position.copy(p); sp.material.rotation = Math.random() * 6;
    const v = new THREE.Vector3(rnd(-0.15, 0.15), rnd(0.12, 0.3), rnd(-0.1, 0.1)); const s0 = s * rnd(0.6, 1), life = rnd(2.2, 3.6);
    addFx(sp, life, (f, k, dt) => { sp.position.addScaledVector(v, dt); v.multiplyScalar(1 - dt * 0.4); sp.scale.setScalar(s0 * (1 + k * 2.5)); sp.material.opacity = (ours ? 0.18 : 0.3) * Math.min(1, k * 8) * (1 - k); sp.material.rotation += dt * 0.2; });
  }
}
function dust(p, s) {
  for (let i = 0; i < 3; i++) {
    const sp = sprite('smoke_04', 0xa58a6c, THREE.NormalBlending, 0); sp.position.copy(p); const v = new THREE.Vector3(rnd(-0.4, 0.4), rnd(0.2, 0.7), rnd(-0.3, 0.3)); const life = rnd(0.8, 1.4);
    addFx(sp, life, (f, k, dt) => { sp.position.addScaledVector(v, dt); sp.scale.setScalar(s * (0.4 + k)); sp.material.opacity = 0.5 * (1 - k); });
  }
}
const chipGeo = new THREE.BoxGeometry(1, 1, 1), chipM = new THREE.MeshStandardMaterial({ color: 0x5a3a22, roughness: 0.8 });
function splinters(p, n, count, mat = chipM, size = 0.03) {
  for (let i = 0; i < count; i++) {
    const m = new THREE.Mesh(chipGeo, mat); m.scale.set(size * rnd(0.4, 1.2), size * rnd(0.3, 0.6), size * rnd(1.5, 4)); m.position.copy(p); m.castShadow = false;
    const v = n.clone().multiplyScalar(rnd(1.5, 4)).add(new THREE.Vector3(rnd(-1.6, 1.6), rnd(0.5, 2.6), rnd(-1.4, 1.4))); const w = new THREE.Vector3(rnd(-20, 20), rnd(-20, 20), rnd(-20, 20));
    addFx(m, rnd(0.9, 1.6), (f, k, dt) => { v.y -= 9.8 * dt; m.position.addScaledVector(v, dt); if (m.position.y < 0.01) { m.position.y = 0.01; v.set(v.x * 0.3, -v.y * 0.2, v.z * 0.3); w.multiplyScalar(0.5); } m.rotation.x += w.x * dt; m.rotation.y += w.y * dt; m.rotation.z += w.z * dt; });
  }
}
function sparks(p, n) {
  for (let i = 0; i < n; i++) {
    const sp = sprite('spark_05', 0xffd08a, THREE.AdditiveBlending); sp.position.copy(p); sp.scale.setScalar(0.08);
    const v = new THREE.Vector3(rnd(-3, 3), rnd(-1, 3), rnd(-3, 3));
    addFx(sp, rnd(0.15, 0.35), (f, k, dt) => { v.y -= 9 * dt; sp.position.addScaledVector(v, dt); sp.material.opacity = 1 - k; });
  }
}
const holes = [];
function impact(p, n) {
  dust(p.clone().addScaledVector(n, 0.03), 0.35); splinters(p, n, 6, chipM, 0.025); sfx('wood', 0.5, rnd(0.9, 1.2));
  const d = sprite('scorch_01', 0x111111, THREE.NormalBlending, 0.85); d.position.copy(p).addScaledVector(n, 0.01); d.scale.setScalar(0.06); scene.add(d); holes.push(d);
}
const bloodM = new THREE.MeshBasicMaterial({ color: 0x3a0503 });
function blood(p, dir, s) {
  if (FAMILY) { dust(p, 0.45 * s); return; }
  for (let i = 0; i < 4; i++) {
    const sp = sprite('smoke_04', 0x5a0806, THREE.NormalBlending, 0); sp.position.copy(p); const v = dir.clone().multiplyScalar(rnd(0.4, 1.2)).add(new THREE.Vector3(rnd(-0.3, 0.3), rnd(0, 0.4), rnd(-0.3, 0.3)));
    addFx(sp, rnd(0.4, 0.7), (f, k, dt) => { sp.position.addScaledVector(v, dt); sp.scale.setScalar(0.18 * s * (0.5 + k)); sp.material.opacity = 0.8 * (1 - k); });
  }
  splinters(p, dir, 6, bloodM, 0.018);
}
const glassM = new THREE.MeshStandardMaterial({ color: 0x9bb38a, roughness: 0.1, metalness: 0, transparent: true, opacity: 0.7 });
const paneShardM = new THREE.MeshStandardMaterial({ color: 0xb8c8d8, roughness: 0.1, metalness: 0, transparent: true, opacity: 0.55 });
function breakIt(b, p, sx, sy, silent) {
  b.alive = false; b.g.visible = false; if (b.extra) b.extra.visible = false; if (b.spark) b.spark.visible = false;
  const c = b.box.getCenter(new THREE.Vector3());
  if (b.kind === 'pane') { splinters(c, new THREE.Vector3(0, 0.3, 1), 30, paneShardM, 0.06); sfx('glass1', 1, rnd(0.85, 0.95)); if (!silent) scorePts(100, sx, sy); return; }
  if (b.kind === 'rifle') { game.weapon = 'rifle'; game.rifle = T.rifle; sfx('lever1', 1); setTimeout(() => sfx('lever_cyc', 0.8), 200); hud.cyl(); hud.reload(false); popup(sx, sy - 30, 'Winchester!', 'j'); return; }
  if (b.kind === 'life') { player.lives = Math.min(T.lives, player.lives + 1); hud.lives(); sfx('glass1', 0.6, 1.3); sparks(c, 12); popup(sx, sy - 30, 'Extra Life!', 'j'); return; }
  splinters(c, new THREE.Vector3(0, 0.6, 0.5), 22, glassM, 0.035); sfx('glass1', 0.9, rnd(0.92, 1.08));
  if (b.kind === 'lamp') { const l = lampLights.find(x => x.p === b.g); if (l) { l.dead = true; l.L.intensity = 0; l.s.visible = false; for (const q of l.pools) q.visible = false; } sparks(c, 16); }
  else for (let i = 0; i < 5; i++) { const sp = sprite('smoke_04', 0xc8a050, THREE.NormalBlending, 0); sp.position.copy(c); const v = new THREE.Vector3(rnd(-1, 1), rnd(0.5, 2), rnd(-0.5, 1)); addFx(sp, 0.6, (f, k, dt) => { v.y -= 6 * dt; sp.position.addScaledVector(v, dt); sp.scale.setScalar(0.12 + k * 0.2); sp.material.opacity = 0.6 * (1 - k); }); }
  scorePts(100, sx, sy);
}
function flyGun(e, dir) {
  const g = e.gun; scene.attach(g); const v = dir.clone().multiplyScalar(-1.2).add(new THREE.Vector3(rnd(-1.5, 1.5), 3.2, 0)); const w = new THREE.Vector3(rnd(-6, 6), rnd(-14, 14), rnd(-20, 20)); const floorY = (e.gy || 0) + 0.04;
  addFx(g, 3, (f, k, dt) => { if (g.position.y > floorY) { v.y -= 9.8 * dt; g.position.addScaledVector(v, dt); g.rotation.x += w.x * dt; g.rotation.y += w.y * dt; g.rotation.z += w.z * dt; } else { g.position.y = floorY; if (!f.landed) { f.landed = 1; sfx('metal1', 0.5, 1.2); } } });
  fx[fx.length - 1].keep = true;
}
function dropGun(e) {
  const g = e.gun, floorY = (e.gy || 0) + 0.04; setTimeout(() => { if (g.parent === scene || e.alive || !e.g.visible) return; scene.attach(g); const v = new THREE.Vector3(rnd(-0.5, 0.5), 0.5, rnd(-0.3, 0.3)); addFx(g, 3, (f, k, dt) => { if (g.position.y > floorY) { v.y -= 9.8 * dt; g.position.addScaledVector(v, dt); g.rotation.z += 6 * dt; } else g.position.y = floorY; }); fx[fx.length - 1].keep = true; }, 350);
}
function flyHat(e, dir) {
  // the hats are part of the character mesh, so a hat comes off as a puff of felt and dust; a real hat prop comes with the art pass
  const p = e.bones.Head.getWorldPosition(new THREE.Vector3()); p.y += 0.25; dust(p, 0.3); splinters(p, dir, 8, new THREE.MeshStandardMaterial({ color: 0x3b2a1c }), 0.03);
}

// ---------- HUD ----------
const rc = document.getElementById('rings'), rx = rc.getContext('2d');
const $ = id => document.getElementById(id);
const STAR = '<svg viewBox="-50 -50 100 100"><path d="M0-46L13-14 47-13 20 8 30 42 0 22-30 42-20 8-47-13-13-14Z" fill="#D4A940" stroke="#5a3d12" stroke-width="5"/><circle r="9" fill="#5a3d12"/></svg>';
const hud = {
  lives() { $('lives').innerHTML = Array.from({ length: T.lives }, (_, i) => STAR.replace('<svg', `<svg class="${i < player.lives ? '' : 'gone'}"`)).join(''); },
  score() { $('score').textContent = game.score.toLocaleString(); },
  combo() { $('combo').textContent = game.combo > 1 ? `X${game.combo} Combo` : ''; },
  cyl() {
    const el = $('cyl');
    if (game.weapon === 'rifle') { el.style.transform = 'none'; el.innerHTML = `<circle r="46" fill="#2a1d14" stroke="#D4A940" stroke-width="3"/><text y="-8" text-anchor="middle" font-family="Rye" font-size="15" fill="#D4A940">Rifle</text><text y="26" text-anchor="middle" font-family="Rye" font-size="34" fill="#EDE3CF">${game.rifle}</text>`; return; }
    let s = '<circle r="46" fill="#2a1d14" stroke="#D4A940" stroke-width="3"/><circle r="9" fill="#120d09"/>';
    for (let i = 0; i < T.rounds; i++) { const a = i / T.rounds * Math.PI * 2 - Math.PI / 2, x = Math.cos(a) * 28, y = Math.sin(a) * 28; s += i < player.rounds ? `<circle cx="${x}" cy="${y}" r="11" fill="#c9a24a" stroke="#6b4d18" stroke-width="3"/><circle cx="${x}" cy="${y}" r="4" fill="#8a6a2a"/>` : `<circle cx="${x}" cy="${y}" r="11" fill="#0b0806" stroke="#5a4a38" stroke-width="2"/>`; }
    el.innerHTML = s; el.style.transform = `rotate(${(T.rounds - player.rounds) * 60}deg)`;
  },
  reload(on) { $('reload').classList.toggle('on', on); },
  stamp(on, text) { if (text) $('stamp').textContent = text; $('stamp').classList.toggle('on', on); },
  results(on) {
    const r = $('results'); r.classList.toggle('on', on); if (!on) return;
    const s = game.stats, acc = s.shots ? Math.round(s.hits / s.shots * 100) : 0, secs = Math.round(game.t - s.t0);
    const rank = s.civ === 0 && s.hurt === 0 && acc >= 85 ? 'S' : s.civ === 0 && s.hurt <= 1 && acc >= 70 ? 'A' : s.hurt <= 3 && acc >= 50 ? 'B' : 'C';
    const row = (k, v) => `<div class="row"><span>${k}</span><b>${v}</b></div>`;
    r.innerHTML = `<h2>All Stages Clear</h2><div class="rw"><small>Score</small>${game.score.toLocaleString()}</div>${row('Accuracy', acc + '%')}${row('Justice Shots', s.justice)}${row('Headshots', s.heads)}${row('Hits Taken', s.hurt)}${row('Time', Math.floor(secs / 60) + ':' + String(secs % 60).padStart(2, '0'))}<div class="rank">Rank<b>${rank}</b></div><div class="again">${DEMO ? '' : (TOUCH ? 'Tap' : 'Shoot') + ' To Continue'}</div>`;
  },
};
function popup(x, y, text, cls = '') { const d = document.createElement('div'); d.className = 'pop ' + cls; d.textContent = text; d.style.left = x + 'px'; d.style.top = y + 'px'; $('hud').appendChild(d); pops.push({ d, t: 1 }); }
const pops = [];
// Virtua Cop lock-on rings: a ring closing in on the man who is about to fire, green to yellow to red
function drawRings() {
  const w = rc.width, h = rc.height, k = Math.max(DPR, h / 540); rx.clearRect(0, 0, w, h);   /* line weights grow with the screen (Jacob: rings too small at 1080p) */
  /* measured: zooms in from huge (0.15 s), sized to the man, cyan > green > yellow-green > yellow > orange > red and he fires; cyan on the body after a hit */
  const COLS = ['#45d8ff', '#4fd35a', '#a6dc3c', '#f2d03b', '#ff9a2a', '#ff3b2a'], STOPS = [0.07, 0.3, 0.55, 0.78, 0.92, 1.01];
  for (const e of men) {
    const aiming = e.alive && e.state === 'aim', after = e.ringDead > 0 && e.g.visible;
    if (!aiming && !after) continue;
    const c = e.bones.Spine02.getWorldPosition(new THREE.Vector3()).project(camera); if (c.z > 1) continue;
    const hd = e.bones.Head.getWorldPosition(new THREE.Vector3()).project(camera), ft = e.g.position.clone().project(camera);
    const x = (c.x * 0.5 + 0.5) * w, y = (-c.y * 0.5 + 0.5) * h, tall = Math.abs(hd.y - ft.y) * 0.5 * h;
    let R = clamp(tall * 0.8, Math.min(w, h) * 0.09, Math.min(w, h) * 0.2), p = aiming ? clamp(e.ring, 0, 1) : 0;
    if (aiming && e.t < 0.15) R *= lerp(5, 1, sstep(e.t / 0.15));
    const col = aiming ? COLS[STOPS.findIndex(s => p < s)] : COLS[0];
    rx.shadowColor = '#000'; rx.shadowBlur = 4 * k; rx.strokeStyle = col;
    rx.lineWidth = 3.5 * k; rx.beginPath(); rx.arc(x, y, R, 0, Math.PI * 2); rx.stroke();
    rx.lineWidth = 1.5 * k; rx.beginPath(); rx.arc(x, y, R * 0.9, 0, Math.PI * 2); rx.stroke();
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; rx.beginPath(); rx.moveTo(x + Math.cos(a) * R * 0.86, y + Math.sin(a) * R * 0.86); rx.lineTo(x + Math.cos(a) * R * 1.04, y + Math.sin(a) * R * 1.04); rx.stroke(); }
    if (aiming && p > 0.55) {   /* the closing spikes on the diagonals */
      const sp = R * lerp(1.7, 1.02, (p - 0.55) / 0.45); rx.fillStyle = p > 0.92 ? '#ff3b2a' : '#ffd34d'; rx.lineWidth = 2 * k;
      for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2, ux = Math.cos(a), uy = Math.sin(a); rx.beginPath(); rx.moveTo(x + ux * sp, y + uy * sp); rx.lineTo(x + ux * (sp + 16 * k) - uy * 5 * k, y + uy * (sp + 16 * k) + ux * 5 * k); rx.lineTo(x + ux * (sp + 16 * k) + uy * 5 * k, y + uy * (sp + 16 * k) - ux * 5 * k); rx.fill(); }
    }
  }
  // a lit stick of dynamite gets a flashing marker: shoot it
  for (const s of sticks) { if (!s.alive) continue; const c = s.m.position.clone().project(camera); if (c.z > 1) continue; const x = (c.x * 0.5 + 0.5) * w, y = (-c.y * 0.5 + 0.5) * h; rx.strokeStyle = (game.t * 12 | 0) % 2 ? '#ff3b2a' : '#ffd34d'; rx.lineWidth = 4 * k; rx.beginPath(); rx.arc(x, y, Math.min(w, h) * 0.045, 0, Math.PI * 2); rx.stroke(); }
}

// ---------- input: light gun / mouse (absolute pointer, never pointer lock), touch, keyboard ----------
const cross = $('cross');
function setAim(x, y, show = true) { aim.x = x; aim.y = y; if (show) cross.style.transform = `translate(${x}px,${y}px)`; }
/* on the title screen the crosshair is YOURS (Jacob: can't see the mouse on the menu): the demo bot behind it aims unseen, and the plaque you point at lights up */
function menuAim(x, y) { cross.style.transform = `translate(${x}px,${y}px)`; }
const inMenu = () => ATTRACT || game.paused;
function offscreen(x, y) { return x <= 2 || y <= 2 || x >= innerWidth - 3 || y >= innerHeight - 3; }
addEventListener('contextmenu', e => e.preventDefault());
addEventListener('pointermove', e => { if (DEMO) return; if (inMenu()) { menuAim(e.clientX, e.clientY); return; } setAim(e.clientX, e.clientY); aim.out = offscreen(e.clientX, e.clientY); });
document.addEventListener('pointerleave', () => { aim.out = true; });
document.addEventListener('pointerenter', () => { aim.out = false; });
addEventListener('pointerdown', e => {
  if (AC.state !== 'running') AC.resume(); startMusic();
  if (DEMO) return;
  if (inMenu() || (e.target.closest && e.target.closest('button,a'))) return;   /* menus answer to their own buttons; the two posters start the game */
  if (game.results) { if (game.resultsT > 1.5) goAttract(); return; }
  if (e.target === $('cover')) return;
  if (e.pointerType !== 'touch') setAim(e.clientX, e.clientY);
  if (e.button === 2) { reload(); return; }
  if (e.button === 1) { if (COVER) player.coverWant = true; return; }
  if (aim.out || offscreen(e.clientX, e.clientY)) { aim.down = true; aim.outT = 0; reload(); return; }   // shoot off-screen: reload (with ?cover, keep holding: cover)
  aim.held = true; shoot(e.clientX, e.clientY);
});
addEventListener('pointerup', e => { aim.down = false; aim.held = false; if (e.button === 1) player.coverWant = false; });
addEventListener('keydown', e => { if (e.repeat) return; if (e.code === 'Space' && COVER) player.coverWant = true; if (e.code === 'KeyR' && !inMenu()) reload();
  if (e.code === 'Escape' || e.code === 'KeyP') { if (!sheet()) game.paused ? resume() : pause(); return; }
  if (game.paused) return;
  if (ATTRACT && (e.code === 'KeyE' || e.code === 'KeyN' || (e.code === 'Enter' && document.activeElement === document.body)) && !document.querySelector('.sheet.on')) { if (AC.state !== 'running') AC.resume(); startMusic(); setMode(e.code === 'KeyE' ? 'easy' : e.code === 'KeyN' ? 'normal' : MODE); startGame(); }
  else if (game.results && game.resultsT > 1.5 && e.code === 'Enter') goAttract(); });
addEventListener('keyup', e => { if (e.code === 'Space') player.coverWant = false; });
const cv = $('cover');
cv.addEventListener('pointerdown', e => { e.stopPropagation(); player.coverWant = true; cv.classList.add('on'); });
const coverUp = () => { player.coverWant = false; cv.classList.remove('on'); };
cv.addEventListener('pointerup', coverUp); cv.addEventListener('pointercancel', coverUp); cv.addEventListener('pointerleave', coverUp);

// ---------- the demo bot (captures and the Showcase card) ----------
const bot = { tx: innerWidth / 2, ty: innerHeight * 0.45, cool: 0, plan: new Map(), justice: 0, reloadT: 0 };
const toScreen = p => { const s = p.clone().project(camera); return [(s.x * .5 + .5) * innerWidth, (-s.y * .5 + .5) * innerHeight, s.z]; };
function zonePoint(e, zone) {
  if (zone === 'gun') return e.gun.getWorldPosition(new THREE.Vector3()).lerp(e.muzzle.getWorldPosition(new THREE.Vector3()), 0.45);
  const p = e.bones[zone === 'head' ? 'Head' : 'Spine02'].getWorldPosition(new THREE.Vector3()); if (zone === 'head') p.y += 0.08; return p;
}
const onScreen = p => { const [x, y, z] = toScreen(p); return z < 1 && x > 20 && x < innerWidth - 20 && y > 20 && y < innerHeight * 0.92; };
function botThink(dt) {
  bot.cool -= dt;
  if (game.results) return;
  if (game.weapon === 'revolver' && player.rounds <= 0) { bot.reloadT += dt; if (bot.reloadT > 0.25) { reload(); bot.reloadT = 0; } return; }
  let target = null;
  const stick = sticks.find(s => s.alive && s.t > 0.35);
  if (stick) target = stick.m.position.clone();
  else {
    const live = men.filter(e => e.alive && e.hostile && e.g.visible && e.armed && e.gun.visible && ['aim', 'settle', 'recover', 'react'].includes(e.state) && onScreen(e.g.position.clone().setY((e.gy || 0) + 1.2)));
    if (live.length) {
      live.sort((a, b) => b.ring - a.ring); const e = live[0];
      if (!bot.plan.has(e)) bot.plan.set(e, bot.justice++ % 3 === 0 ? 'gun' : e.w.enter === 'rise' || e.w.enter === 'throw' || e.w.enter === 'window' ? 'head' : pick(['head', 'chest', 'chest']));
      bot.cur = e; const zone = bot.plan.get(e); target = zonePoint(e, game.weapon === 'rifle' && zone === 'gun' ? 'chest' : zone);
    } else if ((bot.body = men.find(e => !e.alive && e.hostile && e.state === 'dead' && e.g.visible && e.t > 0.1 && e.t < 0.9 && (e.juggle || 0) < 2))) {
      bot.cur = null; target = bot.body.bones.Spine02.getWorldPosition(new THREE.Vector3());   /* the demo shows off the multi-hit */
    } else { bot.cur = null; if (!game.rail && game.areaT > 0.3 && !game.cleared) {
      const b = breakables.find(b => b.alive && (b.kind === 'rifle' || b.kind === 'life' || (b.kind === 'glass' && game.area === 0)) && onScreen(b.box.getCenter(new THREE.Vector3())));
      if (b) target = b.box.getCenter(new THREE.Vector3());
    } }
  }
  if (target) [bot.tx, bot.ty] = toScreen(target);
  const k = stick ? 1 : 1 - Math.exp(-dt * 7.5); const vis = !ATTRACT || DEMO; setAim(aim.x + (bot.tx - aim.x) * k, aim.y + (bot.ty - aim.y) * k, vis); if (Math.hypot(aim.x - bot.tx, aim.y - bot.ty) < 1.5) setAim(bot.tx, bot.ty, vis);
  if (!target || Math.hypot(aim.x - bot.tx, aim.y - bot.ty) > 6 || bot.cool > 0) return;
  const r = resolveShot(aimRay(aim.x, aim.y)); if (r && r.enemy && !r.enemy.hostile) return;   // never shoot townsfolk
  /* the zone it wanted is blocked by the room: try the next one instead of wasting rounds */
  if (bot.cur && !(r && (r.enemy || r.stick))) { const z = bot.plan.get(bot.cur); bot.plan.set(bot.cur, z === 'chest' ? 'head' : 'chest'); return; }
  shoot(aim.x, aim.y); bot.cool = game.weapon === 'rifle' ? T.rifleRate : 0.36;
}

// ---------- motes in the lamplight ----------
let motes;
function makeMotes() {
  const n = 700, pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) { pos[i * 3] = rnd(-6.5, 6.5); pos[i * 3 + 1] = rnd(0.2, 4.4); pos[i * 3 + 2] = rnd(-13.5, -0.5); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const cv = document.createElement('canvas'); cv.width = cv.height = 32; const x = cv.getContext('2d'); const gr = x.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,230,190,1)'); gr.addColorStop(1, 'rgba(255,230,190,0)'); x.fillStyle = gr; x.fillRect(0, 0, 32, 32);
  motes = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.022, map: new THREE.CanvasTexture(cv), transparent: true, opacity: 0.45, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xffd9a0 }));
  scene.add(motes);
}

// ---------- stage flow ----------
const V = a => new THREE.Vector3(...a);
const view = { pos: V(AREAS[0].pos), look: V(AREAS[0].look) };
const cam = { frame: new THREE.Vector3(), want: new THREE.Vector3(), v1: new THREE.Vector3(), v2: new THREE.Vector3(), yaw: null, roll: 0, rollT: 0 };
function startArea(i) {
  game.area = i; game.areaT = 0; game.cleared = false; game.stamped = false; hud.stamp(false); game.slowTarget = 1; bot.plan.clear();
  const A0 = AREAS[i];
  /* rails start from wherever the camera really is now (tracking stops and reframing move it), so a move never jumps */
  const rp = A0.rail && A0.rail.map(V), rl = A0.lookRail && A0.lookRail.map(V); if (rp && i > 0) { rp[0].copy(view.pos); rl[0].copy(view.look); }
  game.rail = A0.rail ? { pos: new THREE.CatmullRomCurve3(rp), look: new THREE.CatmullRomCurve3(rl), t: 0, T: A0.railTime } : null; game.stopT = 0; if (i === 0) cam.frame.set(0, 0, 0);
  if (A0.cut) { game.cut = { t: 0, phase: 'out', A: A0 }; game.rail = { pos: new THREE.CatmullRomCurve3([view.pos.clone(), V(A0.cut.door)]), look: new THREE.CatmullRomCurve3([view.look.clone(), V(A0.cut.doorLook)]), t: 0, T: 1.5 }; }
  else if (A0.key) setLights(A0, false);
  game.blowAt = A0.blow ? 0.15 : null;
  const used = new Set();
  for (const w of A0.wave) {
    // a free man of the right kind: prefer one out of sight, then one who fell in an earlier area
    const cands = men.filter(m => m.file === w.file && !used.has(m));
    const m = cands.find(m => !m.g.visible) || cands.find(m => m.area !== i && !m.alive) || cands[0];
    used.add(m); spawn(m, w);
  }
}
function goAttract() { ATTRACT = true; $('title').classList.add('on'); document.body.classList.add('attract', 'menu'); perf.t = 0; restart(); }
/* 0.19.0 pause: Esc, P or the Pause button on touch; also when the window is hidden. The clock, the sounds and the music all stop */
function pause() { if (ATTRACT || DEMO || MANUAL || game.paused || game.results) return; game.paused = true; aim.held = aim.down = false; player.coverWant = false; $('pause').classList.add('on'); document.body.classList.add('menu'); AC.suspend(); if (music) music.pause(); }
function resume() { if (!game.paused) return; game.paused = false; $('pause').classList.remove('on'); document.body.classList.remove('menu'); AC.resume(); if (music && SET.music) music.play().catch(() => {}); last = performance.now(); }
/* sheets open over the title or the pause screen; Back or Esc closes the one on top */
function sheet() { const s = document.querySelector('.sheet.on'); if (!s) return false; s.classList.remove('on'); return true; }
window.__sheet = sheet;
function applySet() { document.body.classList.toggle('sinden', SET.border); document.body.classList.toggle('noxh', !SET.cross); master.gain.value = MUTE || !SET.sound ? 0 : 0.9; if (music && !SET.music) music.pause(); else if (music && !game.paused) music.play().catch(() => {}); for (const b of document.querySelectorAll('[data-set]')) b.textContent = SET[b.dataset.set] ? 'On' : 'Off'; }
applySet();
document.addEventListener('click', e => { const q = s => e.target.closest && e.target.closest(s); let b;
  if ((b = q('.wp'))) { setMode(b.dataset.m); b.blur(); startGame(); setAim(e.clientX || innerWidth / 2, e.clientY || innerHeight / 2); }
  else if ((b = q('[data-open]'))) { sheet(); const s = $(b.dataset.open); s.classList.add('on'); s.querySelector('.scroll').scrollTop = 0; }
  else if (q('[data-back]')) sheet();
  else if ((b = q('[data-set]'))) { const k = b.dataset.set; SET[k] = !SET[k]; try { localStorage.setItem('dmh-' + k, SET[k] ? '1' : '0'); } catch (x) {} applySet(); if (k === 'music' && SET.music) startMusic(); }
  else if (q('#pRes')) resume(); else if (q('#pz')) pause(); else if (q('#pAgain')) { resume(); startGame(); } else if (q('#pQuit')) { resume(); goAttract(); } });
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
if (TOUCH) { $('nHow').textContent = 'Arcade speed. Tap the edge of the screen to reload.'; $('hAim').textContent = 'Tap to shoot. Six rounds in the cylinder.'; $('hRel').textContent = 'Tap the edge of the screen. On Easy, the gun reloads itself.'; $('rlH').textContent = 'Tap The Edge Of The Screen'; }
function startGame() {
  ATTRACT = false; $('title').classList.remove('on'); document.body.classList.remove('attract', 'menu'); restart();
  if (+(Q.get('from') || 0) > 0) { game.intro = 0; game.actioned = true; return; }   /* a ?from= link starts straight at that stop (the bank's own walk-in and card play instead of the saloon intro) */
  /* intro: the camera drops in from the balcony end of the room onto the first stop while the stage card shows */
  const A0 = AREAS[0], p1 = V(A0.pos), l1 = V(A0.look);
  game.rail = { pos: new THREE.CatmullRomCurve3([new THREE.Vector3(p1.x + 1.4, 3.7, Math.min(p1.z + 0.6, ROOM.z1 - 0.4)), p1.clone().add(new THREE.Vector3(0.6, 0.9, 0.3)), p1]), look: new THREE.CatmullRomCurve3([l1.clone().add(new THREE.Vector3(0, -1.6, 4)), l1.clone().add(new THREE.Vector3(0, -0.6, 1)), l1]), t: 0, T: 2.6 };
  game.intro = 3.4; game.actioned = false; $('stagecard').classList.add('on'); sfx('lever1', 0.6);
}
function restart() {
  player.lives = T.lives; player.rounds = T.rounds; game.score = 0; game.combo = 1; game.hitsRow = 0; game.weapon = 'revolver'; game.rifle = 0;
  game.results = false; hud.results(false); game.stats = newStats(); game.log = [];
  for (const b of breakables) { b.alive = true; b.g.visible = true; if (b.extra) b.extra.visible = true; if (b.spark) b.spark.visible = true; }
  for (const l of lampLights) { l.dead = false; l.s.visible = true; for (const q of l.pools) q.visible = true; }
  for (const h of holes) scene.remove(h); holes.length = 0;
  for (const f of fx) scene.remove(f.o); fx.length = 0;
  for (const s of sticks) scene.remove(s.m); sticks.length = 0;
  for (const m of men) { m.state = 'off'; m.alive = false; m.g.visible = false; m.area = -1; }
  game.cut = null; fadeEl.style.opacity = 0; game.cardT = 0; vault.open = vault.want = 0; trainFx.smokeT = 0; if (vault.piv) vault.piv.rotation.y = 0; homeLights();
  $('stagecard').innerHTML = '<small>Stage 1</small><b>The Gilded Spur</b>';
  /* ?from=N starts at stop N (for testing a later stop): the camera waits at the stop before it */
  const F = clamp(+(Q.get('from') || 0), 0, AREAS.length - 1), P0 = AREAS[Math.max(0, F - 1)];
  view.pos.copy(V(P0.pos)); view.look.copy(V(P0.look)); if (F > 0 && P0.key) setLights(P0, true);
  hud.lives(); hud.score(); hud.combo(); hud.cyl(); hud.reload(false);
  startArea(F);
}

// ---------- main loop ----------
let last = performance.now();
function tick(dtReal) {
  dtReal = Math.min(dtReal, 0.05);
  for (let i = pops.length - 1; i >= 0; i--) if ((pops[i].t -= dtReal) <= 0) { pops[i].d.remove(); pops.splice(i, 1); }
  if (game.stop > 0) { game.stop -= dtReal; return; }
  game.slow = lerp(game.slow, game.slowTarget, 1 - Math.exp(-dtReal * 6));
  const dt = dtReal * game.slow;
  game.t += dtReal; game.areaT += dt; game.u.value = game.t;
  if (DEMO || ATTRACT) botThink(dtReal);
  if (game.intro > 0) {   /* stage card, then Action!: nobody moves until it's over */
    game.intro -= dtReal; game.areaT = 0;
    if (game.intro < 0.9 && !game.actioned) { game.actioned = true; $('stagecard').classList.remove('on'); hud.stamp(true, 'Action!'); sfx('sa_cock', 0.9); }
    if (game.intro <= 0) hud.stamp(false);
  }
  updateCut(dtReal);
  // the Winchester fires while the trigger is held
  game.fireCool -= dtReal;
  if (!DEMO && aim.held && game.weapon === 'rifle' && !aim.out && game.fireCool <= 0) shoot(aim.x, aim.y);
  if (COVER) {
    if (aim.down && aim.out) { aim.outT += dtReal; if (aim.outT > 0.3) player.coverWant = true; } else if (aim.outT > 0.3 && !aim.down) { aim.outT = 0; player.coverWant = false; }
    const was = player.cover; player.cover = clamp(player.cover + (player.coverWant ? 1 : -1) * dtReal / T.coverTime, 0, 1);
    if (was < 0.5 && player.cover >= 0.5) { reload(); duckF.frequency.setTargetAtTime(900, AC.currentTime, 0.05); }
    if (was >= 0.5 && player.cover < 0.5) duckF.frequency.setTargetAtTime(20000, AC.currentTime, 0.05);
  }
  player.invuln = Math.max(0, player.invuln - dt);
  for (const e of men) updateEnemy(e, dt);
  updateSticks(dt); updateBank(dt, dtReal); updateTrain(dt);
  for (const d of streetDoors) { let want = 0; for (const e of men) { const w = e.w; if (!w || w.enter !== 'doors' || e.area !== game.area || Math.abs(w.from[0] - d.cx) > 0.8 || Math.abs(w.from[1] - d.z) > 0.8 || Math.abs((w.y || 0) - d.y) > 1.2) continue;
      if ((e.state === 'wait' && game.areaT > w.at - 0.35) || (e.state === 'walk' && e.t < 1.2)) want = 1; }
    d.open = lerp(d.open, want, 1 - Math.exp(-dt * (want ? 10 : 2))); d.piv.rotation.y = -d.open * 1.55; }
  for (const d of doors) { let near = 0; for (const e of men) if (e.g.visible && Math.abs(e.g.position.z - ROOM.z0) < 1 && Math.abs(e.g.position.x - (d.piv.position.x + d.sd * 0.55)) < 1.6) near = 1; if (Math.abs(camera.position.z - ROOM.z0) < 3.2 && Math.abs(camera.position.x - (d.piv.position.x + d.sd * 0.55)) < 2) near = -1;   /* the camera pushes them outward on its way into the street */ d.open = lerp(d.open, near, 1 - Math.exp(-dt * (near ? 9 : 2.5))); d.piv.rotation.y = d.sd * (-0.12 - d.open * 1.2 + Math.sin(game.t * 7) * 0.05 * d.open); }
  for (const L of flashPool) { L.userData.t = Math.max(0, L.userData.t - dt); L.intensity = L.userData.t > 0 ? 30 * Math.min(1, L.userData.t / 0.07) : 0; }
  for (let i = fx.length - 1; i >= 0; i--) { const f = fx[i]; if (f.keep && f.o.parent !== scene) { fx.splice(i, 1); continue; }   /* a dropped gun back in a respawned man's hand: stop its physics (it flung pistols around in later areas) */
    f.t += dt; const k = Math.min(1, f.t / f.life); f.up(f, k, dt); if (k >= 1 && !f.keep) { scene.remove(f.o); fx.splice(i, 1); } }
  for (const l of lampLights) if (!l.dead) { const fl = 0.88 + Math.sin(game.t * 9 + l.ph) * 0.05 + Math.sin(game.t * 23 + l.ph * 2) * 0.04; l.L.intensity = l.base * fl; l.s.material.opacity = fl; for (const q of l.pools) q.material.opacity = q.userData.op * fl; }
  for (const b of breakables) if (b.spark && b.alive) { b.spark.scale.setScalar(0.35 + 0.2 * Math.sin(game.t * 6)); b.spark.material.opacity = 0.5 + 0.5 * Math.sin(game.t * 6); }
  if (motes) { const a = motes.geometry.attributes.position; for (let i = 0; i < a.count; i++) { let y = a.getY(i) + Math.sin(game.t * 0.3 + i) * 0.0008 + 0.0004; if (y > 4.5) y = 0.2; a.setY(i, y); } a.needsUpdate = true; }
  // area flow: clear, then ride the rail to the next stop; after the last, the results card
  if (game.cleared && !game.results) {
    game.clearT += dtReal;
    if (game.clearT > 1.1 && game.slowTarget < 1) game.slowTarget = 1;
    const last = game.area === AREAS.length - 1 || !!AREAS[game.area + 1].stage;   /* the end of each stage gets its stamp before the walk to the next */
    if (last && game.clearT > 0.9 && !game.stamped) { game.stamped = true; hud.stamp(true, 'Stage Clear'); sfx('sa_cock', 0.5); }
    if (game.clearT > (last ? 2.8 : 0.45)) {
      if (game.area < AREAS.length - 1) startArea(game.area + 1);
      else { game.results = true; game.resultsT = 0; hud.stamp(false); hud.results(true); }
    }
  }
  if (game.results) { game.resultsT += dtReal; if ((DEMO || ATTRACT) && game.resultsT > 6) restart(); else if (!DEMO && !ATTRACT && game.resultsT > 12) goAttract(); }
  // camera: ride the rail (eased, with a walking bob), then hold at the stop
  if (game.rail) {
    const r = game.rail; r.t += dt; const u = sstep(clamp(r.t / r.T, 0, 1));
    view.pos.copy(r.pos.getPoint(u)); view.look.copy(r.look.getPoint(u));
    const walk = Math.sin(u * Math.PI); view.pos.y += Math.abs(Math.sin(r.t * 7.5)) * 0.035 * walk; view.pos.x += Math.sin(r.t * 3.75) * 0.02 * walk;
    if (r.t >= r.T) game.rail = null;
    /* bank into the turn: roll with how fast the view is swinging, like a camera operator leaning into a whip pan */
    const yaw = Math.atan2(view.look.x - view.pos.x, view.look.z - view.pos.z); if (cam.yaw != null && dt > 0) { let dy = yaw - cam.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); cam.rollT = clamp(-dy / dt * 0.035, -0.07, 0.07); } cam.yaw = yaw;
    cam.frame.copy(view.look);
  } else {
    cam.yaw = null; cam.rollT = 0; game.stopT = (game.stopT || 0) + dt; if (cam.frame.lengthSq() < 1e-6) cam.frame.copy(view.look);
    const A = AREAS[game.area];
    /* tracking stops: the camera keeps creeping while the fight plays, instead of freezing */
    if (A.drift) view.pos.lerpVectors(cam.v1.fromArray(A.pos), cam.v2.fromArray(A.drift), sstep(clamp(game.stopT / (A.driftT || 9), 0, 1)));
    /* reframe toward the action: the view leans a little toward the men who are up, the way Virtua Cop re-frames on attackers */
    cam.want.fromArray(A.look); let n = 0; cam.v1.set(0, 0, 0);
    for (const e of men) if (e.alive && e.hostile && e.g.visible && e.area === game.area && /aim|settle|walk|rise|throwing/.test(e.state)) { cam.v1.add(e.bones.Spine02.getWorldPosition(cam.v2)); n++; }
    if (n) cam.want.lerp(cam.v1.divideScalar(n), 0.2);
    cam.frame.lerp(cam.want, 1 - Math.exp(-dt * 1.8)); view.look.copy(cam.frame);
  }
  cam.roll += (cam.rollT - cam.roll) * (1 - Math.exp(-dt * 6));
  const c = player.cover, ce = sstep(c);
  camera.position.copy(view.pos); camera.position.y -= ce * 0.74; camera.position.z += ce * 0.12;
  player.kick = Math.max(0, player.kick - dtReal * 7); player.shake = Math.max(0, player.shake - dtReal * 2.2);
  const sh = player.shake * player.shake;
  const st = performance.now() / 1000, w1 = Math.sin(st * 41) + Math.sin(st * 67) * 0.5, w2 = Math.sin(st * 53 + 1) + Math.sin(st * 31 + 2) * 0.5;
  camera.position.x += Math.sin(game.t * 1.1) * 0.005 + w1 * sh * 0.04;
  camera.position.y += Math.sin(game.t * 1.7) * 0.003 + w2 * sh * 0.035;
  const look = view.look.clone(); look.y += player.kick * 0.25 - ce * 0.9; look.x += ce * 0.6;
  camera.lookAt(look); camera.rotateZ(ce * 0.05 + cam.roll + w1 * sh * 0.008);
  camera.updateMatrixWorld(); camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
  game.hurt = Math.max(0, (game.hurt || 0) - dtReal * 1.6); grade.uniforms.hurt.value = 0;
  grade.uniforms.slow.value = 1 - game.slow;
  if (!POST) { const sl = Math.max(0, 1 - game.slow); /* Jacob ruling: no red damage screen, ever */ game.justT = Math.max(0, (game.justT || 0) - dtReal); justEl.style.opacity = game.justT > 0 && ((game.justT * 6) | 0) % 2 === 0 ? '1' : '0';  }
}
function render() { headlight.position.copy(camera.position).add(_hl.set(0.3, 0.6, 0).applyQuaternion(camera.quaternion)); if (POST) composer.render(); else renderer.render(scene, camera); drawRings(); }
/* one soft light from the player's side lights every man who faces the camera (it replaces a light per man) */
const headlight = new THREE.PointLight(0xffd6a8, 14, 16, 1.4); const _hl = new THREE.Vector3();
const perf = { ema: 1 / 60, t: 0 };
/* ?fps: live frame rate, resolution and graphics chip in the corner; an Intel chip on a laptop is flagged either way */
const GPU = (() => { const g = renderer.getContext(), e = g.getExtension('WEBGL_debug_renderer_info'); return e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : ''; })();
const gpuName = (GPU.match(/(RTX|GTX|Radeon|Intel|Apple|Adreno|Mali)[^,()]*/i) || [GPU.slice(0, 32)])[0].trim();
const fpsEl = (Q.has('fps') || (/Intel/i.test(GPU) && !TOUCH)) ? Object.assign(document.createElement('div'), { id: 'fps' }) : null;
if (fpsEl) document.body.appendChild(fpsEl);
function adapt(dt) {
  if (fpsEl) fpsEl.textContent = `${Math.round(1 / perf.ema)} FPS  ·  ${Math.round(DPR * 100)}% Res  ·  ${gpuName}${/Intel/i.test(GPU) ? '  ·  Slow Chip: Set This Browser To High Performance' : ''}`;
  perf.age = (perf.age || 0) + dt; if (perf.age < 3) return;   /* skip the load-time stutter */
  /* 0.16.2 (no frame lock): the average is time based (about 1/3 s whatever the frame rate), and the target follows the screen.
     The screen's own refresh interval is the shortest frame seen lately; resolution drops when frames run 25% over it or over
     10 ms (100 fps, the PC target), whichever is longer, so a 60 Hz screen is never mistaken for a slow GPU */
  const fd = Math.min(dt, 0.05); perf.ema += (fd - perf.ema) * (1 - Math.exp(-fd / 0.33)); perf.t += dt;
  perf.vs = Math.min((perf.vs ?? fd) + dt * 0.002, fd);
  if (perf.t < 1.5) return;
  const hi = Math.max(perf.vs * 1.25, 0.010), lo = perf.vs * 1.1;
  let n = DPR; if (perf.ema > hi && DPR > 0.6) n = Math.max(0.6, DPR - 0.15); else if (perf.ema < lo && DPR < DPR_MAX) n = Math.min(DPR_MAX, DPR + 0.1);
  if (n !== DPR) { DPR = n; resize(); perf.t = 0; } else perf.t = 1;
}

function frame(now) {
  requestAnimationFrame(frame);
  /* 0.16.1 (Jacob, 21 Dec 2026: "30 fps??!?"): no frame lock. The 60 fps cap gave ~55 on a 165 Hz screen and fell to 30 whenever a
     frame missed its slot; the game now draws on every screen refresh (100+ fps on the RTX), with every motion timed by the real frame time */
  const dt = (now - last) / 1000; last = now;
  if (!MANUAL) { if (!game.paused) tick(dt); render(); if (ATTRACT || DEMO) adapt(dt); }   /* resolution is settled during the title, never mid-fight */
}

// ---------- arcade conversion ----------
const lowTexCache = new Map(), arcMatCache = new Map();
function lowTex(t, size, boost = true) {
  if (!t || !t.image) return t || null;
  if (lowTexCache.has(t.uuid + boost)) return lowTexCache.get(t.uuid + boost);
  const img = t.image, w = img.width || img.videoWidth, h = img.height || img.videoHeight; if (!w) return t;
  const S = Math.min(size, w), c = document.createElement('canvas'); c.width = S; c.height = Math.max(1, Math.round(S * h / w));
  const x = c.getContext('2d'); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
  /* shrink in two steps so the blotchy noise averages out instead of aliasing */
  const m = document.createElement('canvas'); m.width = Math.min(w, S * 2); m.height = Math.max(1, Math.round(m.width * h / w)); const mx = m.getContext('2d'); mx.imageSmoothingQuality = 'high'; mx.drawImage(img, 0, 0, m.width, m.height);
  x.drawImage(m, 0, 0, c.width, c.height);
  const d = x.getImageData(0, 0, c.width, c.height), a = d.data;
  if (boost) for (let i = 0; i < a.length; i += 4) {
    let r = a[i], g = a[i + 1], b = a[i + 2]; const l = 0.3 * r + 0.59 * g + 0.11 * b;
    r = l + (r - l) * 1.25; g = l + (g - l) * 1.25; b = l + (b - l) * 1.25;            /* richer colour */
    r = (r - 128) * 1.08 + 128; g = (g - 128) * 1.08 + 128; b = (b - 128) * 1.08 + 128; /* a touch more contrast */
    a[i] = Math.min(255, Math.max(0, r)); a[i + 1] = Math.min(255, Math.max(0, g)); a[i + 2] = Math.min(255, Math.max(0, b));
  }
  x.putImageData(d, 0, 0);
  const n = new THREE.CanvasTexture(c); n.flipY = t.flipY; n.wrapS = t.wrapS; n.wrapT = t.wrapT; n.repeat.copy(t.repeat); n.offset.copy(t.offset); n.colorSpace = t.colorSpace; n.channel = t.channel; n.anisotropy = PC ? 16 : 4;
  lowTexCache.set(t.uuid + boost, n); return n;
}
function arcadeMat(m) {
  if (!m || !m.isMeshStandardMaterial) return m;
  if (arcMatCache.has(m.uuid)) return arcMatCache.get(m.uuid);
  const tiled = m.userData.tiled || (m.map && (m.map.repeat.x > 1.5 || m.map.repeat.y > 1.5));   /* the bank tiles by geometry, so it says so */
  /* simple but CLEAN (Jacob, 20 Dec): keep the arcade lighting and colour, never shrink textures until signs and windows smear. PC keeps full detail up to 2048. */
  const TX = PC ? 2048 : 512;
  /* 0.16.0 asset pass: tiled ground and wall textures keep their own colour; the saturation boost turned the street dirt into red blotches */
  const n = new THREE.MeshLambertMaterial({ map: lowTex(m.map, TX, !tiled), color: m.color, emissive: m.emissive, emissiveMap: lowTex(m.emissiveMap, TX), emissiveIntensity: m.emissiveIntensity,
    transparent: m.transparent, opacity: m.opacity, alphaTest: m.alphaTest, side: m.side, depthWrite: m.depthWrite, vertexColors: m.vertexColors, flatShading: ARCADE_FLAT, clippingPlanes: m.clippingPlanes, fog: m.fog });
  n.userData = m.userData; arcMatCache.set(m.uuid, n); return n;
}
function arcadeize(root) { root.traverse(o => { if (!o.isMesh || !o.material) return; o.material = Array.isArray(o.material) ? o.material.map(arcadeMat) : arcadeMat(o.material); }); }

// ---------- boot ----------
async function boot() {
  resize(); addEventListener('resize', resize);
  buildRoom(); makeMotes(); for (const L of flashPool) scene.add(L); scene.add(headlight);
  /* the first Pinkerton's Mixamo rig came out broken twice (fused fingers, bad skinning: Jacob "all messed up"): the Heavy, the
     other Pinkerton, takes his places */
  for (const a of AREAS) for (const w of a.wave) if (w.file === 'pinkerton') w.file = 'pinkerton_heavy';
  // the pool: as many of each man as any one area needs
  /* 0.16.0 (Jacob, Review 4: men appear out of nowhere): the pool covers two areas back to back, so a man still on screen (a body
     blinking out, a townsperson running off) is never pulled into the next area and teleported */
  const need = {}; AREAS.forEach((a, i) => { const c = {}; for (const w of [...a.wave, ...(AREAS[i + 1] ? AREAS[i + 1].wave : [])]) c[w.file] = (c[w.file] || 0) + 1; for (const f in c) need[f] = Math.max(need[f] || 0, c[f]); });
  const jobs = []; for (const f in need) for (let i = 0; i < need[f]; i++) jobs.push(makeMan(f));
  await Promise.all([dressRoom(), dressBank(), dressTrain(), loadSfx(), ...jobs]);
  game.stats = newStats();
  hud.lives(); hud.score(); hud.cyl(); setAim(innerWidth / 2, innerHeight * 0.45);
  if (ARCADE) { arcadeize(scene);
    /* arcade lighting is bright and even: lift the fill so every man and prop reads, the way Model 2 games were lit */
    scene.traverse(o => { if (o.isHemisphereLight) o.intensity *= 2.4; else if (o.isDirectionalLight) o.intensity *= 2.0; });
    renderer.toneMappingExposure = 1.75; if (scene.fog) scene.fog.density *= 0.5; }
  /* each man gets his own materials with a flash uniform, so the white hit flash lights only him and never recompiles a shader mid-fight */
  for (const e of men) { e.flashU = { value: 0 }; e.g.traverse(o => { if (!o.isMesh || !o.material) return; const one = m => { const n = m.clone(); n.onBeforeCompile = sh => { sh.uniforms.uFlash = e.flashU; sh.fragmentShader = 'uniform float uFlash;\n' + sh.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\n  gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(1.0), uFlash);'); }; n.customProgramCacheKey = () => 'flash1'; return n; }; o.material = Array.isArray(o.material) ? o.material.map(one) : one(o.material); }); }
  scene.updateMatrixWorld(true);   // everything placed, so rays see it before the first frame renders
  // warm-up: one of every effect, and every man drawn once (textures only reach the GPU the first time something is drawn,
  // and every shader compiles on first use: either is a 150 ms stall mid-fight)
  { const p = new THREE.Vector3(0, 1.2, -5), n = new THREE.Vector3(0, 0, 1);
    muzzleFlash(p, 0.5); impactHit(p); smokePuff(p, 0.3); dust(p, 0.3); splinters(p, n, 2); splinters(p, n, 2, glassM, 0.03); splinters(p, n, 2, bloodM, 0.02); splinters(p, n, 2, paneShardM, 0.03); sparks(p, 2); blood(p, n, 1);
    for (const t of ['kx_fire', 'kx_smoke', 'scorch_01']) { const s = sprite(t, 0xffffff); s.position.copy(p); addFx(s, 1, () => {}); }
    const st = new THREE.Mesh(stickGeo, stickM); st.position.copy(p); addFx(st, 1, () => {}); }
  men.forEach((e, i) => { e.g.visible = true; e.g.position.set(-3 + i * 0.8, 0, -5); });
  camera.position.copy(view.pos); camera.lookAt(view.look); camera.updateMatrixWorld();
  /* draw EVERYTHING once, street included: textures reach the GPU on first draw, and an unseen street prop would otherwise upload mid-stage (a 137 ms hitch) */
  const culled = []; scene.traverse(o => { if (o.isMesh && o.frustumCulled) { o.frustumCulled = false; culled.push(o); } });
  renderer.compile(scene, camera); if (POST) composer.render(); else renderer.render(scene, camera);
  for (const o of culled) o.frustumCulled = true;
  for (const f of fx) scene.remove(f.o); fx.length = 0;
  men.forEach(e => { e.g.visible = false; });
  renderer.shadowMap.needsUpdate = true;   /* draw the room's shadows once, now that it is all placed */
  /* ...and do it NOW, behind the loading screen: on the first frame of the fight it compiled 4 shadow shaders and cost a 35 ms stutter */
  renderer.render(scene, camera);
  if (Q.has('from')) restart(); else startArea(0);
  $('load').style.opacity = 0; setTimeout(() => $('load').remove(), 700);
  window.__dm = { THREE, scene, streetDoors, solids, breakables, sticks, tick, render, game, player, men, enemies: men, aim, setAim, shoot, reload, camera, renderer, AREAS, restart, startGame, hud, pause, ready: true };
  requestAnimationFrame(frame);
}
boot().catch(e => { $('load').innerHTML = 'Load Error<small>' + e.message + '</small>'; console.error(e); });
