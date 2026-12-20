// Dead Man's Hand: style frame (milestone 1 of the overhaul, docs/overhaul-plan.md).
// One area of the Saloon Standoff: first person behind the bar of the Gilded Spur at night. Lawmen come through the
// batwing doors and rise from behind the tables; a Virtua Cop lock-on ring shrinks over each man who means to shoot.
// Shoot first, shoot the gun out of his hand for a Justice Shot, or hold cover (Time Crisis) to duck and reload.
// Query: ?demo (bot plays, loops), ?manual (clock stepped by tools via window.__dm), ?mute, ?family (no blood), ?sinden (white border)
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { clone as skClone } from 'three/addons/utils/SkeletonUtils.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const Q = new URLSearchParams(location.search);
const DEMO = Q.has('demo') || /showcase/.test(location.hash), MANUAL = Q.has('manual'), MUTE = Q.has('mute');
const FAMILY = Q.has('family'), TOUCH = matchMedia('(pointer:coarse)').matches;
if (TOUCH) document.body.classList.add('touch');
if (Q.has('sinden')) document.body.classList.add('sinden');
const A = '../assets/';
const rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const pick = a => a[(Math.random() * a.length) | 0];

// ---------- tuning (Normal; Easy and Hard scale these later) ----------
const T = {
  ring: 1.6,          // seconds from a ring appearing to the shot
  maxRings: 2,        // never more than two rings closing at once
  recover: [1.3, 2.2],// after an enemy fires, before his next ring
  coverTime: 0.17,    // duck / pop-up
  lives: 5, rounds: 6,
  invuln: 1.2,
};

// ---------- renderer, scene, camera ----------
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: MANUAL });
const DPR = Math.min(devicePixelRatio, TOUCH ? 2 : 1.5);
renderer.setPixelRatio(DPR);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.2;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.localClippingEnabled = true;
const BAR_TOP = 1.13, BAR_CLIP = new THREE.Plane(new THREE.Vector3(0, -1, 0), BAR_TOP);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0d0a08);
scene.fog = new THREE.FogExp2(0x1e1a1c, 0.022);
const camera = new THREE.PerspectiveCamera(60, 16 / 9, 0.05, 80);
const EYE = { stand: new THREE.Vector3(0, 1.58, 0.6), duck: new THREE.Vector3(0.08, 0.84, 0.72) };
const LOOK = new THREE.Vector3(0, 1.22, -12);

// environment for reflections: a warm, dim box room with lamp patches, prefiltered once
{
  const es = new THREE.Scene(), box = new THREE.Mesh(new THREE.BoxGeometry(20, 8, 20), new THREE.MeshBasicMaterial({ color: 0x2a1a10, side: THREE.BackSide }));
  es.add(box);
  for (const [x, y, z, c, s] of [[0, 3.8, 0, 0xffb060, 3], [-6, 2, -6, 0xff9a40, 1.4], [6, 2, -6, 0xff9a40, 1.4], [-9.9, 2.2, 3, 0x5a78b0, 3], [0, 2.5, -9.9, 0x405a90, 4]]) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(s, s), new THREE.MeshBasicMaterial({ color: c })); p.position.set(x, y, z); p.lookAt(0, 1.5, 0); es.add(p);
  }
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(es, 0.03).texture; pm.dispose();
}

// ---------- post: bloom on hot sources only, then a period grade ----------
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.5, 0.55, 0.92); composer.addPass(bloom);
const grade = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, t: { value: 0 }, hurt: { value: 0 }, slow: { value: 0 } },
  vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `uniform sampler2D tDiffuse;uniform float t,hurt,slow;varying vec2 vUv;
  float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
  void main(){vec2 uv=vUv;vec4 c=texture2D(tDiffuse,uv);
    float l=dot(c.rgb,vec3(.299,.587,.114));
    c.rgb=mix(vec3(l),c.rgb,1.08-slow*.55);                       // slight saturation; slow motion drains it toward sepia
    c.rgb=mix(c.rgb,vec3(l)*vec3(1.08,.9,.68),slow*.45);
    c.rgb*=vec3(1.04,.99,.93);                                    // warm print
    c.rgb+=vec3(.012,.008,.02)*(1.-l);                            // lifted blue-ish blacks
    vec2 d=uv-.5;float v=1.-dot(d,d)*1.25;c.rgb*=clamp(v,0.,1.);   // vignette
    c.rgb=mix(c.rgb,vec3(.55,.02,.0),hurt*smoothstep(.15,.75,length(d)*1.4));
    c.rgb+=(h(uv*vec2(1920.,1080.)+t)-.5)*.02;                    // grain
    gl_FragColor=c;}`,
});
composer.addPass(grade);
composer.addPass(new OutputPass());

function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false); composer.setSize(w, h);
  bloom.resolution.set(w / 2, h / 2);
  camera.aspect = w / h; camera.fov = w / h < 1.2 ? 66 : 52; camera.updateProjectionMatrix();
  rc.width = w * DPR; rc.height = h * DPR;
}

// ---------- loading ----------
const gl = new GLTFLoader(); gl.setMeshoptDecoder(MeshoptDecoder);
const gcache = {}, tcache = {}, acache = {};
const loadGLB = n => (gcache[n] ||= gl.loadAsync(`${A}models/${n}.glb`));
const texL = new THREE.TextureLoader();
function tex(n, srgb = true, rep = [1, 1]) {
  const t = texL.load(`${A}tex/${n}.webp`); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const fxTex = n => (tcache[n] ||= (() => { const t = texL.load(`${A}fx/${n}.webp`); t.colorSpace = THREE.SRGBColorSpace; return t; })());
const animJSON = (file, kind) => (acache[file + kind] ||= fetch(`${A}anim/${file}_${kind}.json`).then(r => r.ok ? r.json() : null).then(j => j ? j.clips.map(c => THREE.AnimationClip.parse(c)) : []).catch(() => []));

function prep(root, char) {
  root.traverse(o => {
    if (!o.isMesh) return; o.castShadow = true; o.receiveShadow = true;
    const m = o.material; if (!m) return;
    if (m.transmission > 0) { o.material = new THREE.MeshStandardMaterial({ color: m.color, map: m.map, transparent: true, opacity: 0.62, roughness: 0.3, metalness: 0, depthWrite: false }); o.castShadow = false; }
    o.material.envMapIntensity = char ? 0.4 : 0.7;
    if (char) { o.material.metalness = Math.min(o.material.metalness ?? 0, 0.1); }
  });
}
// place a model by height (h), optionally stretched along x to a length (len)
async function place(name, o) {
  const g = (await loadGLB(name)).scene.clone(true); prep(g);
  const b = new THREE.Box3().setFromObject(g), s = b.getSize(new THREE.Vector3());
  const k = o.h / s.y; g.scale.setScalar(k); if (o.len) g.scale.x = o.len / s.x;
  if (o.depth) g.scale.z = o.depth / s.z;
  const c = b.getCenter(new THREE.Vector3());
  const piv = new THREE.Group(); g.position.set(-c.x * g.scale.x, -b.min.y * k, -c.z * g.scale.z); piv.add(g);
  piv.position.set(o.x, o.y || 0, o.z); piv.rotation.set(o.rx || 0, o.ry || 0, 0); scene.add(piv); piv.updateMatrixWorld(true);
  return piv;
}

// ---------- audio (recorded only) ----------
const AC = new (window.AudioContext || window.webkitAudioContext)();
const master = AC.createGain(); master.gain.value = MUTE ? 0 : 0.9; master.connect(AC.destination);
const duckF = AC.createBiquadFilter(); duckF.type = 'lowpass'; duckF.frequency.value = 20000; duckF.connect(master);
const bufs = {};
const sfxFiles = ['bp1', 'bp2', 'bp3', 'bp4', 'rev_close1', 'rev_close2', 'rev_far1', 'rev_far2', 'rev_far3', 'cyl', 'sa_cock', 'click1', 'click2', 'ricochet1', 'ricochet2', 'ricochet3', 'whiz1', 'whiz2', 'wood', 'metal1', 'metal2', 'glass1', 'creak1', 'creak2', 'shells1'];
function loadSfx() { return Promise.all(sfxFiles.map(n => fetch(`${A}sfx/${n}.mp3`).then(r => r.arrayBuffer()).then(b => AC.decodeAudioData(b)).then(d => { bufs[n] = d; }).catch(() => {}))); }
function sfx(n, vol = 1, rate = 1, dry = false) {
  const b = bufs[n]; if (!b || MUTE) return;
  const s = AC.createBufferSource(); s.buffer = b; s.playbackRate.value = rate * timeScaleAudio();
  const g = AC.createGain(); g.gain.value = vol; s.connect(g); g.connect(dry ? master : duckF); s.start();
}
let music = null;
function startMusic() {
  if (MUTE || music) return; music = new Audio(`${A}music/saloon.mp3`); music.loop = true; music.volume = 0.32;
  music.play().catch(() => {});
}
const timeScaleAudio = () => clamp(0.55 + 0.45 * game.slowTarget, 0.55, 1);

// ---------- the room: the Gilded Spur at night, seen from behind the bar ----------
const breakables = [], solids = [], lampLights = [];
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
  // wall with openings [{a, b, top, sill}] along its length; built from boxes so light and shadow behave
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
  // front wall (the far wall, facing us): batwing doors in the middle, a window each side
  const winL = { a: 1.6, b: 3.4, top: 3.0, sill: 1.1 }, door = { a: 5.9, b: 8.1, top: 2.9, sill: 0 }, winR = { a: 10.6, b: 12.4, top: 3.0, sill: 1.1 };
  wall(W, [winL, door, winR], g => { g.position.set(x0, 0, z0); });
  wall(D, [{ a: 6.2, b: 7.8, top: 3.0, sill: 1.1 }], g => { g.rotation.y = -Math.PI / 2; g.position.set(x0, 0, z0); });      // left wall, a window
  wall(D, [{ a: 4.0, b: 5.4, top: 2.6, sill: 0 }], g => { g.rotation.y = -Math.PI / 2; g.position.set(x1, 0, z0); });         // right wall, the back-room door
  wall(W, [], g => { g.position.set(x0, 0, z1); });                                                                             // behind us
  // ceiling: planks on heavy beams
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(W, D), plankM([W / 2, D / 2])); ceil.rotation.x = Math.PI / 2; ceil.position.set(0, h, (z0 + z1) / 2); scene.add(ceil);
  const beamM = new THREE.MeshStandardMaterial({ map: tex('planks_col', true, [0.3, 3]), color: 0x4a2e1c, roughness: 0.7 });
  for (let z = z0 + 1.6; z < z1; z += 2.6) box(W, 0.28, 0.24, beamM, 0, h - 0.14, z, false);
  for (const x of [-3.6, 3.6]) for (const z of [-4.2, -9.4]) { box(0.26, h, 0.26, beamM, x, h / 2, z); }
  // balcony along the far wall, up at the second storey
  const bal = plankM([W / 2, 0.6]);
  box(W, 0.14, 1.6, bal, 0, 2.95, z0 + 0.8);
  box(W, 0.1, 0.1, trimM, 0, 3.92, z0 + 1.55, false);
  for (let x = x0 + 0.3; x < x1; x += 0.42) box(0.05, 0.92, 0.05, trimM, x, 3.45, z0 + 1.55, false);
  // batwing doors, swung a little open, hinged so a man can push through
  const batM = new THREE.MeshStandardMaterial({ map: tex('sal_panel_col', true, [0.8, 1]), color: 0x8a6446, roughness: 0.75 });
  const dx0 = x0 + door.a, dx1 = x0 + door.b;
  for (const [hx, sd] of [[dx0, 1], [dx1, -1]]) {
    const piv = new THREE.Group(); piv.position.set(hx, 0, z0 + 0.05);
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.3, 0.05), batM); leaf.position.set(sd * 0.53, 1.35, 0); leaf.castShadow = true; piv.add(leaf);
    piv.rotation.y = sd * -0.12; scene.add(piv); doors.push({ piv, sd, open: 0 });
  }
  // the night outside the doors and windows: a deep blue street with a moon glow
  const night = new THREE.ShaderMaterial({ uniforms: {}, depthWrite: true,
    vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec2 vUv;void main(){vec3 sky=mix(vec3(.05,.07,.12),vec3(.16,.21,.32),smoothstep(.2,.9,vUv.y));float m=smoothstep(.12,.0,distance(vUv,vec2(.68,.78)));vec3 c=sky+vec3(.55,.6,.7)*m*1.4;c=mix(vec3(.06,.05,.05),c,smoothstep(.25,.3,vUv.y));gl_FragColor=vec4(c,1.);}' });
  const out = new THREE.Mesh(new THREE.PlaneGeometry(30, 10), night); out.position.set(0, 3, z0 - 3.5); scene.add(out);
  const outL = new THREE.Mesh(new THREE.PlaneGeometry(30, 10), night); outL.rotation.y = Math.PI / 2; outL.position.set(x0 - 3.5, 3, -6); scene.add(outL);
  // moonlight through the windows: a cool key with soft shadow, and dusty shafts
  const moon = new THREE.SpotLight(0x8fb0f0, 60, 26, 0.6, 0.6, 1.1); moon.position.set(-3.5, 5.5, z0 - 4); moon.target.position.set(-1, 0, -7);
  moon.castShadow = true; moon.shadow.mapSize.set(1024, 1024); moon.shadow.bias = -0.0004; scene.add(moon, moon.target);
  for (const [x, z, ry] of [[x0 + 2.5, z0 + 0.2, 0], [x0 + 11.5, z0 + 0.2, 0], [x0 + 0.2, z0 + 7.0, Math.PI / 2]]) shaft(x, z, ry);
}
function shaft(x, z, ry) {
  const geo = new THREE.BoxGeometry(1.6, 1.9, 5.5); geo.translate(0, 0, 2.75);
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: game.u },
    vertexShader: 'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform float t;varying vec3 vP;void main(){float a=smoothstep(5.5,0.,vP.z)*smoothstep(.95,.2,abs(vP.x)/.8)*smoothstep(1.,.3,abs(vP.y)/.95);a*=.05+.02*sin(vP.z*3.+t*.6);gl_FragColor=vec4(vec3(.55,.66,.95)*a,1.);}' });
  const s = new THREE.Mesh(geo, m); s.position.set(x, 2.05, z); s.rotation.set(-0.42, ry, 0); if (ry) s.rotation.set(0, ry, -0.42); s.renderOrder = 5; scene.add(s);
}
const doors = [];

// props: the bar we hide behind, tables and the clutter that breaks
async function dressRoom() {
  // our bar: we stand behind it, its top in the bottom of the frame
  // (the model comes with clutter baked onto its top; a clipping plane just above the counter leaves it clean for our own bottles)
  // three lengths of the same counter at its true proportions (its top is 75% of the model's height, bottles included)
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
    ['barrels', { h: 1.1, x: -4.75, z: -8.15, ry: 0.3 }], ['crates', { h: 1.4, x: 6.0, z: -12.2, ry: 0.15 }],
    ['grandfather_clock', { h: 2.3, x: -6.55, z: -3.0, ry: Math.PI / 2 }],
    ['bottles', { h: 0.3, x: 2.3, z: -5.0, y: 0.92, ry: 1.0, brk: 'glass' }],
    ['bottles', { h: 0.28, x: -2.75, z: -5.85, y: 0.8, ry: 0.2, brk: 'glass' }],
    ['lantern', { h: 0.4, x: 1.85, z: -5.25, y: 0.92, lamp: 0xffa24a, brk: 'lamp' }],
    ['lantern', { h: 0.4, x: 4.5, z: -9.2, y: 0.8, lamp: 0xff9a40, brk: 'lamp' }],
    ['lantern', { h: 0.38, x: -1.95, z: -5.9, y: 0.8, lamp: 0xffa24a, brk: 'lamp' }],
    ['lantern', { h: 0.45, x: -6.75, z: -7.0, y: 2.1, lamp: 0xff9040, ry: Math.PI / 2 }],
    ['lantern', { h: 0.45, x: 6.75, z: -6.5, y: 2.1, lamp: 0xff9040, ry: -Math.PI / 2 }],
    ['lantern', { h: 0.45, x: -2.5, z: -13.75, y: 2.2, lamp: 0xff9040 }],
    ['lantern', { h: 0.45, x: 2.5, z: -13.75, y: 2.2, lamp: 0xff9040 }],
    ['wanted_board', { h: 1.2, x: 6.8, z: -2.8, y: 1.0, ry: -Math.PI / 2 }],
  ];
  for (const [n, o] of LAYOUT) {
    const p = await place(n, o);
    if (o.lamp) lamp(p, o.lamp);
    if (o.brk) breakables.push({ g: p, kind: o.brk, alive: true, box: new THREE.Box3().setFromObject(p) });
    else solidify(p);
  }
  // the hanging lamp over the room: the main warm key, the one shadow-casting point light
  const key = new THREE.PointLight(0xffb36b, 30, 16, 1.6); key.position.set(0.2, 3.7, -6.5); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -0.002; key.shadow.radius = 4; scene.add(key);
  const fill = new THREE.PointLight(0xff9a55, 2.5, 7, 2); fill.position.set(0, 3.4, 1.2); scene.add(fill);   // the bar's own lamp, behind us
  scene.add(new THREE.HemisphereLight(0x6a7ea8, 0x2a1810, 0.7));
  // the room is lit for the lawmen: a cool rim from the street behind them and a soft warm front light, so every man reads against the wall
  const rim = new THREE.SpotLight(0x9ab8ff, 45, 12, 0.42, 0.9, 1.2); rim.position.set(0.5, 2.7, -13.5); rim.target.position.set(0, 0.5, -6); scene.add(rim, rim.target);
  const front = new THREE.DirectionalLight(0xffd2a0, 0.9); front.position.set(-2, 3, 2); front.target.position.set(0, 1, -9); scene.add(front, front.target);
  const glow = new THREE.Sprite(glowMat(0xffc27a)); glow.position.copy(key.position); glow.scale.setScalar(0.9); scene.add(glow);
  const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.0), new THREE.MeshStandardMaterial({ color: 0x222222, metalness: 0.8, roughness: 0.4 })); chain.position.set(0.2, 4.3, -6.5); scene.add(chain);
  const hood = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.28, 18, 1, true), new THREE.MeshStandardMaterial({ color: 0x2c3a2c, metalness: 0.6, roughness: 0.45, side: THREE.DoubleSide })); hood.position.set(0.2, 3.85, -6.5); scene.add(hood);
}
function solidify(g) { g.traverse(o => { if (o.isMesh) solids.push(o); }); }
let _glowTex;
function glowMat(c) {
  if (!_glowTex) { const cv = document.createElement('canvas'); cv.width = cv.height = 64; const x = cv.getContext('2d'); const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, '#fff'); gr.addColorStop(0.25, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); _glowTex = new THREE.CanvasTexture(cv); }
  return new THREE.SpriteMaterial({ map: _glowTex, color: c, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true });
}
function lamp(p, c) {
  p.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.emissive = new THREE.Color(c); o.material.emissiveIntensity = 0.35; } });
  const b = new THREE.Box3().setFromObject(p), ctr = b.getCenter(new THREE.Vector3());
  const L = new THREE.PointLight(c, 4.5, 6, 2); L.position.copy(ctr); scene.add(L);
  const s = new THREE.Sprite(glowMat(c)); s.position.copy(ctr); s.scale.setScalar(0.55); scene.add(s);
  lampLights.push({ L, s, base: 4.5, ph: Math.random() * 9, p });
}

// ---------- lawmen ----------
const enemies = [];
const ENEMY_CAST = { deputy: 'Deputy', pinkerton: 'Pinkerton', sheriff: 'Sheriff' };
async function makeMan(file) {
  const src = (await loadGLB(file)).scene; const g = skClone(src); prep(g, true);
  const bones = {}; g.traverse(o => { if (o.isBone) bones[o.name] = o; });
  const clips = (await Promise.all(['pistol', 'mpistol', 'hit', 'react', 'death'].map(k => animJSON(file, k)))).flat();
  for (const c of clips) if (/Walk|Run|Idle|Aim|Kneeling/.test(c.name)) for (const t of c.tracks) if (t.name === 'Hips.position') { const v = t.values; for (let k = 0; k < v.length; k += 3) { v[k] = v[0]; v[k + 2] = v[2]; } }
  const mixer = new THREE.AnimationMixer(g); const act = {};
  for (const c of clips) act[c.name] = mixer.clipAction(c);
  // the revolver in his right hand
  const gun = (await loadGLB('revolver')).scene.clone(true); prep(gun);
  const gb = new THREE.Box3().setFromObject(gun), gs = gb.getSize(new THREE.Vector3()); const LEN = 0.3, GRIP = 0.12;
  gun.scale.multiplyScalar(LEN / Math.max(gs.x, gs.y, gs.z)); gun.updateMatrixWorld(true);
  const bb = new THREE.Box3().setFromObject(gun), c = bb.getCenter(new THREE.Vector3());
  gun.position.sub(new THREE.Vector3(bb.max.x - GRIP * LEN, c.y, c.z));
  const pivot = new THREE.Group(); pivot.add(gun); pivot.rotation.set(0, Math.PI, 0); pivot.position.set(0, 0.07, 0.02);
  const muzzle = new THREE.Object3D(); muzzle.position.set(-(1 - GRIP) * LEN, 0.03, 0); pivot.add(muzzle);
  const hand = bones.RightHand; g.updateMatrixWorld(true); const ws = new THREE.Vector3(); hand.getWorldScale(ws);
  const holder = new THREE.Group(); holder.scale.set(1 / ws.x, 1 / ws.y, 1 / ws.z); holder.add(pivot); hand.add(holder);
  // a hidden key light that travels with him, a little in front and above, so he reads in the dark room (a film set's trick)
  // (kept in the scene, not inside him: hiding a light changes the light count and recompiles every material)
  const key = new THREE.PointLight(0xffd6a8, 0, 3.4, 1.5); scene.add(key);
  g.visible = false; scene.add(g);
  return { key, g, bones, mixer, act, gun: pivot, holder, muzzle, cur: null, name: ENEMY_CAST[file] || 'Lawman', file };
}
function play(e, name, { fade = 0.25, once = false, speed = 1 } = {}) {
  const a = e.act[name]; if (!a) return null; if (e.cur === a && !once) return a;
  a.reset(); a.enabled = true; a.setEffectiveTimeScale(speed); a.setEffectiveWeight(1);
  a.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, Infinity); a.clampWhenFinished = once;
  if (e.cur && e.cur !== a) e.cur.crossFadeTo(a, fade, false); a.play(); e.cur = a; return a;
}
// a beat sheet of who comes on, where, and how
const WAVE = [
  { file: 'deputy', at: 0.6, enter: 'doors', from: [0, -14.7], to: [0.5, -7.6] },
  { file: 'pinkerton', at: 2.0, enter: 'rise', from: [-2.45, -6.95], to: [-2.45, -6.95] },
  { file: 'sheriff', at: 3.4, enter: 'rise', from: [-4.75, -8.95], to: [-4.75, -8.95] },
];
const WAVE2 = [
  { file: 'pinkerton', at: 0.6, enter: 'step', from: [7.8, -9.3], to: [3.9, -6.6] },
  { file: 'deputy', at: 1.6, enter: 'rise', from: [2.6, -6.2], to: [2.6, -6.2] },
  { file: 'sheriff', at: 2.8, enter: 'doors', from: [0, -14.7], to: [-1.1, -7.6] },
];
function spawn(e, w) {
  e.w = w; e.state = 'wait'; e.t = 0; e.ring = 0; e.alive = true; e.armed = true; e.hits = 0; e.g.visible = false;
  e.gun.visible = true; e.g.position.set(w.from[0], 0, w.from[1]); faceUs(e, 1);
}
function faceUs(e, k) { const dx = camera.position.x - e.g.position.x, dz = camera.position.z - e.g.position.z; const want = Math.atan2(dx, dz); let d = want - e.g.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); e.g.rotation.y += d * k; }
const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion();
// point the revolver at us: rotate the hand so the barrel lines up on the camera (the clips' aim is generic)
function aimGun(e, w) {
  if (w <= 0 || !e.armed) return;
  const H = e.bones.RightHand; e.g.updateMatrixWorld(true);
  const hp = H.getWorldPosition(new THREE.Vector3()), mz = e.muzzle.getWorldPosition(new THREE.Vector3());
  const d0 = mz.sub(hp).normalize(), d1 = camera.position.clone().add(new THREE.Vector3(0, -0.25, 0)).sub(hp).normalize();
  _q.setFromUnitVectors(d0, d1).multiply(H.getWorldQuaternion(_q2));
  const lq = H.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(_q);
  H.quaternion.slerp(lq, w); H.updateMatrixWorld(true);
}
function ringsActive() { return enemies.filter(e => e.alive && e.state === 'aim').length; }
function updateEnemy(e, dt) {
  e.t += dt;
  const w = e.w;
  switch (e.state) {
    case 'wait':
      if (game.areaT >= w.at) {
        e.g.visible = true; e.t = 0;
        if (w.enter === 'doors') { e.state = 'walk'; play(e, 'R Pistol Walk', { fade: 0, speed: 1.35 }); sfx(pick(['creak1', 'creak2']), 0.7); }
        else if (w.enter === 'step') { e.state = 'walk'; play(e, 'R Pistol Walk', { fade: 0 }); }
        else { e.state = 'rise'; play(e, 'P Crouch Idle', { fade: 0 }); }
      }
      break;
    case 'walk': {
      const sp = w.enter === 'doors' ? 2.1 : 1.5; const to = new THREE.Vector3(w.to[0], 0, w.to[1]);
      const d = to.clone().sub(e.g.position); d.y = 0; const L = d.length();
      if (L < 0.05) { e.state = 'settle'; e.t = 0; play(e, 'P Pistol Idle', { fade: 0.3 }); break; }
      e.g.position.addScaledVector(d.normalize(), Math.min(L, sp * dt));
      const want = Math.atan2(d.x, d.z); let dd = want - e.g.rotation.y; dd = Math.atan2(Math.sin(dd), Math.cos(dd)); e.g.rotation.y += dd * Math.min(1, dt * 8);
      break; }
    case 'rise':
      if (e.t > 0.6) { e.state = 'settle'; e.t = 0; play(e, 'P Pistol Idle', { fade: 0.35 }); }
      faceUs(e, Math.min(1, dt * 6));
      break;
    case 'settle':
      faceUs(e, Math.min(1, dt * 6));
      if (e.t > 0.45 && ringsActive() < T.maxRings) { e.state = 'aim'; e.t = 0; e.ring = 0; play(e, 'P Pistol Aim Neutral', { fade: 0.2 }); sfx('sa_cock', 0.55); }
      break;
    case 'aim':
      faceUs(e, Math.min(1, dt * 8));
      e.ring = e.t / T.ring;
      if (e.ring >= 1) fireAtUs(e);
      break;
    case 'recover':
      faceUs(e, Math.min(1, dt * 6));
      if (e.t > e.wait && ringsActive() < T.maxRings) { e.state = 'aim'; e.t = 0; e.ring = 0; play(e, 'P Pistol Aim Neutral', { fade: 0.2 }); sfx('sa_cock', 0.5); }
      break;
    case 'react':
      if (e.t > 0.9) { e.state = 'recover'; e.t = 0; e.wait = 0.4; play(e, 'P Pistol Idle', { fade: 0.3 }); }
      break;
    case 'disarmed':
      if (e.t > 1.0 && !e.gaveUp) { e.gaveUp = true; play(e, 'P Crouch Idle', { fade: 0.5 }); }
      break;
  }
  e.mixer.update(dt);
  e.key.position.set(0.3, 2.0, 1.1).applyMatrix4(e.g.matrixWorld); e.key.intensity = e.g.visible ? 5 : 0;
  const aimW = e.state === 'aim' ? 1 : e.state === 'recover' || e.state === 'settle' ? 0.6 : 0;
  e.aimW = lerp(e.aimW || 0, aimW, Math.min(1, dt * 10)); aimGun(e, e.aimW);
}
function fireAtUs(e) {
  e.state = 'recover'; e.t = 0; e.wait = rnd(...T.recover); e.ring = 0;
  play(e, 'P Pistol Shoot', { fade: 0.05, once: true });
  setTimeout(() => { if (e.alive && e.state === 'recover') play(e, 'P Pistol Aim Neutral', { fade: 0.3 }); }, 500);
  const mp = e.muzzle.getWorldPosition(new THREE.Vector3());
  muzzleFlash(mp, 0.7); smokePuff(mp, 0.5);
  sfx(pick(['rev_far1', 'rev_far2', 'rev_far3']), 0.85, rnd(0.95, 1.05));
  if (player.cover > 0.5 || game.over) {
    // the bar takes it: splinters off the top edge in front of us
    const p = new THREE.Vector3(rnd(-0.9, 0.9), 1.1, -0.35);
    splinters(p, new THREE.Vector3(0, 1, 0.6), 14); dust(p, 0.5); sfx('wood', 0.9, rnd(0.9, 1.1)); shake(0.12);
    return;
  }
  if (player.invuln > 0) { sfx(pick(['whiz1', 'whiz2']), 0.8); return; }
  hurtPlayer();
}

// ---------- player ----------
const player = { cover: 0, coverWant: false, rounds: T.rounds, lives: T.lives, invuln: 0, kick: 0, roll: 0, shake: 0 };
const game = { u: { value: 0 }, t: 0, areaT: 0, score: 0, combo: 1, hitsRow: 0, slow: 1, slowTarget: 1, stop: 0, over: false, wave: 0, cleared: false, clearT: 0, dead: 0, coverObj: null };
const aim = { x: innerWidth / 2, y: innerHeight * 0.45, out: false, outT: 0, down: false };
function hurtPlayer() {
  player.lives--; player.invuln = T.invuln; game.combo = Math.max(1, game.combo - 2); game.hitsRow = 0;
  sfx(pick(['whiz1', 'whiz2']), 0.9); sfx('metal1', 0.4, 0.6); shake(0.6); game.hurt = 1; hud.lives(); hud.combo();
  popup(innerWidth / 2, innerHeight * 0.5, 'Hit!', 'bad');
  if (player.lives <= 0) { player.lives = T.lives; hud.lives(); popup(innerWidth / 2, innerHeight * 0.42, 'Continue', 'j'); }   // style frame: free continue
}
function shake(a) { player.shake = Math.max(player.shake, a); }
function reload(fromCover) {
  if (player.rounds === T.rounds) return;
  player.rounds = T.rounds; sfx('cyl', 0.9); setTimeout(() => sfx('sa_cock', 0.6), 160); hud.cyl(true); hud.reload(false);
}
const ray = new THREE.Raycaster(), _ndc = new THREE.Vector2();
function shoot(sx, sy) {
  if (game.stop > 0) return;
  if (player.cover > 0.35) return;
  if (player.rounds <= 0) { sfx(pick(['click1', 'click2']), 0.9); hud.reload(true); return; }
  player.rounds--; hud.cyl();
  sfx(pick(['bp1', 'bp2', 'bp3', 'bp4']), 1, rnd(0.96, 1.04), true); sfx(pick(['rev_close1', 'rev_close2']), 0.35, 1, true);
  player.kick = 1; shake(0.18);
  // our gun's smoke drifts up from the bottom-right corner of the frame
  const gp = new THREE.Vector3(0.32, -0.3, -0.7).applyMatrix4(camera.matrixWorld); smokePuff(gp, 0.35, true);
  _ndc.set(sx / innerWidth * 2 - 1, -(sy / innerHeight) * 2 + 1); ray.setFromCamera(_ndc, camera);
  const hit = resolveShot(ray.ray);
  (game.log ||= []).push(hit ? (hit.enemy ? hit.enemy.file + ':' + hit.zone : hit.brk ? 'brk' : 'world@' + hit.point.toArray().map(v => v.toFixed(1)).join(',')) : 'none');
  if (!hit) { missed(); return; }
  if (hit.enemy) hitEnemy(hit.enemy, hit.zone, hit.point, sx, sy);
  else if (hit.brk) breakIt(hit.brk, hit.point, sx, sy);
  else { impact(hit.point, hit.normal); missed(); }
  if (player.rounds <= 0) hud.reload(true);
}
function missed() { if (game.hitsRow > 0) { game.combo = Math.max(1, game.combo - 1); game.hitsRow = 0; hud.combo(); } }
// hit zones built from the skeleton each shot: head, hat, gun hand, chest, legs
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
  for (const e of enemies) {
    if (!e.alive || !e.g.visible) continue; e.g.updateMatrixWorld(true);
    for (const [zone, bone, up, rad] of ZONES) {
      if (zone === 'gun') { if (!e.armed) continue; e.gun.getWorldPosition(_v); e.muzzle.getWorldPosition(_w); _s.center.copy(_v).lerp(_w, 0.45); }
      else { const b = e.bones[bone]; if (!b) continue; b.getWorldPosition(_s.center); _s.center.y += up; }
      if (zone === 'hand' && !e.armed) continue;
      _s.radius = rad * (TOUCH ? 1.35 : 1);
      const p = r.intersectSphere(_s, new THREE.Vector3()); if (p) consider(p.distanceTo(r.origin) - (zone === 'gun' || zone === 'hand' || zone === 'hat' ? 0.15 : 0), { enemy: e, zone: zone === 'hand' ? 'gun' : zone, point: p });
    }
  }
  for (const b of breakables) { if (!b.alive) continue; const p = r.intersectBox(b.box, new THREE.Vector3()); if (p) consider(p.distanceTo(r.origin), { brk: b, point: p }); }
  ray.far = 60; const hs = ray.intersectObjects(solids, false).filter(h => !(h.object.userData.clipY && h.point.y > h.object.userData.clipY));
  if (hs[0]) consider(hs[0].distance + 0.01, { point: hs[0].point, normal: hs[0].face ? hs[0].face.normal.clone().transformDirection(hs[0].object.matrixWorld) : new THREE.Vector3(0, 0, 1) });
  return best;
}
const SCORE = { head: 500, chest: 300, body: 300, arm: 300, gun: 1000, leg: 150, hat: 250 };
function hitEnemy(e, zone, p, sx, sy) {
  game.hitsRow++; if (game.hitsRow % 2 === 0) game.combo = Math.min(8, game.combo + 1);
  const pts = SCORE[zone] * game.combo; game.score += pts; hud.score(); hud.combo();
  const dir = p.clone().sub(camera.position).normalize();
  if (zone === 'gun') {
    // JUSTICE SHOT: the gun spins out of his hand and he gives up
    e.armed = false; e.state = 'disarmed'; e.t = 0; e.ring = 0;
    flyGun(e, dir); sparks(p, 10); sfx(pick(['ricochet1', 'ricochet2', 'ricochet3']), 0.9); sfx('metal2', 0.8);
    play(e, 'R Standing React Large From Front', { fade: 0.08, once: true });
    popup(sx, sy - 30, `Justice! ${pts}`, 'j'); hitStop(0.09);
    e.alive = false; game.dead++; checkClear(e);
    return;
  }
  if (zone === 'hat' && !e.hatGone) {
    e.hatGone = true; flyHat(e, dir); e.state = 'react'; e.t = 0; e.ring = 0; play(e, 'R Standing React Small From Front', { fade: 0.08, once: true });
    popup(sx, sy - 20, `Hat! ${pts}`); sfx('whiz1', 0.6); return;
  }
  if (zone === 'leg') { e.hits++; e.state = 'react'; e.t = 0; e.ring = 0; play(e, 'R Standing React Large From Front', { fade: 0.06, once: true }); blood(p, dir, 0.6); popup(sx, sy - 20, `${pts}`); if (e.hits < 2) return; }
  // down
  e.alive = false; e.state = 'dead'; e.ring = 0; game.dead++;
  const head = zone === 'head' || zone === 'hat';
  play(e, head ? pick(['R Death From Front Headshot', 'R Standing React Death Backward']) : pick(['R Death From The Front', 'R Standing React Death Backward', 'R Standing React Death Left', 'R Standing React Death Right']), { fade: 0.06, once: true });
  blood(p, dir, head ? 1.2 : 1); sfx('wood', 0.25, 0.7);
  popup(sx, sy - 20, head ? `Headshot ${pts}` : `${pts}`, head ? 'j' : '');
  hitStop(0.06); if (e.armed) dropGun(e);
  checkClear(e);
}
function checkClear(e) {
  if (enemies.some(x => x.alive)) return;
  game.cleared = true; game.clearT = 0;
  // kill cam: the last man falls in slow motion
  game.slowTarget = 0.22; setTimeout(() => { game.slowTarget = 1; hud.stamp(true); sfx('sa_cock', 0.5); }, 1100);
}
function hitStop(s) { game.stop = Math.max(game.stop, s); }

// ---------- effects ----------
const fx = [];   // {o, t, life, up(dt, k)}
function addFx(o, life, up) { scene.add(o); fx.push({ o, t: 0, life, up }); }
function sprite(texName, color, blend = THREE.NormalBlending, op = 1) { return new THREE.Sprite(new THREE.SpriteMaterial({ map: fxTex(texName), color, blending: blend, depthWrite: false, transparent: true, opacity: op })); }
function muzzleFlash(p, s) {
  const sp = sprite('muzzle_04', 0xffd29a, THREE.AdditiveBlending); sp.position.copy(p); sp.scale.setScalar(s); sp.material.rotation = Math.random() * 6;
  addFx(sp, 0.07, (f, k) => { sp.material.opacity = 1 - k; });
  // flash lights are a fixed pool that stays in the scene: adding a light changes the light count and recompiles every material (a 150 ms hitch)
  const L = flashPool[flashI++ % flashPool.length]; L.position.copy(p); L.userData.t = 0.07;
}
const flashPool = [0, 1].map(() => { const L = new THREE.PointLight(0xffb060, 0, 7, 2); L.userData.t = 0; return L; });
let flashI = 0;
function smokePuff(p, s, ours = false) {
  for (let i = 0; i < (ours ? 3 : 4); i++) {
    const sp = sprite('smoke_04', 0xcfc3b4, THREE.NormalBlending, 0); sp.position.copy(p); sp.material.rotation = Math.random() * 6;
    const v = new THREE.Vector3(rnd(-0.15, 0.15), rnd(0.12, 0.3), rnd(-0.1, 0.1)); const s0 = s * rnd(0.6, 1), life = rnd(2.2, 3.6);
    addFx(sp, life, (f, k, dt) => { sp.position.addScaledVector(v, dt); v.multiplyScalar(1 - dt * 0.4); sp.scale.setScalar(s0 * (1 + k * 2.5)); sp.material.opacity = (ours ? 0.22 : 0.35) * Math.min(1, k * 8) * (1 - k); sp.material.rotation += dt * 0.2; });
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
function impact(p, n) {
  dust(p.clone().addScaledVector(n, 0.03), 0.35); splinters(p, n, 6, chipM, 0.025); sfx('wood', 0.5, rnd(0.9, 1.2));
  // a bullet hole that stays
  const d = sprite('scorch_01', 0x111111, THREE.NormalBlending, 0.85); d.position.copy(p).addScaledVector(n, 0.01); d.scale.setScalar(0.06); scene.add(d);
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
function breakIt(b, p, sx, sy) {
  b.alive = false; b.g.visible = false;
  const c = b.box.getCenter(new THREE.Vector3());
  splinters(c, new THREE.Vector3(0, 0.6, 0.5), 22, glassM, 0.035); sfx('glass1', 0.9, rnd(0.92, 1.08));
  if (b.kind === 'lamp') { const l = lampLights.find(x => x.p === b.g); if (l) { l.dead = true; l.L.intensity = 0; l.s.visible = false; } sparks(c, 16); }
  else for (let i = 0; i < 5; i++) { const sp = sprite('smoke_04', 0xc8a050, THREE.NormalBlending, 0); sp.position.copy(c); const v = new THREE.Vector3(rnd(-1, 1), rnd(0.5, 2), rnd(-0.5, 1)); addFx(sp, 0.6, (f, k, dt) => { v.y -= 6 * dt; sp.position.addScaledVector(v, dt); sp.scale.setScalar(0.12 + k * 0.2); sp.material.opacity = 0.6 * (1 - k); }); }
  const pts = 100 * game.combo; game.score += pts; hud.score(); popup(sx, sy - 20, `${pts}`);
}
function detach(obj) { const m = obj.matrixWorld.clone(); scene.attach(obj); return m; }
function flyGun(e, dir) {
  const g = e.gun; scene.attach(g); const v = dir.clone().multiplyScalar(-1.2).add(new THREE.Vector3(rnd(-1.5, 1.5), 3.2, 0)); const w = new THREE.Vector3(rnd(-6, 6), rnd(-14, 14), rnd(-20, 20));
  addFx(g, 3, (f, k, dt) => { if (g.position.y > 0.05) { v.y -= 9.8 * dt; g.position.addScaledVector(v, dt); g.rotation.x += w.x * dt; g.rotation.y += w.y * dt; g.rotation.z += w.z * dt; } else { g.position.y = 0.04; if (!f.landed) { f.landed = 1; sfx('metal1', 0.5, 1.2); } } });
  fx[fx.length - 1].keep = true;
}
function dropGun(e) {
  const g = e.gun; setTimeout(() => { if (g.parent === scene) return; scene.attach(g); const v = new THREE.Vector3(rnd(-0.5, 0.5), 0.5, rnd(-0.3, 0.3)); addFx(g, 3, (f, k, dt) => { if (g.position.y > 0.04) { v.y -= 9.8 * dt; g.position.addScaledVector(v, dt); g.rotation.z += 6 * dt; } else g.position.y = 0.04; }); fx[fx.length - 1].keep = true; }, 350);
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
  combo() { $('combo').textContent = game.combo > 1 ? `x${game.combo} combo` : ''; },
  cyl(spin) {
    let s = '<circle r="46" fill="#2a1d14" stroke="#D4A940" stroke-width="3"/><circle r="9" fill="#120d09"/>';
    for (let i = 0; i < T.rounds; i++) { const a = i / T.rounds * Math.PI * 2 - Math.PI / 2, x = Math.cos(a) * 28, y = Math.sin(a) * 28; s += i < player.rounds ? `<circle cx="${x}" cy="${y}" r="11" fill="#c9a24a" stroke="#6b4d18" stroke-width="3"/><circle cx="${x}" cy="${y}" r="4" fill="#8a6a2a"/>` : `<circle cx="${x}" cy="${y}" r="11" fill="#0b0806" stroke="#5a4a38" stroke-width="2"/>`; }
    const el = $('cyl'); el.innerHTML = s; el.style.transform = `rotate(${(T.rounds - player.rounds) * 60}deg)`;
  },
  reload(on) { $('reload').classList.toggle('on', on); },
  stamp(on) { $('stamp').classList.toggle('on', on); },
};
function popup(x, y, text, cls = '') { const d = document.createElement('div'); d.className = 'pop ' + cls; d.textContent = text; d.style.left = x + 'px'; d.style.top = y + 'px'; $('hud').appendChild(d); setTimeout(() => d.remove(), 1000); }
// Virtua Cop lock-on rings: a ring closing in on the man who is about to fire, green to yellow to red
function drawRings() {
  const w = rc.width, h = rc.height, k = DPR; rx.clearRect(0, 0, w, h);
  for (const e of enemies) {
    if (!e.alive || e.state !== 'aim') continue;
    const c = e.bones.Spine02.getWorldPosition(new THREE.Vector3()).project(camera); if (c.z > 1) continue;
    const x = (c.x * 0.5 + 0.5) * w, y = (-c.y * 0.5 + 0.5) * h, p = clamp(e.ring, 0, 1);
    const R = lerp(Math.min(w, h) * 0.2, Math.min(w, h) * 0.045, p * p * (3 - 2 * p));
    const col = p < 0.45 ? '#5fd35a' : p < 0.75 ? '#f2d03b' : '#ff3b2a';
    rx.lineWidth = (p > 0.75 ? 5 : 3.5) * k; rx.strokeStyle = col; rx.shadowColor = '#000'; rx.shadowBlur = 6 * k;
    rx.beginPath(); rx.arc(x, y, R, 0, Math.PI * 2); rx.stroke();
    // four brackets that turn as it closes
    const a0 = p * Math.PI; rx.lineWidth = 3 * k;
    for (let i = 0; i < 4; i++) { const a = a0 + i * Math.PI / 2; rx.beginPath(); rx.arc(x, y, R + 9 * k, a - 0.25, a + 0.25); rx.stroke(); }
    if (p > 0.75 && (game.t * 10 | 0) % 2) { rx.fillStyle = col; rx.font = `${14 * k}px Rye`; rx.textAlign = 'center'; rx.fillText('!', x, y - R - 14 * k); }
  }
}

// ---------- input: light gun / mouse (absolute pointer, never pointer lock), touch, keyboard ----------
const cross = $('cross');
function setAim(x, y) { aim.x = x; aim.y = y; cross.style.transform = `translate(${x}px,${y}px)`; }
function offscreen(x, y) { return x <= 2 || y <= 2 || x >= innerWidth - 3 || y >= innerHeight - 3; }
addEventListener('contextmenu', e => e.preventDefault());
addEventListener('pointermove', e => { if (DEMO) return; setAim(e.clientX, e.clientY); aim.out = offscreen(e.clientX, e.clientY); });
document.addEventListener('pointerleave', () => { aim.out = true; });
document.addEventListener('pointerenter', () => { aim.out = false; });
addEventListener('pointerdown', e => {
  if (AC.state !== 'running') AC.resume(); startMusic();
  if (DEMO) return;
  if (e.target === $('cover')) return;
  if (e.pointerType !== 'touch') setAim(e.clientX, e.clientY);
  if (e.button === 2) { reload(); return; }                      // right click / second gun button
  if (e.button === 1) { player.coverWant = true; return; }        // middle button / pedal mapped as middle
  if (aim.out || offscreen(e.clientX, e.clientY)) { aim.down = true; aim.outT = 0; reload(); return; }   // shoot off-screen: reload; keep holding: cover
  shoot(e.clientX, e.clientY);
});
addEventListener('pointerup', e => { aim.down = false; if (e.button === 1) player.coverWant = false; });
addEventListener('keydown', e => { if (e.code === 'Space') player.coverWant = true; if (e.code === 'KeyR') reload(); });
addEventListener('keyup', e => { if (e.code === 'Space') player.coverWant = false; });
const cv = $('cover');
cv.addEventListener('pointerdown', e => { e.stopPropagation(); player.coverWant = true; cv.classList.add('on'); });
const coverUp = () => { player.coverWant = false; cv.classList.remove('on'); };
cv.addEventListener('pointerup', coverUp); cv.addEventListener('pointercancel', coverUp); cv.addEventListener('pointerleave', coverUp);

// ---------- the demo bot (style-frame capture and the Showcase card) ----------
const bot = { tx: innerWidth / 2, ty: innerHeight * 0.45, cool: 0, duckT: 0, plan: new Map(), justice: 0 };
function botThink(dt) {
  bot.cool -= dt;
  if (bot.duckT > 0) { bot.duckT -= dt; player.coverWant = true; if (bot.duckT <= 0) player.coverWant = false; return; }
  if (player.rounds <= 0) { bot.duckT = 0.55; return; }
  const live = enemies.filter(e => e.alive && e.g.visible && (e.state === 'aim' || e.state === 'settle' || e.state === 'recover' || e.state === 'react'));
  if (!live.length) {
    // between men: pick off a bottle
    const b = breakables.find(b => b.alive && b.kind === 'glass' && b.g.position.z > -1);
    if (b && bot.cool < -0.6 && game.areaT > 0.2 && !game.cleared) { const c = b.box.getCenter(new THREE.Vector3()).project(camera); bot.tx = (c.x * .5 + .5) * innerWidth; bot.ty = (-c.y * .5 + .5) * innerHeight; if (Math.hypot(aim.x - bot.tx, aim.y - bot.ty) < 6) { shoot(aim.x, aim.y); bot.cool = 0.5; } }
    moveAim(dt); return;
  }
  live.sort((a, b) => b.ring - a.ring); const e = live[0];
  // too late to make it: duck under a red ring the bot isn't already on
  if (e.ring > 0.86 && Math.hypot(aim.x - bot.tx, aim.y - bot.ty) > 20) { bot.duckT = 0.6; return; }
  // two men drawing at once: take cover under the first shot (it splinters the bar), then come up firing
  const aiming = live.filter(x => x.state === 'aim');
  if (aiming.length >= 2 && aiming[1].ring > 0.5 && !bot.ducked) { bot.ducked = true; bot.duckT = 1.0; return; }
  if (!bot.plan.has(e)) bot.plan.set(e, bot.justice++ % 3 === 0 ? 'gun' : e.w.enter === 'rise' ? 'head' : pick(['head', 'chest', 'chest']));   // a man in cover: his head
  const zone = bot.plan.get(e);
  const p = zone === 'gun' ? e.gun.getWorldPosition(new THREE.Vector3()).lerp(e.muzzle.getWorldPosition(new THREE.Vector3()), 0.45) : e.bones[zone === 'head' ? 'Head' : 'Spine02'].getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, zone === 'head' ? 0.08 : 0, 0));
  const s = p.project(camera); bot.tx = (s.x * .5 + .5) * innerWidth; bot.ty = (-s.y * .5 + .5) * innerHeight;
  moveAim(dt);
  if (Math.hypot(aim.x - bot.tx, aim.y - bot.ty) < 5 && bot.cool <= 0 && e.state !== 'react' && player.cover < 0.1 && (e.ring > 0.3 || e.state !== 'aim')) { shoot(aim.x, aim.y); bot.cool = 0.38; }
}
function moveAim(dt) { const k = 1 - Math.exp(-dt * 7); setAim(aim.x + (bot.tx - aim.x) * k, aim.y + (bot.ty - aim.y) * k); if (Math.hypot(aim.x - bot.tx, aim.y - bot.ty) < 1.5) setAim(bot.tx, bot.ty); }

// ---------- motes in the lamplight ----------
let motes;
function makeMotes() {
  const n = 700, pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) { pos[i * 3] = rnd(-6.5, 6.5); pos[i * 3 + 1] = rnd(0.2, 4.4); pos[i * 3 + 2] = rnd(-13.5, -0.5); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const cv = document.createElement('canvas'); cv.width = cv.height = 32; const x = cv.getContext('2d'); const gr = x.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,230,190,1)'); gr.addColorStop(1, 'rgba(255,230,190,0)'); x.fillStyle = gr; x.fillRect(0, 0, 32, 32);
  motes = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.025, map: new THREE.CanvasTexture(cv), transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xffd9a0 }));
  scene.add(motes);
}

// ---------- area flow ----------
function startArea() {
  game.areaT = 0; game.cleared = false; game.dead = 0; hud.stamp(false); game.slowTarget = 1;
  const wave = game.wave++ % 2 ? WAVE2 : WAVE;
  wave.forEach((w, i) => spawn(enemies[i], w));
  enemies.forEach(e => { e.hatGone = false; e.gaveUp = false; e.armed = true; e.holder.add(e.gun); e.gun.position.set(0, 0.07, 0.02); e.gun.rotation.set(0, Math.PI, 0); e.gun.scale.setScalar(1); play(e, 'P Pistol Idle', { fade: 0 }); });
  for (const b of breakables) { b.alive = true; b.g.visible = true; }
  for (const l of lampLights) { l.dead = false; l.s.visible = true; }
  bot.plan.clear(); bot.ducked = false;
}

// ---------- main loop ----------
let last = performance.now();
function tick(dtReal) {
  dtReal = Math.min(dtReal, 0.05);
  if (game.stop > 0) { game.stop -= dtReal; return; }
  game.slow = lerp(game.slow, game.slowTarget, 1 - Math.exp(-dtReal * 6));
  const dt = dtReal * game.slow;
  game.t += dtReal; game.areaT += dt; game.u.value = game.t;
  if (DEMO) botThink(dtReal);
  // cover: hold to stay down (pedal, Space, middle button, the touch pad, or keep the trigger held off-screen)
  if (aim.down && aim.out) { aim.outT += dtReal; if (aim.outT > 0.3) player.coverWant = true; } else if (aim.outT > 0.3 && !aim.down) { aim.outT = 0; player.coverWant = false; }
  const was = player.cover; player.cover = clamp(player.cover + (player.coverWant ? 1 : -1) * dtReal / T.coverTime, 0, 1);
  if (was < 0.5 && player.cover >= 0.5) { reload(true); duckF.frequency.setTargetAtTime(900, AC.currentTime, 0.05); }
  if (was >= 0.5 && player.cover < 0.5) duckF.frequency.setTargetAtTime(20000, AC.currentTime, 0.05);
  player.invuln = Math.max(0, player.invuln - dt);
  for (const e of enemies) updateEnemy(e, dt);
  for (const d of doors) { let near = 0; for (const e of enemies) if (e.g.visible && Math.abs(e.g.position.z - ROOM.z0) < 1 && Math.abs(e.g.position.x - (d.piv.position.x + d.sd * 0.55)) < 1.6) near = 1; d.open = lerp(d.open, near, 1 - Math.exp(-dt * (near ? 9 : 2.5))); d.piv.rotation.y = d.sd * (-0.12 - d.open * 1.2 + Math.sin(game.t * 7) * 0.05 * d.open); }
  for (const L of flashPool) { L.userData.t = Math.max(0, L.userData.t - dt); L.intensity = 30 * L.userData.t / 0.07; }
  for (let i = fx.length - 1; i >= 0; i--) { const f = fx[i]; f.t += dt; const k = Math.min(1, f.t / f.life); f.up(f, k, dt); if (k >= 1 && !f.keep) { scene.remove(f.o); fx.splice(i, 1); } }
  for (const l of lampLights) if (!l.dead) { const fl = 0.88 + Math.sin(game.t * 9 + l.ph) * 0.05 + Math.sin(game.t * 23 + l.ph * 2) * 0.04; l.L.intensity = l.base * fl; l.s.material.opacity = fl; }
  if (motes) { const a = motes.geometry.attributes.position; for (let i = 0; i < a.count; i++) { let y = a.getY(i) + Math.sin(game.t * 0.3 + i) * 0.0008 + 0.0004; if (y > 4.5) y = 0.2; a.setY(i, y); } a.needsUpdate = true; }
  if (game.cleared) { game.clearT += dtReal; if (game.clearT > (DEMO ? 3.6 : 3.2)) startArea(); }
  // camera: eye height between standing and cover, recoil kick, hurt shake, a gentle breath sway
  const c = player.cover, ce = c * c * (3 - 2 * c);
  camera.position.lerpVectors(EYE.stand, EYE.duck, ce);
  player.kick = Math.max(0, player.kick - dtReal * 7); player.shake = Math.max(0, player.shake - dtReal * 2.2);
  const sh = player.shake * player.shake;
  camera.position.x += Math.sin(game.t * 1.1) * 0.006 + (Math.random() - 0.5) * sh * 0.06;
  camera.position.y += Math.sin(game.t * 1.7) * 0.004 + (Math.random() - 0.5) * sh * 0.05;
  const look = LOOK.clone(); look.y += player.kick * 0.25 - ce * 0.9; look.x += ce * 0.6;
  camera.lookAt(look); camera.rotateZ(ce * 0.05 + (Math.random() - 0.5) * sh * 0.02);
  camera.updateMatrixWorld(); camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
  game.hurt = Math.max(0, (game.hurt || 0) - dtReal * 1.6); grade.uniforms.hurt.value = game.hurt; grade.uniforms.t.value = game.t;
  grade.uniforms.slow.value = 1 - game.slow;
}
function render() { composer.render(); drawRings(); }
function frame(now) {
  requestAnimationFrame(frame);
  const dt = (now - last) / 1000; last = now;
  if (!MANUAL) { tick(dt); render(); }
}

// ---------- boot ----------
async function boot() {
  resize(); addEventListener('resize', resize);
  buildRoom(); makeMotes(); for (const L of flashPool) scene.add(L);
  await Promise.all([dressRoom(), loadSfx(), ...['deputy', 'pinkerton', 'sheriff'].map(async f => enemies.push(await makeMan(f)))]);
  enemies.sort((a, b) => ['deputy', 'pinkerton', 'sheriff'].indexOf(a.file) - ['deputy', 'pinkerton', 'sheriff'].indexOf(b.file));
  // the second wave reuses the same three men in new places
  WAVE2.forEach(w => { const i = enemies.findIndex(e => e.file === w.file); w.slot = i; });
  const order = WAVE2.map(w => w.slot); WAVE2.sort((a, b) => a.slot - b.slot);
  hud.lives(); hud.score(); hud.cyl(); setAim(innerWidth / 2, innerHeight * 0.45);
  scene.updateMatrixWorld(true);   // everything placed, so rays see it even before the first frame renders
  // warm-up: make one of every effect and compile, so the first shot, first glass and first Justice Shot don't stall a frame
  { const p = new THREE.Vector3(0, 1.2, -5), n = new THREE.Vector3(0, 0, 1);
    muzzleFlash(p, 0.5); smokePuff(p, 0.3); dust(p, 0.3); splinters(p, n, 2); splinters(p, n, 2, glassM, 0.03); splinters(p, n, 2, bloodM, 0.02); sparks(p, 2); blood(p, n, 1);
    const d = sprite('scorch_01', 0x111111); d.position.copy(p); scene.add(d); fx.push({ o: d, t: 0, life: 0, up() {} });
    for (const f of fx) f.o.visible = true; }
  // the lawmen too: a man's textures only reach the GPU the first time he is drawn (a 150 ms stall as he steps out)
  enemies.forEach((e, i) => { e.g.visible = true; e.g.position.set(-1.5 + i * 1.5, 0, -5); });
  camera.position.copy(EYE.stand); camera.lookAt(LOOK); camera.updateMatrixWorld();
  renderer.compile(scene, camera); composer.render();
  for (const f of fx) scene.remove(f.o); fx.length = 0;
  enemies.forEach(e => { e.g.visible = false; });
  startArea();
  $('load').style.opacity = 0; setTimeout(() => $('load').remove(), 700);
  window.__dm = { solids, breakables, tick, render, game, player, enemies, aim, setAim, shoot, reload, camera, renderer, ready: true };
  requestAnimationFrame(frame);
}
boot().catch(e => { $('load').innerHTML = 'Load Error<small>' + e.message + '</small>'; console.error(e); });
