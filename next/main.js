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
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { clone as skClone } from 'three/addons/utils/SkeletonUtils.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { createLook } from '../lib/jss-look.js';
import { createRagdolls } from '../lib/jss-ragdoll.js';
import { createFx } from '../lib/jss-fx.js';
import { createStill, keepWear, skipDarkLights } from '../lib/still.js';
import { createPoser, tidySleeves } from '../lib/jss-pose.js';
import { createNav } from '../lib/jss-nav.js';
import { createHeld } from './held.js?v=0.29.1';
import { computeBoundsTree, acceleratedRaycast } from '../lib/three-mesh-bvh/three-mesh-bvh.js';

const VERSION = '0.29.1';
const Q = new URLSearchParams(location.search);
const DEMO = Q.has('demo') || /showcase/.test(location.hash), MANUAL = Q.has('manual'), MUTE = Q.has('mute');
/* arcade flow: the page opens in attract mode (title over the demo playing itself); a shot starts the game */
let ATTRACT = !DEMO && !MANUAL;
if (ATTRACT) { document.getElementById('title').classList.add('on'); document.body.classList.add('attract', 'menu'); } else document.body.classList.remove('menu');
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

/* 0.20.0 guns you pick up by shooting them (one trigger, no switching): each replaces the revolver until it runs dry, then the revolver comes back.
   Winchester: hold the trigger. Coach Gun: a wide blast that takes everyone in it. Dynamite: your next three shots throw a stick that goes off where you aimed. */
const GUNS = {
  rifle:    { name: 'Winchester', tag: 'Rifle', n: 18, rate: 0.14, auto: true, kick: 0.5 },
  shotgun:  { name: 'Coach Gun', tag: 'Shells', n: 8, rate: 0.42, kick: 1.0 },
  dynamite: { name: 'Dynamite', tag: 'Sticks', n: 3, rate: 0.55, kick: 0.15 },
};
// ---------- renderer, scene, camera ----------
const canvas = document.getElementById('c');
/* arcade path by default: one straight render with the canvas's own MSAA, no post stack (it cost 3x the scene itself);
   ?post brings back bloom and the shader grade for capture on a strong GPU */
const POST = Q.has('post');
/* ?arcade: every model converted to one look, the Model 2 way: Gouraud (Lambert) shading, one small cleaned colour texture each,
   no normal or shine maps, the same colour treatment for everything. ?arcade=flat adds faceted flat shading. */
/* 0.20.0 film look (PC): full surface detail (normal and shine maps), real moving shadows, the studio's shared picture finish. ?arcade shows the old look for comparison */
const FILM = PC && !Q.has('arcade') && !Q.has('classic') && !POST;
const ARCADE = !FILM && !Q.has('classic'), ARCADE_FLAT = Q.get('arcade') === 'flat';   /* the arcade look is the default; ?classic for the old one */
const justEl = document.getElementById('justice');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: !POST && !FILM, powerPreference: 'high-performance', preserveDrawingBuffer: MANUAL });
/* resolution adapts to the device: start near 1 pixel per screen point, drop if frames run long, climb back if there is room */
const DPR_MAX = Math.min(devicePixelRatio, TOUCH ? 1.25 : PC ? 2 : 1.5);
let DPR = DPR_MAX;
renderer.setPixelRatio(DPR);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
/* the room never moves, so its shadows are drawn once at load, not every frame (they were 3/4 of the frame); the men get blob shadows */
renderer.shadowMap.autoUpdate = FILM;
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

const LOOK = FILM ? createLook({ R: renderer, S: scene, cam: camera, mood: { tone: THREE.ACESFilmicToneMapping, exposure: 1.25, bloom: [0.32, 0.55, 1.0], saturation: 1.04, contrast: 1.05, vignette: 0.24, grain: 0.02,
  ao: { radius: 0.7, strength: 0.8, far: 60 }, wear: { photos: true, rough: 0.25, dirt: 0.1, size: 1.1, scuff: 0, dent: 0 } } }) : null;
/* the sky dome travels with the camera: at a fixed spot its far side passed the end of the view and left a black hill */
const STILL_ON = !!LOOK && !Q.has('nostill'); if (STILL_ON) { keepWear(); skipDarkLights(); } let STILL = null;   /* 0.24.1: still scenery drawn in batches, and no work for lights that do not reach a spot. ?nostill turns both off */
let HELD = null; const HANDS = !Q.has('nogun');   /* 0.28.0 the gun you hold, drawn over the finished world (held.js) */
let lampN = 0;   /* a lamp's shadow is the room drawn six more times: every third frame is plenty for it */
const drawAll = dt => { if (STILL) STILL.step(); if (LIT.keyLive && ++lampN % 3 === 0) LIT.key.shadow.needsUpdate = true;  if (SKY.town) { SKY.town.position.set(camera.position.x, 0, camera.position.z); SKY.train.position.copy(SKY.town.position); } if (LOOK) LOOK.render(null, HELD && HELD.draw, dt); else { if (POST) composer.render(); else renderer.render(scene, camera); if (HELD) HELD.draw(); } };
function resize() {
  const w = innerWidth, h = innerHeight; if (HELD) HELD.resize();
  renderer.setPixelRatio(DPR); composer.setPixelRatio(DPR); renderer.setSize(w, h, false); composer.setSize(w, h); if (LOOK) { LOOK.comp.setPixelRatio(DPR); LOOK.comp.setSize(w, h); }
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
/* the loading bar counts real work: every file, prop, man and horse that has arrived, then each warm-up step. It never runs on a timer.
   UNITS is how many pieces a full load has (see __dm.loadUnits); if a later build has more, the bar only moves in smaller steps */
const LOAD = { begun: 0, done: 0, at: 0, on: true, UNITS: 420,
  show(p, text) { if (!this.on) return; this.at = Math.max(this.at, Math.min(1, p)); const el = $('load'); if (!el) return; const b = el.querySelector('i'); if (b) { b.firstElementChild.style.transform = `scaleX(${this.at})`; b.setAttribute('aria-valuenow', Math.round(this.at * 100)); } if (text) { const s = el.querySelector('small'); if (s) s.textContent = text; } },
  start() { if (this.on) this.begun++; },
  tick() { if (this.on) { this.done++; this.show(0.05 + 0.7 * this.done / Math.max(this.UNITS, this.begun)); } },
  /* a warm-up step: move the bar, then let the browser draw it before the heavy work blocks the page */
  step(p, text) { this.show(p, text); return new Promise(ok => { requestAnimationFrame(() => setTimeout(ok)); setTimeout(ok, 120); }); } };
const retryGo = (fn, tries = 4) => fn().catch(e => tries > 1 ? new Promise(r => setTimeout(r, 600 * (5 - tries))).then(() => retryGo(fn, tries - 1)) : Promise.reject(e));
const retry = fn => { LOAD.start(); return retryGo(fn).finally(() => LOAD.tick()); };
/* 0.16.0 asset pass: on PC the town's buildings and street props load from models/hd/ (same meshes, 1024 px textures instead of 512),
   so signs, planks and brickwork stay sharp at 1080p */
const HD = new Set(['bank', 'barrels', 'cactus', 'covered_wagon', 'crates', 'general_store', 'hay_bales', 'hitching_post', 'horse', 'lantern', 'outhouse', 'poker_table', 'saloon', 'sheriff_office', 'stagecoach', 'telegraph_pole', 'wanted_board', 'water_tower', 'water_trough', 'chandelier', 'cash_register', 'iron_gate', 'gothic_cabinet', 'drawer_cabinet', 'bank_desk', 'bench', 'wall_clock', 'oil_lamp', 'strongbox', 'gold_crate', 'vintage_cabinet', 'locomotive', 'boxcar', 'boulder', 'boulders', 'log_pile', 'logs', 'shrub', 'wood_crate', 'barrel', 'midnight']);
const HDONLY = new Set(['midnight', 'bar_set', 'coach_gun', 'dynamite', 'wall_set']);
/* crates_old_west: the crates without the year 1926 stencilled on them */
const loadGLB = n => (gcache[n] ||= retry(() => gl.loadAsync(`${A}models/${HDONLY.has(n) || PC && HD.has(n) ? 'hd/' : LO.has(n) ? 'lo/' : ''}${n === 'crates' ? 'crates_old_west' : n}.glb`)));
const texL = new THREE.TextureLoader();
function tex(n, srgb = true, rep = [1, 1]) {
  const t = texL.load(`${A}tex/${n}.webp`); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = PC ? 16 : 8; return t;
}
const fxTex = n => (tcache[n] ||= (() => { const t = texL.load(`${A}fx/${n}.webp`); t.colorSpace = THREE.SRGBColorSpace; return t; })());
const animJSON = (file, kind) => (acache[file + kind] ||= retry(() => fetch(`${A}anim/${file}_${kind}.json`).then(r => r.status >= 500 ? Promise.reject(new Error(r.status)) : r)).then(r => r.ok ? r.json() : null).then(j => j ? j.clips.map(c => THREE.AnimationClip.parse(c)) : []).catch(() => []));

function prep(root, char) {
  root.traverse(o => {
    if (!o.isMesh) return; o.castShadow = !char || FILM; o.receiveShadow = true;
    const m = o.material; if (!m) return;
    if (m.transmission > 0) { if (!m.map && m.color.g > 0.8) m.color.set(0xc79a4a); o.material = new THREE.MeshStandardMaterial({ color: m.color, map: m.map, transparent: true, opacity: m.userData.op || 0.62, roughness: m.userData.op ? 0.12 : 0.3, metalness: 0, depthWrite: false }); o.castShadow = false; }
    o.material.envMapIntensity = char ? 0.4 : 0.7;
    if (char) { o.material.metalness = Math.min(o.material.metalness ?? 0, 0.1); }
  });
}
/* 0.20.0 (Jacob, 23 Dec: individual bottles and items, not groups of them): every bottle, mug and jug is its own target.
   items([[x, name], ...], z, y): one of each along a shelf, turned and nudged a little so no two sit alike */
const KIND = { wine0: 'glass', wine1: 'glass', wine2: 'glass', wine3: 'glass', whiskey: 'glass', flask: 'glass', tonic: 'glass', demijohn: 'glass', mug: 'knock', mug2: 'knock', jug: 'clay', milkjug: 'knock', candle: 'knock', brass: 'knock', vase: 'clay', flowerpot: 'clay' };
let itemSeed = 5; const iR = () => (itemSeed = (itemSeed * 16807) % 2147483647) / 2147483647;
const items = (list, z, y, o = {}) => list.map(([x, n, dz = 0]) => ['set:' + n, { x: x + (iR() - 0.5) * 0.05, z: z + dz + (iR() - 0.5) * 0.05, y, ry: iR() * 6.28, brk: KIND[n], item: n, ...o }]);
// place a model by height (h) or by its longest side (size), optionally stretched along x (len) or z (depth)
/* every bottle, mug and pickup stands on what is really under it: a ray down finds the crate, shelf or ground, so nothing floats or sinks */
let seatN = 0; const seatLast = ([, a], [, b]) => (a.brk ? 1 : 0) - (b.brk ? 1 : 0);   /* furniture first, then what stands on it */
const seats = [], seatRay = new THREE.Raycaster(); seatRay.layers.enable(1);
function seat(p, name) {
  for (; seatN < solids.length; seatN++) solids[seatN].updateWorldMatrix(true, false);
  const y = p.position.y, h = 0.22, X = p.position.x, Z = p.position.z; let hit = null, off = null;
  const at = (x, z) => { seatRay.set(new THREE.Vector3(x, y + h, z), new THREE.Vector3(0, -1, 0)); seatRay.far = 1.7; return nearestSolid(seatRay); }, good = q => q && Math.abs(h - q.distance) < 0.32;
  hit = at(X, Z); if (!good(hit)) find: for (const r of [0.12, 0.24, 0.38]) for (let k = 0; k < 8; k++) { const x = X + Math.cos(k * 0.785) * r, z = Z + Math.sin(k * 0.785) * r, q = at(x, z); if (good(q)) { hit = q; off = [x, z]; break find; } }   /* missed the crate: step sideways onto it */
  if (off) { p.position.x = off[0]; p.position.z = off[1]; }
  if (!hit) { if (y > 0.3) seats.push([name, 'nothing under', +X.toFixed(2), +y.toFixed(2), +Z.toFixed(2)]); return; }
  if (h - hit.distance < -0.32) seats.push([name, 'fell', +(h - hit.distance).toFixed(2), +X.toFixed(2), +y.toFixed(2), +Z.toFixed(2)]);
  p.position.y = hit.point.y + 0.002; p.updateMatrixWorld(true);
}
/* 0.25.0 (Jacob, 24 Dec: the breakables felt off from the rest of the scene): one real bottle per target instead of three stuck together, cloudy old glass you can
   see into, a dark line where the drink stops, a bright rim where the glass turns away, and a shadow on the counter */
const glassC = {}, GLASS = { whiskey: [2.7, 0.5], wine0: [2.3, 0.35], wine1: [2.2, 0.3], wine2: [2.5, 0.1], wine3: [2.2, -0.1], flask: [2.8, 0.25], tonic: [2.2, 0.3], demijohn: [2.2, 0.15] };
function oldGlass(m, n) {
  if (glassC[n]) return glassC[n]; const [k, fill] = GLASS[n] || [2, 0], g = glassC[n] = m.clone(); g.color.setScalar(FILM ? k : k * 0.45); g.transparent = true; g.depthWrite = true; g.side = THREE.FrontSide; g.metalness = 0; g.roughness = 0.62; g.userData.glass = 1;
  g.onBeforeCompile = sh => { sh.uniforms.uFill = { value: fill };
    sh.vertexShader = 'varying float vH;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvH = position.y;');
    sh.fragmentShader = 'uniform float uFill;varying float vH;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', `float rimG = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 2.5), full = smoothstep(0.012, -0.012, vH - uFill);
      outgoingLight *= mix(1.0, 0.62, full); outgoingLight += reflectedLight.indirectDiffuse * rimG * 0.8;
      diffuseColor.a = clamp(mix(0.5, 0.86, full) + rimG * 0.5 + dot(totalSpecular, vec3(0.6)), 0.0, 1.0);
      #include <opaque_fragment>`); };
  g.customProgramCacheKey = () => 'oldglass'; return g;
}
function oldThing(g, n) {
  g.traverse(o => { if (!o.isMesh) return; const m = o.material; if (/Glass/.test(m.name)) o.material = oldGlass(m, n); else if (n === 'jug') m.color.setScalar(0.55); });   /* white china glared next to a lamp */
}
async function place(name, o) {
  LOAD.start();
  let g; if (name.startsWith('set:')) { const q = (await loadGLB('bar_set')).scene.getObjectByName(name.slice(4)).clone(true); oldThing(q, name.slice(4)); g = new THREE.Group(); g.add(q); } else if (name.startsWith('wall:')) { g = new THREE.Group(); g.add((await loadGLB('wall_set')).scene.getObjectByName(name.slice(5)).clone(true)); } else g = (await loadGLB(name)).scene.clone(true); prep(g);
  const b = new THREE.Box3().setFromObject(g), s = b.getSize(new THREE.Vector3());
  const k = o.size ? o.size / Math.max(s.x, s.y, s.z) : o.h ? o.h / s.y : 1; g.scale.setScalar(k); if (o.len) g.scale.x = o.len / s.x;
  if (o.depth) g.scale.z = o.depth / s.z;
  const c = b.getCenter(new THREE.Vector3());
  const piv = new THREE.Group(); g.position.set(-c.x * g.scale.x, -b.min.y * k, -c.z * g.scale.z); piv.add(g);
  piv.position.set(o.x, o.y || 0, o.z); piv.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0); scene.add(piv); piv.updateMatrixWorld(true);
  if (o.item) piv.traverse(m => { m.castShadow = FILM; });   /* phones: the contact shadow under them is enough */
  if (o.brk && !o.hold && (o.item || GUNS[o.brk] || o.brk === 'life')) seat(piv, name);
  LOAD.tick(); return piv;
}

/* a real door over a dark doorway, facing +z; it swings open (toward +z) just before a man whose 'doors' entry starts at it steps out */
const holeM = new THREE.MeshBasicMaterial({ color: 0x0a0705, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
/* Review 3 (Jacob: door almost fixed): an open street door shows a dim lamp-lit room, not a flat black hole */
const doorwayM = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 128; const x = c.getContext('2d');
  x.fillStyle = '#0b0806'; x.fillRect(0, 0, 64, 128);
  const gl = x.createRadialGradient(40, 38, 2, 40, 38, 58); gl.addColorStop(0, 'rgba(150,92,40,0.75)'); gl.addColorStop(0.45, 'rgba(70,40,18,0.45)'); gl.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gl; x.fillRect(0, 0, 64, 128);
  const fl = x.createLinearGradient(0, 92, 0, 128); fl.addColorStop(0, 'rgba(40,26,14,0)'); fl.addColorStop(1, 'rgba(78,50,28,0.9)'); x.fillStyle = fl; x.fillRect(0, 92, 64, 36);
  x.fillStyle = 'rgba(20,12,7,0.85)'; x.fillRect(6, 70, 30, 30);   /* a counter in the shadows */
  { const lg = x.createRadialGradient(40, 32, 0, 40, 32, 9); lg.addColorStop(0, 'rgba(255,190,110,0.8)'); lg.addColorStop(0.35, 'rgba(230,140,70,0.35)'); lg.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = lg; x.fillRect(28, 20, 24, 24); }   /* the lamp */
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
  streetDoors.push({ piv, cx, z, y: y0, w, open: 0 });
}

// ---------- audio (recorded only) ----------
const AC = new (window.AudioContext || window.webkitAudioContext)();
const master = AC.createGain(); master.gain.value = MUTE || !SET.sound ? 0 : 0.9; master.connect(AC.destination);
const duckF = AC.createBiquadFilter(); duckF.type = 'lowpass'; duckF.frequency.value = 20000; duckF.connect(master);
const bufs = {};
const sfxFiles = ['bp1', 'bp2', 'bp3', 'bp4', 'rev_close1', 'rev_close2', 'rev_far1', 'rev_far2', 'rev_far3', 'cyl', 'sa_cock', 'click1', 'click2', 'ricochet1', 'ricochet2', 'ricochet3', 'whiz1', 'whiz2', 'wood', 'metal1', 'metal2', 'glass1', 'creak1', 'creak2', 'shells1', 'marlin1', 'marlin2', 'marlin3', 'lever1', 'lever_cyc', 'dynamite', 'paper', 'train_run', 'train_in', 'train_go', 'train_stop', 'train_couple', 'gallop', 'whinny1', 'whinny2', 'shot_close1', 'shot_close2', 'shot_close3', 'shot_punch1', 'shot_punch2', 'wind', 'thunder'];
function loadSfx() { return Promise.all(sfxFiles.map(n => retry(() => fetch(`${A}sfx/${n}.mp3`).then(r => r.ok ? r.arrayBuffer() : Promise.reject(new Error(r.status)))).then(b => AC.decodeAudioData(b)).then(d => { bufs[n] = d; }).catch(() => {}))); }
function sfx(n, vol = 1, rate = 1, dry = false) {
  const b = bufs[n]; if (!b || MUTE) return;
  const s = AC.createBufferSource(); s.buffer = b; s.playbackRate.value = rate * clamp(0.55 + 0.45 * game.slowTarget, 0.55, 1);
  const g = AC.createGain(); g.gain.value = vol; s.connect(g); g.connect(dry ? master : duckF); s.start();
}
/* 0.20.0 each stage has its own track (saloon, bank, train); one fades out as the next comes in */
let music = null, track = '';
const TRACKS = [[8, 'duel'], [5, 'bank'], [0, 'saloon']];
function fadeOut(m) { let v = m.volume; const id = setInterval(() => { v -= 0.02; if (v <= 0) { clearInterval(id); m.pause(); m.src = ''; } else m.volume = v; }, 60); }
function startMusic() {
  if (MUTE || !SET.music || game.paused) return; const want = TRACKS.find(t => game.area >= t[0])[1]; if (music && track === want) return;
  if (music) fadeOut(music); track = want; music = new Audio(`${A}music/${want}.mp3`); music.loop = true; music.volume = 0.32;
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
  const wallW = wallM([1, 1]), panelW = panelM([1, 1]); wallW.userData.tiled = panelW.userData.tiled = true;
  const trimM = new THREE.MeshStandardMaterial({ color: 0x3a2314, roughness: 0.55 });
  const plankM = rep => new THREE.MeshStandardMaterial({ map: tex('planks_col', true, rep), normalMap: tex('planks_nrm', false, rep), roughnessMap: tex('planks_rgh', false, rep), color: 0x8a6a4e });
  const box = (w, hh, d, m, x, y, z, shadow = true) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, hh, d), m); b.position.set(x, y, z); b.castShadow = shadow; b.receiveShadow = true; scene.add(b); solids.push(b); return b; };
  function wall(len, openings, place) {
    const g = new THREE.Group(); const WT = 0.25, DADO = 1.05; let s = 0;
    /* boards run on unbroken from one piece of wall to the next */
    const slab = (a, b, y0, y1, S) => { const G = new THREE.BoxGeometry(b - a, y1 - y0, WT), uv = G.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (a + uv.getX(i) * (b - a)) / S, (y0 + uv.getY(i) * (y1 - y0)) / S); return G; };
    const seg = (a, b, y0, y1) => { if (b - a < 0.01 || y1 - y0 < 0.01) return;
      if (y0 < DADO) { const yy = Math.min(y1, DADO); const m = new THREE.Mesh(slab(a, b, y0, yy, 1.4), panelW); m.position.set((a + b) / 2, (y0 + yy) / 2, 0); g.add(m); }
      if (y1 > DADO) { const yy = Math.max(y0, DADO); const m = new THREE.Mesh(slab(a, b, yy, y1, 2.2), wallW); m.position.set((a + b) / 2, (yy + y1) / 2, 0); g.add(m); }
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
  const glassM = new THREE.MeshStandardMaterial({ userData: { flake: true }, color: 0x9fb4c8, roughness: 0.15, metalness: 0, transparent: true, opacity: 0.22, depthWrite: false });
  for (const w of [winL, winR]) {
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(w.b - w.a, w.top - w.sill), glassM); pane.position.set(x0 + (w.a + w.b) / 2, (w.top + w.sill) / 2, z0 + 0.02); scene.add(pane);
    const bars = new THREE.Group(); for (const [bw, bh] of [[0.05, w.top - w.sill], [w.b - w.a, 0.05]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, 0.05), trimM); bars.add(b); }
    bars.position.copy(pane.position); scene.add(bars);
    const brk = { g: pane, extra: bars, kind: 'pane', alive: true, box: new THREE.Box3().setFromObject(pane).expandByScalar(0.03) }; breakables.push(brk); panes.push(brk);
  }
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(W, D), plankM([W / 2, D / 2])); ceil.rotation.x = Math.PI / 2; ceil.position.set(0, h, (z0 + z1) / 2); ceil.castShadow = true; scene.add(ceil);   /* it casts: the moon used to slip in over the front wall and streak the beams */
  const beamM = new THREE.MeshStandardMaterial({ map: tex('planks_col', true, [0.3, 3]), color: 0x4a2e1c, roughness: 0.7 });
  for (let z = z0 + 1.6; z < z1; z += 2.6) box(W, 0.28, 0.24, beamM, 0, h - 0.14, z, false);
  for (const x of [-3.6, 3.6]) for (const z of [-9.4]) {   // (the mid-room posts came out: they stood in the rail's line of fire)
 box(0.26, h, 0.26, beamM, x, h / 2, z); }
  { const L = [], zm = (z0 + z1) / 2;
    for (let x = x0 + 0.5; x < x1; x += 0.8) L.push([D, 0.13, 0.09, x, h - 0.065, zm, 'z']);   /* joists under the boards */
    for (const sx of [-1, 1]) { const X = sx * (x1 - 0.17); L.push([D, 0.2, 0.09, X, h - 0.38, zm, 'z'], [D, 0.07, 0.06, X, 2.72 + 0.62, zm, 'z'], [D, 0.16, 0.05, sx * (x1 - 0.145), 0.08, zm, 'z']);   /* a plate under the ceiling, a picture rail, a skirting board */
      for (let z = z0 + 1.6; z < z1; z += 2.6) { if (sx < 0 ? Math.abs(z + 7.2) < 0.2 : Math.abs(z + 9.8) < 0.2) continue; L.push([h, 0.15, 0.2, sx * (x1 - 0.19), h / 2, z, 'y'], [1.15, 0.12, 0.12, sx * (x1 - 0.62), h - 0.66, z, 'x', -sx * 0.79]); } }   /* a post under each beam with a brace; none across the side window or door */
    /* frames round the side window and the side door, and the window's bars */
    for (const [sx, a, b, lo, hi] of [[-1, -7.8, -6.2, 1.1, 3.0], [1, -10, -8.6, 0, 2.6]]) { const X = sx * (x1 - 0.145), m = (a + b) / 2, H = hi - lo; L.push([H, 0.06, 0.13, X, lo + H / 2, a - 0.06, 'y'], [H, 0.06, 0.13, X, lo + H / 2, b + 0.06, 'y'], [b - a + 0.42, 0.17, 0.09, X, hi + 0.08, m, 'z']); if (lo) L.push([b - a + 0.36, 0.07, 0.16, X - sx * 0.02, lo - 0.03, m, 'z'], [b - a, 0.05, 0.05, sx * x1, lo + H / 2, m, 'z'], [H, 0.05, 0.05, sx * x1, lo + H / 2, m, 'y']); }
    timbers(L, timberM(0x7a5236, 0.95)); }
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
  /* 0.20.0 moonlight with real shadows, over the street or over the train. Indoors it only goes dark: a changing light count recompiles every material */
  if (FILM) { const m = new THREE.SpotLight(0xa9c0ff, 0, 0, 0.9, 0.35, 0); m.castShadow = true; m.shadow.mapSize.setScalar(2048); m.shadow.bias = -0.0005; m.shadow.normalBias = 0.03; m.shadow.camera.near = 4; m.shadow.camera.far = 150; scene.add(m, m.target); LIT.moon = m; moon.shadow.autoUpdate = false; moon.shadow.needsUpdate = true; }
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
function moonlit(m, k = 0.4) { if (FILM) k *= 0.3; m.emissive = new THREE.Color(0x56688f); m.emissiveMap = m.map || null; m.emissiveIntensity = k; return m; }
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
  const G = FILM ? 'town' : 'street', dirt = new THREE.MeshStandardMaterial({ map: tex(G + '_col', true, [40, 27]), normalMap: tex(G + '_nrm', false, [40, 27]), roughnessMap: tex(G + '_rgh', false, [40, 27]), color: FILM ? 0xc4b49c : 0x8a7a68 }); if (FILM) patchy(dirt); else moonlit(dirt, 0.45);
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
  /* 0.26.0 (Jacob, Review 6: the bar looks off): a thick plank top over the counters. Theirs was smeared up close and still showed the feet of the clutter we clip away */
  { const top = timbers([[8.1, 0.06, 0.96, 0, BAR_TOP + 0.005, -0.77]], timberM(0x8a5c3a, 1.15), 1.5); top.castShadow = FILM; solids.push(top); }
  const LAYOUT = [
    ['poker_table', { h: 0.92, x: 2.2, z: -5.0, ry: 0.25 }],
    ['saloon_table', { h: 0.8, x: -2.4, z: -6.0, ry: 0.3 }],
    ['saloon_table', { h: 0.8, x: 4.4, z: -9.0, ry: 1.1 }],
    ['saloon_table', { h: 0.8, x: -1.2, z: -9.8, ry: 2.0 }],
    ['saloon_chair', { h: 1.0, x: -3.3, z: -5.5, ry: 1.9 }], ['saloon_chair', { h: 1.0, x: 3.3, z: -4.2, ry: -2.2 }], ['saloon_chair', { h: 1.0, x: 1.3, z: -5.8, ry: 0.7 }],
    ['saloon_chair', { h: 1.0, x: 5.3, z: -9.6, ry: -1.0 }],
    ['barrels', { h: 1.1, x: -4.5, z: -6.6, ry: 0.3 }],
    /* balcony dressing: cover for the dynamite man, crates, and lamps between the room doors */
    ['barrels', { h: 1.0, x: -3.0, z: -12.95, y: 3.02, ry: 0.4 }], ['crates', { h: 0.9, x: 6.1, z: -13.3, y: 3.02, ry: 0.2 }], ['crates', { h: 0.7, x: -6.3, z: -13.4, y: 3.02, ry: -0.3 }],
    ['lantern', { h: 0.36, x: -1.9, z: -13.8, y: 4.05, lamp: 0xff9a40, floorY: 3.02 }], ['lantern', { h: 0.36, x: 2.8, z: -13.8, y: 4.05, lamp: 0xff9a40, floorY: 3.02 }], ['crates', { h: 1.4, x: 6.0, z: -12.2, ry: 0.15 }],
    ['grandfather_clock', { h: 2.3, x: -6.55, z: -3.0, ry: Math.PI / 2 }],
    /* the bar top, the tables, the balcony crates */
    ...items([[-3.1, 'wine1'], [-2.55, 'whiskey'], [-2.0, 'demijohn'], [-1.5, 'wine3'], [-1.1, 'flask'], [-0.6, 'tonic'], [0.55, 'whiskey'], [1.0, 'wine2'], [1.4, 'tonic'], [1.85, 'wine3'], [2.4, 'jug'], [2.95, 'wine1']], -0.72, BAR_TOP + 0.036, { hold: true }),
    ...items([[2.48, 'whiskey', 0.11], [2.35, 'mug', -0.35], [1.85, 'mug2', -0.55], [2.55, 'wine0', -0.18]], -4.75, 0.92),
    ...items([[-2.75, 'flask'], [-2.5, 'mug2', -0.3], [-2.2, 'whiskey', 0.12]], -5.85, 0.8),
    ...items([[4.2, 'demijohn'], [4.15, 'mug', -0.35], [4.45, 'whiskey', 0.12]], -8.8, 0.8),
    ...items([[-1.45, 'wine0'], [-1.0, 'candle', 0.2], [-1.55, 'mug2', -0.25]], -9.8, 0.8),
    ...items([[5.85, 'jug'], [6.25, 'wine1']], -13.3, 3.92), ...items([[-6.4, 'vase']], -13.4, 3.72),
    /* Main Street: a row on the hay, jugs on the crates and barrels, flowerpots along the bank porch */
    ...items([[2.02, 'tonic'], [2.3, 'whiskey'], [2.6, 'wine1'], [2.85, 'wine0']], -23.6, 1.0, { out: 0.45 }),
    ...items([[-1.95, 'jug']], -24.35, 1.35, { out: 0.45 }), ...items([[6.05, 'milkjug'], [6.4, 'wine2']], -25.8, 1.4, { out: 0.45 }), ...items([[-3.4, 'jug']], -27.2, 1.1, { out: 0.45 }),
    ...items([[-1.75, 'flowerpot'], [2.95, 'flowerpot'], [-2.2, 'vase'], [3.4, 'vase']], -28.6, 0.2, { out: 0.45 }), ...items([[12.4, 'jug']], -28.4, 1.1, { out: 0.45 }), ...items([[-12.6, 'milkjug']], -27.2, 0, { out: 0.45 }),
    ['lantern', { h: 0.4, x: 1.85, z: -5.25, y: 0.92, lamp: 0xffa24a, brk: 'lamp' }],
    ['lantern', { h: 0.4, x: 4.6, z: -9.25, y: 0.8, lamp: 0xff9a40, brk: 'lamp' }],
    ['lantern', { h: 0.38, x: -1.95, z: -5.9, y: 0.8, lamp: 0xffa24a, brk: 'lamp' }],
    ['lantern', { h: 0.45, x: -6.75, z: -8.75, y: 2.1, lamp: 0xff9040, ry: Math.PI / 2 }],
    ['lantern', { h: 0.45, x: 6.75, z: -6.5, y: 2.1, lamp: 0xff9040, ry: -Math.PI / 2 }],
    ['lantern', { h: 0.45, x: -2.5, z: -13.75, y: 2.2, lamp: 0xff9040 }],
    ['lantern', { h: 0.45, x: 2.5, z: -13.75, y: 2.2, lamp: 0xff9040 }],
    ['wanted_board', { h: 1.2, x: 6.8, z: -2.8, y: 1.0, ry: -Math.PI / 2 }],
    /* 0.26.0 pictures of the time (Moran, Remington, Eakins, Russell) and a shelf of bottles, all there to be shot */
    ['wall:paint1', { h: 0.78, x: 6.84, z: -5.45, y: 1.75, ry: -Math.PI / 2, brk: 'pic', item: 'pic', hold: true }], ['wall:paint3', { h: 0.62, x: 6.84, z: -11.2, y: 1.8, ry: -Math.PI / 2, brk: 'pic', item: 'pic', hold: true }],
    ['wall:paint2', { h: 0.85, x: -6.84, z: -5.45, y: 1.75, ry: Math.PI / 2, brk: 'pic', item: 'pic', hold: true }], ['wall:paint0', { h: 0.6, x: -6.2, z: -13.84, y: 1.75, brk: 'pic', item: 'pic', hold: true }],
    ['wall:shelf', { h: 1.75, x: -6.6, z: -10.95, ry: Math.PI / 2, tint: 0x6a4a36 }], ...items([[-6.62, 'wine1', -0.38], [-6.6, 'whiskey', -0.12], [-6.63, 'wine0', 0.14], [-6.6, 'jug', 0.4]], -10.95, 1.75),
    // pickups (Virtua Cop's power weapons and life items, in our world): a Winchester on the card table, a doctor's tonic on the barrels
    ['lever_rifle', { size: 1.0, x: 1.85, z: -4.75, y: 0.95, ry: 0.5, brk: 'rifle' }],
    ['set:wine3', { x: -4.5, z: -6.6, y: 1.1, brk: 'life' }],
    // Main Street, through the doors: the store, the bank and the jail across the way, a horse at the rail
    ['general_store', { h: 5.4, out: 0.45, x: -9.5, z: -31, ry: 0 }], ['bank', { h: 10.35, out: 0.45, y: -3.365, x: 0.6, z: -32.05, ry: 0 }], ['sheriff_office', { h: 4.8, out: 0.45, x: 9.6, z: -30.6, ry: 0 }],
    ['hitching_post', { h: 1.1, out: 0.45, x: -4.2, z: -17.2, ry: 0 }], ['water_trough', { h: 0.7, out: 0.45, x: 4.6, z: -17.0, ry: 0.05 }],
    ['horse', { h: 1.75, out: 0.45, x: -4.4, z: -18.3, ry: Math.PI / 2 }],
    ['telegraph_pole', { h: 6.5, out: 0.45, x: -6.2, z: -26.5, ry: 0.1 }], ['telegraph_pole', { h: 6.5, out: 0.45, x: 13, z: -26.5, ry: 0.1 }],
    ['water_tower', { h: 10, out: 0.45, x: 17, z: -42, ry: 0.6 }], ['cactus', { h: 2.4, out: 0.45, x: -18, z: -36, ry: 1 }], ['cactus', { h: 1.8, out: 0.45, x: 21, z: -30, ry: 2 }],
    ['lantern', { h: 0.45, x: -3.2, z: -16.0, y: 2.2, lamp: 0xff9a40, floorY: 0.15 }], ['lantern', { h: 0.45, x: 3.2, z: -16.0, y: 2.2, lamp: 0xff9a40, floorY: 0.15 }],
    /* Main Street cover for the street stops (outlaws rise from behind these) */
    ['covered_wagon', { h: 2.7, out: 0.45, x: -5.6, z: -23.6, ry: 1.45 }], ['hay_bales', { h: 1.0, out: 0.45, x: 2.4, z: -23.6, ry: 0.2 }],
    ['barrels', { h: 1.1, out: 0.45, x: -3.4, z: -27.2, ry: 0.6 }], ['crates', { h: 1.4, out: 0.45, x: 6.2, z: -25.8, ry: -0.3 }],
    /* Review 2 (Jacob: empty street, big open space): a fuller town from models already loaded (shared geometry, ~20 more draws).
       Kept off the men's paths and the townsfolk's run lanes (z -24.6 and -26.2). */
    ['stagecoach_plain', { h: 2.6, out: 0.45, x: -10.8, z: -21.2, ry: 1.25 }], ['hay_bales', { h: 0.9, out: 0.45, x: -7.6, z: -20.4, ry: 1.1 }],
    ['barrels', { h: 1.0, out: 0.45, x: -8.3, z: -19.2, ry: 2.0 }], ['crates', { h: 1.1, out: 0.45, x: -6.9, z: -18.9, ry: 0.5 }],
    ['water_trough', { h: 0.7, out: 0.45, x: -12.6, z: -27.8, ry: 0 }], ['barrels', { h: 1.1, out: 0.45, x: 12.4, z: -28.4, ry: 1.0 }],
    ['hitching_post', { h: 1.1, out: 0.45, x: 11.0, z: -21.6, ry: 0 }], ['horse', { h: 1.75, out: 0.45, x: 11.4, z: -22.6, ry: -Math.PI / 2 }],
    ['general_store', { h: 5.4, out: 0.45, x: -18.6, z: -30.0, ry: -1.25 }], ['sheriff_office', { h: 4.8, out: 0.45, x: 19.5, z: -29.4, ry: 1.25 }],   /* side-on: no second set of signs */
    ['general_store', { h: 5.8, out: 0.45, x: 6.0, z: -41.0, ry: 1.5 }], ['sheriff_office', { h: 5.0, out: 0.45, x: -6.5, z: -40.0, ry: -1.5 }],
    /* 0.16.0 (Jacob, Review 4: more things for men to hide behind): two more crate stacks on Main Street and two in the saloon, each
       placed between a stop's camera and the man crouched behind it, so he is fully out of sight until he rises */
    ['crates', { h: 1.35, out: 0.45, x: -2.3, z: -24.3, ry: 0.35 }], ['crates', { h: 1.3, out: 0.45, x: 4.4, z: -26.9, ry: -0.2 }],
    ['crates', { h: 1.3, x: -2.7, z: -8.2, ry: 0.6 }], ['barrels', { h: 1.2, x: -4.0, z: -12.5, ry: 1.1 }],
    ['outhouse', { h: 2.4, out: 0.45, x: 5.6, z: -34.0, ry: 0.3 }], ['telegraph_pole', { h: 6.5, out: 0.45, x: 4.8, z: -36.5, ry: 0.1 }],
    ['cactus', { h: 2.0, out: 0.45, x: -13, z: -44, ry: 0.5 }], ['cactus', { h: 2.6, out: 0.45, x: 12, z: -47, ry: 2.4 }], ['water_tower', { h: 9, out: 0.45, x: -22, z: -48, ry: 1.2 }],
  ];
  for (const [n, o] of LAYOUT.sort(seatLast)) {
    const p = await place(n, o);
    if (o.tint) p.traverse(m => { if (m.isMesh) { m.material = m.material.clone(); m.material.color = new THREE.Color(o.tint); } });
    if (o.lamp) lamp(p, o.lamp, o.floorY || 0);
    if (o.out) p.traverse(m => { if (m.isMesh) m.material = moonlit(m.material.clone(), o.out); });
    if (o.brk) {
      const b = { g: p, kind: o.brk, alive: true, box: new THREE.Box3().setFromObject(p) };
      if (GUNS[o.brk] || o.brk === 'life') pickup(b); if (o.item) b.item = o.item; if (o.z < 40 && o.x > TX - 40 && !o.fix) b.st = true;
      breakables.push(b);
    } else solidify(p);
  }
  const key = new THREE.PointLight(0xffb36b, 38, 16, 1.6); key.position.set(0.2, 3.7, -6.5); key.castShadow = true; key.shadow.mapSize.setScalar(1024);   /* a point light's shadow is 6 faces packed 4x2: 4096 here meant a 16384x8192 map (~0.5 GB) */ key.shadow.bias = -0.002; key.shadow.radius = 4; if (FILM) key.shadow.camera.far = 18; scene.add(key);
  const fill = new THREE.PointLight(0xff9a55, 2.5, 7, 2); fill.position.set(0, 3.4, 1.2); scene.add(fill);
  LIT.hemi = new THREE.HemisphereLight(0x7a8cb0, 0x2a1810, 1.0); scene.add(LIT.hemi);
  // the room is lit for the lawmen: a cool rim from the street side and a soft warm front light, so every man reads
  const rim = new THREE.SpotLight(0x9ab8ff, 45, 12, 0.42, 0.9, 1.2); rim.position.set(0.5, 2.7, -13.5); rim.target.position.set(0, 0.5, -6); scene.add(rim, rim.target);
  LIT.key = key; LIT.fill = fill; LIT.rim = rim; LIT.home = [key.position.clone(), fill.position.clone(), rim.position.clone(), rim.target.position.clone(), fill.intensity, key.intensity, key.distance, key.color.getHex()];
  const front = new THREE.DirectionalLight(0xffd2a0, 0.9); front.position.set(-2, 3, 2); front.target.position.set(0, 1, -9); scene.add(front, front.target); LIT.front = front;
  const glow = new THREE.Sprite(glowMat(0xffc27a)); glow.position.copy(key.position); glow.scale.setScalar(0.9); scene.add(glow);
  const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.0), new THREE.MeshStandardMaterial({ color: 0x222222, metalness: 0.8, roughness: 0.4 })); chain.position.set(0.2, 4.3, -6.5); scene.add(chain);
  const hood = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.28, 18, 1, true), new THREE.MeshStandardMaterial({ color: 0x2c3a2c, metalness: 0.6, roughness: 0.45, side: THREE.DoubleSide })); hood.position.set(0.2, 3.85, -6.5); scene.add(hood);
}
/* 0.20.0 pickups (Jacob: make the power-up look better): the item lifts off its spot and turns slowly in a warm pool of light, with a gold
   edge that runs round it, a glint every couple of seconds and a few sparks drifting up. Green for the tonic. */
const ringTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); const g = x.createRadialGradient(64, 64, 34, 64, 64, 62); g.addColorStop(0, '#0000'); g.addColorStop(0.62, '#ffffff30'); g.addColorStop(0.84, '#fff'); g.addColorStop(0.92, '#ffffff60'); g.addColorStop(1, '#0000'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
const pickups = [];
function pickup(b) {
  const life = b.kind === 'life', col = life ? 0x7dffb0 : 0xffc65a, c = b.box.getCenter(new THREE.Vector3()), sz = b.box.getSize(new THREE.Vector3()), y0 = b.box.min.y;
  const spin = new THREE.Group(), g = b.g, uT = { value: 0 }; spin.position.copy(c); scene.add(spin); spin.attach(g); g.updateMatrixWorld(true);
  if (GUNS[b.kind] && b.kind !== 'dynamite') spin.rotation.z = 0.32;
  g.traverse(o => { if (!o.isMesh) return; o.castShadow = false; o.material = o.material.clone(); const C = new THREE.Color(col); o.material.onBeforeCompile = sh => { sh.uniforms.uT = uT; sh.uniforms.uC = { value: C }; sh.fragmentShader = 'uniform float uT;uniform vec3 uC;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', 'float pf = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 2.2); outgoingLight = outgoingLight * 1.2 + uC * (pf * (0.42 + 0.16 * sin(uT * 3.0)) + 0.02);\n#include <opaque_fragment>'); }; o.material.customProgramCacheKey = () => 'pickup'; });
  const flat = (map, op, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map, color: col, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); m.rotation.x = -Math.PI / 2; m.position.set(c.x, y0 + 0.02, c.z); m.scale.setScalar(k); scene.add(m); return m; };
  const R = Math.max(0.55, Math.min(1.1, Math.max(sz.x, sz.z) * 1.05)), pool = flat(poolTex, 0.3, R * 1.7), ring = flat(ringTex, 0.42, R), glint = new THREE.Sprite(new THREE.SpriteMaterial({ map: fxTex('spark_05'), color: 0xfff2d0, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0, fog: false })); scene.add(glint);
  const motes = [0, 1, 2, 3, 4].map(i => { const m = new THREE.Sprite(glowMat(col)); m.scale.setScalar(0.035); scene.add(m); return { m, p: i / 5, a: i * 2.4 }; });
  b.box.expandByScalar(0.1); b.box.max.y += 0.18; const parts = [pool, ring, glint, ...motes.map(q => q.m)];
  const P = { b, spin, uT, c, R, pool, ring, glint, motes, long: Math.max(sz.x, sz.z), y0, rot: spin.rotation.z }; pickups.push(P);
  b.spark = { set visible(v) { for (const q of parts) q.visible = v; spin.visible = v; P.on = v; }, get visible() { return P.on; } }; P.on = true;
}
function updatePickups(t) {
  for (const P of pickups) { if (P.on && P.b.st && trainFx.dist > 1) P.b.spark.visible = false; if (!P.on || !P.b.alive || P.spin.position.distanceToSquared(camera.position) > 900) continue;
    P.uT.value = t; P.spin.rotation.set(0, t * 0.9 + P.R, 0); P.spin.rotateZ(P.rot); P.spin.position.y = P.c.y + 0.14 + Math.sin(t * 2.1 + P.R * 9) * 0.025;
    const k = (t * 0.45 + P.R) % 1; P.ring.scale.setScalar(P.R * (0.75 + k * 0.5)); P.ring.material.opacity = 0.42 * Math.sin(Math.PI * k); P.pool.material.opacity = 0.26 + 0.06 * Math.sin(t * 3);
    const g = (t + P.R * 7) % 2.3, gl = Math.max(0, 1 - Math.abs(g - 0.25) / 0.25); P.glint.material.opacity = gl; P.glint.scale.setScalar(0.1 + 0.32 * gl); P.glint.material.rotation = g; P.glint.position.set(P.spin.position.x + Math.cos(P.spin.rotation.y) * P.long * 0.32, P.spin.position.y + 0.06, P.spin.position.z - Math.sin(P.spin.rotation.y) * P.long * 0.32);
    for (const q of P.motes) { const u = (t * 0.35 + q.p) % 1; q.m.position.set(P.c.x + Math.cos(q.a + t * 0.4) * P.R * 0.38, P.y0 + 0.05 + u * 0.75, P.c.z + Math.sin(q.a + t * 0.4) * P.R * 0.38); q.m.material.opacity = Math.sin(Math.PI * u) * 0.9; } }
}
/* taken: a gold flash, and the gun swings in toward your hand */
function takePickup(b) {
  const P = pickups.find(q => q.b === b); if (!P) return; const c = P.spin.position.clone(), col = b.kind === 'life' ? 0x7dffb0 : 0xffc65a;
  const f = new THREE.Sprite(glowMat(col)); f.position.copy(c); addFx(f, 0.35, (q, k) => { f.scale.setScalar(0.6 + k * 2.2); f.material.opacity = 1 - k; });
  const w = new THREE.Mesh(P.ring.geometry, new THREE.MeshBasicMaterial({ map: ringTex, color: col, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); w.position.copy(P.ring.position); w.rotation.x = -Math.PI / 2; addFx(w, 0.5, (q, k) => { w.scale.setScalar(P.R * (1 + k * 2.4)); w.material.opacity = 1 - k; });
  const g = P.spin.clone(true); g.visible = true; g.traverse(o => { o.visible = true; }); addFx(g, 0.38, (q, k) => { const e = k * k; g.position.lerpVectors(c, new THREE.Vector3(0.28, -0.35, -0.7).applyMatrix4(camera.matrixWorld), e); g.scale.setScalar(1 - 0.55 * e); g.rotation.y += 0.12; });
  sparks(c, 14);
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
/* 0.26.0 (Jacob, Review 6: walls and ceilings need more detail): posts, braces, joists and mouldings, all one mesh a room. Each is [length, height, depth, x, y, z, axis, tilt],
   its grain running along its length; axis 'y' stands it up, 'z' runs it away from us */
function timbers(list, m, s = 1.1) { const M4 = new THREE.Matrix4(), e = new THREE.Euler(), gs = list.map(([L, h, d, x, y, z, ax = 'x', t = 0]) => { const g = uvBox(L, h, d, s), uv = g.attributes.uv, o = Math.abs(x * 0.37 + z * 0.61 + y * 0.23) % 1; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) + o, uv.getY(i) + o * 0.7);
    M4.makeRotationFromEuler(ax === 'y' ? e.set(0, 0, Math.PI / 2 + t) : ax === 'z' ? e.set(0, Math.PI / 2, t, 'YXZ') : e.set(0, 0, t)).setPosition(x, y, z); return g.applyMatrix4(M4); });
  const w = new THREE.Mesh(mergeGeometries(gs), m); w.castShadow = false; w.receiveShadow = true; scene.add(w); return w; }
const timberM = (color, rough) => { const m = new THREE.MeshStandardMaterial({ map: tex('planks_col'), normalMap: tex('planks_nrm', false), roughnessMap: tex('planks_rgh', false), color, roughness: rough }); m.userData.tiled = true; return m; };
function uvBox(w, h, d, s) {
  const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) { const k = f * 4 + i; uv.setXY(k, uv.getX(k) * dims[f][0] / s, uv.getY(k) * dims[f][1] / s); }
  return g;
}
function buildBank() {
  const { x0, x1, z1, zc, zv, zs, sx, h, hs } = BANK;
  const M = (n, color, rough = 0.85, extra = {}) => { const m = new THREE.MeshStandardMaterial({ map: tex(n + '_col'), normalMap: tex(n + '_nrm', false), roughnessMap: tex(n + '_rgh', false), color, roughness: rough, ...extra }); m.userData.tiled = true; return m; };
  const floorM = M('bank_floor', 0xd8d0c4, 0.6), panelM = M('bank_panel', 0x7e7f74, 0.7)   /* a cool multiply takes the red out of the mahogany */, plasterM = M('bank_wall', 0xe8dcb4, 0.95),
    stoneM = M('vault_wall', 0x9a8f84, 0.95), sfloorM = M('vault_floor', 0x8c857c, 0.9), steelM = M('steel', 0xffffff, 0.9, { metalness: 0.35 });   /* a vault door is painted steel, dark green, with brass trim */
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
    for (const y of [0.75, -0.75]) { const hg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.42, 12), steelM); hg.position.set(0.06, y, -0.05);   /* 0.24.0: on the hinge line; they used to hang in the air a door's width away */ piv.add(hg); }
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
  { const L = [], zm = (z1 + zv) / 2, D = z1 - zv, X = x1 - 0.17;
    for (const x of [-3.9, -1.3, 1.3, 3.9]) L.push([D, 0.16, 0.14, BX + x, h - 0.08, zm, 'z']);   /* the ceiling's long beams: with the cross beams they make panels */
    for (const s of [-1, 1]) L.push([D, 0.2, 0.1, BX + s * X, h - 0.1, zm, 'z'], [D, 0.09, 0.16, BX + s * (X - 0.05), h - 0.24, zm, 'z'], [D, 0.06, 0.05, BX + s * (x1 - 0.15), 3.62, zm, 'z'], [D, 0.18, 0.05, BX + s * (x1 - 0.145), 0.09, zm, 'z']);   /* crown moulding, picture rail, skirting */
    L.push([x1 - x0, 0.2, 0.1, BX, h - 0.1, zv + 0.17], [x1 - x0, 0.09, 0.16, BX, h - 0.24, zv + 0.22], [3.6, 0.06, 0.05, BX - 4.15, 3.62, zv + 0.15], [3.6, 0.06, 0.05, BX + 4.15, 3.62, zv + 0.15]);
    for (const [s, z] of [[-1, 0], [-1, -9.85], [1, 0], [1, -3.4], [1, -12.0]]) L.push([h, 0.3, 0.09, BX + s * (x1 - 0.16), h / 2, z, 'y']);   /* pilasters */
    timbers(L, timberM(0x5c3a26, 0.6)); }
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
    P('cash_register', { h: 0.38, x: -4.14, z: -6.95, y: 1.08, ry: Math.PI, tint: 0x6b4d2c }), P('cash_register', { h: 0.38, x: -1.44, z: -6.95, y: 1.08, ry: Math.PI, tint: 0x6b4d2c }), P('cash_register', { h: 0.38, x: 2.54, z: -6.95, y: 1.08, ry: Math.PI, tint: 0x6b4d2c }),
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
    P('crates', { h: 1.35, len: 1.6, x: -2.0, z: -12.0, ry: 0.1 }), P('crates', { h: 1.35, x: 2.2, z: -11.3, ry: -0.15 }),
    P('gothic_cabinet', { h: 2.3, x: -5.45, z: -11.0, ry: Math.PI / 2 }), P('vintage_cabinet', { h: 2.1, x: 5.6, z: -10.2, ry: -Math.PI / 2 }),
    P('drawer_cabinet', { h: 1.6, x: -5.5, z: -13.0, ry: Math.PI / 2 }), P('drawer_cabinet', { h: 1.6, x: 5.55, z: -13.7, ry: -Math.PI / 2 }),
    P('wall:paint0', { h: 0.95, x: -5.84, z: 1.1, y: 1.8, ry: Math.PI / 2, brk: 'pic', item: 'pic', hold: true }), P('wall:paint2', { h: 0.62, x: 3.22, z: BANK.zv + 0.16, y: 1.95, brk: 'pic', item: 'pic', hold: true }), P('wall:paint1', { h: 0.62, x: -3.2, z: BANK.zv + 0.16, y: 1.95, brk: 'pic', item: 'pic', hold: true }), P('wall:paint3', { h: 0.85, x: 5.84, z: -7.9, y: 2.75, ry: -Math.PI / 2, brk: 'pic', item: 'pic', hold: true }),
    P('strongbox', { h: 0.4, x: -5.3, z: -8.9, y: 0.95, ry: 1.4 }),
    /* the strongroom: crates of gold in front of the gate, the safe and more gold behind it, a lamp on the wall */
    P('crates', { h: 1.35, x: 1.5, z: -17.9, ry: 0.2 }), P('gold_crate', { h: 0.3, x: -2.2, z: -18.6, ry: 0.1 }), P('gold_crate', { h: 0.3, x: -2.2, z: -18.6, y: 0.3, ry: -0.05 }), P('set:wine3', { x: -2.0, z: -18.5, y: 0.6, brk: 'life' }), P('coach_gun', { size: 1.0, x: 1.5, z: -17.8, y: 1.37, ry: -0.3, brk: 'shotgun' }),
    /* bank ornaments: brass on the counter, a vase each side of the lobby, the clerk's things */
    ...items([[-3.2, 'brass'], [-0.3, 'candle'], [1.5, 'brass'], [3.5, 'vase']], -6.8, 1.08).map(([n, o]) => P(n, o)), ...items([[5.4, 'vase']], -2.0, 1.0).map(([n, o]) => P(n, o)), ...items([[-3.9, 'candle'], [-3.3, 'whiskey']], -13.8, 0.95).map(([n, o]) => P(n, o)), ...items([[-5.3, 'brass']], -8.2, 0.95).map(([n, o]) => P(n, o)), ...items([[2.0, 'whiskey'], [2.45, 'jug']], -11.3, 1.35).map(([n, o]) => P(n, o)), ...items([[-5.5, 'vase']], -13.0, 1.6).map(([n, o]) => P(n, o)),   /* a doctor's tonic on the gold */
    P('iron_gate', { h: 2.9, x: 0, z: -19.3 }),
    P('vault_door', { h: 1.1, x: -1.9, z: -20.3, ry: 0.3 }), P('strongbox', { h: 0.55, x: 1.9, z: -20.65, ry: -0.2 }), P('gold_crate', { h: 0.3, x: -0.3, z: -20.45, ry: 0 }),
    P('lantern', { h: 0.4, x: -3.3, z: -16.4, y: 2.1, lamp: 0xff9a40, floorY: 0, ry: Math.PI / 2 }), P('lantern', { h: 0.4, x: 3.3, z: -16.4, y: 2.1, lamp: 0xff9a40, floorY: 0, ry: -Math.PI / 2 }),
  ];
  for (const [n, o] of LAY.sort(seatLast)) { const p = await place(n, o); if (o.tint) p.traverse(m => { if (m.isMesh) { m.material = m.material.clone(); m.material.color = new THREE.Color(o.tint); } }); if (o.lamp) lamp(p, o.lamp, o.floorY === -9 ? 0 : o.floorY || 0);
    if (o.brk) { const b = { g: p, kind: o.brk, alive: true, box: new THREE.Box3().setFromObject(p) };
      if (GUNS[o.brk] || o.brk === 'life') pickup(b); if (o.item) b.item = o.item; if (o.z < 40 && o.x > TX - 40 && !o.fix) b.st = true;
      breakables.push(b); }
    else if (n !== 'iron_gate' && n !== 'chandelier' && n !== 'oil_lamp' && n !== 'lantern') solidify(p); }
}

/* the three stops inside, in the bank's own coordinates (x across the lobby, z toward the front doors) */
const bk = a => a.length === 3 ? [a[0] + BX, a[1], a[2]] : a.length === 2 ? [a[0] + BX, a[1]] : a;
function bankArea(A) { const o = { ...A, pos: bk(A.pos), look: bk(A.look), drift: bk(A.drift), rail: A.rail.map(bk), lookRail: A.lookRail.map(bk),
  wave: A.wave.map(w => ({ ...w, from: bk(w.from), to: w.to && bk(w.to), spots: w.spots && w.spots.map(bk), peek: w.peek && w.peek.map(bk), path: w.path && w.path.map(p => p.length === 3 ? [p[0] + BX, p[1], p[2]] : bk(p)) })) };
  if (A.key) o.key = bk(A.key); if (A.fillAt) o.fillAt = bk(A.fillAt); return o; }
const BANK_AREAS = [
  bankArea({ name: 'The Lobby', stage: 'Bank Vault', cut: { door: [0.6, 1.64, -28.3], doorLook: [0.6, 1.8, -32] },
    pos: [-0.6, 1.64, -2.5], look: [-0.7, 1.45, -9.0], drift: [-0.5, 1.64, -2.8], driftT: 9,
    rail: [[0, 1.64, 1.5], [-0.4, 1.64, -0.6], [-0.6, 1.64, -2.5]], lookRail: [[0, 1.6, -8], [-0.4, 1.5, -8.6], [-0.7, 1.45, -9.0]], railTime: 2.2,
    key: [0.2, 3.6, -5.0], keyI: 30, fillAt: [0, 3.0, -8], fillI: 3.5,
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
    rail: [[-0.6, 1.64, -2.5], [2.6, 1.64, -4.6], [4.0, 1.64, -6.3], [4.0, 1.64, -7.5], [2.8, 1.64, -8.2]], lookRail: [[-0.7, 1.45, -9], [2.2, 1.5, -13], [1, 1.4, -13.5], [-0.6, 1.3, -14]], railTime: 3.2,
    key: [0.5, 4.0, -9.8], keyI: 30, fillAt: [1, 3.0, -11], fillI: 2.5,
    wave: [
      { file: 'deputy', at: 1.7, enter: 'rise', from: [-2.0, -13.0] },   /* behind the coin crates */
      { file: 'outlaw', at: 2.4, enter: 'doors', from: [-4.6, -14.95], path: [[-4.6, -13.8]], to: [-2.9, -10.9] },
      { file: 'pinkerton_heavy', at: 3.4, enter: 'doors', from: [4.6, -14.95], path: [[4.6, -13.8]], to: [2.6, -12.7] },   /* in from the right, off frame */
      { file: 'old_gunslinger', at: 4.2, enter: 'rise', from: [2.0, -12.2] },   /* behind the second crate stack, close and big */
      { file: 'young_outlaw', at: 5.4, enter: 'doors', from: [-4.6, -14.95], path: [[-4.6, -12.9]], to: [-1.4, -10.9], throwAfter: true },
      { file: 'sheriff', at: 6.6, enter: 'rise', from: [-2.0, -13.0] },
    ] }),
  bankArea({ name: 'The Vault', pos: [0.2, 1.64, -10.2], look: [0, 1.4, -17], drift: [-0.2, 1.64, -10.0], driftT: 10, blow: true,
    rail: [[2.8, 1.64, -8.2], [1.6, 1.64, -9.3], [0.2, 1.64, -10.2]], lookRail: [[-0.6, 1.3, -14.0], [0, 1.45, -14.5], [0, 1.4, -17]], railTime: 2.0,
    key: [0.6, 3.8, -11.2], keyI: 22, fillAt: [0, 2.6, -17.2], fillI: 9,
    wave: [
      { file: 'deputy', at: 2.9, enter: 'step', from: [2.7, -16.6], path: [[0.5, -15.9]], to: [0.3, -15.2] },   /* out of the smoke, through the round doorway */
      { file: 'outlaw', at: 3.6, enter: 'rise', from: [1.5, -18.85] },   /* behind the gold crates in the strongroom */
      { file: 'sheriff', at: 4.2, enter: 'doors', from: [-4.6, -14.95], path: [[-4.6, -12.95]], to: [-0.9, -12.95] },   /* along the vault wall, between the desk and the crates */
      { file: 'pinkerton_heavy', at: 4.8, enter: 'step', from: [-2.7, -16.8], path: [[-0.5, -16.3]], to: [-0.6, -17.3] },
      { file: 'young_outlaw', at: 5.6, enter: 'step', from: [2.9, -19.9], path: [[0.9, -19.8]], to: [0.5, -19.75] },   /* behind the iron gate, by the safe */
      { file: 'old_gunslinger', at: 6.4, enter: 'step', from: [2.7, -16.6], path: [[0.6, -15.9]], to: [0.8, -15.0], throwAfter: true },   /* out of the vault with a lit stick */
      { file: 'deputy', at: 7.4, enter: 'step', from: [-2.7, -16.8], path: [[-0.3, -16.0]], to: [-0.1, -15.3] },
      { file: 'crime_boss', at: 0, boss: 16, enter: 'step', from: [2.7, -16.6], path: [[0.5, -15.9]], to: [0.2, -15.0], peek: [[-0.1, 1.62, -10.6], [0.5, 1.5, -15.9]], spots: [[0.8, -15.1], [-0.5, -15.2], [0.2, -16.4]] },
      { file: 'sheriff', at: 0, with: 4, enter: 'doors', from: [-4.6, -14.95], path: [[-4.6, -12.95]], to: [-0.9, -12.95] },
      { file: 'outlaw', at: 0, with: 9, enter: 'step', from: [-2.7, -16.8], path: [[-0.5, -16.3]], to: [-0.6, -17.3] },
    ] }),
];

const fadeEl = document.createElement('div'); fadeEl.style.cssText = 'position:fixed;inset:0;background:#000;opacity:0;pointer-events:none;z-index:6'; document.body.appendChild(fadeEl);
function setLights(A, now) {
  if (!LIT.key || !A.key) return;
  LIT.want = { key: V(A.key), fill: V(A.fillAt), fi: A.fillI, ki: A.keyI || LIT.home[5], kd: A.keyD || LIT.home[6] };
  if (now) { LIT.key.position.copy(LIT.want.key); LIT.fill.position.copy(LIT.want.fill); LIT.fill.intensity = A.fillI; LIT.key.intensity = LIT.want.ki; LIT.key.distance = LIT.want.kd; LIT.key.color.set(A.keyC || LIT.home[7]); if (A.rim) { LIT.rim.position.copy(V(A.rim[0])); LIT.rim.target.position.copy(V(A.rim[1])); } else { LIT.rim.position.set(BX + 0.5, 2.7, BANK.zv + 0.9); LIT.rim.target.position.set(BX, 0.5, -4); } LIT.rim.target.updateMatrixWorld(); LIT.want = null; renderer.shadowMap.needsUpdate = true; }
}
/* 0.20.0 photographed skies (Poly Haven, CC0): moonrise over the town and the water stop, first light once the express is running.
   Each also lights the scene (a prefiltered reflection map), and the distance fades into its horizon colour. */
const SKY = {};
/* 0.28.0 a storm far down the line: cloud and falling rain low in one part of the sky, lit from inside now and then, with thunder a few seconds behind. Soft and far off: it never lights the whole picture */
const STORM = { u: { sOn: { value: 0 }, sAz: { value: 0 }, sFl: { value: 0 }, sAt: { value: 0 }, sT: { value: 0 } }, next: 4, t: 9, area: -1, k: 1, hemi: 0, AZ: { 8: 2.72, 10: 0.95, 11: -1.95, 12: -2.55 } };
function storm(dt) { const S = STORM, az = SKY.night && game.area >= 8 && !Q.has('noair') ? S.AZ[game.area] : undefined; if (S.area !== game.area) { S.area = game.area; S.u.sOn.value = az === undefined ? 0 : 1; if (az !== undefined) S.u.sAz.value = az; S.t = 9; S.next = rnd(2.5, 5); }
  if (az === undefined) { S.u.sFl.value = 0; return; } S.u.sT.value = game.t; S.t += dt; if ((S.next -= dt) <= 0) { S.next = rnd(9, 17); S.t = 0; S.k = rnd(0.55, 1); S.u.sAt.value = rnd(-0.32, 0.32); S.boom = rnd(1.6, 3.4); }
  if (S.boom > 0 && (S.boom -= dt) <= 0) sfx('thunder', 0.3 * S.k * (AREAS[game.area].moving ? 0.6 : 1), rnd(0.85, 1.05));
  const t = S.t, f = S.k * (Math.exp(-Math.max(0, t) * 9) + (t > 0.22 ? 0.75 * Math.exp(-(t - 0.22) * 4.2) : 0)) * Math.min(1, t * 24); S.u.sFl.value = f; if (LIT.hemi) LIT.hemi.intensity = S.hemi * (1 + 0.22 * f); }
function buildSkies() {
  const mat = (file, turn, gain, tint) => { const t = file.isTexture ? file : tex(file); t.wrapT = THREE.ClampToEdgeWrapping; t.anisotropy = 4; return new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: true, fog: false, uniforms: { t: { value: t }, turn: { value: turn }, gain: { value: gain }, tint: { value: new THREE.Color(tint) }, dayK: { value: 0 }, haze: { value: new THREE.Color(0xffffff) }, ...STORM.u },
    vertexShader: 'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform sampler2D t;uniform float turn,gain,sOn,sAz,sFl,sAt,sT,dayK;uniform vec3 tint,haze;varying vec3 vP;
    float sH(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float sN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(sH(i),sH(i+vec2(1,0)),f.x),mix(sH(i+vec2(0,1)),sH(i+vec2(1,1)),f.x),f.y);}
    void main(){vec3 d=normalize(vP);float e=asin(clamp(d.y,-1.,1.)),u=atan(d.z,d.x)/6.2831853+.5+turn;
      float v=1.-(1.5707963-max(e,-.02))/3.1415926/.56;
      vec3 c=textureLod(t,vec2(u,v),0.).rgb*tint*gain;
      if(sOn>0.){float sa=atan(d.x,d.z)-sAz;sa=atan(sin(sa),cos(sa));vec2 q=vec2(sa*7.+sT*.012,d.y*17.);float cl=sN(q)*.55+sN(q*2.3+3.)*.28+sN(q*5.1+9.)*.17;
        float top=.25+.1*(sN(vec2(sa*5.+2.,1.5))-.5)+.07*(cl-.5),w=exp(-sa*sa*2.6)*(1.-smoothstep(top-.05,top+.03,d.y)),lum=dot(c,vec3(.33));
        vec3 bank=c*mix(.34,.74,cl)+lum*vec3(.03,.045,.07);c=mix(c,bank,w*.85);
        float rain=(1.-smoothstep(.02,.1,d.y))*exp(-sa*sa*9.)*(.7+.3*sN(vec2(sa*70.+d.y*14.,1.)));c=mix(c,vec3(lum)*vec3(.5,.56,.68),rain*.45);
        vec2 hp=vec2((sa-sAt)*4.2,(d.y-.11)*11.);float hot=exp(-dot(hp,hp));c+=vec3(.62,.7,1.)*sFl*w*(hot*(.25+1.5*cl*cl)+.07*cl)*.55;}
      /* two ranges of mesas, the far one hazier */
      float az=atan(d.x,d.z),n=sin(az*2.3+.7)+.6*sin(az*5.1+2.)+.3*sin(az*9.7),hz=.022+.05*smoothstep(.5,.7,n)+.008*sin(az*23.)*smoothstep(.5,.7,n)+.005*sin(az*13.);
      float n2=sin(az*3.1+3.)+.5*sin(az*7.3+1.),h2=.012+.026*smoothstep(.7,.85,n2)+.004*sin(az*31.);
      vec3 base=textureLod(t,vec2(u,.06),4.).rgb*tint*gain;
      if(dayK>.5){hz=hz*1.7+.004;h2*=1.5;float st=.95+.05*sin(d.y*95.+n*1.5);
        c=mix(haze,c,smoothstep(0.,.14,d.y)*.75+.25);
        if(d.y<hz)c=mix(haze,vec3(.60,.42,.36)*st,.48*smoothstep(-.01,.06,d.y)+.10);
        if(d.y<h2)c=mix(haze,vec3(.50,.28,.17)*st,.66*smoothstep(-.012,.03,d.y)+.05);}
      else{if(d.y<hz)c=mix(base*.62,c,.12);if(d.y<h2)c=mix(base*.34,c,.05);}
      gl_FragColor=vec4(c,1.);}` }); };
  SKY.night = { m: mat('sky_night', 0.455, 0.42, 0xa6bbea), fog: 0x1d2b44, den: 0.018, env: 1.0 };
  SKY.dawn = { m: mat('sky_dawn', -0.35, 0.95, 0xffd2b4), fog: 0xa8805f, den: 0.019, env: 0.8 };
  /* the ridge road, full morning: the same photographed sky turned so the sun is up behind the coach and lights the men's faces, brighter and less red. Its picture is shared with first light */
  SKY.day = { m: mat(SKY.dawn.m.uniforms.t.value, 0.02, 1.4, 0xfff0e4), fog: 0xc6ae91, den: 0.021, env: 1.0 }; SKY.day.m.uniforms.dayK.value = 1; SKY.day.m.uniforms.haze.value.set(SKY.day.fog);
  SKY.warm = scene.environment;
  const geo = new THREE.SphereGeometry(74, 48, 24);
  SKY.town = new THREE.Mesh(geo, SKY.night.m); SKY.town.position.set(0, 0, -8); SKY.train = new THREE.Mesh(geo, SKY.night.m); SKY.train.position.set(TX, 0, TZ - 8); SKY.train.renderOrder = SKY.town.renderOrder = -1;
  scene.add(SKY.town, SKY.train); LIT.sky.visible = false; if (trainFx.sky) trainFx.sky.visible = false;
}
function bakeSkies() { const pm = new THREE.PMREMGenerator(renderer), es = new THREE.Scene(), b = new THREE.Mesh(new THREE.SphereGeometry(5, 32, 16), SKY.night.m); es.add(b); es.add(new THREE.Mesh(new THREE.CircleGeometry(4.9, 24).rotateX(-Math.PI / 2).translate(0, -0.3, 0), new THREE.MeshBasicMaterial({ color: 0x3a2f26 })));
  for (const k of ['night', 'dawn', 'day']) { b.material = SKY[k].m; SKY[k].tex = pm.fromScene(es, 0.02).texture; } pm.dispose(); }
/* each stop's air: which sky, how much of it lights things, and the haze colour */
const BANKSET = new THREE.Group();
function setAir(A, i) {
  YARD.visible = !!A.ridge && !A.moving; ROAD.visible = !!A.ridge && !!A.moving; if (trainFx.ties) trainFx.ties.visible = !A.ridge;   /* each set is only there while you are in it */
  BANKSET.visible = !A.train && !A.ridge && i > 4; if (LIT.rim) { const b = !A.train && !A.ridge && i > 4; LIT.rim.intensity = b ? 14 : 45; LIT.rimC ??= LIT.rim.color.getHex(); LIT.rim.color.set(b ? 0xffd6a6 : LIT.rimC); }   /* 0.25.1: warm in the bank: the cool one left a blue patch on the polished counter */
  if (!SKY.night || !SKY.night.tex) return; const dawn = A.train && (A.moving || A.brake) && !A.inside, day = !!A.ridge, inside = A.inside || (!A.train && !day && (i < 2 || i > 4)), S = day ? SKY.day : dawn ? SKY.dawn : SKY.night;
  scene.environment = inside ? SKY.warm : S.tex; scene.environmentIntensity = inside ? 0.7 : S.env; scene.fog.color.set(inside ? 0x1e1a1c : S.fog); scene.fog.density = inside ? 0.008 : S.den; SKY.train.material = S.m; SKY.town.visible = !A.train && i < 5; SKY.train.visible = !!A.train || day;   /* each dome is 148 m across: the town's one cut through the bank and stood black over the water stop */
  fxTint(inside, dawn, day); if (HELD) HELD.light(scene.environment, inside ? 1.5 : 1.1, inside || dawn || day);
  if (LIT.hemi) { LIT.hemi.intensity = inside ? 0.9 : day ? 0.8 : dawn ? 0.45 : 0.9; LIT.hemi.color.set(inside ? 0x8a84a0 : day ? 0xdfe6f0 : dawn ? 0xffc8a0 : 0x7f97c4); LIT.hemi.groundColor.set(inside ? 0x3a2416 : day ? 0x8a6a4a : 0x2a2018); }
  if (LIT.hemi) STORM.hemi = LIT.hemi.intensity;
  if (LIT.front) LIT.front.intensity = inside ? 0.9 : dawn ? 0.5 : 0.7;
}
/* ground that never shows its repeat: two sizes of slow patchiness over the tile */
function patchy(m) { m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('void main() {', `float gH(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float gN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(gH(i),gH(i+vec2(1,0)),f.x),mix(gH(i+vec2(0,1)),gH(i+vec2(1,1)),f.x),f.y);}
void main() {`).replace('#include <map_fragment>', '#include <map_fragment>\n float gp=gN(vMapUv*.9)*.55+gN(vMapUv*.23)*.45; diffuseColor.rgb*=mix(.62,1.22,gp);'); }; m.customProgramCacheKey = () => 'patchy'; return m; }
/* a wagon road worn into a patchy ground: two wheel ruts, a paler crown, edges that wander. len: how many times the picture repeats across the ground (4 m each) */
function roadIn(m, len) { const first = m.onBeforeCompile; m.onBeforeCompile = sh => { first(sh); sh.fragmentShader = sh.fragmentShader.replace('diffuseColor.rgb*=mix(.62,1.22,gp);', `diffuseColor.rgb*=mix(.62,1.22,gp);
  float rz=(vMapUv.y-${(len / 2).toFixed(3)})*4.+(gN(vec2(vMapUv.x*.37,3.))-.5)*.7,ra=abs(rz),rn=gN(vMapUv*3.1)*.6+gN(vMapUv*9.)*.4,rk=1.-smoothstep(1.7,3.9,ra+(rn-.5)*1.6);
  float rt=exp(-pow((ra-.86+(gN(vec2(vMapUv.x*1.3,7.))-.5)*.16)/.2,2.)),rc=exp(-pow(ra/.42,2.));
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.34)))*vec3(1.16,.95,.76)*(.92+.2*rn),rk*.62);
  diffuseColor.rgb*=1.-rk*(.36*rt*(.7+.5*rn))+rk*.10*rc;`); }; m.customProgramCacheKey = () => 'patchyroad' + len; m.needsUpdate = true; return m; }
/* 0.20.0 where the moon hangs for each stop: street, train, or off */
function placeMoon(i) { const m = LIT.moon, A = AREAS[i]; if (!m || !A) return; setAir(A, i);
  const at = A.ridge ? [[...A.sun[0]], [...A.sun[1]]] : A.train ? (A.inside ? null : [[TX + 16, 24, TZ + 12], [TX + (A.riders ? -8 : 0), 0, TZ - 9]]) : i < 5 ? [[-16, 24, -6], [0.5, 0, -27]] : null;
  const dawn = A.train && (A.moving || A.brake); if (dawn && at) { at[0] = [TX - 95, 34, TZ + 26]; at[1] = [TX + (A.riders ? -5 : 6), 1, TZ - 9]; } m.color.set(A.ridge ? 0xfff0d6 : dawn ? 0xffb67e : 0xb4c6f2); m.angle = A.ridge ? 0.34 : dawn ? 0.42 : 1.0; m.shadow.needsUpdate = true;
  m.intensity = at ? (A.ridge ? 4.2 : dawn ? 3.0 : A.train ? 3.4 : 3.6) : 0; LIT.keyLive = !at; LIT.key.shadow.autoUpdate = false; LIT.key.shadow.needsUpdate = true; m.shadow.autoUpdate = !!at && (i > 1); if (!at) return;
  m.position.set(...at[0]); m.target.position.set(...at[1]); m.target.updateMatrixWorld(); m.shadow.needsUpdate = true; }
function homeLights() { if (!LIT.home) return; const [k, f, r, rt, fi] = LIT.home; LIT.key.position.copy(k); LIT.fill.position.copy(f); LIT.rim.position.copy(r); LIT.rim.target.position.copy(rt); LIT.rim.target.updateMatrixWorld(); LIT.fill.intensity = fi; LIT.key.intensity = LIT.home[5]; LIT.key.distance = LIT.home[6]; LIT.key.color.set(LIT.home[7]); LIT.want = null; renderer.shadowMap.needsUpdate = true; }
/* the walk up the bank steps, the dip to black, and the cut inside; nobody moves until the picture is back */
function updateCut(dtReal) {
  const c = game.cut; if (!c) return; c.t += dtReal; game.areaT = 0;
  if (c.phase === 'out') { fadeEl.style.opacity = clamp((c.t - 0.9) / 0.5, 0, 1);
    if (c.t >= 1.5) { const A = c.A; c.phase = 'in'; c.t = 0; game.rail = { pos: new THREE.CatmullRomCurve3(A.rail.map(V)), look: new THREE.CatmullRomCurve3(A.lookRail.map(V)), t: 0, T: A.railTime };
      view.pos.copy(V(A.rail[0])); view.look.copy(V(A.lookRail[0])); setLights(A, true); placeMoon(game.area); trainArrive(A); if (music) startMusic();
      if (A.stage) { $('stagecard').innerHTML = '<small>Stage ' + (A.stageNo || 2) + '</small><b>' + A.stage + '</b>'; $('stagecard').classList.add('on'); game.cardT = 2.4; } sfx('creak1', 0.6, 0.8); } }
  else { fadeEl.style.opacity = 1 - clamp(c.t / 0.5, 0, 1); if (c.t > 0.5) { fadeEl.style.opacity = 0; game.cut = null; } }
}
function updateBank(dt, dtReal) {
  if (game.cardT > 0 && (game.cardT -= dtReal) <= 0) $('stagecard').classList.remove('on');
  if (game.blowAt != null && !game.cut && game.areaT >= game.blowAt) { game.blowAt = null;
    const p = new THREE.Vector3(BX - 0.2, 1.1, BANK.zv + (FXS ? 1.7 : 0.55));   /* the new fireball is wider: in front of the door, not half inside the wall */ explode(p, false);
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
const trainFx = { smokeT: 0, stack: null, lamp: null, v: 0, want: 0, dist: 0, world: [], slide: [], ties: null, lamps: [], horses: [], puffT: 0, sway: { r: 0, x: 0, y: 0 } };
/* the middle of the running line and how far back a dropped horse is let go: the train's track, or the ridge road (rideOn switches it with the stage) */
const ORG = { x: TX, z: TZ - 9, back: 52, ridge: false };
const TRAIN_V = 12, WRAP = 110;   /* 0.20.0: the express runs at 12 m/s (a hard gallop); the train stays put and the desert slides past, repeating every 110 m */
function buildTrain() {
  const M = (n, color, rough = 0.85, s = [1, 1]) => { const m = new THREE.MeshStandardMaterial({ map: tex(n + '_col', true, s), normalMap: tex(n + '_nrm', false, s), roughnessMap: tex(n + '_rgh', false, s), color, roughness: rough }); m.userData.tiled = true; return m; };
  const box = (w, h, d, m, x, y, z, s = 1.6, solid = true) => { const b = new THREE.Mesh(uvBox(w, h, d, s), m); b.position.set(TX + MX * x, y, TZ + z); b.castShadow = true; b.receiveShadow = true; scene.add(b); if (solid) solids.push(b); return b; };
  /* sky of its own, drawn first and writing depth: it is the far wall of this set */
  if (LIT.sky) { const s = new THREE.Mesh(LIT.sky.geometry, LIT.sky.material.clone()); s.material.depthWrite = true; s.renderOrder = -1; s.position.set(TX, 0, TZ - 8); scene.add(s); trainFx.sky = s; }
  /* desert floor, the same packed dirt as Main Street under the moon */
  const G = FILM ? 'desert' : 'street', dirt = new THREE.MeshStandardMaterial({ map: tex(G + '_col', true, [30, 28]), normalMap: tex(G + '_nrm', false, [30, 28]), roughnessMap: tex(G + '_rgh', false, [30, 28]), color: FILM ? 0xc2b8a6 : 0x8a7a68 }); if (FILM) patchy(dirt); else moonlit(dirt, 0.45);
  const g = new THREE.Mesh(new THREE.PlaneGeometry(120, 110), dirt); g.rotation.x = -Math.PI / 2; g.position.set(TX, -0.02, TZ - 12); g.receiveShadow = true; scene.add(g); solids.push(g); trainFx.slide.push([g, 0.25]); dirt.defines.JSS_RAW = '';
  /* the line: a gravel bed, ties every 0.6 m and two rails */
  const { rail, tz } = TRAIN;
  const ballM = moonlit(M('ballast', 0x9a8f80, 0.95), 0.35); const bed = box(96, 0.24, 3.8, ballM, 0, 0.1, tz, 2.0); bed.castShadow = false; trainFx.slide.push([bed, 0.5]); ballM.defines.JSS_RAW = '';
  const tieM = moonlit(M('planks', 0x6a5440, 0.9), 0.3), tieG = uvBox(2.6, 0.14, 0.24, 1.2), n = 160, ties = new THREE.InstancedMesh(tieG, tieM, n), mm = new THREE.Matrix4();
  for (let i = 0; i < n; i++) { mm.makeRotationY((Math.sin(i * 12.9) * 0.5) * 0.03); mm.setPosition(TX - 48 + i * 0.6, 0.29, TZ + tz + Math.sin(i * 7.7) * 0.03); ties.setMatrixAt(i, mm); }
  ties.receiveShadow = true; ties.frustumCulled = false; scene.add(ties); trainFx.ties = ties;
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
  /* 0.20.0 the country the express runs through: brush, cactus and rock either side, clear of the riders' lanes; only out while the train is moving */
  const RIDE_SCENERY = []; { let q = 7; const R = () => (q = (q * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 30; i++) { const far = i % 3 !== 0; RIDE_SCENERY.push([['shrub', 'cactus', 'shrub', 'boulder', 'shrub', 'boulders'][i % 6], -54 + i * 3.6 + R() * 2, far ? -17.5 - R() * 22 : 0.5 + R() * 12, [1.6, 2.6, 2.0, 1.2, 1.5, 1.8][i % 6] * (0.8 + R() * 0.6), R() * 6]); } }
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
    P('shrub', { size: 1.4, x: -6.4, z: -4.4, ry: 2.2, out: 0.5 }), P('shrub', { size: 1.8, x: 12.5, z: -4.4, ry: 1.0, out: 0.5 }), P('shrub', { size: 2.0, x: 0, z: -14, ry: 2.0, out: 0.5 }),
    P('telegraph_pole', { h: 6.5, x: -28, z: -13.5, out: 0.4 }), P('telegraph_pole', { h: 6.5, x: -6, z: -13.5, out: 0.4 }), P('telegraph_pole', { h: 6.5, x: 16, z: -13.5, out: 0.4 }), P('telegraph_pole', { h: 6.5, x: 38, z: -13.5, out: 0.4 }), P('telegraph_pole', { h: 6.5, x: -50, z: -13.5, out: 0.4 }),
    ...RIDE_SCENERY.map(([n, x, z, k, ry]) => P(n, { [n === 'shrub' || n === 'boulders' ? 'size' : 'h']: k, x, z, ry, out: 0.5, ride: true })),
    /* inside the express car: coin crates and mail sacks to hide behind, the express safe at the far end */
    P('crates', { h: 1.35, x: -1.0, z: zA + 0.55, ry: 0.05 }), P('wood_crate', { size: 0.9, x: -0.2, z: zA + 0.45, ry: -0.1 }),
    P('gold_crate', { h: 0.3, x: -0.15, z: zA + 0.45, y: 0.4, ry: 0.1 }),
    P('crates', { h: 1.2, x: -1.4, z: zB - 0.55, ry: -0.05, len: 1.4 }),
    P('vault_door', { h: 1.15, x: ix0 + 0.55, z: zA + 0.5, ry: Math.PI / 2 }), P('strongbox', { h: 0.5, x: ix0 + 0.5, z: zB - 0.45, ry: 1.4 }),
    P('barrel', { h: 0.95, x: 2.8, z: zA + 0.4, tint: 0x9a7a5a }), P('wood_crate', { size: 0.85, x: 3.4, z: zB - 0.35, ry: 1.57 }),
    P('set:wine3', { x: 2.8, z: zA + 0.4, y: 0.95, brk: 'life' }),
    ...items([[-0.8, 'whiskey'], [-1.42, 'wine0']], zA + 0.55, 1.38).map(([n, o]) => P(n, o)), ...items([[-1.2, 'jug']], zA + 0.55, 1.35).map(([n, o]) => P(n, o)), ...items([[-2.6, 'milkjug'], [-3.0, 'milkjug']], zB - 0.3, 0).map(([n, o]) => P(n, o)),
    /* the water stop: the crew's bottles on the crates and barrels, and a bundle of dynamite */
    P('dynamite', { size: 0.36, x: 7.8, z: -4.3, y: 1.35, brk: 'dynamite' }), ...items([[8.85, 'whiskey'], [9.15, 'wine1']], -3.4, 1.0).map(([n, o]) => P(n, o)), ...items([[4.8, 'jug']], -6.8, 1.0).map(([n, o]) => P(n, o)), ...items([[4.2, 'milkjug'], [4.9, 'wine3']], -4.6, 0.95).map(([n, o]) => P(n, o)),
    P('lever_rifle', { size: 1.0, x: 14.2, z: -8.6, y: TR + 0.12, ry: 0.4, brk: 'rifle', fix: true }),   /* a Winchester left on the car roof for the riders */
    P('lantern', { h: 0.4, x: 0.4, z: iz, y: TRAIN.ih - 0.55, lamp: 0xffb060, floorY: 0, brk: 'lamp' }), P('lantern', { h: 0.4, x: -3.4, z: iz, y: TRAIN.ih - 0.55, lamp: 0xffb060, floorY: 0, brk: 'lamp' }),
  ];
  for (const [n, o] of LAY.sort(seatLast)) { const p = await place(n, o);
    if (o.tint) p.traverse(m => { if (m.isMesh) { m.material = m.material.clone(); m.material.color = new THREE.Color(o.tint); } });
    if (o.out) p.traverse(m => { if (m.isMesh) m.material = moonlit(m.material.clone(), o.out); });
    if (o.raw) p.traverse(m => { if (m.isMesh) m.material.userData.tiled = true; });   /* a painted colour atlas: the arcade saturation boost turned the engine pink and lime */
    if (o.lamp) { lamp(p, o.lamp, o.floorY || 0); trainFx.lamps.push({ p, z: p.position.z, ph: Math.random() * 6 }); }
    if (o.z - TZ < 40 && !o.fix && !GUNS[o.brk] && n !== 'locomotive' && n !== 'boxcar') { const stay = o.ride || n === 'telegraph_pole' || Math.abs(o.z - TZ + 9) > 8.5; trainFx.world.push({ p, x0: p.position.x, wrap: stay, ride: !!o.ride }); if (o.ride) p.visible = false; }
    if (o.brk) { const b = { g: p, kind: o.brk, alive: true, box: new THREE.Box3().setFromObject(p) };
      if (GUNS[o.brk] || o.brk === 'life') pickup(b); if (o.item) b.item = o.item; if (o.z < 40 && o.x > TX - 40 && !o.fix) b.st = true;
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
    pos: [4.0, 1.64, 0.9], look: [4.6, 2.0, -9.0], drift: [4.1, 1.64, 0.8], driftT: 9,
    rail: [[3.0, 1.64, 14], [3.6, 1.64, 7], [4.0, 1.64, 0.9]], lookRail: [[2.5, 2.2, -9], [3.4, 2.1, -9], [4.6, 2.0, -9.0]], railTime: 3.6,
    key: [4.0, 8.0, -1.0], fillAt: [4.0, 3.0, 0.5], fillI: 4, keyI: 45, keyD: 30, keyC: 0xc4ceec, rim: [[6, 5.5, -17], [5, 1, -5]],
    wave: [
      { file: 'deputy', at: 1.6, enter: 'step', roof: true, y: 2.4, from: [10.2, -11.5], path: [[10.2, -10.3, TR], [8.4, -8.3, TR]] },   /* climbs the far side of the express car onto its roof */
      { file: 'outlaw', at: 2.5, enter: 'step', from: [5.4, -11.9], path: [[1.95, -11.7], [1.95, -7.0]], to: [2.6, -3.1], quick: true },   /* along the far side of the express car and out through the gap */   /* out of the gap behind the tender */
      { file: 'pinkerton', at: 3.6, enter: 'step', from: [5.4, -11.9], path: [[1.95, -11.7], [1.95, -7.0]], to: [3.0, -1.9] },   /* 0.28.0: out of the gap and right up to you (behind the boulder he was at the picture's edge) */
      { file: 'sheriff', at: 4.4, enter: 'step', from: [-18, -6.0], path: [[-8, -5.9]], to: [1.4, -4.6] },   /* round the front of the engine */
      { file: 'young_outlaw', at: 5.6, enter: 'rise', from: [8.4, -5.35], throwAfter: true },   /* behind the crates */
      { file: 'old_gunslinger', at: 6.6, enter: 'step', roof: true, y: TR, from: [17.5, -9.0], path: [[13.2, -8.6, TR]], leap: [6.7, -5.6] },   /* across the freight car roof and down */
      { file: 'pinkerton_heavy', at: 7.6, enter: 'step', from: [13.6, -11.9], path: [[12.2, -11.9], [12.2, -6.2]], to: [6.4, -2.8] },   /* through the gap between the cars, right up close */
      { file: 'deputy', at: 8.8, enter: 'step', from: [-18, -6.0], path: [[-8, -5.9]], to: [1.8, -3.6] },
    ] }),
  trainArea({ name: 'The Express Car', inside: true, moving: true, cut: { door: [TX - 7.2, 1.64, -6.2], doorLook: [TX - 7.2, 1.7, -9] },
    pos: [2.3, 1.64, TI + 0.2], look: [-4.7, 1.25, TI], drift: [2.4, 1.64, TI + 0.25], driftT: 9,   /* 0.25.1: 1.3 m further in: the men read small down the length of the car */
    rail: [[3.9, 1.64, TI + 1.0], [3.4, 1.64, TI + 0.6], [2.3, 1.64, TI + 0.2]], lookRail: [[0, 1.4, TI + 1.4], [-2, 1.3, TI + 0.6], [-4.7, 1.25, TI]], railTime: 1.6,
    key: [0.4, 2.45, TI], fillAt: [1.7, 2.2, TI], fillI: 3, keyI: 26, keyD: 12, rim: [[-4.3, 2.4, TI - 0.6], [0, 0.6, TI]],
    wave: [
      { file: 'deputy', at: 0.5, enter: 'rise', from: [-2.0, TI - 0.85], quick: true },   /* behind the coin crates, right */
      { file: 'outlaw', at: 1.4, enter: 'step', from: [-5.7, TI + 1.05], path: [[-5.3, TI + 0.2], [-4.4, TI]], to: [-3.1, TI + 0.2] },   /* in through the front doorway */
      { file: 'pinkerton', at: 2.6, enter: 'rise', from: [-2.4, TI + 0.85] },   /* behind the mail crates, left */
      { file: 'pinkerton_heavy', at: 3.8, enter: 'step', from: [-5.7, TI + 1.05], path: [[-5.3, TI + 0.2], [-4.4, TI]], to: [-1.2, TI - 0.1] },
      { file: 'young_outlaw', at: 5.0, enter: 'step', from: [-5.7, TI + 1.05], path: [[-5.3, TI + 0.2], [-4.4, TI]], to: [-3.2, TI + 0.2], throwAfter: true },
      { file: 'sheriff', at: 6.0, enter: 'step', from: [-5.7, TI + 1.05], path: [[-5.3, TI + 0.2], [-4.4, TI]], to: [-2.6, TI + 0.5] },
    ] }),
  /* 0.20.0: up on the express car roof with the train at full speed, looking back down the line: riders come up out of the dark on both sides, men work forward along the freight car roof */
  trainArea({ name: 'The Riders', riders: true, moving: true, cut: { door: [TX + 3.8, 1.64, TZ + TI], doorLook: [TX + 6, 1.6, TZ + TI] },
    pos: [10.4, TR + 1.2, -7.75], look: [17, 2.5, -5.6], drift: [10.7, TR + 1.15, -7.7], driftT: 14,
    rail: [[7.6, TR + 0.7, -8.8], [8.8, TR + 1.4, -8.4], [10.4, TR + 1.2, -7.75]], lookRail: [[22, 3.6, -9], [20, 3.0, -7.2], [17, 2.5, -5.6]], railTime: 1.8,
    key: [15, 8.0, -3.0], fillAt: [12, TR + 2.5, -5], fillI: 3, keyI: 40, keyD: 30, keyC: 0xc4ceec, rim: [[24, 6, -16], [16, 1.5, -6]],
    wave: [
      { file: 'outlaw', at: 0.4, enter: 'ride', from: [36, -4.6], to: [15.0, -4.5] },
      { file: 'deputy', at: 1.6, enter: 'ride', from: [40, -2.4], to: [16.4, -2.7] },
      { file: 'old_gunslinger', at: 4.2, enter: 'step', roof: true, y: 2.3, from: [23.6, -9.2], path: [[21.4, -9.1, TR], [18.4, -8.7, TR]] },   /* up the end ladder of the freight car */
      { file: 'young_outlaw', at: 6.0, enter: 'ride', from: [38, -5.0], to: [14.4, -4.3] },
      { file: 'pinkerton_heavy', at: 7.4, enter: 'step', roof: true, y: 2.3, from: [23.6, -8.9], path: [[21.4, -8.9, TR], [20.3, -9.2, TR]] },   /* 0.25.1: both stop further back: their heads left the top of the picture, and the second stood on the first */
      { file: 'sheriff', at: 8.6, enter: 'ride', from: [40, -3.0], to: [15.8, -3.3] },
    ] }),
  /* 0.28.0 rebuilt: it was shot from the car roof, looking down on open desert at men 11 to 17 m away. Now she has stopped, and you stand at her nose
     looking back along the train: they come round the front, out of the gap behind the tender, and in off the desert */
  trainArea({ name: 'The Engine', brake: true, halt: true, cut: { door: [TX - 7.0, TR + 1.5, TZ - 9], doorLook: [TX + 4, 3.4, TZ - 9] },
    pos: [-12.2, 1.64, -2.6], look: [-5.5, 1.7, -6.6], drift: [-12.0, 1.64, -2.7], driftT: 9,
    rail: [[-14.8, 1.64, -1.8], [-13.4, 1.64, -2.1], [-12.2, 1.64, -2.6]], lookRail: [[-12, 2.7, -8.8], [-8.5, 2.2, -7.8], [-5.5, 1.7, -6.6]], railTime: 2.2,
    key: [-9, 8.5, -1], fillAt: [-11, 3.2, -1.5], fillI: 3, keyI: 70, keyD: 30, rim: [[-8, 6, -17], [-7, 1.5, -6]],
    wave: [
      { file: 'outlaw', at: 0.3, enter: 'step', from: [-16.5, -12.5], path: [[-15.6, -9.0], [-14.4, -6.3]], to: [-9.2, -5.9], quick: true },   /* round her nose */
      { file: 'deputy', at: 0.9, enter: 'step', from: [-5, 4], path: [[-4.8, -1.5]], to: [-6.0, -4.2] },   /* in off the desert, our side */
      { file: 'pinkerton', at: 2.2, enter: 'step', from: [1.95, -11.7], path: [[1.95, -6.6]], to: [-6.9, -5.9] },   /* out of the gap behind the tender and up the line at you */
      { file: 'sheriff', at: 3.8, enter: 'step', from: [-16.5, -12.5], path: [[-15.6, -9.0], [-14.4, -6.3]], to: [-8.4, -4.9] },
      { file: 'old_gunslinger', at: 5.2, enter: 'step', from: [-5, 4], path: [[-4.8, -1.5]], to: [-7.4, -4.0], throwAfter: true },
      { file: 'young_outlaw', at: 6.4, enter: 'step', from: [1.95, -11.7], path: [[1.95, -6.6]], to: [-6.2, -5.4] },
      { file: 'pinkerton_heavy', at: 7.6, enter: 'step', from: [-16.5, -12.5], path: [[-15.6, -9.0], [-14.4, -6.3]], to: [-10.0, -5.0] },   /* the last one comes right up close */
    ] }),
  /* 0.23.0 the last stop: you and the boss, beside the engine at first light. Three rounds; wait for the word, then beat his draw */
  trainArea({ name: 'The Duel', brake: true, halt: true, duel: true, end: true, cut: { door: [TX + 10.6, 1.64, TZ - 3.6], doorLook: [TX + 4, 1.8, TZ - 6.4] },
    /* 0.25.1: 3.4 m from him and low, the engine running away behind him: he was small and lost against the wheels */
    pos: [-0.6, 1.0, -1.5], look: [-3.2, 1.2, -3.6], drift: [-0.7, 1.0, -1.6], driftT: 14,
    rail: [[0.2, 1.7, 3.2], [-0.9, 1.4, 0.6], [-0.6, 1.0, -1.5]], lookRail: [[-2.8, 1.5, -3.8], [-3.0, 1.4, -3.7], [-3.2, 1.2, -3.6]], railTime: 2.4,
    key: [-3, 8.5, -1], fillAt: [-1.0, 2.6, 0.5], fillI: 3, keyI: 70, keyD: 30, rim: [[-8, 6, -12], [-3.6, 1.2, -3.6]],
    wave: [{ file: 'crime_boss', at: 0, duel: 3, enter: 'duel', from: [-3.3, -3.6] }] }),
];
/* a puff that streams back past the train (world -x is behind her) */
function streamPuff(p, tint, s0, life, vx, vy, op, vz = 0, steam = false) {
  if (FXS) { const w = steam ? 1.55 : 1.15, c = steam ? [w * FXT[0], w * FXT[1], w * 1.05 * FXT[2]] : [w * FXT[0], w * 0.86 * FXT[1], w * 0.68 * FXT[2]]; (steam && FXS.sheets.cloud.g ? FXS.sheets.cloud : FXS.sheets.smoke).add({ x: p.x, y: p.y, z: p.z, vx: -vx, vy, vz, drag: 0.15, vr: rnd(-0.4, 0.4), life, s0: s0 * 0.7, s1: s0 * 3, c, a0: op * 1.5, a1: 0, fade: 0.12, gy: steam ? -1e6 : 0 }); return; }
  const sp = sprite('smoke_04', tint, THREE.NormalBlending, 0); sp.position.copy(p); sp.material.rotation = Math.random() * 6;
  addFx(sp, life, (f, k, dt) => { sp.position.x -= vx * dt; sp.position.y += vy * dt * (1 - k * 0.5); sp.position.z += vz * dt; sp.scale.setScalar(s0 * (0.6 + k * 2.6)); sp.material.opacity = op * Math.min(1, k * 7) * (1 - k); });
}
/* set the desert out for the distance run so far */
function layWorld() {
  const F = trainFx, d = F.dist;
  for (const o of F.world) { let x = o.x0 - d; if (o.wrap) { x = ((x - TX + 55) % WRAP + WRAP) % WRAP - 55 + TX; } o.p.position.x = x; o.p.visible = o.wrap ? !o.ride || d > 0 && F.riding : x > TX - 58; o.p.updateMatrixWorld(true); }
  for (const [m, k] of F.slide) { const M = m.material; for (const t of ['map', 'normalMap', 'roughnessMap', 'emissiveMap']) if (M[t]) M[t].offset.x = (d * k) % 1; }
  if (F.ties) F.ties.position.x = -(d % 0.6);
}
/* what the train is doing when the picture comes up on a stop: running for the car and the riders, braking for the engine */
function trainArrive(A) {
  const F = trainFx; if (A.ridge) return ridgeArrive(A, true); if (!A.train) return;
  if (A.moving) { F.v = F.want = TRAIN_V; F.riding = !A.inside; if (F.dist < 60) F.dist = 60; layWorld(); }
  else if (A.halt) { if (F.v > 0.5) sfx('train_stop', 1); F.v = F.want = 0; F.riding = false; F.dist = WRAP * Math.ceil(F.dist / WRAP); layWorld(); }   /* she has stopped by the time the picture is back: you stand on the ground here */
  else if (A.brake && F.v > 0.5) { const a = 3.4, D = F.v * F.v / (2 * a); F.riding = false; F.dist = WRAP * Math.ceil((F.dist + D) / WRAP) - D; F.want = 0; layWorld(); sfx('train_stop', 1); }   /* she comes to rest exactly where the set was built */
}
function resetTrain() { const F = trainFx; resetRidge(); for (const p of F.sunk || []) p.position.y += 60; F.sunk = []; F.v = F.want = F.dist = 0; F.riding = false; F.smokeT = 0; F.sway.r = F.sway.x = F.sway.y = 0; for (const h of F.horses) { h.man = null; h.g.visible = false; } for (const o of F.world) o.p.visible = !o.ride; layWorld(); }
function updateTrain(dt) {
  const F = trainFx, a = AREAS[game.area]; trainSound(a); if (a && a.ridge) return updateRidge(dt, a); if (!a || !a.train || !F.stack) return;
  F.v += clamp(F.want - F.v, -3.4 * dt, 1.6 * dt); if (F.want === 0 && F.v < 0.02) F.v = 0;
  if (F.v > 0) { F.dist += F.v * dt; layWorld(); }
  const m = F.v / TRAIN_V, t = game.t;
  /* a car on jointed rail: a slow roll, a quicker bounce, and a small jolt at each rail joint (11.9 m apart) */
  const j = Math.exp(-((F.dist % 11.9) / 1.1)); F.sway.r = m * (Math.sin(t * 5.1) * 0.0055 + Math.sin(t * 8.3 + 1) * 0.0025); F.sway.x = m * Math.sin(t * 4.3 + 0.7) * 0.016; F.sway.y = m * (Math.sin(t * 7.7) * 0.006 - j * 0.012);
  for (const L of F.lamps) { const g = m * (Math.sin(t * 5.1 - 0.9 + L.ph * 0.1) * 0.13 + Math.sin(t * 3.1 + L.ph) * 0.05); L.p.rotation.x = g; L.p.position.z = L.z - 0.4 * Math.sin(g); }
  if ((F.smokeT -= dt) <= 0) {
    if (F.v > 2) { F.smokeT = FXS ? 0.13 : 0.09; streamPuff(F.stack.clone().add(new THREE.Vector3(rnd(-0.2, 0.2), 0.2, rnd(-0.2, 0.2))), 0x6d675f, rnd(1.0, 1.7), rnd(2.0, 2.8), F.v * 0.9, rnd(1.5, 2.3), 0.34, rnd(-0.9, -0.3), true); }
    else { F.smokeT = rnd(0.45, 0.8); smokePuff(F.stack.clone().add(new THREE.Vector3(rnd(-0.2, 0.2), 0, rnd(-0.2, 0.2))), rnd(1.0, 1.5)); } }
  if (F.lamp) F.lamp.material.opacity = 0.85 + Math.sin(t * 17) * 0.05;
  updateHorses(dt);
}
/* the running sound: two recorded loops (outside and inside the car), each overlapped with itself so there is no seam */
const loops = {};
function loopSfx(n, vol) {
  const L = loops[n] ||= { g: null, next: 0 }, b = bufs[n]; if (!b || MUTE) return;
  if (!L.g) { L.g = AC.createGain(); L.g.gain.value = 0; L.g.connect(duckF); }
  L.g.gain.setTargetAtTime(vol, AC.currentTime, 0.25);
  if (vol > 0.01 && AC.currentTime > L.next - 1.6) { const s = AC.createBufferSource(), e = AC.createGain(), t0 = Math.max(AC.currentTime, L.next - 1.5), D = b.duration; s.buffer = b; s.connect(e); e.connect(L.g); e.gain.setValueAtTime(0, t0); e.gain.linearRampToValueAtTime(1, t0 + 1.5); e.gain.setValueAtTime(1, t0 + D - 1.5); e.gain.linearRampToValueAtTime(0, t0 + D); s.start(t0); L.next = t0 + D; }
}
function trainSound(a) {
  { const out = a && !game.results && !(a.inside || !a.train && !a.ridge && (game.area < 2 || game.area > 4)); loopSfx('wind', out ? a.duel ? 0.3 : a.ridge && a.moving ? 0.26 : 0.16 : 0); }   /* 0.24.0 recorded wind outdoors, a little stronger at the duel */
  const m = a && a.train && !game.results ? trainFx.v / TRAIN_V : 0, near = trainFx.horses.some(h => h.g.visible && h.man && h.man.alive);
  loopSfx('train_run', m * (a.inside ? 0.25 : 0.75)); loopSfx('train_in', a.inside ? m * 0.9 : 0); loopSfx('gallop', near ? 0.7 : a && a.ridge && !game.results && trainFx.v > 3 ? 0.4 : 0);   /* the coach's own team is always running on the ridge road */
}
/* ---------- 0.20.0 riders: lawmen on horseback who chase the express ----------
   Horse: "Midnight" by Hoodbooger420 (Sketchfab, CC BY 4.0), its own recorded gallop. The man sits on the saddle bone, so he rises and
   falls with the horse; his knees and boots are set from the saddle, his body twists toward us and his arms use the same aim as on foot. */
async function makeHorses(n, into = trainFx.horses) {
  const gltf = await loadGLB('midnight');
  for (let i = 0; i < n; i++) { const g = skClone(gltf.scene), bones = {}; g.traverse(o => { if (o.isBone) bones[o.name] = o; if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; o.material = o.material.clone(); o.material.envMapIntensity = 0.8; o.material.color.setHex([0xffffff, 0xd9b48c, 0xf0e2d0, 0xb99a80][i % 4]); } });
    const piv = new THREE.Group(); piv.add(g); piv.visible = false; scene.add(piv); const mixer = new THREE.AnimationMixer(g), A = {}; for (const c of gltf.animations) A[c.name] = mixer.clipAction(c); A.Gallop.play(); A.Gallop.time = i * 0.17;
    into.push({ g: piv, seat: Object.values(bones).find(b => /^Saddle/.test(b.name)), mixer, A, man: null, x: 0, z: 0, tx: 0, tz: 0, ph: i * 2.1, puff: 0 }); }
}
function mount(e) {
  const h = trainFx.horses.find(q => !q.g.visible) || trainFx.horses.find(q => !q.man || !q.man.alive); if (!h) { e.state = 'off'; e.alive = false; e.g.visible = false; checkClear(); return; }
  if (h.man && h.man.horse === h) h.man.horse = null; h.man = e; e.horse = h; e.rideIn = false; e.off = null; h.x = e.w.from[0]; h.z = e.w.from[1]; h.tx = e.w.to[0]; h.tz = e.w.to[1]; h.g.visible = true; h.loose = 0; e.g.rotation.x = 0; h.vx = h.vz = 0; h.next = null; h.g.position.set(h.x, 0, h.z); sfx(pick(['whinny1', 'whinny2']), 0.45, rnd(0.92, 1.05));
}
function updateHorses(dt) {
  const HS = trainFx.horses; for (let i = 0; i < HS.length; i++) for (let j = i + 1; j < HS.length; j++) { const a = HS[i], b = HS[j]; if (!a.g.visible || !b.g.visible) continue; const dx = a.x - b.x, dz = a.z - b.z; if (Math.abs(dx) > 3.4 || Math.abs(dz) > 1.35) continue;
    const s = dz < 0 ? -1 : 1, q = (1.35 - Math.abs(dz)) * dt * 5 * (1 - Math.abs(dx) / 3.6); a.z += s * q; b.z -= s * q; const f = dx < 0 ? -1 : 1; a.x += f * dt * (b.loose || a.loose ? 1.6 : 0.6); b.x -= f * dt * (b.loose || a.loose ? 1.6 : 0.6); }
  for (const h of trainFx.horses) { if (!h.g.visible) continue; const e = h.man;
    if (h.loose) { h.loose += dt; h.vx += ((ORG.ridge ? -9.5 : -6.5) - h.vx) * Math.min(1, dt * (ORG.ridge ? 1.3 : 0.8)); { const side = h.z > ORG.z ? 1 : -1, near = trainFx.horses.some(q => q !== h && q.g.visible && Math.abs(q.x - h.x) < 3.4 && (q.z - h.z) * side > 0 && Math.abs(q.z - h.z) < 2.6); if (!near) h.z += side * 1.7 * dt; } if (ORG.ridge) ridgeLoose(h, e); if (h.x < ORG.x - (ORG.ridge ? 62 : ORG.back)) { h.g.visible = false; if (e && e.horse === h) e.horse = null; continue; } }   /* no rider: he drops back and peels away from the line */
    else if (ORG.ridge) ridgeRide(h, e, dt);
    else { const want = clamp((h.tx - h.x) * 1.1, -6, 6.5); h.vx += (want - h.vx) * Math.min(1, dt * 2.5); h.z += (h.tz - h.z) * Math.min(1, dt * 1.2); if (e && Math.abs(h.tx - h.x) < 0.6) e.rideIn = true; }
    h.x += h.vx * dt; const t = game.t + h.ph, live = h.loose ? 0 : 1;
    h.g.position.set(h.x + live * Math.sin(t * 0.7) * 0.5, 0, h.z + live * Math.sin(t * 0.43) * 0.22); h.g.rotation.y = h.loose ? (h.z > ORG.z ? -0.22 : 0.22) : Math.sin(t * 0.43 + 1.5) * 0.03 + (ORG.ridge ? -Math.atan2(h.vz || 0, 11) : 0);
    h.A.Gallop.timeScale = clamp((trainFx.v + h.vx) / 6.71, 0.7, 1.7); h.mixer.update(dt); h.g.updateMatrixWorld(true);
    if ((h.puff -= dt) <= 0) { h.puff = 0.1; streamPuff(new THREE.Vector3(h.g.position.x - 0.6, 0.15, h.g.position.z + rnd(-0.25, 0.25)), 0x8d7a64, rnd(0.5, 0.8), rnd(0.7, 1.1), trainFx.v * 0.75, 0.7, 0.3); }
  }
}
const _seat = new THREE.Vector3(), _hp = new THREE.Vector3(), _k = new THREE.Vector3();
function rideMan(e, dt) {
  const h = e.horse, B = e.bones, g = e.g;
  if (!e.alive && !h.loose && (e.state === 'dead' || e.t > 0.5)) h.loose = 0.001;
  if (e.state === 'dead') {   /* shot out of the saddle: he drops, hits the dirt and is left behind */
    if (!e.off) { e.off = { y: g.position.y, vy: 1.1, vx: 0.5, tip: 0 }; g.rotation.order = 'YXZ'; } const o = e.off; o.tip += ((o.y > 0 ? -1.15 : 0) - o.tip) * Math.min(1, dt * (o.y > 0 ? 5 : 3.2)); g.rotation.x = o.tip; if (e.cur) e.cur.timeScale = o.y > 0 ? 1.7 : 1; o.vy -= 9.8 * dt; o.y = Math.max(0, o.y + o.vy * dt); o.vx += ((o.y > 0 ? trainFx.v * 0.55 : trainFx.v) - o.vx) * Math.min(1, dt * 5);
    if (o.y === 0 && !o.hit) { o.hit = true; dust(g.position.clone().setY(0.1), 1.2); sfx('wood', 0.5, 0.55); }
    g.position.x -= o.vx * dt; g.position.y = o.y; g.position.z += (h.z > ORG.z ? 0.5 : -0.5) * dt * (o.y > 0 ? 1 : 0); e.gy = g.position.y; if (g.position.x < ORG.x - ORG.back + 2) { g.visible = false; e.state = 'off'; e.horse = null; } return; }
  /* horse faces world +x; the man's model faces +z at rotation 0 */
  const hy = h.g.rotation.y + Math.PI / 2; let d = Math.atan2(camera.position.x - g.position.x, camera.position.z - g.position.z) - hy; d = Math.atan2(Math.sin(d), Math.cos(d));
  g.rotation.y = hy + clamp(d, -0.45, 0.45); h.seat.getWorldPosition(_seat); g.updateMatrixWorld(true); B.Hips.getWorldPosition(_hp); g.position.add(_k.copy(_seat).sub(_hp)); g.position.y += SEAT_Y; g.updateMatrixWorld(true); e.gy = g.position.y;
  const c = Math.cos(h.g.rotation.y), s = -Math.sin(h.g.rotation.y); const at = (f, u, r) => _k.set(_seat.x + f * c - r * s, _seat.y + SEAT_Y + u, _seat.z + f * s + r * c).clone();
  for (const [S, k] of [['Left', -1], ['Right', 1]]) { const U = B[S + 'UpLeg'], K = B[S + 'Leg'], F = B[S + 'Foot'], T = B[S + 'ToeBase']; if (!U || !K || !F) continue;
    pointBone(U, K, at(0.42, -0.2, 0.34 * k), 1); pointBone(K, F, at(0.22, -0.72, 0.36 * k), 1); if (T) pointBone(F, T, at(0.6, -0.78, 0.42 * k), 0.8); }
  if ((e.state === 'ride' || e.state === 'disarmed') && B.LeftArm) for (const [S, k] of [['Left', -1], ['Right', 1]]) { pointBone(B[S + 'Arm'], B[S + 'ForeArm'], at(0.18, 0.18, 0.3 * k), 0.85); pointBone(B[S + 'ForeArm'], B[S + 'Hand'], at(0.5, 0.16, 0.08 * k), 0.85); }
}
const SEAT_Y = 0.08;
for (const A of TRAIN_AREAS) A.train = true;

/* ---------- Stage 4, The Ridge Road (working name) ----------
   Your gang has the gold on a stagecoach and is running for the ridge; the law wants it back. One stop on foot at a way station, then four from the back
   of your own coach, facing back down the road. Two sets of their own, 300 m east of the saloon: the yard at z 0 and the road at z 120. On the road the
   coach stands still and the country slides past, as it does for the train: riders face world +x and close in from -x. docs/ridge-road.md has the staging. */
const RX = 300, RZ = 120, YX = 300, YZ = 0, RWRAP = 110, RBACK = 74;
const YARD = new THREE.Group(), ROAD = new THREE.Group(); scene.add(YARD, ROAD);
const RIDGE = { dist: 0, mode: 'road', run: false, world: [], slide: [], team: [], coach: null, wagon: null, charges: [], dustT: 0, slow: false };
/* what stands in the yard, in its own coordinates: x across, z toward us */
const yardLay = () => [
  ['general_store', { h: 5.4, x: -3.4, z: -9.5 }],
  ['stagecoach_plain', { h: 2.8, x: 4.7, z: -6.9, ry: 2.75 }], ['horse', { h: 1.75, x: 7.9, z: -7.6, ry: 1.2 }], ['horse', { h: 1.75, x: 8.4, z: -6.3, ry: 1.2 }],   /* your coach, team hitched, ready to go */
  ['strongbox', { h: 0.55, x: 3.05, z: -5.0, ry: 0.35 }], ['gold_crate', { h: 0.3, x: 4.1, z: -4.6, ry: -0.3 }], ['gold_crate', { h: 0.3, x: 4.05, z: -4.62, y: 0.3, ry: 0.1 }],   /* the last of the gold */
  ['hay_bales', { h: 1.2, x: -0.75, z: -3.6, ry: 0.15 }], ['crates', { h: 1.3, x: 1.9, z: -4.15, ry: -0.2 }],
  ['barrels', { h: 1.05, x: -5.6, z: -4.2, ry: 0.5 }], ['water_trough', { h: 0.7, x: 6.9, z: -3.6, ry: 0.1 }], ['hitching_post', { h: 1.1, x: -8.3, z: -3.9, ry: 0.1 }], ['horse', { h: 1.75, x: -8.4, z: -5.3, ry: 1.7 }],
  ['outhouse', { h: 2.4, x: 2.2, z: -13.2, ry: -0.25 }], ['wanted_board', { h: 2.1, x: -6.9, z: -2.6, ry: 0.55 }], ['barrels', { h: 0.95, x: 4.9, z: -3.3, ry: 0.3 }],
  ['boulder', { h: 5.5, x: 13, z: -19, ry: 1 }], ['boulder', { h: 7.5, x: -16, z: -24, ry: 2.4 }], ['boulder', { h: 4, x: 5, z: -27, ry: 0.4 }], ['cactus', { h: 2.8, y: -0.1, x: 10.5, z: -12, ry: 1 }], ['cactus', { h: 2.2, y: -0.1, x: -12, z: -10, ry: 2 }], ['shrub', { size: 1.6, x: 8.6, z: -10.4, ry: 1 }], ['shrub', { size: 1.4, x: -10.2, z: -3.2, ry: 2 }],
  ['telegraph_pole', { h: 6.5, x: 1.2, z: -16.5, ry: 0.2 }], ['telegraph_pole', { h: 6.5, x: 14, z: -14.5, ry: 0.2 }],
  ['lever_rifle', { size: 1.0, x: 4.9, z: -3.3, y: 0.97, ry: 0.4, brk: 'rifle' }], ['set:wine3', { x: -5.6, z: -4.2, y: 1.05, brk: 'life' }],
  ['set:whiskey', { x: 1.75, z: -4.1, y: 1.3, ry: 1, brk: 'glass', item: 'whiskey' }], ['set:wine1', { x: 2.05, z: -4.2, y: 1.3, ry: 2, brk: 'glass', item: 'wine1' }], ['set:jug', { x: -0.95, z: -3.6, y: 1.2, ry: 3, brk: 'clay', item: 'jug' }], ['set:milkjug', { x: 6.1, z: -2.9, y: 0, ry: 1, brk: 'knock', item: 'milkjug' }],
];
/* the road's country: [model, placing, which stretches it belongs to]. One pass is 110 m long, then it repeats; x runs -74 to 36 */
function roadLay() {
  let q = 11; const R = () => (q = (q * 16807) % 2147483647) / 2147483647, L = [];
  for (let i = 0; i < 34; i++) { const near = i % 3 === 0, s = i % 2 ? 1 : -1, n = ['shrub', 'shrub', 'cactus', 'shrub', 'boulders', 'boulder'][i % 6]; L.push([n, { [n === 'shrub' || n === 'boulders' ? 'size' : 'h']: { shrub: 2.4, boulders: 2.2, cactus: 2.5, boulder: 1.6 }[n] * (0.8 + R() * 0.6), y: n === 'cactus' ? -0.1 : 0, x: i * RWRAP / 34 + R() * 2, z: s * (near ? 4.6 + R() * 1.4 : 9 + R() * 22), ry: R() * 6.28 }, 'road top']); }
  for (let i = 0; i < 4; i++) L.push(['telegraph_pole', { h: 6.8, x: i * 27.5 + 4, z: -7.4, ry: Math.PI / 2 }, 'road']);
  /* thicker scrub close by, where it passes quickest, and big stones and tall cactus further off to give the plain some depth */
  for (let i = 0; i < 36; i++) { const s = i % 2 ? 1 : -1; L.push(['shrub', { size: 0.8 + R() * 1.3, x: i * RWRAP / 36 + R() * 2.5, z: s * (4.3 + R() * R() * 12), ry: R() * 6.28 }, i % 3 ? 'road top' : 'road top narrow']); }
  for (let i = 0; i < 9; i++) { const s = i % 2 ? 1 : -1; L.push(['boulder', { h: 2.4 + R() * 3.4, x: i * RWRAP / 9 + R() * 7, z: s * (15 + R() * 13), ry: R() * 6.28 }, 'road']); L.push(['cactus', { h: 2.6 + R() * 1.6, y: -0.12, x: i * RWRAP / 9 + 5 + R() * 5, z: -s * (6.5 + R() * 11), ry: R() * 6.28 }, 'road']); }
  for (let i = 0; i < 6; i++) L.push(['boulders', { size: 1.6 + R() * 1.4, x: i * RWRAP / 6 + R() * 9, z: (i % 2 ? -1 : 1) * (5.2 + R() * 4), ry: R() * 6.28 }, 'road top']);
  /* the ridge top: open sky, big stones well back from the road */
  for (let i = 0; i < 8; i++) L.push(['boulder', { h: 3.2 + R() * 3, x: i * 13.7 + R() * 5, z: (i % 2 ? 1 : -1) * (15 + R() * 9), ry: R() * 6.28 }, 'top']);
  /* the Narrows: two walls of rock, the road 8 m wide between them */
  for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1; L.push(['boulder', { h: 7.4 + R() * 1.6, x: (i >> 1) * RWRAP / 13 + (s > 0 ? 4 : 0) + R(), z: s * (9.4 + R() * 0.7), ry: R() * 6.28 }, 'narrow']); }
  for (let i = 0; i < 8; i++) L.push(['boulders', { size: 2 + R() * 0.8, x: i * 13.75 + R() * 4, z: (i % 2 ? 1 : -1) * (4.6 + R() * 0.4), ry: R() * 6.28 }, 'narrow']);
  /* two timber gates left from the old toll road, a bundle of dynamite hung either side of the middle */
  for (const x of [22, 77]) { L.push(['hitching_post', { h: 5.6, x, z: 0, y: -0.4, ry: Math.PI / 2 }, 'narrow']); for (const z of [-1.15, 1.15]) L.push(['dynamite', { h: 0.8, x, z, y: 2.72, ry: z }, 'narrow', 'charge']); }
  return L;
}
/* 0.29.1 turning wheels: each coach is one mesh, but its wheels are loose pieces of it. Every piece that lies wholly inside a wheel's place is lifted out and hung on that wheel's own hub.
   at: [hub x, hub y, radius, nearest and furthest z from the middle], in the model's own numbers (tools/qa/pieces.mjs lists them) */
const WHEELS = { stagecoach_plain: [[-0.62, -0.44, 0.258, 0.43, 0.545], [0.488, -0.369, 0.344, 0.43, 0.545]], covered_wagon: [[-0.084, -0.358, 0.182, 0.222, 0.35], [0.737, -0.33, 0.224, 0.222, 0.35]] };
function hangWheels(root, name) {
  const out = []; let mesh = null; root.traverse(o => { if (o.isMesh && !mesh) mesh = o; }); const G = mesh && mesh.geometry; if (!G || !G.index) return out;
  const P = G.attributes.position, I = G.index.array, ids = new Map(), w = new Uint32Array(P.count); for (let i = 0; i < P.count; i++) { const k = Math.round(P.getX(i) * 1000) + ',' + Math.round(P.getY(i) * 1000) + ',' + Math.round(P.getZ(i) * 1000); let n = ids.get(k); if (n === undefined) ids.set(k, n = ids.size); w[i] = n; }
  const par = Uint32Array.from({ length: ids.size }, (_, i) => i), find = x => { while (par[x] !== x) x = par[x] = par[par[x]]; return x; };
  for (let t = 0; t < I.length; t += 3) for (const k of [1, 2]) { const a = find(w[I[t]]), b = find(w[I[t + k]]); if (a !== b) par[b] = a; }
  const box = new Map(), v = new THREE.Vector3(); for (let i = 0; i < P.count; i++) { const q = find(w[i]); if (!box.has(q)) box.set(q, new THREE.Box3()); box.get(q).expandByPoint(v.fromBufferAttribute(P, i)); }
  const own = new Map(), list = WHEELS[name].flatMap(q => [[...q, 1], [...q, -1]]).map(q => ({ q, tris: [] }));
  for (const [id, b] of box) for (const h of list) { const [x, y, R, z0, z1, side] = h.q, lo = side > 0 ? b.min.z : -b.max.z, hi = side > 0 ? b.max.z : -b.min.z; if (lo > z0 && hi < z1 && Math.max(x - b.min.x, b.max.x - x, y - b.min.y, b.max.y - y) < R) own.set(id, h); }
  const rest = []; for (let t = 0; t < I.length; t += 3) { const h = own.get(find(w[I[t]])); (h ? h.tris : rest).push(I[t], I[t + 1], I[t + 2]); }
  const cut = tris => { const g = new THREE.BufferGeometry(); for (const k in G.attributes) g.setAttribute(k, G.attributes[k]); g.setIndex(tris); return g; };
  mesh.geometry = cut(rest); mesh.updateWorldMatrix(true, false); const sc = mesh.getWorldScale(v).x;
  for (const { q, tris } of list) { if (!tris.length) continue; const hub = new THREE.Group(), m = new THREE.Mesh(cut(tris), mesh.material); hub.position.set(q[0], q[1], 0); m.position.set(-q[0], -q[1], 0); m.castShadow = mesh.castShadow; m.receiveShadow = mesh.receiveShadow; hub.add(m); mesh.add(hub); out.push({ hub, r: q[2] * 0.985 * sc }); }
  return out;
}
/* both fronts are at the model's -x. At 60 frames a second a true 12 m/s would make twelve spokes seem to creep backwards, so no wheel turns more than a quarter radian a frame */
function rollWheels(list, v, dt) { for (const w of list || []) w.hub.rotation.z += clamp(v * dt / w.r, -0.25, 0.25); }
async function dressRidge() {
  /* the ground: the train's desert, its pictures shared, with a worn road down the middle */
  const src = trainFx.slide[0][0].material, own = [], ground = (w, d, x, y, z, color, slide) => {
    const m = src.clone(); m.defines = { ...src.defines }; m.color.set(color); if (FILM) patchy(m);
    for (const k of ['map', 'normalMap', 'roughnessMap']) if (src[k]) { m[k] = src[k].clone(); m[k].repeat.set(w / 4, d / 4); own.push(m[k]); }
    const g = new THREE.Mesh(new THREE.PlaneGeometry(w, d), m); g.rotation.x = -Math.PI / 2; g.position.set(x, y, z); g.receiveShadow = true; (slide ? ROAD : YARD).add(g); solids.push(g); if (slide) RIDGE.slide.push(g); };
  ground(150, 120, YX, -0.02, YZ - 14, 0xd2c4ae); ground(170, 150, RX - 20, -0.02, RZ, 0xd2c4ae, true); roadIn(RIDGE.slide[0].material, 150 / 4);
  /* the store's real door, measured on the same building in Main Street */
  { const leafM = new THREE.MeshStandardMaterial({ map: tex('planks_col', true, [0.35, 0.8]), color: 0x8a5d3b, roughness: 0.8 }), pnl = doorPanelM.clone(); pnl.map = leafM.map; pnl.color = new THREE.Color(0x5a3a24);
    const n = scene.children.length; addDoor(YX - 3.4, 0.46, 2.25, 0.94, YZ - 7.335, leafM, { pnl, knob: doorKnobM, hole: doorwayM }); YARD.add(...scene.children.slice(n)); }
  const settle = (p, o, n) => { if (o.brk) { const b = { g: p, kind: o.brk, alive: true, box: new THREE.Box3().setFromObject(p) }; if (GUNS[o.brk] || o.brk === 'life') pickup(b); else YARD.add(p); if (o.item) b.item = o.item; breakables.push(b); } else { YARD.add(p); if (n !== 'shrub') solidify(p); } };
  for (const [n, o] of yardLay().sort(seatLast)) settle(await place(n, { ...o, x: YX + o.x, z: YZ + o.z }), o, n);
  for (const [n, o, sets, charge] of roadLay()) { const p = await place(n, { ...o, x: RX + o.x, z: RZ + o.z }); ROAD.add(p);
    const w = { p, x0: o.x, x: 0, y: p.position.y, sets: sets.split(' '), on: false }; RIDGE.world.push(w);
    /* the shrub model is a clump of four plants (8,000 triangles): beside the road one plant each is enough, grown to the clump's size and set back on its spot */
    if (n === 'shrub') { const M = []; p.traverse(m => { if (m.isMesh) M.push(m); }); const keep = M[RIDGE.world.length % M.length]; for (const m of M) if (m !== keep) m.removeFromParent();
      const g = p.children[0], b = new THREE.Box3().setFromObject(p), z = b.getSize(new THREE.Vector3()), k = clamp(o.size * 0.62 / Math.max(z.x, z.y, z.z, 0.01), 1, 1.5); g.scale.multiplyScalar(k); p.updateMatrixWorld(true); b.setFromObject(p); const c = b.getCenter(new THREE.Vector3()), d = p.worldToLocal(new THREE.Vector3(c.x, b.min.y, c.z)); g.position.sub(d); p.updateMatrixWorld(true); }
    if (Math.abs(o.z) > (n === 'boulder' ? 17 : n === 'shrub' ? 6 : 13)) p.traverse(m => { m.castShadow = false; });
    if (charge) { const s = new THREE.Sprite(glowMat(0xffb050)); s.scale.setScalar(0.5); s.position.y = 0.85; p.add(s); w.b = { g: p, kind: 'charge', alive: false, box: new THREE.Box3(), glow: s }; breakables.push(w.b); RIDGE.charges.push(w); }
    else if (n !== 'shrub') solidify(p); }
  /* your coach (its own front is at -x, so it is turned round) and the law's wagon. Neither stops a bullet: the men are what you shoot at */
  RIDGE.coach = await place('stagecoach_plain', { h: 2.8, x: RX, z: RZ, ry: Math.PI }); ROAD.add(RIDGE.coach); RIDGE.coachW = hangWheels(RIDGE.coach, 'stagecoach_plain');
  const W = await place('covered_wagon', { h: 3.2, x: RX, z: RZ, ry: Math.PI }); ROAD.add(W); RIDGE.wagonW = hangWheels(W, 'covered_wagon'); RIDGE.wagon = { p: W, x: -64, vx: 0, on: false, there: false, leave: false, puff: 0 };
  for (const t of own) t.needsUpdate = true;
}
/* the road stops are written from the middle of the coach: x back down the road is negative, z is left and right (the player's right is -z) */
const rd = a => a.length === 3 ? [a[0] + RX, a[1], a[2] + RZ] : [a[0] + RX, a[1] + RZ], yd = a => a.length === 3 ? [a[0] + YX, a[1], a[2] + YZ] : [a[0] + YX, a[1] + YZ];
function ridgeArea(A, at) { const o = { ...A, ridge: true, wave: A.wave.map(w => ({ ...w, from: at(w.from), to: w.to && at(w.to), spots: w.spots && w.spots.map(at), path: w.path && w.path.map(p => p.length === 3 ? [...at([p[0], p[1]]), p[2]] : at(p)) })) };
  for (const k of ['pos', 'look', 'drift', 'key', 'fillAt']) o[k] = at(A[k]); for (const k of ['rail', 'lookRail', 'rim', 'sun']) o[k] = A[k].map(at); if (A.last) o.last = A.last.map(q => q.map(at)); if (A.cut) o.cut = A.cut; return o; }
const DAY = { keyI: 16, keyD: 22, keyC: 0xfff2dc, fillI: 2 }, ROADLIGHT = { ...DAY, key: [-3.5, 4.8, 2.4], fillAt: [-3, 3.2, -1], rim: [[-17, 6, -5], [-7, 1.5, 0]], sun: [[52, 42, 30], [-22, 0, 0]] };
const RIDGE_AREAS = [
  /* on foot, the only stop that stands still. The gang is loading the last of the gold when the law comes out of the store, round both its corners and up from behind the hay */
  ridgeArea({ name: 'The Way Station', stage: 'The Ridge Road', stageNo: 4, cut: { door: [TX - 1.0, 2.3, 1.4], doorLook: [TX + 3.2, 1.0, -3.8] }, ...DAY,
    pos: [0.3, 1.6, 1.5], look: [-0.9, 1.45, -6.5], drift: [0.1, 1.6, 1.1], driftT: 10,
    rail: [[8.6, 3.6, 3.6], [5.0, 2.7, 4.4], [1.8, 1.9, 3.2], [0.3, 1.6, 1.5]], lookRail: [[4.6, 1.2, -6.5], [2.4, 1.4, -7], [-1.8, 1.6, -7.2], [-0.9, 1.45, -6.5]], railTime: 3.6,
    key: [1.5, 4.8, 1.0], fillAt: [-1, 3.0, 0], rim: [[-2, 6, -13], [-1, 1.2, -4]], sun: [[36, 46, 44], [-1, 0, -8]],
    wave: [
      { file: 'deputy', at: 1.9, enter: 'doors', y: 0.46, from: [-3.4, -7.75], path: [[-3.4, -5.9, 0.46], [-3.3, -4.7, 0]], to: [-2.2, -3.9] },   /* out of the store and down the steps */
      { file: 'sheriff', at: 3.2, enter: 'step', from: [0.8, -15.2], path: [[0.85, -8.6], [0.55, -5.9]], to: [0.6, -3.6] },   /* round the store's right corner */
      { file: 'pinkerton_heavy', at: 4.4, enter: 'rise', from: [-0.8, -4.45] },   /* behind the hay */
      { file: 'deputy', at: 5.4, enter: 'step', from: [-8.4, -9.6], path: [[-7.5, -6.4], [-4.4, -4.6]], to: [-2.9, -3.2] },   /* round the store's left corner */
      { file: 'old_gunslinger', at: 6.6, enter: 'throw', from: [1.9, -5.05] },   /* behind the crates by your coach, with a lit stick */
      { file: 'sheriff', at: 7.8, enter: 'doors', y: 0.46, from: [-3.4, -7.75], path: [[-3.4, -5.9, 0.46], [-3.3, -4.7, 0]], to: [-1.7, -2.8] },
      { file: 'deputy', at: 8.8, enter: 'step', from: [0.8, -15.2], path: [[0.85, -8.6], [0.55, -5.9]], to: [1.0, -2.9] },
      { file: 'pinkerton_heavy', at: 9.8, enter: 'doors', y: 0.46, from: [-3.4, -7.75], path: [[-3.4, -5.9, 0.46], [-3.3, -4.7, 0]], to: [-0.6, -2.7] },   /* the last one comes right up to you */
    ] }, yd),
  /* the picture opens beside the team and slides back along the coach to your place on its tail. Riders close on both sides */
  ridgeArea({ name: 'The Open Road', set: 'road', moving: true, speed: 12, cut: { door: [YX + 2.6, 1.8, YZ - 2.4], doorLook: [YX + 4.6, 1.6, YZ - 7] }, ...ROADLIGHT,
    pos: [-2.2, 2.45, 0.6], look: [-9, 1.65, -0.5], drift: [-2.2, 2.35, 0.4], driftT: 12,
    rail: [[8.4, 1.5, 5.4], [3.6, 1.9, 5.6], [-1.6, 2.4, 3.6], [-2.2, 2.45, 0.6]], lookRail: [[1.6, 1.4, 0], [-1.5, 1.5, 0.2], [-9, 1.6, 0.4], [-9, 1.65, -0.5]], railTime: 4.0,
    wave: [
      { file: 'deputy', at: 0.2, enter: 'ride', from: [-60, 2.8], to: [-6.8, 1.9] },
      { file: 'sheriff', at: 1.2, enter: 'ride', from: [-60, -3.4], to: [-7.4, -2.9] },
      { file: 'young_outlaw', at: 4.6, enter: 'ride', from: [-60, 0.4], to: [-8.0, -0.5] },
      { file: 'pinkerton_heavy', at: 6.6, enter: 'ride', from: [-60, 3.2], to: [-6.4, 1.8] },
      { file: 'gunwoman', at: 8.4, enter: 'ride', from: [-60, -3.0], to: [-6.6, -2.6] },
      { file: 'deputy', at: 10.0, enter: 'ride', from: [-60, 0.8], to: [-7.0, -0.4] },
    ] }, rd),
  /* deck: [forward, up, side] on the wagon; up: when he starts to shoot, once the wagon is there; back: where he waits under the canvas until then */
  ridgeArea({ name: 'The Law Wagon', set: 'road', moving: true, speed: 12, wagon: -8.7, ...ROADLIGHT,
    pos: [-2.2, 2.2, -0.75], look: [-9, 2.0, 0.35], drift: [-2.2, 2.3, -0.5], driftT: 12,
    rail: [[-2.2, 2.45, 0.6], [-2.4, 3.2, 0.1], [-2.2, 2.2, -0.75]], lookRail: [[-9, 1.65, -0.5], [-34, 1.4, 0.2], [-9, 2.0, 0.35]], railTime: 4.4,
    wave: [
      { file: 'sheriff', at: 0, up: 0, enter: 'deck', deck: [0.72, 1.2, -0.48], from: [-64, 0] },
      { file: 'deputy', at: 0, up: 6.8, enter: 'deck', deck: [0.72, 1.2, 0.48], from: [-64, 0] },
      { file: 'pinkerton_heavy', at: 0, up: 9.5, enter: 'deck', deck: [0.7, 1.2, 0], back: [-0.9, 0.98, 0], from: [-64, 0] },   /* under the canvas until there is room at the front */
      { file: 'young_outlaw', at: 3.0, enter: 'ride', from: [-60, -3.4], to: [-7.3, -2.45] },
      { file: 'deputy', at: 7.6, enter: 'ride', from: [-60, 3.4], to: [-7.2, 2.95] },
    ] }, rd),
  /* file: where the riders sit nose to tail, front man first; as he falls the next one moves up */
  ridgeArea({ name: 'The Narrows', set: 'narrow', moving: true, speed: 8, file: [[-5.4, 0.75], [-7.7, -0.75], [-10.0, 0.7]], ...ROADLIGHT, sun: [[26, 72, 9], [-22, 0, 0]],
    pos: [-2.0, 2.75, 0], look: [-9.5, 1.95, 0], drift: [-2.0, 2.65, 0.1], driftT: 12,
    rail: [[-2.2, 2.2, -0.75], [-2.0, 2.9, -0.4], [-2.0, 2.75, 0]], lookRail: [[-9, 2.0, 0.35], [-12, 4.6, 3.2], [-9.5, 1.95, 0]], railTime: 3.6,
    wave: [
      { file: 'deputy', at: 1.0, enter: 'ride', from: [-60, 0.8], to: [-5.4, 0.75] },
      { file: 'old_gunslinger', at: 1.9, enter: 'ride', from: [-60, -0.8], to: [-7.7, -0.75] },
      { file: 'sheriff', at: 3.0, enter: 'ride', from: [-60, 0.8], to: [-10.0, 0.7] },
      { file: 'gunwoman', at: 5.5, enter: 'ride', from: [-60, -0.8], to: [-10.0, 0.7] },
      { file: 'deputy', at: 7.0, enter: 'ride', from: [-60, 0.8], to: [-10.0, 0.7] },
      { file: 'pinkerton_heavy', at: 8.5, enter: 'ride', from: [-60, -0.8], to: [-10.0, 0.7] },
    ] }, rd),
  /* show: he rides in while the camera hangs low off the coach to watch him, and he can't be hit until it is back. spots: his places, one side then the other */
  ridgeArea({ name: 'The Marshal', set: 'top', moving: true, speed: 13, show: true, end: true, last: [[[-1.2, 3.6, 2.4], [2.4, 4.6, 7.4]], [[-14, 1.2, 0.2], [0.6, 1.5, -0.2]]],   /* up and out to the side: the coach running free */ ...ROADLIGHT,
    pos: [-2.3, 1.95, 0.2], look: [-8.5, 1.75, 0.5], drift: [-2.3, 2.1, -0.1], driftT: 14,
    rail: [[-2.0, 2.75, 0], [-3.2, 1.6, -1.6], [-3.4, 1.25, -1.5], [-2.3, 1.95, 0.2]], lookRail: [[-9.5, 1.95, 0], [-24, 1.6, 1.8], [-9, 1.7, 2.2], [-8.5, 1.75, 0.5]], railTime: 5.2,
    wave: [
      { file: 'marshal', name: 'The Marshal', at: 0, boss: 12, show: true, enter: 'ride', from: [-60, 2.6], to: [-6.3, 2.2], spots: [[-6.6, -1.7], [-6.2, 2.2], [-6.4, -1.6], [-6.8, 2.4]] },
      { file: 'deputy', at: 0, with: 7, enter: 'ride', from: [-60, -1.0], to: [-8.3, 0.2] },
      { file: 'sheriff', at: 0, with: 13, enter: 'ride', from: [-60, 1.0], to: [-8.5, -0.2] },
    ] }, rd),
];
/* set the country out for the distance run. all: every piece at once (the picture is black); otherwise a piece only joins or leaves behind the camera, so nothing pops */
function layRidge(all, turn) {
  const R = RIDGE;
  for (const o of R.world) { const x = ((o.x0 - R.dist + RBACK) % RWRAP + RWRAP) % RWRAP - RBACK, round = x > o.x + RWRAP / 2, was = o.on; o.x = x;
    if (all || round || turn && x > 9) { o.on = o.sets.includes(R.mode); if (o.b) { o.b.alive = o.on; } }
    if (!o.on && !was && !all) continue;   /* put away under the ground, where no ray or sight line can find it */
    o.p.visible = o.on && !(o.b && !o.b.alive); o.p.position.set(RX + x, o.on ? o.y : -200, o.p.position.z); o.p.updateMatrixWorld(true);
    if (o.b && o.on) { const c = o.p.position; o.b.box.min.set(c.x - 0.4, c.y - 0.15, c.z - 0.4); o.b.box.max.set(c.x + 0.4, c.y + 0.95, c.z + 0.4); } }
  for (const { material: m } of R.slide) for (const k of ['map', 'normalMap', 'roughnessMap']) if (m[k]) m[k].offset.x = R.dist / 4;
}
function ridgeArrive(A, cut) {
  const R = RIDGE, F = trainFx; ORG.x = RX; ORG.z = RZ; ORG.back = RBACK; ORG.ridge = true; if (F.sky) F.sky.position.set(A.moving ? RX : YX, 0, A.moving ? RZ : YZ - 8);
  if (!A.moving) { F.v = F.want = 0; F.riding = false; return; }
  const all = cut || !R.run; R.mode = A.set; R.run = true; F.riding = true; F.want = A.speed; if (all) F.v = A.speed; layRidge(all, true);
  if (A.wagon) Object.assign(R.wagon, { x: -64, vx: 12, on: true, there: false, leave: false });
}
function resetRidge() {
  const R = RIDGE, F = trainFx; ORG.x = TX; ORG.z = TZ - 9; ORG.back = 52; ORG.ridge = false; R.run = R.slow = false; R.dist = 0; if (F.sky) F.sky.position.set(TX, 0, TZ - 8);
  if (R.wagon) { R.wagon.on = false; R.wagon.p.visible = false; } for (const h of R.team) h.g.visible = false; for (const o of R.world) { o.on = false; o.x = 0; o.p.visible = false; o.p.position.y = -200; o.p.updateMatrixWorld(true); if (o.b) o.b.alive = false; }
}
function updateRidge(dt, a) {
  const R = RIDGE, F = trainFx, t = game.t; if (!ORG.ridge) return updateHorses(dt);   /* still on the last picture of the duel, on the way to black */
  F.v += clamp(F.want - F.v, -3.4 * dt, 2.4 * dt); if (F.v > 0 && R.run) { R.dist += F.v * dt; layRidge(); }
  /* the coach rocks on its straps: a third of what a saddle would do, and never a roll, so the horizon stays level */
  const m = R.run && a.moving ? Math.min(1, F.v / 12) : 0; F.sway.r = 0; F.sway.x = m * (Math.sin(t * 2.3) * 0.016 + Math.sin(t * 3.9 + 1) * 0.007); F.sway.y = m * (Math.sin(t * 6.4) * 0.011 + Math.sin(t * 10.1 + 2) * 0.005);
  if (a.moving) rollWheels(R.coachW, F.v, dt);
  if (R.coach) { R.coach.position.y = m * Math.sin(t * 6.4 + 0.5) * 0.015; R.coach.rotation.z = m * Math.sin(t * 4.7) * 0.006; }
  if (m > 0 && (R.dustT -= dt) <= 0) { R.dustT = 0.13; streamPuff(new THREE.Vector3(RX - 1.4, 0.1, RZ + (Math.random() < 0.5 ? -1 : 1) * rnd(0.8, 1.1)), 0xb59a78, rnd(0.4, 0.7), rnd(0.8, 1.2), F.v * 0.85, 0.5, 0.2); }   /* low, off the back wheels: it stays under the riders' faces */
  if (a.file) men.filter(e => e.horse && e.alive && e.area === game.area).sort((p, q) => q.horse.x - p.horse.x).forEach((e, i) => { const s = a.file[Math.min(i, a.file.length - 1)]; e.horse.tx = RX + s[0]; e.horse.tz = RZ + s[1]; });
  if (a.moving && !a.wagon && !game.rail && !game.cut && !game.cleared) { const L = men.filter(e => e.area === game.area && e.alive && e.w && !e.w.boss && !e.w.with); if (L.filter(e => e.state !== 'wait').length < 2) { let next = 1e9; for (const e of L) if (e.state === 'wait') next = Math.min(next, e.w.at); if (next < 1e9 && next > game.areaT) game.areaT = Math.min(next, game.areaT + dt * 6); } }
  updateHorses(dt); updateWagon(dt, a); updateGates(a);
}
/* a team of two: in front of your coach while the camera is out there to see it, in front of the law's wagon otherwise */
function updateWagon(dt, a) {
  const R = RIDGE, W = R.wagon, t = game.t; if (!W) return; const gang = men.filter(e => e.w && e.w.enter === 'deck' && e.area === game.area);
  if (W.on) {
    if (!W.leave && game.areaT > 0.5 && !(a.wagon && gang.some(e => e.alive))) W.leave = true;   /* nobody left to fight on it: it drops back into the dust */
    const tx = a.wagon || -8.7, want = W.leave ? -7.5 : clamp((tx - W.x) * 0.9, -6, 12.5); W.vx += (want - W.vx) * Math.min(1, dt * (W.leave ? 0.9 : 2.5)); W.x += W.vx * dt; rollWheels(R.wagonW, trainFx.v + W.vx, dt); if (!W.leave && Math.abs(tx - W.x) < 0.7) W.there = true;
    const by = Math.sin(t * 8.3) * 0.018 + Math.sin(t * 13.1 + 1) * 0.009; W.p.visible = true; W.p.position.set(RX + W.x, by, RZ); W.p.rotation.x = Math.sin(t * 5.2) * 0.008;
    if ((W.puff -= dt) <= 0) { W.puff = 0.1; streamPuff(new THREE.Vector3(RX + W.x - 0.8, 0.12, RZ + (Math.random() < 0.5 ? -1 : 1) * 1.0), 0xb59a78, rnd(0.6, 0.9), rnd(0.8, 1.2), trainFx.v * 0.75, 0.7, 0.3); }
    for (const e of men) { if (!e.deck || !(e.alive || e.state === 'disarmed' || e.ragIn)) continue;
      const w = e.w, k = w.back ? sstep(clamp((game.areaT - w.up) / 0.9, 0, 1)) : 1, b = w.back || w.deck, at = i => b[i] + (w.deck[i] - b[i]) * k; e.g.position.set(RX + W.x + at(0), by + at(1), RZ + at(2)); e.gy = e.g.position.y; }
    if (W.x < -RBACK + 2) { W.on = false; W.p.visible = false; for (const e of men) if (e.deck && !e.alive && e.state !== 'dead') { e.state = 'off'; e.g.visible = false; e.deck = null; } }
  }
  const mine = !W.on && a.moving && (a.cut && (game.rail || game.cut) || a.last && (game.outro || game.results));
  R.team.forEach((h, i) => { const on = W.on || mine; h.g.visible = on; if (!on) return; const x = W.on ? W.x + 2.35 : 3.7, z = (i ? 0.62 : -0.62); h.g.position.set(RX + x + Math.sin(t * 0.9 + i * 2) * 0.05, 0, RZ + z); h.g.rotation.y = 0; h.A.Gallop.timeScale = clamp((trainFx.v + (W.on ? W.vx : 0)) / 6.71, 0.7, 1.8); h.mixer.update(dt); });
}
/* the gates of the Narrows: time runs slower while a loaded gate stands over the riders, long enough to see it and shoot it */
function updateGates(a) {
  const R = RIDGE; let hot = false;
  for (const o of R.charges) if (o.on && o.b.alive) { o.b.glow.material.opacity = 0.55 + 0.35 * Math.sin(game.t * 9 + o.x0); if (a.file && !game.rail && !game.cleared && o.x < -3.4 && o.x > -11 && men.some(e => e.alive && e.horse && e.area === game.area && Math.abs(e.horse.x - RX - o.x) < 4)) hot = true; }
  if (game.eyeT > 0 || game.cleared) { R.slow = false; return; } if (hot !== R.slow) { R.slow = hot; game.slowTarget = hot ? 0.45 : 1; }
}
/* shot: the bundle goes, its neighbour with it, and the blast takes every rider near the gate */
function blowCharge(b, sx, sy) {
  const c = b.box.getCenter(new THREE.Vector3()), at = c.clone().setY(1.5); let n = 0; explode(c, false); game.stats.hits++; scorePts(800, sx, sy, 'Dynamite!', 'j');
  for (const o of RIDGE.charges) if (o.b !== b && o.b.alive && Math.abs(o.p.position.x - c.x) < 1) { o.b.alive = false; o.p.visible = false; explode(o.b.box.getCenter(new THREE.Vector3()), false); }
  for (const e of men) if (e.alive && e.hostile && e.g.visible && e.state !== 'wait') { const q = e.bones.Spine02.getWorldPosition(new THREE.Vector3()); if (Math.hypot(q.x - c.x, q.z - RZ) < 4.4) { const [x, y] = toScreen(q); hitEnemy(e, 'chest', q, x, y, at); n++; } }
  if (n > 1) popup(sx, sy - 40, n + ' In One!', 'j');
}
/* a rider on the ridge road: he closes faster than on the train line, leans his horse into a sideways move, and can be sent round behind the coach (next) */
function ridgeRide(h, e, dt) {
  if (h.next && (h.via -= dt) <= 0) { h.tx = h.next[0]; h.next = null; }
  const want = clamp((h.tx - h.x) * 1.1, -6, 16), lat = clamp((h.tz - h.z) * 1.3, -3.4, 3.4); h.vx += (want - h.vx) * Math.min(1, dt * 2.5); h.vz = (h.vz || 0) + (lat - (h.vz || 0)) * Math.min(1, dt * 3); h.z += h.vz * dt;
  if (e && !h.next && Math.abs(h.tx - h.x) < 0.7 && Math.abs(h.tz - h.z) < 0.9) e.rideIn = true;
}
/* a horse with no rider: kept off the rock in the Narrows; a man who gave up goes with it */
function ridgeLoose(h, e) { if (RIDGE.mode === 'narrow') h.z = clamp(h.z, RZ - 2.7, RZ + 2.7); if (e && e.horse === h && !e.alive && h.x < ORG.x - 62) { e.g.visible = false; e.state = 'off'; } }
/* the Marshal changes sides: he drops back, crosses behind the coach and comes up the other side */
function swapSide(e, s) { const h = e.horse; e.to = null; e.dash = false; e.state = 'ride'; e.rideIn = false; e.t = 0; e.ring = 0; h.next = s; h.via = 1.0; h.tx = RX - 10.5; h.tz = s[1]; play(e, 'P Pistol Idle', { fade: 0.25 }); }
/* on the ridge road nobody in a saddle or on the wagon draws on you from beyond 9 m */
const inRange = e => !ORG.ridge || !(e.horse || e.deck) || e.g.position.distanceTo(camera.position) < 9.4;
/* no clear line to a mounted man: he edges in toward the middle of the road, he never vanishes */
function closeIn(e) { const h = e.horse; e.t = 0; e.losAt = -9; if (!h) return; h.tz += (RZ - h.tz) * 0.35; h.tx = Math.max(h.tx, RX - 7.5); }
/* phones and tablets have no physics: off the wagon on his recorded fall, down to the road and left behind */
function deckFall(e, dt) { const o = e.fall, p = e.g.position; if (!o) { e.deck = null; return; } o.y -= 9.8 * dt; p.y = Math.max(0, p.y + o.y * dt); const on = p.y <= 0; if (on && !o.hit) { o.hit = true; o.z = 0; dust(p.clone().setY(0.1), 1.2); sfx('wood', 0.5, 0.55); }
  o.x += ((on ? -trainFx.v : -trainFx.v * 0.4) - o.x) * Math.min(1, dt * 4); p.x += o.x * dt; p.z += o.z * dt; e.gy = p.y; if (p.x < ORG.x - ORG.back + 2) { e.g.visible = false; e.state = 'off'; e.deck = null; } }
/* the arrival shot keeps him in the middle of the picture, then lets go as the camera settles */
function followShow(u) { const e = men.find(q => q.w && q.w.show && q.area === game.area && q.g.visible); if (!e) return; const k = sstep(clamp(u / 0.3, 0, 1)) * (1 - sstep(clamp((u - 0.72) / 0.28, 0, 1))); view.look.lerp(e.bones.Spine02.getWorldPosition(cam.v2), k * 0.9); }

// ---------- people: lawmen and townsfolk ----------
const men = [];   // the pool; a man is reused from area to area
const CAST = { deputy: 'Deputy', pinkerton: 'Railroad Agent', sheriff: 'Sheriff', sharpshooter: 'Townswoman', outlaw: 'Outlaw', young_outlaw: 'Young Outlaw', old_gunslinger: 'Old Gunslinger', pinkerton_heavy: 'Heavy', crime_boss: 'The Boss', marshal: 'The Marshal', gunwoman: 'Sharpshooter' };
/* two men have no pistol set of their own: they borrow one from a man on the same 26-bone rig, hips scaled to their own height so they neither sink nor float */
/* 0.14: every man now has his own Mixamo rig and clips; nobody borrows another's set */
/* he plays another man's clips: whose, and his leg length against theirs (tools/rig/rerig.py prints it) */
const TORN = new Set(['outlaw', 'old_gunslinger']);   /* coat and poncho tore at the arm; the others are fine as they are */
const POSE = createPoser({ THREE, side: 0.07 });   /* 0.25.0: how they hold and point a pistol */
const ANIM_FROM = { crime_boss: ['outlaw', 1.0372], marshal: ['outlaw', 1.0413], gunwoman: ['outlaw', 0.9873] };
async function makeMan(file) {
  const gltf = await loadGLB(file); const g = skClone(gltf.scene); prep(g, true);
  const bones = {}; g.traverse(o => { if (o.isBone) bones[o.name] = o; });
  const clips = [...(await Promise.all((file === 'sharpshooter' ? ['react'] : bones.RightHandIndex1 ? ['pistol', 'mpistol', 'hit', 'react', 'death', 'throw'] : ['pistol', 'mpistol', 'hit', 'react', 'death']).map(k => ANIM_FROM[file] ? animJSON(ANIM_FROM[file][0], k).then(cs => cs.map(c => { const n = c.clone(); for (const t of n.tracks) if (t.name === 'Hips.position') t.values = t.values.map(v => v * ANIM_FROM[file][1]); return n; })) : animJSON(file, k)))).flat(), ...gltf.animations.filter(c => /^(Run|Crouch Pull and Throw|Walk)$/.test(c.name)).map(c => c.clone())];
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
  /* 0.25.0 (Jacob, 24 Dec: oddly wired arms, bent hands): they stand in the pistol stance recorded on their own skeleton. The old idle, aim and shoot clips were
     adapted from another library, and the arms were then pointed bone by bone, which wrung the elbows and left the wrists bent */
  if (act['R Pistol Idle'] && bones.RightHandIndex1) for (const n of ['P Pistol Idle', 'P Pistol Aim Neutral', 'P Pistol Shoot']) act[n] = act['R Pistol Idle'];
  { const s = clips.find(c => c.name === 'R Death From The Front'); if (s) { const c = s.clone(); c.name = 'Stand'; for (const t of c.tracks) { const n = t.values.length / t.times.length; t.times = new Float32Array([0, 1]); const v = Array.from(t.values.slice(0, n)); t.values = new Float32Array([...v, ...v]); } c.duration = 1; act.Stand = mixer.clipAction(c); } }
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
  if (!act['Crouch Pull and Throw'] && act['R Goalkeeper Overhand Throw']) {
    /* 0.25.1 (Review 6): that throw is a goalkeeper's, with a 3.5 m run-up. The man slid out of his cover at us and jumped back when the clip ended.
       Now only the body above the belt throws: hips and legs stay planted in his pistol stance */
    const t = act['R Goalkeeper Overhand Throw'].getClip().clone(), st = clips.find(c => c.name === 'R Pistol Idle'), low = /^(Hips|(Left|Right)(UpLeg|Leg|Foot|ToeBase))\./;
    if (st) { t.name = 'Planted Throw'; t.tracks = [...t.tracks.filter(q => !low.test(q.name)), ...st.tracks.filter(q => low.test(q.name)).map(q => { const c = q.clone(), n = q.values.length / q.times.length, v = Array.from(q.values.slice(0, n)); c.times = new Float32Array([0, t.duration]); c.values = new Float32Array([...v, ...v]); return c; })]; }
    /* the stance stands half side-on: turn him so his shoulders come round square to us as the stick leaves his hand */
    const yaw = c => { const m = new THREE.AnimationMixer(g), k = m.clipAction(c), A = new THREE.Vector3(), B = new THREE.Vector3(); k.play(); let sx = 0, sz = 0; for (let i = 0; i <= 12; i++) { m.setTime(c.duration * (0.54 + i * 0.006)); g.updateMatrixWorld(true); bones.LeftArm.getWorldPosition(A); bones.RightArm.getWorldPosition(B); A.sub(B); const L = Math.hypot(A.x, A.z) || 1; sx += A.x / L; sz += A.z / L; } k.stop(); m.uncacheRoot(g); return Math.atan2(sx, sz); };
    const hq = t.tracks.find(q => q.name === 'Hips.quaternion');
    if (st && hq) { const d = Math.PI / 2 + 0.17 - yaw(t), pw = bones.Hips.parent.getWorldQuaternion(new THREE.Quaternion()), Y = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), d), q = pw.clone().invert().multiply(Y).multiply(pw).multiply(new THREE.Quaternion().fromArray(hq.values)); hq.values = new Float32Array([...q.toArray(), ...q.toArray()]); }
    act['Crouch Pull and Throw'] = mixer.clipAction(t); }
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
  const hand = bones.RightHand; if (TORN.has(file)) g.traverse(o => { if (o.isSkinnedMesh) tidySleeves(THREE, o, bones); }); const poseP = POSE.setup({ g, bones }); g.updateMatrixWorld(true); const ws = new THREE.Vector3(); hand.getWorldScale(ws);
  const holder = new THREE.Group(); holder.scale.set(1 / ws.x, 1 / ws.y, 1 / ws.z); holder.add(pivot); hand.add(holder);
  // his hidden key light lives in the scene, not inside him: hiding a light changes the light count and recompiles every material
  const key = new THREE.Mesh(blobGeo, blobMat); key.renderOrder = 1; key.visible = false; scene.add(key);
  g.visible = false; const slot = new THREE.Group(); slot.add(g); scene.add(slot);
  const P = poseP;
  const m = { key, g, slot, bones, P, grip, foot, mixer, act, gun: pivot, holder, muzzle, cur: null, name: CAST[file] || 'Lawman', file, state: 'off', alive: false, area: -1 };
  men.push(m); return m;
}
function play(e, name, { fade = 0.25, once = false, speed = 1 } = {}) {
  const a = e.act[name]; if (!a) return null; if (e.cur === a && !once) return a;
  a.reset(); a.enabled = true; a.setEffectiveTimeScale(speed); a.setEffectiveWeight(1);
  a.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, Infinity); a.clampWhenFinished = once;
  if (a.getClip().name === 'R Pistol Idle') a.time = Math.random() * a.getClip().duration;   /* no two men breathe in step */
  if (e.cur && e.cur !== a) e.cur.crossFadeTo(a, fade, false); a.play(); e.cur = a; return a;
}

// ---------- the stage: a rail through the saloon with three stops (Virtua Cop's structure) ----------
// Each area: where the camera stops and looks, the rail that brings it there, and who comes on (times from the start of the rail).
// enter: doors (walk in through the batwings), step (run in from a side door), rise (stand up from behind cover),
//        window (shoots out a pane and fires through it), throw (rises and lobs dynamite, then draws), run (a townsperson: never shoot)
const AREAS = [
  { name: 'Behind The Bar', pos: [0, 1.58, 0.6], look: [0, 1.22, -12], wave: [
    { file: 'deputy', at: 0.6, enter: 'doors', from: [-2.4, -15.6], path: [[-0.2, -15.6], [0, -14.4]], to: [0.7, -4.4] },   /* 0.16.0: along the porch outside and in through the batwings, never popping up in the doorway */
    { file: 'pinkerton', at: 2.0, enter: 'rise', from: [-3.0, -9.1] },   /* 0.16.0: behind the new crate stack (Review 4 audit: his hat showed over the old spot) */
    { file: 'sheriff', at: 3.4, enter: 'rise', from: [-4.8, -7.45] },
      { file: 'young_outlaw', at: 4.8, enter: 'doors', from: [2.4, -15.6], path: [[0.2, -15.6], [0, -14.4]], to: [-1.3, -4.8] },
      { file: 'old_gunslinger', at: 5.6, enter: 'step', from: [7.8, -9.3], to: [3.9, -6.3] },   /* 0.16.0: out of the side door (his hat showed over the old cover) */
      { file: 'pinkerton_heavy', at: 6.6, enter: 'doors', from: [-2.4, -15.6], path: [[-0.2, -15.6], [0, -14.4]], to: [-0.2, -5.8] },
      { file: 'outlaw', at: 7.4, enter: 'step', from: [7.8, -9.3], to: [2.6, -5.4] },   /* 0.25.1: they come right up to the bar (they stopped 8 to 12 m off and read small) */
  ] },
  { name: 'The Floor', pos: [4.6, 1.64, -3.0], look: [-0.8, 1.25, -10], drift: [3.7, 1.64, -4.3], driftT: 9,
    rail: [[0, 1.58, 0.6], [2.6, 1.62, 0.95], [4.75, 1.64, 0.05], [4.95, 1.64, -1.9], [4.6, 1.64, -3.0]], lookRail: [[0, 1.22, -12], [1.2, 1.3, -11.6], [0.4, 1.3, -11], [-0.8, 1.25, -10]], railTime: 2.4,
    wave: [
      { file: 'pinkerton', at: 2.5, enter: 'step', from: [7.8, -9.3], to: [2.3, -7.6], quick: true },   /* an ambush once the camera has stopped (Review 3: he ran behind the post as the camera swung) */
      { file: 'deputy', at: 4.3, enter: 'doors', from: [-2.4, -15.6], path: [[-0.2, -15.6], [0, -14.4]], to: [-1.2, -7.6] },
      /* 0.16.3: townsfolk runner cut (Jacob, Review 5, third report). Her model's own Run clip swings both arms straight out and reads as a lurch close up. Bring townsfolk back with a Mixamo run (BACKLOG). */
      { file: 'sheriff', at: 5.5, enter: 'rise', from: [-3.45, -8.8] },   /* behind the new crate stack (he used to crouch in plain view) */
      { file: 'deputy', at: 6.9, enter: 'doors', from: [2.4, -15.6], path: [[0.2, -15.6], [0, -14.4]], to: [-0.2, -8.2] },
      { file: 'young_outlaw', at: 6.1, enter: 'step', from: [7.8, -9.3], to: [0.9, -9.0] },
      { file: 'pinkerton_heavy', at: 8.1, enter: 'doors', from: [-2.4, -15.6], path: [[-0.2, -15.6], [0, -14.4]], to: [0.9, -7.4] },
      { file: 'outlaw', at: 8.9, enter: 'step', from: [7.8, -9.3], to: [1.4, -6.9] },   /* 0.28.0: he rose 14 m off by the front wall. Now the last man comes right up to you */
    ] },
  /* The Balcony stop is gone (Jacob, Review 2): men upstairs seemed to come from nowhere. The balcony stays as scenery. */
  /* Main Street: out through the batwings, down the street to the bank (stage lengthened 20 Dec 2026) */
  { name: 'Out The Batwings', pos: [0, 1.64, -19.0], look: [0, 1.45, -30], drift: [0.5, 1.64, -20.4], driftT: 10,
    rail: [[3.7, 1.64, -4.3], [3.4, 1.64, -7.4], [2.4, 1.64, -10], [0.8, 1.64, -12.2], [0, 1.64, -14.6], [0, 1.64, -19.0]], lookRail: [[-0.8, 1.25, -10], [-0.6, 1.5, -14], [-0.2, 1.6, -19], [0, 1.45, -30]], railTime: 3.6,
    wave: [
      { file: 'outlaw', at: 1.7, enter: 'rise', from: [2.6, -24.5] },
      /* 0.16.3: townsfolk runner cut (Jacob, Review 5, third report). Her model's own Run clip swings both arms straight out and reads as a lurch close up. Bring townsfolk back with a Mixamo run (BACKLOG). */
      { file: 'deputy', at: 2.9, enter: 'doors', from: [-9.5, -29.25], to: [-1.0, -25.6] },   /* stops in the open, not behind the wagon */
      { file: 'pinkerton', at: 4.3, enter: 'rise', from: [-3.9, -28.6] },   /* off the deputy's path */
      { file: 'outlaw', at: 6.3, enter: 'throw', from: [-2.9, -25.4] },   /* 0.26.0 (Jacob, Review 6: this guy always clips): the stack stands a metre nearer us and he has room to swing his arm behind it; nothing on top where the arm comes over */   /* 0.16.0: crouched out of sight behind the new crate stack, he rises to throw */
      { file: 'sheriff', at: 7.5, enter: 'doors', from: [9.05, -29.6], to: [3.3, -26.2] },
      { file: 'young_outlaw', at: 5.1, enter: 'doors', from: [9.05, -29.6], to: [1.6, -27.2] },   /* beside the crate stack, not inside it */
      { file: 'old_gunslinger', at: 8.5, enter: 'doors', from: [0.6, -30.2], to: [0.3, -25.8] },
      { file: 'pinkerton', at: 9.5, enter: 'doors', from: [-9.5, -29.25], to: [-2.2, -26.8] },
    ] },
  { name: 'Main Street', pos: [3.6, 1.64, -22.2], look: [7.8, 1.75, -28.6], drift: [3.9, 1.64, -22.8], driftT: 8,
    rail: [[0, 1.64, -19.0], [1.8, 1.64, -20.6], [3.6, 1.64, -22.2]], lookRail: [[0, 1.45, -30], [4.6, 1.6, -29.6], [7.8, 1.75, -28.6]], railTime: 1.4,
    wave: [
      { file: 'deputy', at: 0.7, enter: 'rise', from: [7.3, -26.5] },   /* beside the crate stack (Review 3: his gun went into the crates) */
      { file: 'outlaw', at: 1.6, enter: 'doors', from: [9.05, -29.6], to: [9.3, -27.0] },
      { file: 'old_gunslinger', at: 2.4, enter: 'step', roof: true, y: 3.97, from: [9.0, -32.4], path: [[9.0, -31.0, 4.79], [8.8, -28.3, 3.35]], leap: [8.4, -25.1] },   /* 0.16.0: over the jail's roof ridge, down the slope and a leap to the street */
      { file: 'pinkerton', at: 3.0, enter: 'step', from: [14, -27.2], to: [10.2, -26.5], quick: true },   /* Review 3: he used to run behind the crates and through the man there */
      { file: 'deputy', at: 4.4, enter: 'throw', from: [4.6, -27.85] },   /* behind the new crate stack by the bank steps */
      { file: 'outlaw', at: 5.6, enter: 'doors', from: [9.05, -29.6], to: [5.9, -27.6] },   /* 0.25.1: he drifted off the left edge while still aiming */
      { file: 'pinkerton_heavy', at: 6.8, enter: 'doors', from: [9.05, -29.6], to: [8.7, -26.6] },
      { file: 'outlaw', at: 8.0, enter: 'rise', from: [7.3, -26.5] },
    ] },
  { name: 'The Bank', pos: [0.4, 1.64, -23.6], look: [0.6, 2.0, -31], drift: [0.5, 1.64, -24.1], driftT: 11,
    rail: [[3.6, 1.64, -22.2], [1.9, 1.64, -22.3], [0.6, 1.64, -22.8], [0.4, 1.64, -23.6]], lookRail: [[7.8, 1.75, -28.6], [4.5, 1.8, -30], [1.8, 1.9, -30.6], [0.6, 2.0, -31]], railTime: 1.8,
    wave: [
      { file: 'outlaw', at: 0.6, enter: 'doors', from: [0.6, -30.2], to: [0.6, -28.6] },
      { file: 'pinkerton', at: 1.4, enter: 'step', from: [5.8, -31.0], to: [2.2, -27.5] },
      { file: 'deputy', at: 2.4, enter: 'step', from: [-7.5, -27.4], to: [-0.9, -26.8] },   /* 0.28.0: three of them stopped past the edge of the picture */
      { file: 'sheriff', at: 4.2, enter: 'doors', from: [0.6, -30.2], to: [1.0, -29.0], throwAfter: true },   /* 0.16.0: out of the bank door with a lit stick */
      { file: 'pinkerton', at: 6.2, enter: 'doors', from: [0.6, -30.2], to: [-0.1, -27.7] },
      { file: 'young_outlaw', at: 3.2, enter: 'step', from: [-7.5, -27.4], to: [-1.9, -27.8] },   /* 0.16.0: runs in off the street from the left (the alley start was in plain view) */
      { file: 'pinkerton_heavy', at: 7.4, enter: 'doors', from: [0.6, -30.2], to: [1.2, -28.75] },   /* porch stops kept in the clear lane between the benches and rails (Jacob: clipping) */
      { file: 'crime_boss', at: 0, boss: 12, enter: 'doors', from: [0.6, -30.2], path: [[0.6, -29.3]], to: [0.6, -27.8], peek: [[0.55, 1.6, -24.6], [0.6, 1.55, -30.2]], spots: [[1.25, -27.8], [0.1, -27.6], [0.65, -28.0]] },   /* 0.26.0 (Jacob, Review 6): further out, so his gun arm never goes through the open door */
      { file: 'outlaw', at: 0, with: 4, enter: 'step', from: [-7.5, -27.4], to: [-1.4, -27.0] },
      { file: 'deputy', at: 0, with: 8, enter: 'step', from: [5.8, -31.0], to: [2.3, -27.4] },
    ] },
];
AREAS.push(...BANK_AREAS, ...TRAIN_AREAS, ...RIDGE_AREAS);   /* 0.17.0 (next): Stage 2, the Bank Vault, follows the street */
function spawn(e, w) {
  if (e.rag) RAG.free(e); e.ragIn = null; e.push = null;
  if (e.meltU) e.meltU.value = 0; e.route = null; e.trail = null; e.waitT = 0; e.w = w; e.state = 'wait'; e.t = 0; e.ring = 0; e.alive = true; e.armed = w.enter !== 'run'; e.hostile = w.enter !== 'run'; e.hits = 0; e.g.visible = false;
  e.gy = w.y || 0; e.pi = 0; e.lp = null; e.to = null; e.losAt = -9; e.vt = 0; e.juggle = 0; e.fl = null; e.vy = 0; e.lift = 0; e.hatGone = false; e.gaveUp = false; e.dash = e.dodge = e.said = false; e.bossAt = 0; e.round = 0; e.low = 0; e.threw = false; e.fired = false; e.area = game.area; e.deck = null;
  if (e.horse && AREAS[game.area].ridge) { e.horse.man = null; e.horse.loose = e.horse.loose || 0.001; e.horse = null; }
  if (e.gun.parent !== e.holder) e.holder.add(e.gun);
  e.g.rotation.x = 0; e.gun.position.set(0, 0.07, 0.02); e.gun.rotation.set(0, Math.PI, 0); e.gun.visible = e.armed;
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
/* on the move he carries it ready: two hands in front of the chest, barrel ahead and a little down, coming round to you the more he faces you.
   The recorded walks hold the pistol up beside the face (Jacob: "all holding pistol wrong") */
const _cd = new THREE.Vector3(), _ct = new THREE.Vector3();
function carryGun(e, dt) {
  e.carry = lerp(e.carry || 0, /walk|flee/.test(e.state) && !e.horse && !e.lift ? 0.95 : 0, Math.min(1, dt * 8)); if (e.carry < 0.02) return;
  e.gun.getWorldPosition(_tg); e.g.getWorldDirection(_cd).setY(0).normalize(); _ct.copy(camera.position).sub(_tg).setY(0).normalize();
  _cd.addScaledVector(_ct, 0.3 + 1.4 * sstep(clamp((_cd.dot(_ct) + 0.1) / 0.7, 0, 1))).setY(0).normalize(); _cd.y = -0.2;
  POSE.aim(e, _tg.addScaledVector(_cd, 4), e.carry, 1);
}
function aimGun(e, w, dt = 0) {
  if (e.P && e.g.visible) { const on = !/walk|flee|leap|duck|dead|rise|ride/.test(e.state) && !e.lift; e.footW = lerp(e.footW || 0, on ? 1 : 0, Math.min(1, dt * 6)); if (e.footW > 0.01) { e.g.updateMatrixWorld(true); POSE.feet(e, e.g.position.y, e.footW); } }   /* 0.26.0: standing feet lie flat */
  if (e.P) { if (!e.armed || !e.gun.visible || e.gun.parent !== e.holder || !e.g.visible) return; e.kick = Math.max(0, (e.kick || 0) - dt * 5); POSE.hold(e); POSE.lower(e, e.low || 0); if (e.low > 0.02) POSE.look(e, camera.position, e.low); carryGun(e, dt); POSE.aim(e, _tg.copy(camera.position).setY(camera.position.y - 0.3), w * (1 - (e.low || 0)), e.horse ? 0 : 1, e.kick); return; }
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
  /* the duel: gun arm hanging by his side, the other hand easy, until the word */
  if (e.low > 0.01 && B.LeftArm && B.LeftForeArm && B.LeftHand) { const R = _dr.set(1, 0, 0).applyQuaternion(e.g.quaternion).clone(), F = new THREE.Vector3(0, 0, 1).applyQuaternion(e.g.quaternion);
    for (const [s, k] of [['Right', -1], ['Left', 1]]) { const at = b => b.getWorldPosition(new THREE.Vector3()); pointBone(B[s + 'Arm'], B[s + 'ForeArm'], at(B[s + 'Arm']).add(new THREE.Vector3(0, -1, 0)).addScaledVector(R, k * 0.26).addScaledVector(F, -0.04), e.low); pointBone(B[s + 'ForeArm'], B[s + 'Hand'], at(B[s + 'ForeArm']).add(new THREE.Vector3(0, -1, 0)).addScaledVector(R, k * 0.1).addScaledVector(F, 0.2), e.low); } }
  gripGun(e);
}
const _dw = new THREE.Vector3(), _dr = new THREE.Vector3(), _tg = new THREE.Vector3();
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
const losRay = new THREE.Raycaster(); losRay.layers.enable(1);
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
function startAim(e) { e.state = 'aim'; e.t = 0; e.ring = 0; e.ringTime = e.w.boss ? T.ring * 0.85 : e.w.quick && !e.fired ? T.ring * 0.75 : T.ring; play(e, 'P Pistol Aim Neutral', { fade: 0.2 }); sfx('sa_cock', 0.55); }
/* 0.20.0 (Jacob, 23 Dec: bodies melt into the ground in every game): he sinks and dissolves from the edges in, over 1.8 s */
/* 0.25.0: the dark doorways are flat panels. A man on his way in or out was cut by the panel (his coat tail hung in the air), so inside the last half metre his depth is
   pressed flat toward it and he darkens: from the front he walks into the dark in one piece. The game itself never sees it, his own position doesn't change */
function doorDepth(e) {
  const S = e.slot, off = () => { if (S.scale.z !== 1) { S.scale.z = 1; S.position.z = 0; } if (e.flashU) e.flashU.value = 0; };
  if (!e.g.visible || e.rag || !e.w || e.w.enter !== 'doors' || e.horse || e.state === 'dead') return off();
  const p = e.g.position, d = streetDoors.find(q => Math.abs(p.x - q.cx) < q.w / 2 + 0.1 && p.z - q.z < 0.55 && p.z - q.z > -1.8 && Math.abs((e.gy || 0) - q.y) < 0.7); if (!d) return off();
  const v = p.z - d.z, a = 0.05 + 0.5 * Math.exp((v - 0.55) / 0.5), k = a / 0.55; S.scale.z = k; S.position.z = d.z + a - k * p.z; if (e.flashU) e.flashU.value = -0.97 * clamp((0.3 - v) / 0.6, 0, 1); S.updateMatrixWorld(true);
}
/* how fast the ground runs past under a fallen man: none inside the express car, whose floor rides with him (bodies used to slide out along it) */
const groundV = () => AREAS[game.area] && AREAS[game.area].inside ? 0 : trainFx.v;
function vanish(e, k) { const u = k / 1.8; if (u >= 1) { e.g.visible = false; e.state = 'off'; e.meltU.value = 0; if (e.rag) RAG.free(e); return; } e.meltU.value = u; e.g.position.y = (e.gy || 0) - 0.32 * u * u; }   /* slower blink-out that quickens at the end (Jacob: not so fast, for effect) */
function updateEnemy(e, dt) {
  if (e.state === 'off') return;
  e.t += dt;
  const w = e.w;
  if (w.boss && e.alive && /settle|recover/.test(e.state) && e.t > 2.4 && !game.rail && !inView(e)) bossDash(e);   /* no clear line to him: he moves, he never slips away unbeaten */
  switch (e.state) {
    case 'wait':
      if (w.duel && game.cut && game.cut.phase === 'out') break;
      if (w.enter === 'ride' && AREAS[game.area].ridge && (game.cut && game.cut.phase === 'out' || !trainFx.horses.some(h => !h.g.visible) || AREAS[game.area].file && men.filter(o => o.horse && o.alive && o.area === game.area).length >= AREAS[game.area].file.length)) break;   /* no horse free yet: he waits, a loose one is never pulled out of the picture */
      if (w.enter === 'deck' && !(RIDGE.wagon && RIDGE.wagon.on)) break;
      if (w.boss || w.with) {   /* the boss comes when the rest are down; his men follow him */
        const B = men.find(o => o.area === game.area && o.w && o.w.boss);
        if (w.boss ? w.show ? game.cut : game.rail || game.cut || game.areaT < 2 || men.some(o => o !== e && o.area === game.area && o.hostile && o.alive && !o.w.with) : !B || !B.bossAt || game.areaT < B.bossAt + w.with) break;
      }
      if (game.areaT >= w.at) {
        if (w.duel) { e.g.visible = true; e.low = 1; clearLane(e); nextDraw(e); play(e, e.act.Stand ? 'Stand' : 'P Pistol Idle', { fade: 0 }); break; }
        /* 0.20.0: his spot is still taken (a man giving up, a body): wait for it to clear, 4 s at most */
        if (e.waitT < 4 && w.enter !== 'deck' && men.some(o => o !== e && o.g.visible && o.state !== 'off' && Math.hypot(o.g.position.x - w.from[0], o.g.position.z - w.from[1]) < 0.75 && Math.abs((o.gy || 0) - (w.y || 0)) < 1.2)) { e.waitT += dt; break; }
        if (w.boss) { e.bossAt = game.areaT; bossUp(e); }   /* only once his way in is clear, so the camera never pushes in on an empty doorway */
        e.g.visible = true; e.t = 0;
        if (w.roof) { e.state = 'rise'; play(e, 'P Crouch Idle', { fade: 0 }); }
        else if (w.enter === 'deck') { e.state = 'ride'; e.rideIn = false; e.deck = w.deck; play(e, 'P Pistol Idle', { fade: 0 }); }
        else if (w.enter === 'ride') { e.state = 'ride'; play(e, 'P Pistol Idle', { fade: 0 }); mount(e); }
        else if (w.enter === 'doors') { e.state = 'walk'; e.walkL = undefined; play(e, 'R Pistol Walk', { fade: 0 }); sfx(pick(['creak1', 'creak2']), 0.7); }
        else if (w.enter === 'step') { e.state = 'walk'; e.walkL = undefined; play(e, 'R Pistol Run', { fade: 0 }); sfx(pick(['creak1', 'creak2']), 0.6); }
        else if (w.enter === 'run') { e.state = 'walk'; e.walkL = undefined; play(e, 'Run', { fade: 0 }); const q = w.path ? w.path[0] : w.to; e.g.rotation.y = Math.atan2(q[0] - e.g.position.x, q[1] - e.g.position.z); }
        else if (w.enter === 'window') { e.state = 'rise'; play(e, 'P Crouch Idle', { fade: 0 }); }   /* 0.16.0: crouched under the sill, he comes up and smashes the pane */
        else { e.state = 'rise'; play(e, 'P Crouch Idle', { fade: 0 }); }
      }
      break;
    case 'duelwait':
      faceUs(e, 1); e.g.rotation.y += 0.55;   /* his waiting stance is recorded side-on: turn him square to us */ if (game.rail || game.cut) { e.t = 0; break; } if (!e.said && e.t > 0.05) { e.said = true; hud.stamp(true, 'Steady...'); if (!e.round) bossUp(e); }
      if (e.t >= e.drawAt) { e.said = false; hud.stamp(true, 'Draw!'); game.drawT = 0.7; sfx('lever1', 0.9, 1.3, true); e.state = 'aim'; e.t = 0; e.ring = 0; e.ringTime = DUEL[e.round] * T.ring / 1.45; play(e, 'P Pistol Aim Neutral', { fade: 0.1 }); }
      break;
    case 'ride':
      if (e.deck) { faceUs(e, 1); if (!e.alive || !RIDGE.wagon.there || game.areaT < (w.up || 0)) break; e.rideIn = true; }
      if (e.rideIn) { e.state = 'settle'; e.t = 0; }
      break;
    case 'walk': {
      /* 0.16.0: a walk can follow waypoints ([x, z] or [x, z, y] for roof slopes) before its last stop, and end in a leap off a roof.
         Townsfolk jog at a pace that reads (Jacob, Review 4: runners ran too fast): their clip plays at the speed they cover ground. */
      const sp = e.dash ? 3.4 : e.to ? 1.4 : w.enter === 'doors' ? 2.1 : w.enter === 'run' ? 2.5 : w.roof ? 2.0 : 3.4;
      const T1 = e.trail && e.trail.length ? e.trail[0] : null, P = T1 || (w.path && e.pi < w.path.length ? w.path[e.pi] : null), last = !P;
      const to = P ? new THREE.Vector3(P[0], P[2] ?? e.gy, P[1]) : e.to ? new THREE.Vector3(e.to[0], e.gy, e.to[1]) : w.to ? new THREE.Vector3(w.to[0], e.gy, w.to[1]) : e.g.position.clone();
      const d = to.clone().sub(e.g.position), dy = d.y; d.y = 0; const L = d.length();
      /* 0.28.0 (Jacob: "npc running in circles"): he only counted as there within 5 cm, while personal space kept him 0.7 m from anyone standing on
         the spot, so he circled it for ever. Now a corner is rounded off, a spot someone has taken is close enough from beside him, and a man who
         makes no headway for half a second stops where he is */
      if (e.walkTo !== P || e.walkL === undefined || e.t < e.walkT) { e.walkTo = P; e.walkL = L; e.walkT = e.t; } else if (L < e.walkL - 0.08) { e.walkL = L; e.walkT = e.t; }
      const slow = e.t - e.walkT, stuck = L < 1.2 && slow > 0.5 && Math.hypot(e.g.position.x - w.from[0], e.g.position.z - w.from[1]) > 1 || slow > 2.5 && onScreen(e.g.position.clone().setY((e.gy || 0) + 1.2)), flatP = !w.roof && Math.abs(dy) < 0.12, held = last && !w.leap && w.enter !== 'run' && flatP && L < 0.85 && men.some(o => o !== e && o.g.visible && o.state !== 'off' && Math.hypot(o.g.position.x - to.x, o.g.position.z - to.z) < 0.72);
      const near = L < 0.05 || flatP && (!last ? L < (w.enter === 'doors' && e.pi === 0 ? 0.1 : 0.22) || stuck && (!NAV || !w.ground || NAV.line([e.g.position.x, e.g.position.z], (w.path || [])[e.pi + 1] || w.to || [to.x, to.z]) >= 0.24) : held || stuck && !w.leap);
      if (near) {
        if (!w.ground) { e.g.position.y = to.y; e.gy = to.y; }
        if (T1) { e.trail.shift(); break; } if (!last) { e.pi++; break; }
        if (w.leap && !e.to) { e.state = 'leap'; e.t = 0; e.lp = { a: e.g.position.clone(), b: new THREE.Vector3(w.leap[0], 0, w.leap[1]) }; play(e, 'P Crouch Idle', { fade: 0.12 }); sfx('whiz1', 0.25, 0.6); break; }
        if (w.enter === 'run') { e.state = 'off'; e.g.visible = false; e.alive = false; break; }
        e.dash = false; e.state = 'settle'; e.t = 0; play(e, 'P Pistol Idle', { fade: 0.3 }); break; }
      const st = Math.min(L, sp * dt); e.g.position.addScaledVector(d.normalize(), st); e.g.position.y += dy * st / L; onGround(e, dt); e.gy = e.g.position.y;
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
        if (w.roof && !e.lp && e.pi === 0) { e.state = 'walk'; e.walkL = undefined; play(e, 'R Pistol Walk', { fade: 0.3 }); break; }
        if (w.enter === 'window') { const p = panes[0]; if (p.alive) breakIt(p, null, 0, 0, true); }
        if (w.enter === 'throw' && !e.threw) { e.state = 'throwing'; e.gun.visible = false; play(e, 'Crouch Pull and Throw', { fade: 0.2, once: true }); }
        else { e.state = 'settle'; play(e, 'P Pistol Idle', { fade: 0.35 }); }
      }
      faceUs(e, Math.min(1, dt * 6));
      break;
    case 'throwing': {
      faceUs(e, Math.min(1, dt * 6));
      const dur = e.cur ? e.cur.getClip().duration : 2;
      if (!e.threw && e.t > dur * 0.56) { e.threw = true; throwDynamite(e); }
      if (e.t > dur * 0.95) { e.state = 'settle'; e.t = 0; e.gun.visible = e.armed; play(e, 'P Pistol Idle', { fade: 0.3 }); }
      break; }
    case 'settle':
      faceUs(e, Math.min(1, dt * 6));
      if (w.throwAfter && !e.threw && e.t > 0.25) { e.state = 'throwing'; e.t = 0; e.gun.visible = false; play(e, 'Crouch Pull and Throw', { fade: 0.2, once: true }); break; }
      if (e.armed && !e.gun.visible && e.gun.parent === e.holder) e.gun.visible = true;   /* hit mid-throw: the pistol comes back out */
      if (e.t > (w.quick ? 0.15 : 0.45) && ringsActive() < T.maxRings && !game.rail && game.stopT > 0.35 && inRange(e) && inView(e)) startAim(e);
      /* safety net: a man with no clear shot for 3 s ducks away and counts as gone, so an area can never stall */
      else if (e.deck || ORG.ridge && e.horse) { if (!game.rail && e.t > 2 && !inView(e)) closeIn(e); }
      else if (!game.rail && !e.horse && e.t > 1.5 && !e.to && !inView(e) && onScreen(e.g.position.clone().setY(e.gy + 1.2))) sidestep(e);   /* 0.16.0: blocked but on screen: he steps into the open */
      else if (!game.rail && !e.horse && e.t > 3 && !inView(e) && !onScreen(e.g.position.clone().setY(e.gy + 1.2))) { e.state = 'off'; e.g.visible = false; e.alive = false; checkClear(); }
      break;
    case 'aim':
      faceUs(e, Math.min(1, dt * 8));
      e.ring = e.t / e.ringTime;
      if (e.ring >= 1) fireAtUs(e);
      break;
    case 'recover':
      faceUs(e, Math.min(1, dt * 6));
      if (e.armed && !e.gun.visible && e.gun.parent === e.holder) e.gun.visible = true;
      if (e.t > e.wait && ringsActive() < T.maxRings && !game.rail && inRange(e) && inView(e)) startAim(e);
      else if (e.deck || ORG.ridge && e.horse) { if (!game.rail && e.t > e.wait + 1.5 && !inView(e)) closeIn(e); }
      else if (!game.rail && e.t > e.wait + 3 && !inView(e)) { e.state = 'off'; e.g.visible = false; e.alive = false; checkClear(); }   /* same safety net as settle: never stall an area */
      break;
    case 'react':
      if (e.t > 0.9 && w.duel) { nextDraw(e); break; }
      if (e.t > 0.7 && e.dodge) { bossDash(e); break; }
      if (e.t > 0.9) { e.state = 'recover'; e.t = 0; e.wait = 0.4; play(e, 'P Pistol Idle', { fade: 0.3 }); }
      break;
    case 'civhit':
      if (e.t > 0.8) { e.state = 'walk'; e.walkL = undefined; play(e, 'Run', { fade: 0.2 }); }
      break;
    case 'disarmed':
      if (w.boss && e.t > 0.6 && !e.horse) { flee(e); break; }
      if (e.t > 1.0 && !e.gaveUp) { e.gaveUp = true; play(e, 'P Crouch Idle', { fade: 0.5 }); }
      if (e.t > 1.7 && w.enter !== 'ride' && w.enter !== 'deck') flee(e);
      break;
    case 'flee': {
      /* 0.20.0: a beaten man gets up and runs back the way he came in (or ducks behind the cover he rose from) instead of blinking out */
      const q = e.route[0], gy = q ? (q[2] ?? e.gy) : e.gy; if (!q) { e.g.visible = false; e.state = 'off'; break; }
      const dx = q[0] - e.g.position.x, dz = q[1] - e.g.position.z, L = Math.hypot(dx, dz), sp = e.g.position.y > 0.6 ? 2.2 : 3.6;
      if (L < 0.12) { e.route.shift(); break; }
      const st = Math.min(L, sp * dt); e.g.position.x += dx / L * st; e.g.position.z += dz / L * st; e.g.position.y += (gy - e.g.position.y) * st / L; onGround(e, dt); e.gy = e.g.position.y;
      { const fs = e.cur && e.foot[e.cur.getClip().name]; if (fs) e.cur.timeScale = clamp(sp / fs, 0.6, 1.4); }
      let dd = Math.atan2(dx, dz) - e.g.rotation.y; dd = Math.atan2(Math.sin(dd), Math.cos(dd)); e.g.rotation.y += dd * Math.min(1, dt * 9);
      if (e.t > 9) { e.g.visible = false; e.state = 'off'; }
      break; }
    case 'duck':
      if (e.t > 0.9 && (!e.cower || !onScreen(e.g.position.clone().setY((e.gy || 0) + 0.6)))) { e.g.visible = false; e.state = 'off'; }
      break;
    case 'dead':
      /* like the arcade: the body lies a moment, blinks, and is gone */
      /* the blink-out waits until he is down: a man shot again while falling restarts his death clip */
      if (e.rag ? e.rag.done && (e.t > 3.0 || groundV() > 1 && e.rag.low) : w.enter !== 'ride' && e.t > 3.0 && (!e.cur || e.cur.paused || e.t > 6)) { e.vt = (e.vt || 0) + dt; vanish(e, e.vt); }
      break;
  }
  /* his recorded fall plays for a beat so the hit reads, then his own weight takes over (a blast throws him at once) */
  if (e.ragIn && !e.rag && e.state === 'dead') { if (e.ragIn.blast || e.t > (e.ragIn.clip ? 0.03 : 0.13)) { if (e.horse) e.horse.loose = e.horse.loose || 0.001; RAG.start(e, e.ragIn); e.ragIn = null; e.horse = null; e.deck = null; } else RAG.track(e, dt); }
  if (e.rag) { if (e.rag.clip) RAG.follow(e, dt, d => { e.mixer.update(d * ((e.rag.fall || 1) > 0.9 ? e.fallRate || 1 : 1.2)); return e.cur.time / e.cur.getClip().duration; }); RAG.pose(e); if (e.rag.done && e.rag.low && groundV() > 1) e.g.position.x -= groundV() * dt; e.key.visible = false; if (e.ringDead > 0) e.ringDead -= dt; return; }
  if (e.state === 'dead' && e.deck && !e.ragIn) deckFall(e, dt);
  if (e.push) { e.g.position.addScaledVector(e.push, dt); e.push.multiplyScalar(Math.max(0, 1 - dt * 2.2)); }
  giveRoom(e, dt); e.mixer.update(dt); applyFlinch(e, dt); if (e.horse) rideMan(e, dt);
  if (e.ringDead > 0) e.ringDead -= dt;
  if (e.vy || e.lift) { e.lift = (e.lift || 0) + (e.vy || 0) * dt; e.vy = (e.vy || 0) - 9.8 * dt; if (e.lift <= 0) { e.lift = 0; e.vy = 0; } e.g.position.y = (e.gy || 0) + e.lift; if (e.state === 'dead' && e.lift > 0.05) e.t = Math.min(e.t, 1.0); }
  e.key.position.set(e.g.position.x, (e.gy || 0) + 0.015, e.g.position.z); e.key.visible = e.g.visible && !FILM && !e.horse;
  const aimW = e.state === 'aim' ? 1 : e.state === 'recover' || e.state === 'settle' ? 0.6 : 0;
  e.low = lerp(e.low || 0, e.state === 'duelwait' ? 1 : 0, Math.min(1, dt * (e.state === 'aim' ? 9 : 5)));
  e.aimW = lerp(e.aimW || 0, aimW, Math.min(1, dt * 10)); aimGun(e, e.aimW, dt);
}
/* 0.23.0 The Boss (working name). He ends the first two stages and the game. Body shots chip him, head shots count double, and his gun hand
   is the weak point: hit it while he draws and the shot is stopped. Every few hits he runs to a new spot. Beaten, he gets away, until the duel. */
const DUEL = [1.15, 0.95, 0.8];   /* his draw in each round, in seconds (Easy is slower) */
const nameOf = e => e.w && e.w.name || CAST[e.file];
function bossUp(e) { const w = e.w; e.hp = e.hpMax = w.boss || w.duel; e.since = 0; e.spot = 0; e.dodge = false; hud.boss(e); if (w.peek) game.rail = { peek: { p0: view.pos.clone(), l0: view.look.clone(), p1: V(w.peek[0]), l1: V(w.peek[1]) }, t: 0, T: 2.1 }; if (w.boss) { if (w.enter !== 'ride') sfx('creak1', 1, 0.5); popup(innerWidth / 2, innerHeight * 0.4, nameOf(e), 'j'); } }
/* the ground between you and him is bare: anything standing there goes under until the next game */
function clearLane(e) { for (const o of men) if (o !== e && o.g.visible) { if (o.rag) RAG.free(o); o.state = 'off'; o.alive = false; o.g.visible = false; if (o.gun.parent === scene) o.gun.visible = false; }
  const F = trainFx, a = V(AREAS[game.area].pos), b = e.g.position, c = new THREE.Vector3(), bb = new THREE.Box3(), L = new THREE.Line3(a.clone().setY(0), b.clone().setY(0)), q = new THREE.Vector3(); F.sunk = F.sunk || [];
  for (const o of F.world) { if (!o.p.visible) continue; bb.setFromObject(o.p); if (bb.isEmpty() || bb.max.x - bb.min.x > 7) continue; bb.getCenter(c).setY(0); L.closestPointToPoint(c, true, q); if (q.distanceTo(c) < 1.3 + (bb.max.x - bb.min.x) / 2) { o.p.position.y -= 60; o.p.updateMatrixWorld(true); F.sunk.push(o.p); } } }
function bossDash(e) { const S = e.w.spots; e.dodge = false; if (!S) return; if (e.horse) return swapSide(e, S[e.spot++ % S.length]); e.to = S[e.spot++ % S.length]; e.trail = trailTo(e, e.to); e.dash = true; e.state = 'walk'; e.walkL = undefined; e.t = 0; e.ring = 0; play(e, 'R Pistol Run', { fade: 0.15 }); }
/* true while he is still standing */
function bossHit(e, zone, p, dir, sx, sy, blast) {
  const drawing = e.state === 'aim', weak = zone === 'gun', dmg = blast ? 3 : weak ? drawing ? 3 : 2 : zone === 'head' || zone === 'hat' ? 2 : 1;
  game.stats.hits++; game.hitsRow++; if (game.hitsRow % 2 === 0) game.combo = Math.min(8, game.combo + 1); hud.combo(); e.hp -= dmg; e.since += dmg; hud.boss(e);
  if (e.hp <= 0 && e.horse) {   /* the Marshal: the last shot takes him out of the saddle, like any rider (hitEnemy carries on from here) */
    game.stats.hits--; for (const o of men) if (o.area === game.area && o.w && o.w.with && o.state === 'wait') { o.state = 'off'; o.alive = false; }
    hitStop(0.12); scorePts(5000, sx, sy, 'Boss Beaten', 'j'); setTimeout(() => hud.boss(null), 900); return true;
  }
  if (e.hp <= 0) {
    if (e.gun.parent === e.holder) flyGun(e, dir); e.armed = false; e.alive = false; e.state = 'disarmed'; e.gaveUp = true; e.t = 0; e.ring = 0; e.dash = false; e.to = null; play(e, 'R Standing React Large From Front', { fade: 0.08, once: true });
    hitStop(0.12); sfx('ricochet1', 0.9); for (const o of men) if (o.area === game.area && o.w && o.w.with && o.state === 'wait') { o.state = 'off'; o.alive = false; }
    scorePts(5000, sx, sy, 'Boss Beaten', 'j'); popup(innerWidth / 2, innerHeight * 0.3, 'He Got Away', 'j'); setTimeout(() => hud.boss(null), 900); checkClear(); return;
  }
  if (weak) { sparks(p, 10); sfx(pick(['ricochet1', 'ricochet2', 'ricochet3']), 0.8); } else { blood(p, dir, 0.6); sfx('wood', 0.25, 0.8); }
  scorePts(150 * dmg, sx, sy, weak ? 'Gun Hand' : zone === 'head' ? 'Headshot' : '', weak ? 'j' : '');
  const go = e.since >= 4; if (go) e.since = 0;
  if (weak && drawing || blast) { e.state = 'react'; e.t = 0; e.ring = 0; e.dodge = go; hitStop(0.06); play(e, 'R Standing React Large From Front', { fade: 0.08, once: true }); }
  else if (go && /aim|settle|recover/.test(e.state)) bossDash(e);
}
/* the duel: a new round, his gun back down by his side, and a wait nobody can count */
function nextDraw(e) { e.round = e.round || 0; e.state = 'duelwait'; e.t = 0; e.ring = 0; e.said = false; e.drawAt = rnd(1.7, 4.2); player.rounds = T.rounds; hud.cyl(); hud.reload(false); play(e, e.act.Stand ? 'Stand' : 'P Pistol Idle', { fade: 0.35 }); }
function duelHit(e, p, dir, sx, sy) {   /* true: that was the last round, he falls */
  if (e.state !== 'aim') return false; const took = e.t; e.round++; e.hp--; hud.boss(e); popup(innerWidth / 2, innerHeight * 0.3, took.toFixed(2) + ' Seconds', 'j');
  if (e.hp <= 0) { hud.stamp(false); setTimeout(() => hud.boss(null), 900); return true; }
  game.stats.hits++; blood(p, dir, 0.7); sfx('wood', 0.3, 0.7); hitStop(0.1); scorePts(1500, sx, sy, 'Round ' + e.round, 'j'); hud.stamp(false);
  e.state = 'react'; e.t = 0; e.ring = 0; play(e, 'R Standing React Large From Front', { fade: 0.06, once: true }); return false;
}
/* 0.25.0 (Jacob, 24 Dec: men clip through scenery and buildings): every walk is planned at load on a floor map made from the scenery itself (lib/jss-nav.js).
   A straight walk with room for his shoulders stays as it was; any other goes round. Roof walks and riders keep their own routes */
let NAV = null; const BODY = 0.3, LEAF = [];
/* porches and steps: his feet follow the floor map */
function onGround(e, dt) { if (!NAV || !e.w.ground) return; const y = e.g.position.y, f = NAV.floor(e.g.position.x, e.g.position.z); e.g.position.y = y + clamp(f - y, -2.4 * dt, 2.4 * dt); }
function planWalks() {
  const flat = w => w.enter !== 'ride' && w.enter !== 'deck' && !w.roof, pts = w => [w.from, ...(w.path || []), ...(w.to ? [w.to] : []), ...(w.spots || [])], moving = new Set(); for (const o of [...trainFx.world, ...RIDGE.world]) o.p.traverse(q => moving.add(q));
  NAV = createNav({ THREE, solids, skip: m => moving.has(m), near: AREAS.flatMap(A => A.wave.filter(flat).flatMap(pts)), decks: streetDoors.filter(d => d.cx < 40 && d.z < ROOM.z0 - 2 && d.y > 0.1).map(d => ({ x: d.cx, z: d.z + 0.3, y: d.y })), open: [...streetDoors.map(d => ({ x: d.cx, z: d.z, r: 0.55 })), { x: 0, z: ROOM.z0, r: 0.7 }] });
  const rep = NAV.report = [], room = (p, max) => NAV.gap(p[0], p[1]) >= 0.34 ? p : (q => q ? [q[0], q[1], ...p.slice(2)] : p)(NAV.near(p[0], p[1], 0.36, max));
  for (const A of AREAS) for (const w of A.wave) { if (!flat(w)) continue; if (w.spots) w.spots = w.spots.map(s => room(s, 0.6)); if (w.to) w.to = room(w.to, 0.9); else if (w.enter === 'rise' || w.enter === 'throw') w.from = room(w.from, 0.35);
    if (w.enter === 'step') w.from = room(w.from, 1);
    /* 0.25.1: the leaf stands open at his right hand, straight out from the hinge. Anyone who turns that way clears its end first (one walked through it on Main Street) */
    const lf = w.enter === 'doors' && streetDoors.find(d => Math.abs(d.cx - w.from[0]) < 0.8 && Math.abs(d.z - w.from[1]) < 0.8 && Math.abs((w.y || 0) - d.y) < 1.2), t1 = lf && ((w.path || [])[0] || w.to);
    if (t1) { const hx = lf.cx - lf.w / 2, end = lf.z + lf.w + 0.3, k = (end - w.from[1]) / (t1[1] - w.from[1]), x = t1[1] > end ? w.from[0] + (t1[0] - w.from[0]) * k : t1[0]; if (x < hx + 0.36) { const q = [lf.cx + 0.05, end]; if (NAV.gap(...q) >= BODY) w.path = [q, ...(w.path || [])]; LEAF.push([A.name, w.file, +(x - hx).toFixed(2), +NAV.gap(...q).toFixed(2)]); } }
    const P = [w.from, ...(w.path || []), ...(w.to ? [w.to] : [])]; if (P.length < 2) { if (w.from[0] < 40) { w.ground = true; w.y = NAV.floor(w.from[0], w.from[1]); } continue; } const out = []; let was = 9;
    for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], up = Math.abs(b[2] || 0) > 0.3 || Math.abs(a[2] || 0) > 0.3, g = up ? 9 : NAV.line(a, b); was = Math.min(was, g); const r = g < BODY ? NAV.route(a, b) : null; if (r) for (const q of r.slice(0, -1)) out.push(q); if (r && b[2] === undefined) out.push([r[r.length - 1][0], r[r.length - 1][1]]); else out.push(b); }
    if (w.from[0] < 40 && !(w.path || []).some(q => q[2])) { w.ground = true; w.y = NAV.floor(w.from[0], w.from[1]); const dr = w.enter === 'doors' && streetDoors.find(d => Math.abs(d.cx - w.from[0]) < 0.8 && Math.abs(d.z - w.from[1]) < 0.8 && d.y < 1); if (dr) w.y = dr.y; }   /* he stands on the porch, not in it */
    if (was < BODY) { rep.push([A.name, w.file, +was.toFixed(2), out.length - P.length + 1]); if (w.to) w.to = out.pop(); w.path = out; } }
}
/* on the fly: the way from where he stands to a spot, as a trail for the walk state */
function trailTo(e, to) { if (!NAV || (e.gy || 0) > 0.6) return null; const p = [e.g.position.x, e.g.position.z]; if (NAV.line(p, to) >= BODY) return null; const r = NAV.route(p, to); return r ? r.slice(0, -1) : null; }
function flee(e) {
  const w = e.w; e.t = 0;
  if (w.leap) { e.state = 'duck'; e.cower = true; play(e, 'P Crouch Idle', { fade: 0.4 }); return; }   /* off a roof: there is no way back up, so he stays down, hands low, until we have moved on */
  if (w.enter === 'rise' || w.enter === 'throw' || w.enter === 'window') { if (!e.to) { e.state = 'duck'; e.cower = false; play(e, 'P Crouch Idle', { fade: 0.35 }); return; } e.route = [w.from]; }
  else e.route = [...(w.path || []).slice().reverse(), [w.from[0], w.from[1], w.y || 0]];
  { const t = e.route.length && trailTo(e, e.route[0]); if (t) e.route.unshift(...t); }
  e.state = 'flee'; play(e, 'R Pistol Run', { fade: 0.35 });
}
/* 0.20.0 personal space: a walking or running man slides round anyone in his way (he used to walk straight through them) */
function giveRoom(e, dt) {
  if (e.state !== 'walk' && e.state !== 'flee') return; const p = e.g.position, x0 = p.x, z0 = p.z, room = NAV && p.y < 0.3 ? NAV.gap(x0, z0) : 9;
  for (const o of men) { if (o === e || !o.g.visible || o.state === 'off' || o.w && o.w.enter === 'ride') continue; const r = o.state === 'dead' ? 0.55 : 0.72;
    let dx = p.x - o.g.position.x, dz = p.z - o.g.position.z; const L = Math.hypot(dx, dz); if (L >= r || Math.abs(p.y - o.g.position.y) > 1.2) continue;
    if (L < 0.02) { dx = Math.cos(e.g.rotation.y); dz = -Math.sin(e.g.rotation.y); } else { dx /= L; dz /= L; }
    const fx = Math.sin(e.g.rotation.y), fz = Math.cos(e.g.rotation.y), side = (fx * dz - fz * dx) >= 0 ? 1 : -1, k = (r - L) * Math.min(1, dt * 10);
    p.x += (dx * 0.5 + -fz * side * 0.9) * k; p.z += (dz * 0.5 + fx * side * 0.9) * k; }
  if (room < 9) { const g = NAV.gap(p.x, p.z); if (g < 0.24 && g < room) { p.x = x0; p.z = z0; } } }   /* never into a wall to let someone by */
/* a man with no clear shot steps 1.3 m sideways, across the camera's view, toward the middle of the screen */
function sidestep(e) { const c = e.g.position.clone().project(camera), r = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0); r.y = 0; r.normalize().multiplyScalar(c.x > 0 ? -1.3 : 1.3);
  const at = k => [e.g.position.x + r.x * k, e.g.position.z + r.z * k]; e.to = at(1);
  if (NAV && (e.gy || 0) < 0.3) { const p = [e.g.position.x, e.g.position.z], ok = [1, 0.75, 1.4, -1, -0.75, -1.4, 0.5, -0.5].find(k => NAV.gap(...at(k)) >= 0.34 && NAV.line(p, at(k)) >= Math.min(0.24, NAV.gap(...p))); if (ok) e.to = at(ok); }
  e.trail = null; e.state = 'walk'; e.walkL = undefined; e.t = 0; play(e, 'R Pistol Walk', { fade: 0.2 }); }
function fireAtUs(e) {
  e.state = 'recover'; e.t = 0; e.wait = rnd(...T.recover); e.ring = 0; e.fired = true;
  if (e.P) e.kick = 1; else play(e, 'P Pistol Shoot', { fade: 0.05, once: true });
  setTimeout(() => { if (e.alive && e.state === 'recover') play(e, 'P Pistol Aim Neutral', { fade: 0.3 }); }, 500);
  const mp = e.muzzle.getWorldPosition(new THREE.Vector3());
  muzzleFlash(mp, 0.7, camera.position.clone().sub(mp).normalize()); smokePuff(mp, 0.5);
  sfx(pick(['rev_far1', 'rev_far2', 'rev_far3']), 0.85, rnd(0.95, 1.05));
  if (COVER && player.cover > 0.5) {
    const p = camera.position.clone().add(new THREE.Vector3(rnd(-0.6, 0.6), 0.3, -0.9));
    splinters(p, new THREE.Vector3(0, 1, 0.6), 14); dust(p, 0.5); sfx('wood', 0.9, rnd(0.9, 1.1));
    return;
  }
  if (e.w.duel) { nextDraw(e); e.t = -1.3; hud.stamp(false); }
  if (player.invuln > 0 || game.results) { sfx(pick(['whiz1', 'whiz2']), 0.8); return; }
  hurtPlayer('Hit!');
}

// ---------- dynamite: lobbed from the balcony; shoot it out of the air ----------
const sticks = [];
const stickGeo = new THREE.CylinderGeometry(0.025, 0.025, 0.2, 10), stickM = new THREE.MeshStandardMaterial({ color: 0xa3261c, roughness: 0.6 });
/* 0.25.1: the thrown dynamite is the same bundle you see on the crates (it was a plain red tube), and he holds it lit until it leaves his hand (he used to throw from an empty one) */
function dynBundle() { const src = gcache.dynamite && breakables.find(b => b.kind === 'dynamite'); if (!src) return new THREE.Mesh(stickGeo, stickM); const m = src.g.clone(true), g = new THREE.Group(); m.visible = true; m.scale.multiplyScalar(0.8); m.position.set(0, -0.13, 0); m.rotation.set(0, 0, 0); g.add(m); return g; }
function holdLit(e) { const on = e.state === 'throwing' && !e.threw && e.alive && e.g.visible && e.t > 0.3; if (!on) { if (e.lit) e.lit.visible = false; return; }
  if (!e.lit) { e.lit = dynBundle(); const sp = new THREE.Sprite(glowMat(0xffc060)); sp.position.y = 0.17; sp.userData.spark = 1; e.lit.add(sp); e.lit.spark = sp; scene.add(e.lit); }
  if (e.grip) { for (const [b, q] of e.grip) if (/^RightHand/.test(b.name)) b.quaternion.copy(q); e.bones.RightHand.updateMatrixWorld(true); }
  const B = e.bones, W = B.RightHand.getWorldPosition(new THREE.Vector3()), F = B.RightForeArm.getWorldPosition(new THREE.Vector3()), bar = W.clone().sub(F).normalize(), up = new THREE.Vector3(0, 1, 0).addScaledVector(bar, -bar.y); if (up.lengthSq() < 0.02) up.copy(e.g.getWorldDirection(_c)); up.normalize();
  e.lit.visible = true; e.lit.position.copy(W).addScaledVector(bar, 0.09); e.lit.quaternion.setFromUnitVectors(_c.set(0, 1, 0), up); e.lit.spark.scale.setScalar(0.12 + Math.random() * 0.1); }
function throwDynamite(e) {
  const p0 = e.lit && e.lit.visible ? e.lit.position.clone() : e.bones.RightHand.getWorldPosition(new THREE.Vector3()); if (e.lit) e.lit.visible = false;
  const target = camera.position.clone().add(new THREE.Vector3(rnd(-0.3, 0.3), -0.35, -0.9));
  /* a slow, high lob (3 s) so there is time to see it and shoot it */
  const flight = 3.0 * MODES[MODE].dyn, G = 0.5 / (MODES[MODE].dyn * MODES[MODE].dyn),   /* Easy: slower, same arc height */ v = target.clone().sub(p0).divideScalar(flight); v.y += 0.5 * G * flight;
  const m = dynBundle(); m.position.copy(p0); scene.add(m);
  const spark = new THREE.Sprite(glowMat(0xffc060)); spark.scale.setScalar(0.18); m.add(spark); spark.position.y = 0.17;
  sticks.push({ m, v, t: 0, flight, alive: true, spark, G }); sfx('paper', 0.5, 1.4);
}
function updateSticks(dt) {
  for (const s of sticks) {
    if (!s.alive) continue; s.t += dt; s.v.y -= s.G * dt; s.m.position.addScaledVector(s.v, dt);
    s.m.rotation.x += dt * 9; s.m.rotation.z += dt * 5; s.spark.material.opacity = 0.6 + Math.random() * 0.4; s.spark.scale.setScalar(0.12 + Math.random() * 0.1);
    if (s.t >= s.flight) { s.alive = false; explode(s.m.position, true); scene.remove(s.m); }
  }
}
/* 0.20.0 dynamite in layers: white-hot flash, a rolling fireball (36-frame flipbook), coal-black smoke behind it, a ring of dust along the ground, embers and timber */
const boomTex = []; let boomI = 0;
function fireball(p, s, life, delay = 0) {
  const src = fxTex('explflip'); if (!src.image) return; const n = boomI++ % 6, t = boomTex[n] ||= src.clone(); t.repeat.set(1 / 6, 1 / 6); if (!t.version) t.version = 1;   /* version by hand: the clones share one picture on the card instead of sending it again */ const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, color: 0xffffff, transparent: true, depthWrite: false, fog: false })); sp.material.color.setRGB(1.3, 1.65, 1.6); sp.position.copy(p); sp.scale.setScalar(s); sp.material.rotation = rnd(-0.5, 0.5); sp.visible = false;
  addFx(sp, life + delay, (f, k) => { const u = (f.t - delay) / life; sp.visible = u > 0; if (u <= 0) return; const i = Math.min(35, Math.floor(u * 36)); t.offset.set((i % 6) / 6, 1 - (Math.floor(i / 6) + 1) / 6); sp.scale.setScalar(s * (0.85 + u * 0.4)); sp.position.y = p.y + u * 0.5; });
}
function explode(p, atUs) {
  sfx('dynamite', 1, 1, true); shake(atUs ? 0.45 : 0.3); hitStop(0.06); const q = p.clone(); if (q.y < 0.5) q.y = 0.5;
  if (!FXS) { const f0 = new THREE.Sprite(glowMat(0xffe6b8)); f0.position.copy(q); addFx(f0, 0.14, (f, k) => { f0.scale.setScalar(2.5 + k * 3); f0.material.opacity = 1 - k; }); }
  if (FXS) { fxGY = floorAt(q); const near = clamp((q.distanceTo(camera.position) - 1.5) / 6, 0.3, 1);   /* 0.24.0: a blast right in front of you is drawn smaller, so it never whites out the screen */
    FXS.explosion(q.x, q.y, q.z, 0.8 * near, { smoke: 0.8 * near, drift: trainFx.riding && trainFx.v > 1 ? { x: -trainFx.v * 0.9 / FXRATE, z: 0 } : null }); fxGY = -1e6; }   /* a blast beside the moving train is left behind with the desert */
  else {
  fireball(q, 3.4, 0.85); fireball(q.clone().add(new THREE.Vector3(rnd(-0.8, 0.8), rnd(0.1, 0.5), rnd(-0.4, 0.4))), 2.2, 0.7, 0.07); fireball(q.clone().add(new THREE.Vector3(rnd(-0.7, 0.7), rnd(0.3, 0.8), rnd(-0.4, 0.4))), 1.8, 0.65, 0.16);
  for (let i = 0; i < 9; i++) { const sp = sprite('kx_smoke', 0x2a2522, THREE.NormalBlending, 0); sp.position.copy(q); sp.material.rotation = Math.random() * 6; const v = new THREE.Vector3(rnd(-1.5, 1.5), rnd(0.7, 2.3), rnd(-1.2, 1.2)), s0 = rnd(1.0, 1.9); addFx(sp, rnd(1.6, 2.8), (f, k, dt) => { sp.position.addScaledVector(v, dt); v.multiplyScalar(1 - dt * 1.3); sp.scale.setScalar(s0 * (0.6 + k * 1.7)); sp.material.opacity = 0.62 * Math.min(1, k * 9) * (1 - k); }); }
  { const w = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: ringTex, color: 0xd8b48a, transparent: true, depthWrite: false })); w.rotation.x = -Math.PI / 2; w.position.set(q.x, Math.max(0.05, p.y - 0.4), q.z); addFx(w, 0.45, (f, k) => { w.scale.setScalar(1 + 7 * Math.sqrt(k)); w.material.opacity = 0.5 * (1 - k); }); }
  }
  for (let i = 0; i < 26; i++) { const sp = new THREE.Sprite(glowMat(0xffa040)); sp.position.copy(q); const v = new THREE.Vector3(rnd(-6, 6), rnd(1, 8), rnd(-6, 6)), z = rnd(0.04, 0.1); addFx(sp, rnd(0.6, 1.5), (f, k, dt) => { v.y -= 9 * dt; v.multiplyScalar(1 - dt * 0.8); sp.position.addScaledVector(v, dt); sp.scale.setScalar(z * (1 - k * 0.6)); sp.material.opacity = 1 - k * k; }); }
  if (!FXS) dust(q, 1.6);
  const L = flashPool[flashI++ % flashPool.length]; L.position.copy(q).addScaledVector(camera.position.clone().sub(q).setY(0).normalize(), 0.8); L.position.y += 0.9; L.userData.t = 0.28; L.userData.k = 0.9; L.decay = 1; /* above and in front of the blast, falling off slowly: inside it, it burned the man beside it pure white */
  splinters(q, new THREE.Vector3(0, 1, 0), 26, chipM, 0.05);
  if (atUs) { if (COVER && player.cover > 0.5) { sfx('wood', 0.9); return; } if (player.invuln <= 0) hurtPlayer('Boom!'); }
}

// ---------- player and game ----------
const player = { cover: 0, coverWant: false, rounds: T.rounds, lives: T.lives, invuln: 0, kick: 0, shake: 0 };
const game = { u: { value: 0 }, t: 0, area: 0, areaT: 0, score: 0, combo: 1, hitsRow: 0, slow: 1, slowTarget: 1, stop: 0, cleared: false, clearT: 0, eye: 0, eyeT: 0, eyeAge: 0, eyeN: 0, weapon: 'revolver', rifle: 0, fireCool: 0, rail: null, stats: null, results: false, resultsT: 0, log: [] };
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
  sfx(pick(['whiz1', 'whiz2']), 0.9); sfx('metal1', 0.4, 0.6); game.hurt = 1; if (game.eye > 0 && !(game.eyeT > 0)) { game.eye--; hud.hand(); } hud.lives(); hud.combo(); crack();   /* glass crack only, no red (Jacob), no shake, no pause */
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
  if (game.weapon !== 'revolver') return;   // a picked-up gun can't be reloaded: use it until it runs dry
  if (player.rounds === T.rounds) return;
  if (HELD) HELD.reload(); player.rounds = T.rounds; sfx('cyl', 0.9); setTimeout(() => sfx('sa_cock', 0.6), 160); hud.cyl(); hud.reload(false);
}
const ray = new THREE.Raycaster(), _ndc = new THREE.Vector2(); ray.layers.enable(1);
function aimRay(sx, sy) { _ndc.set(sx / innerWidth * 2 - 1, -(sy / innerHeight) * 2 + 1); camera.updateMatrixWorld(); ray.setFromCamera(_ndc, camera); return ray.ray; }
/* 0.27.4 the recorded fall to suit the shot: which side it came from and whether he was standing. FALLS holds how long he stays up in each one; the staggers are run a little quicker so he is on his way down inside a second, sooner for a head shot */
const FALLS = { 'R Death From Front Headshot': 1.0, 'R Death From The Front': 1.1, 'R Standing React Death Backward': 1.6, 'R Standing React Death Left': 1.1, 'R Standing React Death Right': 1.2, 'R Death From Right': 1.0, 'R Death From Back Headshot': 0.9, 'R Standing React Death Forward': 0.9 };
function playFall(e, head, dir, air) {
  const y = e.g.rotation.y, front = -(dir.x * Math.sin(y) + dir.z * Math.cos(y)), left = -(dir.x * Math.cos(y) - dir.z * Math.sin(y)), low = !e.horse && e.bones.Hips.getWorldPosition(new THREE.Vector3()).y - (e.gy || 0) < 0.68;
  const n = low && !air ? 'R Death Crouching Headshot Front' : front < -0.5 ? (head ? 'R Death From Back Headshot' : pick(['R Death From Back Headshot', 'R Standing React Death Forward'])) : left > 0.75 ? 'R Standing React Death Right' : left < -0.75 ? pick(['R Death From Right', 'R Standing React Death Left']) : head ? 'R Death From Front Headshot' : pick(['R Death From The Front', 'R Standing React Death Backward', 'R Standing React Death Left', 'R Standing React Death Right']);
  const a = play(e, n, { fade: low || air ? 0.16 : 0.08, once: true }); if (!a) return false; if (low && !air) a.time = 1.1; if (air) a.time = Math.max(0, FALLS[n] - 0.1);   /* off his feet already: start where the actor loses his balance */ e.fallRate = low || air ? 1 : Math.max(1, Math.min(1.8, FALLS[n] / (head ? 0.5 : 0.8))); return true;
}
function shoot(sx, sy) {
  if (game.stop > 0 || game.results) return; if (game.outro) { if (game.clearT > 1.5) game.clearT = 9; return; }
  if (COVER && player.cover > 0.35) return;
  { const d = men.find(e => e.alive && e.w && e.w.duel); if (d && d.state !== 'aim') { if (d.state === 'duelwait' && d.said && d.t > 0.25) { sfx(pick(['bp1', 'bp2']), 0.9); hud.stamp(false); hurtPlayer('Too Soon!'); nextDraw(d); d.t = -0.9; } return; } }   /* the duel: fire before the word and it costs you a star */
  const W = GUNS[game.weapon], kind = game.weapon; if (W && !W.auto && game.fireCool > 0) return;
  if (!W && player.rounds <= 0) { sfx(pick(['click1', 'click2']), 0.9); hud.reload(true); return; }
  if (W) { if (!(game.eyeT > 0) || kind === 'dynamite') game.rifle--; player.kick = W.kick; } else { if (!(game.eyeT > 0)) player.rounds--; player.kick = 0.35; }
  if (kind === 'rifle') { sfx(pick(['marlin1', 'marlin2', 'marlin3']), 1, rnd(0.97, 1.03), true); setTimeout(() => sfx('lever_cyc', 0.45), 90); }
  else if (kind === 'shotgun') { sfx(pick(['shot_close1', 'shot_close2', 'shot_close3']), 1, rnd(0.96, 1.03), true); sfx(pick(['shot_punch1', 'shot_punch2']), 0.7, 1, true); if (game.rifle % 2 === 0 && game.rifle > 0) setTimeout(() => sfx('shells1', 0.6), 220); }
  else if (kind === 'dynamite') sfx('paper', 0.6, 1.3);
  else { sfx(pick(['bp1', 'bp2', 'bp3', 'bp4']), 1, rnd(0.96, 1.04), true); sfx(pick(['rev_close1', 'rev_close2']), 0.35, 1, true); }
  game.fireCool = W ? W.rate : T.rifleRate; game.stats.shots++; hud.cyl();
  if (HELD) HELD.fire(kind);
  if (kind === 'dynamite') tossStick(sx, sy);
  else { const mz = HELD && HELD.muzzle(new THREE.Vector3()), gp = mz ? new THREE.Vector3(mz.x, mz.y, 0.5).unproject(camera).sub(camera.position).setLength(0.9).add(camera.position) : new THREE.Vector3(0.32, -0.3, -0.7).applyMatrix4(camera.matrixWorld); smokePuff(gp, kind === 'shotgun' ? 0.7 : 0.35, true); }
  if (kind === 'shotgun') {
    /* nine pellets in a cone about a sixth of the screen high; each man and each item is only hit once per blast */
    const R = innerHeight * 0.085, seen = new Set(); let any = 0;
    for (let i = 0; i < 9; i++) { const a = i * 2.4 + rnd(-0.3, 0.3), q = i ? R * Math.sqrt(i / 9) : 0, x = sx + Math.cos(a) * q, y = sy + Math.sin(a) * q, h = resolveShot(aimRay(x, y)), id = h && (h.enemy || h.brk || h.stick);
      if (!h || id && seen.has(id)) continue; if (id) { seen.add(id); any++; if (h.enemy && (h.zone === 'gun' || h.zone === 'hat' || h.zone === 'leg')) h.zone = 'chest'; }
      else if (i > 4) continue; land(h, x, y, true); }
    if (!any) missed(); game.log.push('blast:' + any);
  } else if (kind !== 'dynamite') { let hit = resolveShot(aimRay(sx, sy)); if (game.eyeT > 0) { hit = eyeSnap(hit, sx, sy); if (hit && hit.enemy && (hit.zone === 'leg' || hit.zone === 'arm' || hit.zone === 'hat')) hit.zone = 'head'; }
    game.log.push(hit ? (hit.enemy ? hit.enemy.file + ':' + hit.zone : hit.stick ? 'dynamite' : hit.brk ? hit.brk.kind : 'world') : 'none'); if (!hit) missed(); else land(hit, sx, sy); }
  if (W && game.weapon === kind && game.rifle <= 0) { game.weapon = 'revolver'; hud.cyl(); popup(innerWidth / 2, innerHeight * 0.6, W.name + ' Empty'); }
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
/* what one bullet or pellet does where it lands */
function land(hit, sx, sy, pellet) {
  if (hit.stick) { hit.stick.alive = false; scene.remove(hit.stick.m); explode(hit.stick.m.position, false); scorePts(800, sx, sy, 'Dynamite!', 'j'); game.stats.hits++; }
  else if (hit.enemy) { if (hit.enemy.alive) hitEnemy(hit.enemy, hit.zone, hit.point, sx, sy); else juggleHit(hit.enemy, hit.zone, hit.point, sx, sy); }
  else if (hit.brk) breakIt(hit.brk, hit.point, sx, sy);
  else { impact(hit.point, hit.normal); if (!pellet) missed(); }
}
/* a thrown stick: a quick flat arc to where you aimed, then a blast that takes every man within 3 m and every bottle within 2.5 m */
const tossed = [];
function tossStick(sx, sy) {
  const r = aimRay(sx, sy), h = resolveShot(r), to = h ? h.point.clone() : r.at(14, new THREE.Vector3()), from = new THREE.Vector3(0.45, -0.62, -1.3).applyMatrix4(camera.matrixWorld);
  const src = gcache.dynamite && breakables.find(b => b.kind === 'dynamite'), m = src ? src.g.clone(true) : new THREE.Mesh(stickGeo, stickM); m.visible = true; const g = new THREE.Group(); g.add(m); m.position.set(0, -0.15, 0); scene.add(g);
  const sp = new THREE.Sprite(glowMat(0xffc060)); sp.scale.setScalar(0.22); sp.position.y = 0.2; g.add(sp); tossed.push({ g, from, to, t: 0, T: clamp(from.distanceTo(to) / 22, 0.22, 0.6), sx, sy });
}
function updateTossed(dt) {
  for (let i = tossed.length - 1; i >= 0; i--) { const s = tossed[i]; s.t += dt; const k = Math.min(1, s.t / s.T); s.g.position.lerpVectors(s.from, s.to, k); s.g.position.y += Math.sin(Math.PI * k) * 0.7; s.g.rotation.x += dt * 14; s.g.rotation.z += dt * 6;
    if (k < 1) continue; tossed.splice(i, 1); scene.remove(s.g); explode(s.to, false); let n = 0;
    for (const e of men) if (e.alive && e.hostile && e.g.visible && e.state !== 'wait') { const c = e.bones.Spine02.getWorldPosition(new THREE.Vector3()); if (c.distanceTo(s.to) < 3) { const [x, y] = toScreen(c); hitEnemy(e, 'chest', c, x, y, s.to); n++; } }
    for (const b of breakables) if (b.alive && !GUNS[b.kind] && b.kind !== 'life' && !(b.st && trainFx.dist > 1) && b.box.distanceToPoint(s.to) < 2.5) breakIt(b, null, s.sx, s.sy, true);
    if (n > 1) popup(s.sx, s.sy - 40, n + ' In One!', 'j'); if (!n) missed(); }
}
function resolveShot(r) {
  let best = null;
  const consider = (t, o) => { if (t != null && (!best || t < best.t)) best = { t, ...o }; };
  for (const s of sticks) { if (!s.alive) continue; _s.center.copy(s.m.position); _s.radius = (TOUCH ? 0.45 : 0.38) * MODES[MODE].hit; const p = r.intersectSphere(_s, new THREE.Vector3()); if (p) consider(p.distanceTo(r.origin) - 0.3, { stick: s, point: p }); }
  for (const e of men) {
    const falling = !e.alive && e.state === 'dead' && (e.t < 1.5 || (e.lift || 0) > 0.05) && (e.juggle || 0) < 8 && e.hostile;   /* arcade multi-hit: keep shooting a falling man */
    if ((!e.alive && !falling) || !e.g.visible || !e.hostile || e.w.show && game.rail) continue; e.g.updateMatrixWorld(true);   /* show: his arrival is a picture, not a target */   /* townsfolk can't be hit (Jacob): bullets pass through them */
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
  for (const b of breakables) { if (!b.alive || b.st && trainFx.dist > 1 || GUNS[b.kind] && game.weapon !== 'revolver') continue; const p = r.intersectBox(b.box, new THREE.Vector3()); if (p) consider(p.distanceTo(r.origin), { brk: b, point: p }); }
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
  flinch(e, dir, 0.6); if (e.rag) RAG.hit(e, p, dir, 0.9); impactHit(p, zone === 'head' || zone === 'hat', dir); e.ringDead = 0.3;   /* staggers in place (measured): no lift, no slide */
  blood(p, dir, 0.7); sfx('wood', 0.2, 0.9); hitStop(0.03);
  scorePts(100 * e.juggle, sx, sy, e.juggle > 1 ? `X${e.juggle}` : 'Bonus', e.juggle >= 3 ? 'j' : '');
}
/* 0.21.0 bodies: shot men fall by physics (lib/jss-ragdoll.js); null on phones and tablets, which keep the recorded falls */
let RAG = null;
function hitEnemy(e, zone, p, sx, sy, blast) {
  const dir = p.clone().sub(camera.position).normalize();
  if (e.hostile && !e.w.boss) flinch(e, dir, zone === 'head' ? 0.55 : zone === 'gun' ? 0.2 : 0.4);
  if (e.w.duel) { if (!duelHit(e, p, dir, sx, sy)) return; zone = 'head'; }
  if (e.w.boss) { flinch(e, dir, 0.12); impactHit(p, zone === 'head' || zone === 'hat', dir); if (!bossHit(e, zone, p, dir, sx, sy, blast)) return; zone = 'chest'; }
  impactHit(zone === 'gun' ? e.gun.getWorldPosition(new THREE.Vector3()) : p, zone === 'head' || zone === 'hat', dir); if (e.hostile) e.ringDead = 0.3;
  if (!e.hostile) {
    // a townsperson: never shoot townsfolk
    game.stats.civ++; game.combo = 1; game.hitsRow = 0; hud.combo(); game.score = Math.max(0, game.score - 1000); hud.score();
    e.state = 'civhit'; e.t = 0; play(e, 'R Standing React Small From Front', { fade: 0.08, once: true }); dust(p, 0.3);
    if (player.invuln <= 0) hurtPlayer("Don't Shoot Townsfolk!"); else popup(sx, sy - 20, "Don't Shoot Townsfolk!", 'bad');
    return;
  }
  game.stats.hits++; game.hitsRow++; if (game.hitsRow % 2 === 0) game.combo = Math.min(8, game.combo + 1); hud.combo(); e.mark = 0; if (game.eyeT > 0) game.eyeN++;
  if (zone === 'gun') { dealCard();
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
  if (zone === 'leg' && game.weapon === 'revolver') { e.hits++; e.state = 'react'; e.t = 0; e.ring = 0; play(e, 'R Standing React Large From Front', { fade: 0.06, once: true }); blood(p, dir, 0.6); scorePts(150, sx, sy); if (e.hits < 2) return; }
  e.alive = false; e.state = 'dead'; e.ring = 0;
  const head = zone === 'head' || zone === 'hat'; if (head) { game.stats.heads++; dealCard(); }
  const fell = playFall(e, head, blast ? p.clone().sub(blast).setY(0).normalize() : dir, !!(blast || e.horse || e.deck));
  if (e.deck) e.fall = { x: -1.4, y: 1.6, z: (e.w.deck[2] || rnd(-1, 1)) < 0 ? -2.7 : 2.7 };   /* off the side of the wagon and left behind on the road */
  e.ragIn = RAG ? { vel: e.deck ? new THREE.Vector3(e.fall.x, e.fall.y, e.fall.z) : undefined, dir: dir.clone(), point: p.clone(), force: (GUNS[game.weapon] && game.weapon === 'shotgun' ? 2.1 : game.weapon === 'rifle' ? 1.35 : 1) * (head ? 0.85 : 1), tone: head ? 0 : 1, blast, clip: fell, air: !!e.horse || !!e.deck } : null;
  if (blast && !RAG) { e.vy = 4.2; e.push = dir.clone().setY(0).normalize().multiplyScalar(3); }   /* no physics on phones: thrown up and back on his recorded fall */
  blood(p, dir, head ? 1.2 : 1); sfx('wood', 0.25, 0.7);
  scorePts(SCORE[zone], sx, sy, head ? 'Headshot' : '', head ? 'j' : '');
  hitStop(0.06); if (e.armed) dropGun(e);
  checkClear();
}
/* 0.22.0 Dead Eye (working name). Nothing to press: every head shot and every disarm deals a card, a hit on you takes one back.
   The fifth card completes the hand, and the next time two or more armed men are in view, time slows by itself: every man is marked,
   rounds are free, and a shot near a marked man finds him. It ends after EYE.time seconds, or when nobody in view is left standing. */
const EYE = { time: 3.4, slow: 0.2, near: 0.085, cards: 5 };
function dealCard() { if (game.eyeT > 0 || game.eye >= EYE.cards) return; game.eye++; hud.hand(); if (game.eye === EYE.cards) { sfx('sa_cock', 0.8, 0.8); popup(innerWidth / 2, innerHeight * 0.86, "Dead Man's Hand", 'j'); } else sfx('paper', 0.3, 1.8); }
const _ep = new THREE.Vector3();
function eyeMen() { return men.filter(e => { if (!e.alive || !e.hostile || !e.armed || !e.g.visible || e.area !== game.area || !/aim|settle|recover|react|walk|rise|throwing|ride|leap/.test(e.state)) return false; e.bones.Spine02.getWorldPosition(_ep).project(camera); return _ep.z < 1 && Math.abs(_ep.x) < 0.95 && Math.abs(_ep.y) < 0.95; }); }
/* can a bullet reach him from here? */
function exposed(e) { for (const z of ['head', 'chest']) { const [x, y] = toScreen(zonePoint(e, z)), h = resolveShot(aimRay(x, y)); if (h && h.enemy === e) return true; } return false; }
function startEye() {
  game.eyeT = EYE.time; game.eyeAge = 0; game.eyeN = 0; game.slowTarget = EYE.slow; player.rounds = T.rounds; hud.cyl(); hud.reload(false); document.body.classList.add('eye'); hud.hand();
  sfx('shot_punch1', 0.9, 0.5, true); if (!MUTE) duckF.frequency.setTargetAtTime(1100, AC.currentTime, 0.08); if (music) music.volume = 0.12;
}
function endEye(quiet) {
  if (!(game.eyeT > 0)) return; game.eyeT = 0; game.eye = 0; game.slowTarget = 1; document.body.classList.remove('eye'); hud.hand(); for (const e of men) e.mark = 0; player.rounds = T.rounds; hud.cyl();
  if (!MUTE) duckF.frequency.setTargetAtTime(20000, AC.currentTime, 0.15); if (music) music.volume = 0.32;
  if (!quiet && game.eyeN > 1) scorePts(500 * game.eyeN, innerWidth / 2, innerHeight * 0.3, game.eyeN + ' Down', 'j');
}
function updateEye(dtReal) {
  if (game.eyeT > 0) {
    game.eyeAge += dtReal; const L = eyeMen(); for (const e of L) if (!e.mark && game.eyeAge > 0.12 && exposed(e)) { e.mark = game.eyeAge + 0.09 * L.indexOf(e); }
    game.eyeT -= dtReal; if (game.eyeT <= 0 || game.cleared || game.cut || (game.eyeAge > 0.6 && !L.length)) { game.eyeT = 0.001; endEye(); }
  } else if (game.eye >= EYE.cards && !game.rail && !game.cleared && !game.cut && !(game.intro > 0) && !game.results && game.weapon !== 'dynamite' && (game.eyeLook = (game.eyeLook || 0) - dtReal) <= 0) { game.eyeLook = 0.1; const L = eyeMen(); if (L.length > 1 && L.some(e => /aim|settle/.test(e.state)) && L.filter(exposed).length > 1) startEye(); }   /* looks ten times a second: two men a bullet can reach, one of them already drawing on you */
}
/* in slow time a shot that lands near a marked man finds his head (or his chest, if his head is behind something) */
function eyeSnap(hit, sx, sy) {
  if (hit && (hit.stick || hit.enemy && hit.enemy.alive)) return hit; let best = null, bd = innerHeight * EYE.near;
  for (const e of men) { if (!e.mark || !e.alive) continue; for (const z of ['head', 'chest']) { const p = zonePoint(e, z), [x, y] = toScreen(p), d = Math.hypot(x - sx, y - sy) + (z === 'chest' ? 4 : 0); if (d >= bd) continue; const h = resolveShot(aimRay(x, y)); if (h && h.enemy === e) { best = h; bd = d; } } }
  return best || hit;
}
function hostilesLeft() { return men.some(m => m.area === game.area && m.hostile && (m.alive || m.state === 'wait')); }
function checkClear() {
  if (hostilesLeft() || game.cleared) return;
  game.cleared = true; game.clearT = 0;
  endEye();
  if (game.area === AREAS.length - 1 || AREAS[game.area].end) game.slowTarget = 0.22;   /* the stage's last man falls in slow motion; between stops the camera just moves on */
}
function hitStop(s) { game.stop = Math.max(game.stop, s); }

// ---------- effects ----------
const fx = [];
/* the studio's shared blasts, smoke, dust and flame (lib/jss-fx.js; a copy, never edited here). On for PC; phones and tablets keep the old ones until measured. ?fx=1 on, ?fx=0 off */
const FXRATE = 1.25;   /* smoke runs a quarter faster than the game, so it clears */
let FXS = null, fxGY = -1e6; const FX_ON = Q.has('fx') ? Q.get('fx') !== '0' : FILM, FXT = [1, 1, 1], _fxRay = new THREE.Raycaster(); _fxRay.layers.enable(1);
/* the floor under a point: sprites fade out just above it */
function floorAt(p) { _fxRay.set(new THREE.Vector3(p.x, p.y + 0.1, p.z), new THREE.Vector3(0, -1, 0)); _fxRay.far = 4; const h = _fxRay.intersectObjects(solids, false)[0]; return h ? h.point.y : 0; }
/* smoke takes its shade from the air it is in */
function fxTint(inside, dawn, day) { const c = inside ? [0.62, 0.5, 0.4] : day ? [1.0, 0.86, 0.7] : dawn ? [0.8, 0.64, 0.54] : [0.42, 0.34, 0.32]; for (let i = 0; i < 3; i++) FXT[i] = c[i]; }
function stepFx(dt) {
  for (const l of lampLights) { if (l.dead) { if (l.fl) { l.fl.stop(); l.fl = null; } continue; } if (!l.fl) l.fl = FXS.flame(0, 0, 0, 0.13); l.s.getWorldPosition(_lp); l.fl.move(_lp.x, _lp.y - 0.05, _lp.z); }
  weather(dt); storm(dt); drapes(dt);
  FXS.step(dt * FXRATE, camera);
}
/* 0.24.0 weather: ground mist and blown dust on the wind outdoors, a low haze of lamp and gun smoke indoors. Thin, low and mostly past the men, so nobody hides in it. */
const AIR = { area: -1, t: 0 };
function airOf(A) { if (!A) return null; if ((A.train || A.ridge) && A.moving) return null; if (A.ridge) return { n: 8, d: [9, 24], r: 14, y: [0.4, 1.4], s: [4, 7], a: 0.2, w: 1.4, life: 8, col: [1.0, 0.86, 0.66], sheet: 'cloud', gy: 0 }; if (A.inside || !A.train && (game.area < 2 || game.area > 4)) return { n: 6, d: [4, 10], r: 5, y: [2.3, 3.1], s: [3, 4.5], a: 0.075, w: 0.1, life: 14, c: 1.5, sheet: 'cloud', gy: -1e6 };
  return A.brake ? { n: 16, d: [9, 26], r: 15, y: [0.8, 2], s: [5, 9], a: 0.36, w: 1.6, life: 8, col: [0.95, 0.66, 0.44], sheet: 'cloud', gy: 0 } : { n: 11, d: [8, 22], r: 13, y: [0.4, 1.3], s: [4.5, 8], a: 0.5, w: 0.55, life: 12, col: [0.42, 0.5, 0.68], sheet: 'cloud', gy: -0.6 }; }
const _wf = new THREE.Vector3(), _wr = new THREE.Vector3();
function airPuff(K, age) { camera.getWorldDirection(_wf).setY(0).normalize(); _wr.set(-_wf.z, 0, _wf.x); const d = rnd(...K.d), r = rnd(-K.r, K.r) - (age ? 0 : K.w * 2), s = rnd(...K.s), C = K.col || FXT.map(v => v * K.c);
  const q = FXS.sheets[K.sheet].add({ x: camera.position.x + _wf.x * d + _wr.x * r, y: rnd(...K.y), z: camera.position.z + _wf.z * d + _wr.z * r, wx: _wr.x * K.w / FXRATE, wz: _wr.z * K.w / FXRATE, vr: rnd(-0.03, 0.03), life: K.life * FXRATE * rnd(0.8, 1.2), s0: s, s1: s * 1.35, c: C, a0: Math.min(1, K.a * +(Q.get('air') || 1)), a1: 0, fade: 0.35, gy: K.gy ?? 0 }); if (age && q) q.t = q.life * Math.random() * 0.8; }
/* 0.28.0 moonlight standing in the smoke below a window. The beam is a slanted box; the shader walks through it and adds up the haze, so its edges are soft and it has no faces to see. It stops at the floor, where it leaves a pale patch. */
const BEAM_FRAG = `uniform vec3 X,A;uniform vec2 K;uniform float uT,op,pool;varying vec3 vW;
float bH(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float bN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(bH(i),bH(i+vec2(1,0)),f.x),mix(bH(i+vec2(0,1)),bH(i+vec2(1,1)),f.x),f.y);}
float win(vec2 q,float s){float e=.05+.07*s;vec2 h=A.xy-abs(q);float g=smoothstep(0.,e,h.x)*smoothstep(0.,e,h.y);float br=min(smoothstep(.0,.05+.04*s,abs(q.x)),smoothstep(.0,.05+.04*s,abs(q.y)));return g*mix(1.,br,exp(-s*.5)*.8);}
vec3 slant(vec3 p){vec3 r=p-X;float s=r.x*A.z;return vec3(s,r.y+K.x*s,r.z-K.y*s);}
void main(){vec3 col=vec3(.56,.68,1.);
  if(pool>.5){vec3 q=slant(vW);gl_FragColor=vec4(col*win(q.zy,q.x)*exp(-q.x*.16)*op,1.);return;}
  vec3 ro=slant(cameraPosition),rd=slant(vW)-ro,a=(vec3(0.,-A.y,-A.x)-ro)/rd,b=(vec3(3.6,A.y,A.x)-ro)/rd,lo=min(a,b),hi=max(a,b);float t0=max(max(lo.x,lo.y),max(lo.z,0.)),t1=min(hi.x,min(hi.y,hi.z));
  vec3 wd=vW-cameraPosition;if(wd.y<0.)t1=min(t1,-cameraPosition.y/wd.y);if(t1<=t0)discard;
  float len=length(wd)*(t1-t0),d=0.,j=bH(gl_FragCoord.xy);for(int i=0;i<10;i++){float t=mix(t0,t1,(float(i)+j)/10.);vec3 q=ro+rd*t;d+=win(q.zy,q.x)*exp(-q.x*.32)*(.55+.9*bN(q.xz*1.7+vec2(uT*.05,q.y*1.3-uT*.03)));}
  gl_FragColor=vec4(col*d*.1*min(len,1.6)*op,1.);}`;
function moonBeam(x, y, z, w, h, side, ky, kz, op, floorY = 0.012) {
  const mk = (geo, pool, o) => { const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, side: pool ? THREE.DoubleSide : THREE.FrontSide, uniforms: { X: { value: new THREE.Vector3(x, y, z) }, A: { value: new THREE.Vector3(w / 2, h / 2, side) }, K: { value: new THREE.Vector2(ky, kz) }, uT: game.u, op: { value: o }, pool: { value: pool } }, vertexShader: 'varying vec3 vW;void main(){vW=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}', fragmentShader: BEAM_FRAG })); m.frustumCulled = false; m.renderOrder = pool ? 2 : 6; scene.add(m); return m; };
  const L = Math.min(3.6, (y + h / 2) / ky), g = new THREE.BoxGeometry(L, h, w), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const s = p.getX(i) + L / 2; p.setXYZ(i, x + side * s, y + p.getY(i) - ky * s, z + p.getZ(i) + kz * s); } if (side < 0) for (let i = 0, I = g.index.array; i < I.length; i += 3) { const q = I[i]; I[i] = I[i + 1]; I[i + 1] = q; }
  const s0 = Math.max(0, (y - h / 2) / ky), s1 = (y + h / 2) / ky, f = new THREE.BufferGeometry(), P = []; for (const [s, e] of [[s0, -1], [s1, -1], [s1, 1], [s0, 1]]) P.push(x + side * s, floorY, z + e * w / 2 + kz * s); f.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); f.setIndex([0, 1, 2, 0, 2, 3]);
  return [mk(g, 0, op), mk(f, 1, op * 0.42)]; }
/* red drapes on the saloon's front windows. They stir in the draught, and blow about once the glass is shot out. Each one is a share of the same model */
const DRAPES = [], BEAMS = [];
async function hangDrapes() { if (!FILM || Q.has('noair')) return;
  BEAMS.push([0, 1, moonBeam(ROOM.x0 + 0.13, 2.05, -7.0, 1.6, 1.9, 1, 0.95, -0.35, +(Q.get('beam') || 0.22))], [5, 7, [...moonBeam(BX + 5.98, 2.25, -1.9, 1.6, 2.1, -1, 0.9, -0.3, 0.3), ...moonBeam(BX + 5.98, 2.25, -5.3, 1.6, 2.1, -1, 0.9, -0.3, 0.3)]]);
  try { const src = (await loadGLB('curtains')).scene; for (const p of panes.slice(0, 2)) { const g = src.clone(true), w = { value: 0.12 }, ph = DRAPES.length * 2.1, c = p.box.getCenter(new THREE.Vector3());
    g.traverse(o => { if (!o.isMesh) return; o.castShadow = o.receiveShadow = true; o.material = o.material.clone(); if (o.material.name !== 'cloth') return; o.material.onBeforeCompile = sh => { sh.uniforms.uT = game.u; sh.uniforms.uW = w; sh.vertexShader = 'uniform float uT,uW;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      { float dn = clamp(-position.y / 2.19, 0., 1.), a = uT * (1.1 + uW * 1.6) + ${ph.toFixed(1)} + position.x * 1.7 - dn * 2.6, pull = dn * dn * uW; transformed.z += pull * (.16 + .17 * sin(a) + .06 * sin(a * 2.7 + position.x * 6.)); transformed.x += pull * .07 * sin(a * .8 + 1.3) ; transformed.y += pull * .05 * sin(a); }`); }; });
    g.position.set(c.x, 3.16, ROOM.z0 + 0.39); scene.add(g); DRAPES.push({ g, w, p, k: 0.12 }); } } catch (x) { console.info('no drapes:', x.message); } }
function drapes(dt) { for (const [a, b, L] of BEAMS) { const on = game.area >= a && game.area <= b; for (const m of L) m.visible = on; } for (const d of DRAPES) { const gust = d.p.alive ? 0.12 : 0.55 + 0.3 * Math.sin(game.t * 0.7 + d.g.position.x); d.k += (gust - d.k) * Math.min(1, dt * 1.5); d.w.value = d.k; } }
function weather(dt) {
  if (Q.has('noair')) return; const K = airOf(AREAS[game.area]); if (!K || game.cut && game.cut.phase === 'out') return;
  if (AIR.area !== game.area) { AIR.area = game.area; AIR.t = 0; for (let i = 0; i < K.n; i++) airPuff(K, true); }
  if ((AIR.t -= dt) <= 0) { AIR.t = K.life / K.n; airPuff(K, false); }
}
const _lp = new THREE.Vector3();
function addFx(o, life, up) { scene.add(o); fx.push({ o, t: 0, life, up }); }
function sprite(texName, color, blend = THREE.NormalBlending, op = 1) { return new THREE.Sprite(new THREE.SpriteMaterial({ map: fxTex(texName), color, blending: blend, depthWrite: false, transparent: true, opacity: op })); }
// flash lights are a fixed pool that stays in the scene: adding a light changes the light count and recompiles every material (a 150 ms hitch)
const flashPool = [0].map(() => { const L = new THREE.PointLight(0xffb060, 0, 7, 2); L.userData.t = 0; return L; });
let flashI = 0;
function muzzleFlash(p, s, d) {
  if (FXS) {   /* 0.22.0: the shared flash won side by side: a hot burst toward you, where ours was a flat pale tongue */
    const L = flashPool[flashI++ % flashPool.length]; L.position.copy(p); if (d) L.position.addScaledVector(d, 0.5); L.position.y += 0.1; L.userData.t = 0.07; L.userData.k = 0.17; L.decay = 1; /* ahead of the gun, weaker but falling off slowly: at the muzzle it burned the shooter's sleeves white */ FXS.muzzle(p.x, p.y, p.z, d || { x: 0, y: 0, z: 1 }, s * 0.8); return; }
  const sp = sprite('muzzle_04', 0xffd29a, THREE.AdditiveBlending); sp.position.copy(p); sp.scale.setScalar(s); sp.material.rotation = Math.random() * 6;
  addFx(sp, 0.07, (f, k) => { sp.material.opacity = 1 - k; });
  const L = flashPool[flashI++ % flashPool.length]; L.position.copy(p); L.userData.t = 0.07; L.userData.k = 1;
}
function smokePuff(p, s, ours = false) {
  if (FXS) { for (let i = 0; i < 2; i++) FXS.sheets.smoke.add({ x: p.x, y: p.y, z: p.z, vx: rnd(-0.2, 0.2), vy: rnd(0.2, 0.45), vz: rnd(-0.15, 0.15), drag: 0.5, vr: rnd(-0.3, 0.3), life: rnd(1.8, 2.8), s0: s * 0.7, s1: s * 2.6, c: [1.5 * FXT[0], 1.5 * FXT[1], 1.5 * FXT[2]], a0: ours ? 0.22 : 0.4, a1: 0, fade: 0.08, gy: -1e6 }); return; }
  for (let i = 0; i < (ours ? 3 : 4); i++) {
    const sp = sprite('smoke_04', 0xcfc3b4, THREE.NormalBlending, 0); sp.position.copy(p); sp.material.rotation = Math.random() * 6;
    const v = new THREE.Vector3(rnd(-0.15, 0.15), rnd(0.12, 0.3), rnd(-0.1, 0.1)); const s0 = s * rnd(0.6, 1), life = rnd(2.2, 3.6);
    addFx(sp, life, (f, k, dt) => { sp.position.addScaledVector(v, dt); v.multiplyScalar(1 - dt * 0.4); sp.scale.setScalar(s0 * (1 + k * 2.5)); sp.material.opacity = (ours ? 0.18 : 0.3) * Math.min(1, k * 8) * (1 - k); sp.material.rotation += dt * 0.2; });
  }
}
function dust(p, s) {
  if (FXS) { FXS.puff(p.x, p.y, p.z, s * 0.9, { c: [1.25, 1.02, 0.78], a: 0.6, life: 1.0 }); if (s > 0.5) FXS.burst(p.x, p.y, p.z, s * 0.5, { c: [1.3, 1.05, 0.8], count: 2 }); return; }
  for (let i = 0; i < 3; i++) {
    const sp = sprite('smoke_04', 0xa58a6c, THREE.NormalBlending, 0); sp.position.copy(p); const v = new THREE.Vector3(rnd(-0.4, 0.4), rnd(0.2, 0.7), rnd(-0.3, 0.3)); const life = rnd(0.8, 1.4);
    addFx(sp, life, (f, k, dt) => { sp.position.addScaledVector(v, dt); sp.scale.setScalar(s * (0.4 + k)); sp.material.opacity = 0.5 * (1 - k); });
  }
}
/* 0.24.0 splinters: long, pointed at both ends, in real timber (they were plain boxes) */
/* a torn strip of board: slanted, uneven ends (it was a cone, and read as orange spikes) */
const chipGeo = (() => { const g = new THREE.BoxGeometry(0.8, 0.8, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); p.setXYZ(i, x * (z > 0 ? 0.55 : 0.9) + (z > 0 ? 0.12 : 0), y * (z > 0 ? 0.5 : 1), z + (z > 0 ? (x > 0 ? 0.18 : -0.22) : (x > 0 ? 0.2 : -0.06))); } g.computeVertexNormals(); return g; })(), chipM = new THREE.MeshStandardMaterial({ color: 0xb08a66, roughness: 0.85, map: (() => { const t = texL.load(`${A}tex/planks_col.webp`); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(0.25, 0.5); return t; })() });
/* thin three-cornered flakes for glass and clay (the wood chips are splinter-shaped boxes) */
const flakeGeo = (() => { const g = new THREE.CylinderGeometry(0.5, 0.5, 0.12, 3, 1); g.rotateX(Math.PI / 2); return g; })();
function splinters(p, n, count, mat = chipM, size = 0.03) {
  const flake = mat.userData.flake;
  for (let i = 0; i < count; i++) {
    const m = new THREE.Mesh(flake ? flakeGeo : chipGeo, mat); if (flake) m.scale.set(size * rnd(0.5, 1.3), size * rnd(0.6, 1.9), size); else m.scale.set(size * rnd(0.4, 1.2), size * rnd(0.3, 0.6), size * rnd(1.5, 4)); m.position.copy(p); m.castShadow = false;
    const v = n.clone().multiplyScalar(rnd(1.5, 4)).add(new THREE.Vector3(rnd(-1.6, 1.6), rnd(0.5, 2.6), rnd(-1.4, 1.4))); const w = new THREE.Vector3(rnd(-20, 20), rnd(-20, 20), rnd(-20, 20));
    addFx(m, rnd(0.9, 1.6), (f, k, dt) => { v.y -= 9.8 * dt; m.position.addScaledVector(v, dt); m.visible = m.position.distanceToSquared(camera.position) > 4;   /* never a slab across the lens */ if (m.position.y < 0.01) { m.position.y = 0.01; v.set(v.x * 0.3, -v.y * 0.2, v.z * 0.3); w.multiplyScalar(0.5); } m.rotation.x += w.x * dt; m.rotation.y += w.y * dt; m.rotation.z += w.z * dt; });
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
  if (p.y < (ORG.ridge ? 99 : 0.6) && p.x > TX - 60 && trainFx.v > 0) return;   /* the desert is sliding past: no bullet hole can stay on it */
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
const glassM = new THREE.MeshStandardMaterial({ userData: { flake: true }, color: 0x9bb38a, roughness: 0.1, metalness: 0, transparent: true, opacity: 0.7 });
const paneShardM = new THREE.MeshStandardMaterial({ userData: { flake: true }, color: 0xb8c8d8, roughness: 0.1, metalness: 0, transparent: true, opacity: 0.55 });
function breakIt(b, p, sx, sy, silent) {
  b.alive = false; b.g.visible = false; if (b.extra) b.extra.visible = false; if (b.spark) b.spark.visible = false;
  const c = b.box.getCenter(new THREE.Vector3());
  if (b.kind === 'pane') { splinters(c, new THREE.Vector3(0, 0.3, 1), 30, paneShardM, 0.06); sfx('glass1', 1, rnd(0.85, 0.95)); if (!silent) scorePts(100, sx, sy); return; }
  if (GUNS[b.kind]) { const G = GUNS[b.kind]; takePickup(b); game.weapon = b.kind; game.rifle = G.n; game.fireCool = 0.25; sfx(b.kind === 'dynamite' ? 'paper' : 'lever1', 1); setTimeout(() => sfx(b.kind === 'shotgun' ? 'shells1' : 'lever_cyc', 0.8), 200); hud.cyl(); hud.reload(false); popup(sx, sy - 30, G.name + '!', 'j'); return; }
  if (b.kind === 'charge') return blowCharge(b, sx, sy);
  if (b.kind === 'life') { takePickup(b); player.lives = Math.min(T.lives, player.lives + 1); hud.lives(); sfx('glass1', 0.6, 1.3); sparks(c, 12); popup(sx, sy - 30, 'Extra Life!', 'j'); return; }
  if (b.item) { smash(b, c, p); if (!silent) { game.smash = game.t - (game.smashT || -9) < 1.6 ? (game.smash || 1) + 1 : 1; game.smashT = game.t; scorePts(100 * game.smash, sx, sy, game.smash > 2 ? game.smash + ' In A Row' : ''); } return; }
  splinters(c, new THREE.Vector3(0, 0.6, 0.5), 22, glassM, 0.035); sfx('glass1', 0.9, rnd(0.92, 1.08));
  if (b.kind === 'lamp') { const l = lampLights.find(x => x.p === b.g); if (l) { l.dead = true; l.L.intensity = 0; l.s.visible = false; for (const q of l.pools) q.visible = false; } sparks(c, 16); }
  else for (let i = 0; i < 5; i++) { const sp = sprite('smoke_04', 0xc8a050, THREE.NormalBlending, 0); sp.position.copy(c); const v = new THREE.Vector3(rnd(-1, 1), rnd(0.5, 2), rnd(-0.5, 1)); addFx(sp, 0.6, (f, k, dt) => { v.y -= 6 * dt; sp.position.addScaledVector(v, dt); sp.scale.setScalar(0.12 + k * 0.2); sp.material.opacity = 0.6 * (1 - k); }); }
  scorePts(100, sx, sy);
}
/* 0.20.0 how each item goes: glass bursts in its own colour and throws its drink, clay breaks into thick pieces, tin and brass get knocked spinning */
const feltM = new THREE.MeshStandardMaterial({ userData: { flake: true }, color: 0x3b2a1c }); const shardM = {}; const shard = (c, clear) => shardM[c] ||= new THREE.MeshStandardMaterial({ userData: { flake: true }, side: THREE.DoubleSide, color: c, roughness: clear ? 0.08 : 0.8, metalness: 0, transparent: !!clear, opacity: clear ? 0.72 : 1 });
const DRINK = { wine0: [0x7a5522, 0x6a2418], wine1: [0x3a5f40, 0x7a1420], wine2: [0x7a5522, 0xa8702a], wine3: [0x3a5f40, 0x5a1018], whiskey: [0x8a5f24, 0xb8691e], flask: [0x8a5f24, 0xb8691e], tonic: [0x3a5f40, 0x9a8a5a], demijohn: [0x7a5522, 0x8a3a20] };
function smash(b, c, p) {
  const n = new THREE.Vector3(0, 0.5, 0).add(camera.position.clone().sub(c).setY(0).normalize().multiplyScalar(-0.5)), D = DRINK[b.item];
  if (D) { splinters(c, n, 22, shard(D[0], true), 0.022); splinters(c.clone().setY(b.box.min.y + 0.04), n, 5, shard(D[0], true), 0.04); sfx('glass1', 0.75, rnd(0.95, 1.3));
    for (let i = 0; i < 7; i++) { const sp = sprite('smoke_04', D[1], THREE.NormalBlending, 0); sp.position.copy(c); const v = new THREE.Vector3(rnd(-1.1, 1.1), rnd(0.6, 2.4), rnd(-0.8, 0.8)); addFx(sp, rnd(0.35, 0.6), (f, k, dt) => { v.y -= 9 * dt; sp.position.addScaledVector(v, dt); sp.scale.setScalar(0.07 + k * 0.12); sp.material.opacity = 0.75 * (1 - k); }); } return; }
  if (b.kind === 'clay') { splinters(c, n, 14, shard(b.item === 'flowerpot' ? 0xa65a34 : 0xcfc4b0), 0.045); dust(c, 0.35); if (b.item === 'flowerpot') splinters(c, n, 8, shard(0x2e2118), 0.03); sfx('glass1', 0.7, rnd(0.62, 0.75)); return; }
  /* a picture jumps off its nail, turns over once and lands on its back */
  if (b.kind === 'pic') { const g = b.g.clone(true); g.visible = true; const h = b.box.max.y - b.box.min.y, out = new THREE.Vector3(0, 0, 1).applyQuaternion(b.g.quaternion), v = out.clone().multiplyScalar(0.7).setY(0.9), flat = b.g.quaternion.clone().multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2)), from = b.g.quaternion.clone(); let hit = false; const T = 0.55;
    addFx(g, 4, (f, k, dt) => { const t = Math.min(1, f.t / T); g.quaternion.slerpQuaternions(from, flat, t * t); if (g.position.y > 0.03) { v.y -= 9.8 * dt; g.position.addScaledVector(v, dt); } else { g.position.y = 0.03; g.quaternion.copy(flat); if (!hit) { hit = true; sfx('wood', 0.6, 0.8); dust(g.position, 0.4); } } if (k > 0.85) g.scale.setScalar(Math.max(0.01, (1 - k) / 0.15)); });
    splinters(p || c, out, 10, chipM, 0.03); sfx('glass1', 0.5, 1.1); sfx('wood', 0.6, 1.1); return; }
  /* knocked flying: the item itself goes, spinning, bounces once and stays where it falls until the stage starts over */
  const g = b.g.clone(true); g.visible = true; const v = n.clone().multiplyScalar(5).add(new THREE.Vector3(rnd(-1, 1), rnd(2.2, 3.4), rnd(-0.6, 0.6))), w = new THREE.Vector3(rnd(-14, 14), rnd(-6, 6), rnd(-14, 14)), base = b.box.min.y > 2.9 ? 3.02 : b.g.position.x > TX - 40 && b.g.position.z > 40 ? 0 : 0.02; let hits = 0;
  addFx(g, 2.6, (f, k, dt) => { v.y -= 9.8 * dt; g.position.addScaledVector(v, dt); g.rotation.x += w.x * dt; g.rotation.y += w.y * dt; g.rotation.z += w.z * dt; if (g.position.y < base + 0.05 && v.y < 0) { g.position.y = base + 0.05; v.set(v.x * 0.45, -v.y * 0.38, v.z * 0.45); w.multiplyScalar(0.5); if (hits++ < 2) sfx('metal1', 0.35, rnd(1.1, 1.4)); } if (k > 0.8) g.scale.setScalar(Math.max(0.01, (1 - k) / 0.2)); });
  sparks(c, 5); sfx(pick(['ricochet1', 'ricochet2']), 0.4, 1.2); sfx('metal2', 0.7, rnd(1, 1.3));
}
function flyGun(e, dir) {
  const g = e.gun; scene.attach(g); const v = dir.clone().multiplyScalar(-1.2).add(new THREE.Vector3(rnd(-1.5, 1.5), 3.2, 0)); const w = new THREE.Vector3(rnd(-6, 6), rnd(-14, 14), rnd(-20, 20)); const run = ORG.ridge && (e.horse || e.deck), floorY = run ? 0.04 : (e.gy || 0) + 0.04;
  addFx(g, 3, (f, k, dt) => { if (g.position.y > floorY) { v.y -= 9.8 * dt; g.position.addScaledVector(v, dt); g.rotation.x += w.x * dt; g.rotation.y += w.y * dt; g.rotation.z += w.z * dt; } else { g.position.y = floorY; if (!f.landed) { f.landed = 1; sfx('metal1', 0.5, 1.2); } if (run) g.position.x -= groundV() * dt; } });
  fx[fx.length - 1].keep = true;
}
function dropGun(e) {
  const g = e.gun, base = e.w && (e.w.enter === 'ride' || e.w.enter === 'deck') ? 0 : e.gy || 0, floorY = base + 0.04, onDirt = base < 0.3; let lay = null; setTimeout(() => { if (g.parent === scene || e.alive || !e.g.visible) return; scene.attach(g); const v = new THREE.Vector3(rnd(-0.5, 0.5), 0.5, rnd(-0.3, 0.3)); addFx(g, 3, (f, k, dt) => { if (g.position.y > floorY) { v.y -= 9.8 * dt; g.position.addScaledVector(v, dt); g.rotation.z += 6 * dt; } else { g.position.y = floorY; if (!lay) lay = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rnd(0, 6.28)).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2)); g.quaternion.slerp(lay, Math.min(1, dt * 14)); }
    if (onDirt) g.position.x -= groundV() * dt; }); fx[fx.length - 1].keep = true;   /* 0.25.1: it lies on its side, and beside a moving train it stays with the ground instead of keeping up with us */ }, 350);
}
function flyHat(e, dir) {
  // the hats are part of the character mesh, so a hat comes off as a puff of felt and dust; a real hat prop comes with the art pass
  const p = e.bones.Head.getWorldPosition(new THREE.Vector3()); p.y += 0.25; dust(p, 0.3); splinters(p, dir, 8, feltM, 0.03);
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
    if (GUNS[game.weapon]) { el.style.transform = 'none'; el.innerHTML = `<circle r="46" fill="#2a1d14" stroke="#D4A940" stroke-width="3"/><text y="-8" text-anchor="middle" font-family="Sancreek" font-size="15" fill="#D4A940">${GUNS[game.weapon].tag}</text><text y="26" text-anchor="middle" font-family="Sancreek" font-size="34" fill="#EDE3CF">${game.rifle}</text>`; return; }
    let s = '<circle r="46" fill="#2a1d14" stroke="#D4A940" stroke-width="3"/><circle r="9" fill="#120d09"/>';
    for (let i = 0; i < T.rounds; i++) { const a = i / T.rounds * Math.PI * 2 - Math.PI / 2, x = Math.cos(a) * 28, y = Math.sin(a) * 28; s += i < player.rounds ? `<circle cx="${x}" cy="${y}" r="11" fill="#c9a24a" stroke="#6b4d18" stroke-width="3"/><circle cx="${x}" cy="${y}" r="4" fill="#8a6a2a"/>` : `<circle cx="${x}" cy="${y}" r="11" fill="#0b0806" stroke="#5a4a38" stroke-width="2"/>`; }
    el.innerHTML = s; el.style.transform = `rotate(${(T.rounds - player.rounds) * 60}deg)`;
  },
  /* the hand being dealt: aces and eights, and the fifth card nobody knows */
  boss(e) { const b = $('boss'); b.classList.toggle('on', !!e); if (e) { b.firstElementChild.textContent = nameOf(e); b.lastElementChild.firstElementChild.style.width = Math.max(0, e.hp / e.hpMax * 100) + '%'; } },
  hand() { const n = game.eyeT > 0 ? 5 : game.eye || 0; $('hand').classList.toggle('full', n === 5); [...$('hand').children].forEach((c, i) => c.classList.toggle('up', i < n)); },
  reload(on) { const auto = MODES[MODE].autoReload; if (on) { $('reload').firstElementChild.textContent = auto ? 'Reloading' : 'Reload'; $('reload').classList.toggle('auto', !!auto); } $('reload').classList.toggle('on', on); },
  stamp(on, text) { if (text) $('stamp').textContent = text; $('stamp').classList.toggle('on', on); $('stamp').classList.toggle('hi', !!(AREAS[game.area] || {}).duel); },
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
  /* Dead Eye: a red cross drops onto each man's head, one after another */
  if (game.eyeT > 0) for (const e of men) { if (!e.mark || !e.alive || game.eyeAge < e.mark) continue; const c = zonePoint(e, 'head').project(camera); if (c.z > 1) continue; const x = (c.x * 0.5 + 0.5) * w, y = (-c.y * 0.5 + 0.5) * h, q = 1 - Math.min(1, (game.eyeAge - e.mark) / 0.12), s = h * (0.017 + 0.03 * q);
    rx.lineCap = 'round'; for (const [col, lw] of [['#1a0503', 7], ['#c8261a', 3.6]]) { rx.strokeStyle = col; rx.lineWidth = lw * k; rx.beginPath(); rx.moveTo(x - s, y - s * 0.9); rx.lineTo(x + s, y + s); rx.moveTo(x + s * 0.92, y - s); rx.lineTo(x - s * 0.95, y + s * 0.94); rx.stroke(); } }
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
/* 0.28.0 controller. Menus belong to lib/jss-pad.js; in play either stick moves the crosshair, the right trigger (or RB or A) fires and X or LB reloads. Nothing else to press.
   The crosshair slows down over a man, a stick in the air or a pickup, so small moves are easy near a target. window.__padHold keeps the menus and the game from both answering one press. */
const padS = { on: false, fire: false, rel: false, start: false, vx: 0, vy: 0, wait: true }, padHold = () => { window.__padHold = performance.now() + 300; };
window.JSS_PAD = { playing: () => !document.querySelector('.scr.on') || performance.now() < (window.__padHold || 0), back: () => sheet() };
function padOn(on) { if (padS.on === on) return; padS.on = on; document.body.classList.toggle('pad', on); $('rlH').textContent = on ? `Press ${window.JSSPAD && JSSPAD.ps ? 'Square' : 'X'}` : TOUCH ? 'Tap The Edge Of The Screen' : 'Shoot Off The Screen'; }
addEventListener('pointermove', e => { if (padS.on && e.isTrusted && Math.abs(e.movementX) + Math.abs(e.movementY) > 3) padOn(false); });
addEventListener('pointerdown', e => { if (e.isTrusted) padOn(false); });
const _pv = new THREE.Vector3();
function padSlow() { const R = innerHeight * 0.075; let k = 1; const near = p => { const c = _pv.copy(p).project(camera); if (c.z > 1) return; const d = Math.hypot((c.x * 0.5 + 0.5) * innerWidth - aim.x, (-c.y * 0.5 + 0.5) * innerHeight - aim.y); if (d < R) k = Math.min(k, 0.42 + 0.58 * d / R); };
  for (const e of men) if (e.alive && e.hostile && e.g.visible && e.state !== 'wait') { near(zonePoint(e, 'head')); near(zonePoint(e, 'chest')); if (e.armed) near(zonePoint(e, 'gun')); }
  for (const s of sticks) if (s.alive) near(s.m.position); return k; }
function buzz(p, ms, a) { try { const v = p.vibrationActuator; if (v && v.playEffect) v.playEffect('dual-rumble', { duration: ms, strongMagnitude: a, weakMagnitude: a * 0.7 }).catch(() => {}); } catch (x) {} }
function padTick(dt) {
  const p = !DEMO && window.JSSPAD && JSSPAD.pad(); if (!p) { if (padS.on) { padOn(false); aim.held = false; } return; }
  const b = i => !!(p.buttons[i] && (p.buttons[i].pressed || p.buttons[i].value > 0.35)), fire = b(7) || b(5) || b(0), rel = b(2) || b(4), start = b(9);
  const dead = (x, y) => { const m = Math.hypot(x, y); if (m < 0.16) return [0, 0]; const q = Math.min(1, (m - 0.16) / 0.8); return [x / m * q, y / m * q]; }, [lx, ly] = dead(p.axes[0] || 0, p.axes[1] || 0), [rx2, ry2] = dead(p.axes[2] || 0, p.axes[3] || 0);
  const left = Math.abs(lx) + Math.abs(ly) > Math.abs(rx2) + Math.abs(ry2); let x = left ? lx : rx2, y = left ? ly : ry2; if (b(14)) x = -0.6; if (b(15)) x = 0.6; if (b(12)) y = -0.6; if (b(13)) y = 0.6;
  if (inMenu()) { padS.wait = true; padS.start = start; aim.held = false; return; }
  if (padS.wait) { if (!fire && !rel) padS.wait = false; padS.fire = fire; padS.rel = rel; }   /* the press that chose a menu button is not a shot */
  if (x || y || fire && !padS.fire || rel && !padS.rel) { padOn(true); aim.out = false; aim.down = false; }
  if (padS.on) {
    const m = Math.min(1, Math.hypot(x, y)), sp = innerHeight * (0.25 + 1.45 * m * m) * m * (m ? padSlow() : 1), a = Math.min(1, dt * 22); padS.vx += ((m ? x / m * sp : 0) - padS.vx) * a; padS.vy += ((m ? y / m * sp : 0) - padS.vy) * a;
    if (Math.abs(padS.vx) + Math.abs(padS.vy) > 1) setAim(clamp(aim.x + padS.vx * dt, 6, innerWidth - 6), clamp(aim.y + padS.vy * dt, 6, innerHeight - 6));
    if (fire && !padS.fire) { if (game.results) { if (game.resultsT > 1.5) { padHold(); padS.wait = true; goAttract(); } } else { const n = game.stats.shots; aim.held = true; if (game.weapon === 'revolver' && player.rounds <= 0) reload(); else shoot(aim.x, aim.y); if (game.stats.shots > n) buzz(p, game.weapon === 'revolver' ? 70 : 130, game.weapon === 'revolver' ? 0.35 : 0.8); } }
    if (!fire && padS.fire) aim.held = false; if (rel && !padS.rel) reload();
  }
  if (start && !padS.start && !game.results) { padHold(); pause(); } padS.fire = fire; padS.rel = rel; padS.start = start;
}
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
  { const d = men.find(e => e.alive && e.w && e.w.duel); if (d && d.state !== 'aim') { [bot.tx, bot.ty] = toScreen(zonePoint(d, 'chest')); setAim(bot.tx, bot.ty + 60, !ATTRACT || DEMO); bot.cool = 0.3; return; } }
  if (game.weapon === 'revolver' && player.rounds <= 0) { bot.reloadT += dt; if (bot.reloadT > 0.25) { reload(); bot.reloadT = 0; } return; }
  let target = null;
  const stick = sticks.find(s => s.alive && s.t > 0.35);
  if (stick) target = stick.m.position.clone();
  else {
    const live = men.filter(e => e.alive && e.hostile && e.g.visible && e.armed && e.gun.visible && (e.mark || ['aim', 'settle', 'recover', 'react'].includes(e.state)) && onScreen(e.g.position.clone().setY((e.gy || 0) + 1.2)));
    if (live.length) {
      live.sort((a, b) => b.ring - a.ring); const e = live[0];
      if (!bot.plan.has(e)) bot.plan.set(e, bot.justice++ % 3 === 0 ? 'gun' : e.w.enter === 'rise' || e.w.enter === 'throw' || e.w.enter === 'window' ? 'head' : pick(['head', 'chest', 'chest']));
      bot.cur = e; const zone = bot.plan.get(e); target = zonePoint(e, game.weapon !== 'revolver' && zone === 'gun' ? 'chest' : zone);
    } else if ((bot.body = men.find(e => !e.alive && e.hostile && e.state === 'dead' && e.g.visible && e.t > 0.1 && e.t < 0.9 && (e.juggle || 0) < 2))) {
      bot.cur = null; target = bot.body.bones.Spine02.getWorldPosition(new THREE.Vector3());   /* the demo shows off the multi-hit */
    } else { bot.cur = null; if (!game.rail && game.areaT > 0.3 && !game.cleared) {
      const b = breakables.find(b => b.alive && (GUNS[b.kind] || b.kind === 'life' || (b.kind === 'glass' && game.area === 0)) && onScreen(b.box.getCenter(new THREE.Vector3())) && b.box.distanceToPoint(camera.position) < 16 && !(b.st && trainFx.dist > 1));
      if (b) target = b.box.getCenter(new THREE.Vector3());
    } }
  }
  if (target) [bot.tx, bot.ty] = toScreen(target);
  const k = stick ? 1 : 1 - Math.exp(-dt * 7.5); const vis = !ATTRACT || DEMO; setAim(aim.x + (bot.tx - aim.x) * k, aim.y + (bot.ty - aim.y) * k, vis); if (Math.hypot(aim.x - bot.tx, aim.y - bot.ty) < 1.5) setAim(bot.tx, bot.ty, vis);
  if (!target || Math.hypot(aim.x - bot.tx, aim.y - bot.ty) > 6 || bot.cool > 0) return;
  const r = resolveShot(aimRay(aim.x, aim.y)); if (r && r.enemy && !r.enemy.hostile) return;   // never shoot townsfolk
  /* the zone it wanted is blocked by the room: try the next one instead of wasting rounds */
  if (bot.cur && !(r && (r.enemy || r.stick || r.brk && r.brk.kind !== 'pane'))) { const z = bot.plan.get(bot.cur); bot.plan.set(bot.cur, z === 'chest' ? 'head' : 'chest'); return; }
  shoot(aim.x, aim.y); bot.cool = GUNS[game.weapon] ? Math.max(0.14, GUNS[game.weapon].rate + 0.02) : game.eyeT > 0 ? 0.24 : 0.36;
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
  hud.boss(null); if (AREAS[i].duel) { game.weapon = 'revolver'; game.rifle = 0; player.rounds = T.rounds; hud.cyl(); }
  game.area = i; game.areaT = 0; game.cleared = false; game.stamped = false; game.outro = false; hud.stamp(false); game.slowTarget = 1; bot.plan.clear();
  const A0 = AREAS[i];
  /* rails start from wherever the camera really is now (tracking stops and reframing move it), so a move never jumps */
  const rp = A0.rail && A0.rail.map(V), rl = A0.lookRail && A0.lookRail.map(V); if (rp && i > 0) { rp[0].copy(view.pos); rl[0].copy(view.look); }
  game.rail = A0.rail ? { pos: new THREE.CatmullRomCurve3(rp), look: new THREE.CatmullRomCurve3(rl), t: 0, T: A0.railTime } : null; game.stopT = 0; if (i === 0) cam.frame.set(0, 0, 0);
  if (A0.cut) { game.cut = { t: 0, phase: 'out', A: A0 }; game.rail = { pos: new THREE.CatmullRomCurve3([view.pos.clone(), V(A0.cut.door)]), look: new THREE.CatmullRomCurve3([view.look.clone(), V(A0.cut.doorLook)]), t: 0, T: 1.5 }; }
  else { if (A0.key) setLights(A0, false); placeMoon(i); if (A0.ridge) ridgeArrive(A0, false); }
  if (A0.cut && A0.inside && A0.train) { trainFx.want = TRAIN_V; sfx('train_couple', 0.8); sfx('train_go', 0.9); }   /* she pulls out as you climb aboard */
  game.blowAt = A0.blow ? 1.7 : null;   /* the door goes once the camera has settled on it */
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
function pause() { if (ATTRACT || DEMO || MANUAL || game.paused || game.results) return; game.paused = true; padS.wait = true; aim.held = aim.down = false; player.coverWant = false; $('pause').classList.add('on'); document.body.classList.add('menu'); AC.suspend(); if (music) music.pause(); }
function resume() { if (!game.paused) return; game.paused = false; $('pause').classList.remove('on'); document.body.classList.remove('menu'); AC.resume(); if (music && SET.music) music.play().catch(() => {}); last = performance.now(); }
/* sheets open over the title or the pause screen; Back or Esc closes the one on top */
let sheetFrom = null;   /* the button that opened the sheet gets the focus back, so arrow keys carry on from there */
function sheet() { const s = document.querySelector('.sheet.on'); if (!s) return false; s.classList.remove('on'); if (sheetFrom && sheetFrom.isConnected) sheetFrom.focus({ preventScroll: true }); sheetFrom = null; return true; }
window.__sheet = sheet;
function applySet() { document.body.classList.toggle('sinden', SET.border); document.body.classList.toggle('noxh', !SET.cross); master.gain.value = MUTE || !SET.sound ? 0 : 0.9; if (music && !SET.music) music.pause(); else if (music && !game.paused) music.play().catch(() => {}); for (const b of document.querySelectorAll('[data-set]')) b.textContent = SET[b.dataset.set] ? 'On' : 'Off'; }
applySet();
document.addEventListener('click', e => { const q = s => e.target.closest && e.target.closest(s); let b;
  if ((b = q('.wp'))) { setMode(b.dataset.m); b.blur(); startGame(); setAim(e.clientX || innerWidth / 2, e.clientY || innerHeight / 2); }
  else if ((b = q('[data-open]'))) { sheet(); const s = $(b.dataset.open); s.classList.add('on'); if (!e.detail) { sheetFrom = b; const f = s.querySelector('[data-first]'); if (f) f.focus({ preventScroll: true }); } s.querySelector('.scroll').scrollTop = 0; }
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
  endEye(true); game.eye = 0; game.slowTarget = 1; for (const m of men) m.mark = 0; hud.hand();
  player.lives = T.lives; player.rounds = T.rounds; game.score = 0; game.combo = 1; game.hitsRow = 0; game.weapon = 'revolver'; game.rifle = 0;
  game.results = false; hud.results(false); game.stats = newStats(); game.log = [];
  for (const b of breakables) { b.alive = true; b.g.visible = true; if (b.extra) b.extra.visible = true; if (b.spark) b.spark.visible = true; }
  for (const l of lampLights) { l.dead = false; l.s.visible = true; for (const q of l.pools) q.visible = true; }
  for (const h of holes) scene.remove(h); holes.length = 0;
  for (const f of fx) scene.remove(f.o); fx.length = 0;
  for (const s of sticks) scene.remove(s.m); sticks.length = 0; for (const s of tossed) scene.remove(s.g); tossed.length = 0;
  for (const m of men) { m.state = 'off'; m.alive = false; m.g.visible = false; m.area = -1; m.horse = null; }
  game.cut = null; game.outro = false; game.rail = null; fadeEl.style.opacity = 0; game.cardT = 0; vault.open = vault.want = 0; resetTrain(); if (vault.piv) vault.piv.rotation.y = 0; homeLights();
  $('stagecard').innerHTML = '<small>Stage 1</small><b>The Gilded Spur</b>';
  /* ?from=N starts at stop N (for testing a later stop): the camera waits at the stop before it */
  const F = clamp(+(Q.get('from') || 0), 0, AREAS.length - 1), P0 = AREAS[Math.max(0, F - 1)];
  if (music) { game.area = F; startMusic(); }
  view.pos.copy(V(P0.pos)); view.look.copy(V(P0.look)); if (F > 0) { if (P0.key) setLights(P0, true); placeMoon(F - 1); }
  hud.lives(); hud.score(); hud.combo(); hud.cyl(); hud.reload(false);
  startArea(F);
}

// ---------- main loop ----------
let last = performance.now();
function tick(dtReal) {
  dtReal = Math.min(dtReal, 0.05); padTick(dtReal);
  for (let i = pops.length - 1; i >= 0; i--) if ((pops[i].t -= dtReal) <= 0) { pops[i].d.remove(); pops.splice(i, 1); }
  if (game.stop > 0) { game.stop -= dtReal; return; }
  game.slow = lerp(game.slow, game.slowTarget, 1 - Math.exp(-dtReal * 6));
  const dt = dtReal * game.slow;
  game.t += dtReal; game.areaT += dt; game.u.value = game.t;
  if (DEMO || ATTRACT) botThink(dtReal);
  if (HELD) HELD.step(dtReal, { x: aim.x, y: aim.y, kind: game.weapon, on: !ATTRACT && !SET.border && !game.results && !game.outro && !game.cut && !(game.intro > 0.9), down: player.cover, move: game.rail ? 1 : 0 });   /* the light gun's own barrel is the gun: with its border on, none is drawn */
  if (game.intro > 0) {   /* stage card, then Action!: nobody moves until it's over */
    game.intro -= dtReal; game.areaT = 0;
    if (game.intro < 0.9 && !game.actioned) { game.actioned = true; $('stagecard').classList.remove('on'); hud.stamp(true, 'Action!'); sfx('sa_cock', 0.9); }
    if (game.intro <= 0) hud.stamp(false);
  }
  updateCut(dtReal); updateEye(dtReal); if (game.drawT > 0 && (game.drawT -= dtReal) <= 0 && !game.cleared) hud.stamp(false);
  // the Winchester fires while the trigger is held
  game.fireCool -= dtReal;
  if (!DEMO && aim.held && GUNS[game.weapon]?.auto && !aim.out && game.fireCool <= 0) shoot(aim.x, aim.y);
  if (COVER) {
    if (aim.down && aim.out) { aim.outT += dtReal; if (aim.outT > 0.3) player.coverWant = true; } else if (aim.outT > 0.3 && !aim.down) { aim.outT = 0; player.coverWant = false; }
    const was = player.cover; player.cover = clamp(player.cover + (player.coverWant ? 1 : -1) * dtReal / T.coverTime, 0, 1);
    if (was < 0.5 && player.cover >= 0.5) { reload(); duckF.frequency.setTargetAtTime(900, AC.currentTime, 0.05); }
    if (was >= 0.5 && player.cover < 0.5) duckF.frequency.setTargetAtTime(20000, AC.currentTime, 0.05);
  }
  player.invuln = Math.max(0, player.invuln - dt);
  if (RAG) RAG.step(dt, groundV());
  for (const e of men) { if (e.state === 'dead' && e.slot.scale.z !== 1) { const p = e.g.position; p.z = e.slot.position.z + e.slot.scale.z * p.z + 0.4; doorDepth(e); }   /* shot in a doorway: he falls out of it, not into the panel */ updateEnemy(e, dt); doorDepth(e); holdLit(e); }
  updateSticks(dt); updateTossed(dt); updateBank(dt, dtReal); updateTrain(dt);
  for (const d of streetDoors) { let want = 0; for (const e of men) { const w = e.w; if (!w || w.enter !== 'doors' || e.area !== game.area || Math.abs(w.from[0] - d.cx) > 0.8 || Math.abs(w.from[1] - d.z) > 0.8 || Math.abs((w.y || 0) - d.y) > 1.2) continue;
      if ((e.state === 'wait' && game.areaT > w.at - 0.35) || (e.state === 'walk' && e.t < 1.2) || (e.state === 'flee' && Math.hypot(e.g.position.x - w.from[0], e.g.position.z - w.from[1]) < 1.7)) want = 1; }
    /* an open door waits while anyone stands or lies in its swing: it used to shut through the bodies in the doorway */
    if (!want && d.open > 0.25) for (const e of men) { if (!e.g.visible || Math.abs((e.gy || 0) - d.y) > 1) continue; e.bones.Hips.getWorldPosition(_dw); if (Math.abs(_dw.x - d.cx) < d.w / 2 + 0.45 && _dw.z - d.z > -0.5 && _dw.z - d.z < d.w + 0.25) { want = d.open; break; } }
    d.open = lerp(d.open, want, 1 - Math.exp(-dt * (want ? 10 : 2))); d.piv.rotation.y = -d.open * 1.55; }
  for (const d of doors) { let near = 0; for (const e of men) if (e.g.visible && Math.abs(e.g.position.z - ROOM.z0) < 1 && Math.abs(e.g.position.x - (d.piv.position.x + d.sd * 0.55)) < 1.6) near = 1; if (Math.abs(camera.position.z - ROOM.z0) < 3.2 && Math.abs(camera.position.x - (d.piv.position.x + d.sd * 0.55)) < 2) near = -1;   /* the camera pushes them outward on its way into the street */ d.open = lerp(d.open, near, 1 - Math.exp(-dt * (near ? 9 : 2.5))); d.piv.rotation.y = d.sd * (-0.12 - d.open * 1.2 + Math.sin(game.t * 7) * 0.05 * d.open); }
  for (const L of flashPool) { L.userData.t = Math.max(0, L.userData.t - dt); L.intensity = L.userData.t > 0 ? 30 * (L.userData.k || 1) * Math.min(1, L.userData.t / 0.07) : 0; }
  for (let i = fx.length - 1; i >= 0; i--) { const f = fx[i]; if (f.keep && f.o.parent !== scene) { fx.splice(i, 1); continue; }   /* a dropped gun back in a respawned man's hand: stop its physics (it flung pistols around in later areas) */
    f.t += dt; const k = Math.min(1, f.t / f.life); f.up(f, k, dt); if (k >= 1 && !f.keep) { scene.remove(f.o); fx.splice(i, 1); } }
  for (const l of lampLights) if (!l.dead) { const fl = 0.88 + Math.sin(game.t * 9 + l.ph) * 0.05 + Math.sin(game.t * 23 + l.ph * 2) * 0.04; l.L.intensity = l.base * fl; l.s.material.opacity = fl; for (const q of l.pools) q.material.opacity = q.userData.op * fl; }
  updatePickups(game.t);
  if (motes) { const a = motes.geometry.attributes.position; for (let i = 0; i < a.count; i++) { let y = a.getY(i) + Math.sin(game.t * 0.3 + i) * 0.0008 + 0.0004; if (y > 4.5) y = 0.2; a.setY(i, y); } a.needsUpdate = true; }
  // area flow: clear, then ride the rail to the next stop; after the last, the results card
  if (game.cleared && !game.results) {
    game.clearT += dtReal;
    if (game.clearT > 1.1 && game.slowTarget < 1) game.slowTarget = 1;
    const last = game.area === AREAS.length - 1 || !!AREAS[game.area + 1].stage;   /* the end of each stage gets its stamp before the walk to the next */
    if (last && game.clearT > 0.9 && !game.stamped) { game.stamped = true; hud.stamp(true, 'Stage Clear'); sfx('sa_cock', 0.5); }
    /* 0.28.0 the last picture: hold on the fall, then the camera draws back the way it came, past the engine. A shot after a second and a half skips it */
    const E = AREAS[game.area].end; if (E && game.clearT > 1.2 && !game.outro) { game.outro = true; game.slowTarget = 1; const Z = AREAS[game.area].last || [[tw([-0.9, 1.4, 0.6]), tw([0.2, 1.9, 3.2])], [tw([-3.2, 1.4, -4.4]), tw([-3.3, 1.7, -5.5])]]; game.rail = { pos: new THREE.CatmullRomCurve3([view.pos.clone(), ...Z[0].map(q => V(q))]), look: new THREE.CatmullRomCurve3([view.look.clone(), ...Z[1].map(q => V(q))]), t: 0, T: 4.5, real: true }; }
    if (game.clearT > (E ? 6.2 : last ? 2.8 : 0.45)) { game.outro = false;
      if (game.area < AREAS.length - 1) startArea(game.area + 1);
      else { game.results = true; game.resultsT = 0; hud.stamp(false); hud.results(true); }
    }
  }
  if (game.results) { game.resultsT += dtReal; if ((DEMO || ATTRACT) && game.resultsT > 6) restart(); else if (!DEMO && !ATTRACT && game.resultsT > 12) goAttract(); }
  // camera: ride the rail (eased, with a walking bob), then hold at the stop
  if (game.rail) {
    const r = game.rail, Z = r.peek; r.t += r.real ? dtReal : dt; const u = sstep(clamp(r.t / r.T, 0, 1));
    if (Z) { const k = r.t < 0.8 ? sstep(r.t / 0.8) : r.t < 1.3 ? 1 : 1 - sstep(clamp((r.t - 1.3) / 0.8, 0, 1)); view.pos.lerpVectors(Z.p0, Z.p1, k); view.look.lerpVectors(Z.l0, Z.l1, k); }
    else { view.pos.copy(r.pos.getPoint(u)); view.look.copy(r.look.getPoint(u)); }
    const walk = Z || r.real || AREAS[game.area].ridge && AREAS[game.area].moving ? 0 : Math.sin(u * Math.PI); view.pos.y += (1 - Math.cos(r.t * 15)) / 2 * 0.035 * walk; view.pos.x += Math.sin(r.t * 3.75) * 0.02 * walk;
    if (AREAS[game.area].show && !Z && !r.real) followShow(u);
    if (r.t >= r.T && !r.real) game.rail = null;
    /* bank into the turn: roll with how fast the view is swinging, like a camera operator leaning into a whip pan */
    const yaw = Math.atan2(view.look.x - view.pos.x, view.look.z - view.pos.z); if (cam.yaw != null && dt > 0) { let dy = yaw - cam.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); cam.rollT = (AREAS[game.area] || {}).ridge ? 0 : clamp(-dy / dt * 0.035, -0.035, 0.035); } cam.yaw = yaw;   /* on the coach the horizon stays level */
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
    /* 0.28.0 the lean may not slide the scene under a steady crosshair: 3 degrees at most, 2.5 a second, and still while a shot at you is close */
    { const R = view.pos.distanceTo(cam.want) || 1, lim = R * 0.052; cam.v2.fromArray(A.look); cam.v1.copy(cam.want).sub(cam.v2); if (cam.v1.length() > lim) cam.want.copy(cam.v2).add(cam.v1.setLength(lim));
      if (!men.some(e => e.alive && e.state === 'aim' && e.ring > 0.5)) { cam.v1.copy(cam.want).sub(cam.frame).multiplyScalar(1 - Math.exp(-dt * 1.8)); const m = R * 0.0436 * dt; if (cam.v1.length() > m) cam.v1.setLength(m); cam.frame.add(cam.v1); } }
    view.look.copy(cam.frame);
  }
  cam.roll += (cam.rollT - cam.roll) * (1 - Math.exp(-dt * 6));
  const c = player.cover, ce = sstep(c);
  camera.position.copy(view.pos); camera.position.y -= ce * 0.74; camera.position.z += ce * 0.12;
  player.kick = Math.max(0, player.kick - dtReal * 7); player.shake = Math.max(0, player.shake - dtReal * 2.2);
  const sh = player.shake * player.shake;
  const st = performance.now() / 1000, w1 = Math.sin(st * 41) + Math.sin(st * 67) * 0.5, w2 = Math.sin(st * 53 + 1) + Math.sin(st * 31 + 2) * 0.5;
  camera.position.x += Math.sin(game.t * 1.1) * 0.005 + w1 * sh * 0.04;
  camera.position.y += Math.sin(game.t * 1.7) * 0.003 + w2 * sh * 0.035;
  const look = view.look.clone(); look.y += player.kick * 0.025 * view.pos.distanceTo(view.look) - ce * 0.9; look.x += ce * 0.6;
  { const W = trainFx.sway, A = AREAS[game.area] || {}, on = A.train || A.ridge ? 1 : 0; camera.position.y += W.y * on; camera.position.z += W.x * on; look.z += W.x * on * 0.6; look.y += W.y * on * 0.5; if (on) camera.rotation.z = 0; }
  camera.lookAt(look); camera.rotateZ(ce * 0.05 + cam.roll + ((AREAS[game.area] || {}).train ? trainFx.sway.r : 0) + w1 * sh * 0.008);
  camera.updateMatrixWorld(); camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
  if (FXS) stepFx(dt);
  game.hurt = Math.max(0, (game.hurt || 0) - dtReal * 1.6); grade.uniforms.hurt.value = 0;
  grade.uniforms.slow.value = 1 - game.slow;
  if (!POST) { const sl = Math.max(0, 1 - game.slow); /* Jacob ruling: no red damage screen, ever */ game.justT = Math.max(0, (game.justT || 0) - dtReal); justEl.style.opacity = game.justT > 0 && ((game.justT * 6) | 0) % 2 === 0 ? '1' : '0';  }
}
function render() { headlight.position.copy(camera.position).add(_hl.set(0.3, 0.6, 0).applyQuaternion(camera.quaternion)); drawAll(1 / 60); drawRings(); }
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
  perf.age = (perf.age || 0) + dt; if (perf.age < 3 || Q.has('fullres')) return;   /* ?fullres: never drops sharpness, for speed tests */   /* skip the load-time stutter */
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
  if (!MANUAL) { if (!game.paused) tick(dt); if (ATTRACT || DEMO) adapt(dt); render(); }   /* resolution is settled during the title, never mid-fight, and before the draw: a resize wipes the canvas */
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

const MELT_PARS = `uniform float uFlash, uMelt, uRough;
float mH(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float mN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mH(i), mH(i + vec2(1, 0)), f.x), mix(mH(i + vec2(0, 1)), mH(i + vec2(1, 1)), f.x), f.y); }
`;
const MELT_FRAG = `#ifdef USE_MAP
  if (uMelt > 0.0) { float mk = mN(vMapUv * 26.0) * 0.6 + mN(vMapUv * 90.0) * 0.4, mt = uMelt * 1.15 - 0.1; if (mk < mt) discard; diffuseColor.rgb *= mix(0.12, 1.0, smoothstep(0.0, 0.16, mk - mt)); }
#endif`;
// ---------- boot ----------
async function boot() {
  await LOAD.step(0.03);
  resize(); addEventListener('resize', resize);
  buildRoom(); makeMotes(); for (const L of flashPool) scene.add(L); scene.add(headlight);
  /* the first Pinkerton's Mixamo rig came out broken twice (fused fingers, bad skinning: Jacob "all messed up"): the Heavy, the
     other Pinkerton, takes his places */
  for (const a of AREAS) for (const w of a.wave) if (w.file === 'pinkerton') w.file = 'pinkerton_heavy';
  // the pool: as many of each man as any one area needs
  /* 0.16.0 (Jacob, Review 4: men appear out of nowhere): the pool covers two areas back to back, so a man still on screen (a body
     blinking out, a townsperson running off) is never pulled into the next area and teleported */
  const need = {}; AREAS.forEach((a, i) => { const c = {}; for (const w of [...a.wave, ...(AREAS[i + 1] ? AREAS[i + 1].wave : [])]) c[w.file] = (c[w.file] || 0) + 1; for (const f in c) need[f] = Math.max(need[f] || 0, c[f]); });
  const jobs = []; for (const f in need) for (let i = 0; i < need[f]; i++) { LOAD.start(); jobs.push(makeMan(f).then(() => LOAD.tick())); }
  LOAD.show(0.05, 'Loading The Town');
  await Promise.all([dressRoom(), dressBank(), dressTrain(), makeHorses(5), dressRidge(), makeHorses(2, RIDGE.team), loadSfx(), ...jobs]);
  game.stats = newStats();
  hud.lives(); hud.score(); hud.cyl(); setAim(innerWidth / 2, innerHeight * 0.45);
  const loadUnits = LOAD.done; await LOAD.step(0.76, 'Lighting The Lamps'); await hangDrapes();
  if (FILM) { buildSkies(); await Promise.all([SKY.night, SKY.dawn].map(q => new Promise(ok => { const im = q.m.uniforms.t.value, t0 = performance.now(), w = () => im.image && im.image.width || performance.now() - t0 > 8000 ? ok() : setTimeout(w, 30); w(); }))); bakeSkies(); }
  if (ARCADE) { arcadeize(scene);
    /* arcade lighting is bright and even: lift the fill so every man and prop reads, the way Model 2 games were lit */
    scene.traverse(o => { if (o.isHemisphereLight) o.intensity *= 2.4; else if (o.isDirectionalLight) o.intensity *= 2.0; });
    renderer.toneMappingExposure = 1.75; if (scene.fog) scene.fog.density *= 0.5; }
  /* each man gets his own materials with a flash uniform, so the white hit flash lights only him and never recompiles a shader mid-fight */
  for (const e of men) { e.flashU = { value: 0 }; e.meltU = { value: 0 }; e.g.traverse(o => { if (!o.isMesh || !o.material) return; const one = m => { const n = m.clone(); n.onBeforeCompile = sh => { sh.uniforms.uFlash = e.flashU; sh.uniforms.uMelt = e.meltU; sh.uniforms.uRough = { value: /crime_boss|pinkerton|old_gunslinger|marshal/.test(e.file) ? 0.78 : 0.45 }; sh.fragmentShader = MELT_PARS + sh.fragmentShader.replace('#include <normal_fragment_begin>', () => THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0')).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n  roughnessFactor = max(roughnessFactor, uRough);') /* wool, not wet leather: the black coats shone */ /* cloth that folds over when an arm comes up showed its back face, lit the wrong way round: black shards on the coats *//* and the back face is lit as if it faced you: left pointing away, the moon behind the men lit it blue */.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n  if (!gl_FrontFacing) normal = normalize(vViewPosition);').replace('#include <map_fragment>', '#include <map_fragment>\n' + MELT_FRAG).replace('#include <dithering_fragment>', '#include <dithering_fragment>\n  gl_FragColor.rgb *= 1.0 + uFlash;'); }; n.customProgramCacheKey = () => 'flash3'; return n; }; o.material = Array.isArray(o.material) ? o.material.map(one) : one(o.material); }); }
  await LOAD.step(0.8, 'Loading The Guns');
  if (HANDS) { HELD = createHeld({ renderer, load: async n => { const g = (await loadGLB(n)).scene.clone(true); prep(g); return g; }, flashTex: fxTex('muzzle_04'), glowTex: glowMat(0xffffff).map }); await HELD.ready; HELD.resize(); HELD.light(scene.environment, 1.5, true); }
  scene.updateMatrixWorld(true); try { planWalks(); } catch (err) { NAV = null; console.warn('walks not planned:', err.message); }
  if (FILM && !Q.has('noragdoll')) { const moving = new Set(); for (const o of [...trainFx.world, ...RIDGE.world]) o.p.traverse(q => moving.add(q)); if (vault.piv) vault.piv.traverse(q => moving.add(q)); scene.updateMatrixWorld(true); RAG = await createRagdolls({ THREE, solids, skip: m => moving.has(m) }); }
  /* bullets and lines of sight find their triangle through a tree (three-mesh-bvh, MIT): testing all of them stalled a shot by up to 33 ms */
  for (const m of solids) if (m.isMesh && !m.isInstancedMesh && !m.isSkinnedMesh) { const g = m.geometry, n = g.index ? g.index.count : g.attributes.position.count; if (n < 900) continue; try { if (!g.boundsTree) computeBoundsTree.call(g, { indirect: true }); m.raycast = acceleratedRaycast; } catch (err) { console.info('no tree:', err.message); } }
  scene.updateMatrixWorld(true);   // everything placed, so rays see it before the first frame renders
  // warm-up: one of every effect, and every man drawn once (textures only reach the GPU the first time something is drawn,
  // and every shader compiles on first use: either is a 150 ms stall mid-fight)
  await LOAD.step(0.85);
  if (FX_ON) { const lite = !FILM, f = createFx({ S: scene, base: A + 'fxs/', lite, ground: () => fxGY, use: lite ? undefined : ['boom_a', 'boom_b', 'burst', 'smoke', 'cloud', 'fire', 'flame'], tint: FXT, renderer }); await f.ready; FXS = f; }
  { const p = new THREE.Vector3(0, 1.2, -5), n = new THREE.Vector3(0, 0, 1);
    muzzleFlash(p, 0.5); impactHit(p); smokePuff(p, 0.3); dust(p, 0.3); splinters(p, n, 2); splinters(p, n, 2, glassM, 0.03); splinters(p, n, 2, bloodM, 0.02); splinters(p, n, 2, paneShardM, 0.03); splinters(p, n, 2, feltM, 0.03); for (const d of Object.values(DRINK)) splinters(p, n, 1, shard(d[0], true), 0.03); for (const c of [0xa65a34, 0xcfc4b0, 0x2e2118]) splinters(p, n, 1, shard(c), 0.03); sparks(p, 2); blood(p, n, 1);
    fireball(p, 1, 1); for (const t of ['kx_fire', 'kx_smoke', 'scorch_01', 'explflip']) { const s = sprite(t, 0xffffff); s.position.copy(p); addFx(s, 1, () => {}); }
    const st = new THREE.Mesh(stickGeo, stickM); st.position.copy(p); addFx(st, 1, () => {}); }
  men.forEach((e, i) => { e.g.visible = true; e.g.position.set(-3 + i * 0.8, 0, -5); }); for (const h of [...trainFx.horses, ...RIDGE.team]) { h.g.visible = true; h.g.position.set(0, 0, -8); } for (const o of trainFx.world) o.p.visible = true;
  camera.position.copy(view.pos); camera.lookAt(view.look); camera.updateMatrixWorld();
  /* draw EVERYTHING once, street included: textures reach the GPU on first draw, and an unseen street prop would otherwise upload mid-stage (a 137 ms hitch) */
  if (FXS) FXS.warm(); if (HELD) HELD.warm();
  /* the ridge too: every piece of road, both coaches and the gates */
  const put = [YARD, ROAD, RIDGE.coach, RIDGE.wagon && RIDGE.wagon.p, ...RIDGE.world.map(o => o.p)].filter(Boolean).map(o => [o, o.visible]); for (const [o] of put) o.visible = true;
  const culled = []; scene.traverse(o => { if (o.isMesh && o.frustumCulled) { o.frustumCulled = false; culled.push(o); } });
  /* timber, plaster and paint: uneven tone but no bare-metal chips, which showed as little square flecks */
  if (FILM) scene.traverse(o => { if (o.isMesh && !o.isSkinnedMesh) for (const m of [].concat(o.material)) if (m.isMeshStandardMaterial) { m.defines = m.defines || {}; m.defines.JSS_SOFT = ''; m.needsUpdate = true; } });
  await LOAD.step(0.9, 'Dealing The Cards');
  for (const l of [LIT.key, LIT.moon]) if (l && l.shadow) l.shadow.needsUpdate = true;   /* the lamp's shadow too, with everything in it */
  if (LOOK) renderer.setRenderTarget(LOOK.comp.renderTarget1); renderer.compile(scene, camera); renderer.setRenderTarget(null); drawAll(0);
  for (const o of culled) o.frustumCulled = true; for (const [o, v] of put) o.visible = v;
  /* the bank's rooms stand on their own out past the town: kept in one group so they are only there while you are inside */
  { const bb = new THREE.Box3(), cc = new THREE.Vector3(), own = new Set([...men.map(e => e.g), ...trainFx.horses.map(h => h.g), ...RIDGE.team.map(h => h.g), YARD, ROAD, SKY.town, SKY.train]);
    for (const o of [...scene.children]) { if (o.isLight || o.isCamera || own.has(o) || !(o.isMesh || o.isGroup || o.isSprite) || o.target) continue; bb.setFromObject(o); if (bb.isEmpty()) continue; bb.getCenter(cc); if (Math.abs(cc.x - BX) < 11 && cc.z > -26 && cc.z < 8) BANKSET.add(o); }
    scene.add(BANKSET); placeMoon(game.area); }
  await LOAD.step(0.95);
  if (STILL_ON) { const skip = new Set([...men.map(e => e.g), ...trainFx.horses.map(h => h.g), ...RIDGE.team.map(h => h.g), YARD, ROAD, ...trainFx.world.map(o => o.p), ...streetDoors.map(d => d.piv), ...fx.map(f => f.o), SKY.town, SKY.train]); if (vault.piv) skip.add(vault.piv);
    for (const b of breakables) for (const o of [b.extra, b.spark]) if (o && o.isObject3D) skip.add(o);   /* bottles and jugs are batched too: the first one shot sends its batch back to single draws */
    skip.delete(YARD); STILL = createStill({ scene, roots: [scene, BANKSET, YARD], skip }); }
  for (const f of fx) scene.remove(f.o); fx.length = 0; if (FXS) FXS.clear(); AIR.area = -1;
  men.forEach(e => { e.g.visible = false; }); resetTrain();
  renderer.shadowMap.needsUpdate = true;   /* draw the room's shadows once, now that it is all placed */
  /* ...and do it NOW, behind the loading screen: on the first frame of the fight it compiled 4 shadow shaders and cost a 35 ms stutter */
  if (STILL) { const v = BANKSET.visible, vy = YARD.visible; BANKSET.visible = YARD.visible = true; for (const b of STILL.list) b.M.frustumCulled = false; const w = STILL.step; STILL.step = () => {}; for (const l of [LIT.key, LIT.moon]) if (l && l.shadow) l.shadow.needsUpdate = true; drawAll(0); STILL.step = w; for (const b of STILL.list) b.M.frustumCulled = true; BANKSET.visible = v; YARD.visible = vy; renderer.shadowMap.needsUpdate = true; }   /* the batches reach the card now, not on their first fight */
  drawAll(0);
  if (Q.has('from')) restart(); else startArea(0);
  LOAD.show(1); LOAD.on = false; setTimeout(() => { $('load').classList.add('done'); setTimeout(() => $('load').remove(), 700); }, 180);
  window.__dm = { get HELD() { return HELD; }, blastMan: (e, p) => hitEnemy(e, 'chest', e.bones.Spine02.getWorldPosition(new THREE.Vector3()), 0, 0, p), padS, STORM, DRAPES, BEAMS, loadUnits, startEye, dealCard, muzzleFlash, eyeMen, get FXS() { return FXS; }, get STILL() { return STILL; }, explode, smokePuff, dust, RIDGE, ORG, get RAG() { return RAG; }, get NAV() { return NAV; }, LEAF, seats, trainFx, LOOK, LIT, THREE, scene, streetDoors, solids, breakables, sticks, tick, render, game, player, men, enemies: men, aim, setAim, shoot, reload, camera, renderer, AREAS, restart, startGame, hud, pause, ready: true };
  requestAnimationFrame(frame);
}
boot().catch(e => { console.error(e); LOAD.on = false; window.__loadFail(); });
