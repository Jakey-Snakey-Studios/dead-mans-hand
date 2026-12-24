/* Draws still scenery that shares a material as one mesh per material and per patch of ground, so the processor sends far fewer draws.
   The original pieces stay in the scene on layer 1: not drawn, but bullets, sight lines and physics still use them (a Raycaster needs layers.enable(1)).
   step() watches them: when a piece moves, hides, leaves or changes material, its batch goes and the pieces are drawn on their own again. */
import * as THREE from 'three';
const KEEP = ['position', 'normal', 'tangent', 'uv', 'uv1', 'uv2', 'color'];
/* the look's wear pattern follows each piece's own shape: batches carry that position along (w = 2), everything else works it out as before */
export function keepWear() {
  const a = 'vJss = position * vec3(length(jssM[0]), length(jssM[1]), length(jssM[2]));';
  for (const k of ['physical', 'standard']) { const s = THREE.ShaderLib[k];
    if (!s.vertexShader.includes(a)) { console.warn('still: the look changed, wear pattern not kept'); continue }
    s.vertexShader = s.vertexShader.replace('varying vec3 vJss;', 'attribute vec4 aJss;\nvarying vec3 vJss;').replace(a, a + '\n  if (aJss.w > 1.5) vJss = aJss.xyz;') }
}
/* a light that is off, or does not reach this spot, adds nothing: skip its shadow lookups and shading. Same picture */
export function skipDarkLights() {
  let c = THREE.ShaderChunk.lights_fragment_begin; const n0 = c.length;
  c = c.replace(/directLight\.color \*= \( directLight\.visible && receiveShadow \) \? (get(?:Point)?Shadow\([^;]*\)) : 1\.0;/g, 'if ( directLight.visible && receiveShadow ) directLight.color *= $1;');
  c = c.replace(/RE_Direct\( directLight,/g, 'if ( directLight.color.r + directLight.color.g + directLight.color.b > 0.0 ) RE_Direct( directLight,');
  if (c.length === n0) console.warn('still: light code not found'); THREE.ShaderChunk.lights_fragment_begin = c;
}
/* a copy of a batched piece (a mug knocked flying) is drawn on its own: without this it inherits the hidden layer and vanishes */
function shown(deep) { const c = this.constructor.prototype.clone.call(this, deep); c.layers.set(0); return c }
export function createStill({ scene, roots = [scene], skip = new Set(), cell = 14, maxVerts = 8000 }) {
  scene.updateMatrixWorld(true);
  const sets = new Map(), v = new THREE.Vector3(), n3 = new THREE.Matrix3(), m4 = new THREE.Matrix4(), inv = new THREE.Matrix4();
  for (const root of roots) { inv.copy(root.matrixWorld).invert();
    const walk = (o, chain) => {
      if (skip.has(o) || o !== root && roots.includes(o) || o.isLight || o.isSprite) return;
      const ch = o === root ? chain : [...chain, o];
      if (o.isMesh && !o.isSkinnedMesh && !o.isInstancedMesh && !o.isBatchedMesh && o.visible && !Array.isArray(o.material) && !o.material.transparent && o.frustumCulled && !o.customDepthMaterial
        && !Object.keys(o.geometry.morphAttributes).length && o.geometry.attributes.position.count <= maxVerts && o.geometry.drawRange.count === Infinity && o.layers.mask === 1 && (o.material.isMeshStandardMaterial || o.material.isMeshBasicMaterial || o.material.isMeshLambertMaterial)) {
        const g = o.geometry; m4.multiplyMatrices(inv, o.matrixWorld); if (!g.boundingSphere) g.computeBoundingSphere(); v.copy(g.boundingSphere.center).applyMatrix4(m4);
        const at = KEEP.filter(k => g.attributes[k]).map(k => k + g.attributes[k].itemSize).join();
        const key = [roots.indexOf(root), o.material.uuid, o.castShadow, o.receiveShadow, o.renderOrder, at, Math.round(v.x / cell), Math.round(v.z / cell)].join('|');
        if (!sets.has(key)) sets.set(key, { root, src: [] }); sets.get(key).src.push({ o, ch, m: m4.clone() }) }
      for (const c of o.children) walk(c, ch) };
    walk(root, []) }
  const L = []; let saved = 0;
  for (const { root, src } of sets.values()) { if (src.length < 2) continue;
    let nv = 0, ni = 0; for (const { o } of src) { const g = o.geometry; nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count }
    const g0 = src[0].o.geometry, A = {}, idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni), own = new Float32Array(nv * 4);
    for (const k of KEEP) if (g0.attributes[k]) A[k] = new Float32Array(nv * g0.attributes[k].itemSize);
    let b = 0, q = 0;
    for (const { o, m } of src) { const g = o.geometry, c = g.attributes.position.count, e = o.matrixWorld.elements, sx = Math.hypot(e[0], e[1], e[2]), sy = Math.hypot(e[4], e[5], e[6]), sz = Math.hypot(e[8], e[9], e[10]); n3.getNormalMatrix(m);
      for (const k in A) { const a = g.attributes[k], z = a.itemSize, T = A[k];
        for (let i = 0; i < c; i++) { const t = (b + i) * z;
          if (k === 'position') { v.fromBufferAttribute(a, i); own.set([v.x * sx, v.y * sy, v.z * sz, 2], (b + i) * 4); v.applyMatrix4(m); T[t] = v.x; T[t + 1] = v.y; T[t + 2] = v.z }
          else if (k === 'normal') { v.fromBufferAttribute(a, i).applyMatrix3(n3).normalize(); T[t] = v.x; T[t + 1] = v.y; T[t + 2] = v.z }
          else if (k === 'tangent') { v.fromBufferAttribute(a, i).transformDirection(m); T[t] = v.x; T[t + 1] = v.y; T[t + 2] = v.z; T[t + 3] = a.getW(i) }
          else for (let j = 0; j < z; j++) T[t + j] = a.getComponent(i, j) } }
      const N = g.index ? g.index.count : c, flip = m.determinant() < 0;
      for (let i = 0; i < N; i++) { const s = flip && i % 3 ? i + (i % 3 === 1 ? 1 : -1) : i; idx[q + i] = b + (g.index ? g.index.getX(s) : s) }
      b += c; q += N }
    const g = new THREE.BufferGeometry(); for (const k in A) g.setAttribute(k, new THREE.BufferAttribute(A[k], g0.attributes[k].itemSize)); g.setAttribute('aJss', new THREE.BufferAttribute(own, 4)); g.setIndex(new THREE.BufferAttribute(idx, 1)); g.computeBoundingSphere();
    const o0 = src[0].o, M = new THREE.Mesh(g, o0.material); M.castShadow = o0.castShadow; M.receiveShadow = o0.receiveShadow; M.renderOrder = o0.renderOrder; M.name = 'still'; M.raycast = () => {}; root.add(M);
    const W = new Map(); for (const { o, ch } of src) { o.layers.set(1); o.clone = shown; for (const c of ch) if (!W.has(c)) { const p = c.position, r = c.quaternion, s = c.scale; W.set(c, [p.x, p.y, p.z, r.x, r.y, r.z, r.w, s.x, s.y, s.z, c.parent, c.visible]) } }
    L.push({ M, src: src.map(s => s.o), mat: o0.material, W: [...W] }); saved += src.length - 1 }
  const same = (c, w) => { const p = c.position, r = c.quaternion, s = c.scale; return p.x === w[0] && p.y === w[1] && p.z === w[2] && r.x === w[3] && r.y === w[4] && r.z === w[5] && r.w === w[6] && s.x === w[7] && s.y === w[8] && s.z === w[9] && c.parent === w[10] && c.visible === w[11] };
  const api = { list: L, saved, split: [], step() {
    for (let i = L.length - 1; i >= 0; i--) { const b = L[i]; let bad = null; for (const [c, w] of b.W) if (!same(c, w)) { bad = c; break } if (!bad) for (const o of b.src) if (o.material !== b.mat) { bad = o; break }
      if (bad) { for (const o of b.src) { o.layers.set(0); delete o.clone } b.M.removeFromParent(); b.M.geometry.dispose(); L.splice(i, 1); api.split.push([b.src.length, b.mat.name || b.mat.id, bad.name || bad.type].join(' ')) } } } };
  return api;
}
