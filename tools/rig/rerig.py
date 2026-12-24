"""Give a 24-bone Meshy character the 52-bone skeleton of one of our Mixamo-rigged men, fitted to his own joints, so he can play their clips and hold a gun.
   python rerig.py CHARACTER.glb DONOR.glb OUT.glb      (both files must be uncompressed; needs numpy)
   Body weights are his own. Finger weights are copied from the donor's hand, matched by position inside the hand."""
import json, struct, sys, numpy as np
def load(p):
    b = open(p, 'rb').read(); L = struct.unpack('<I', b[12:16])[0]; return json.loads(b[20:20 + L]), b[28 + L:]
DT = {5126: np.float32, 5121: np.uint8, 5123: np.uint16, 5125: np.uint32}; NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}
def acc(j, B, i):
    a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; n = NC[a['type']]; dt = np.dtype(DT[a['componentType']]); st = v.get('byteStride') or n * dt.itemsize; o = v.get('byteOffset', 0) + a.get('byteOffset', 0)
    return np.stack([np.frombuffer(B, dt, a['count'], 0) if False else np.ndarray((a['count'],), dt, B, o + k * dt.itemsize, (st,)) for k in range(n)], 1).copy()
def skin(j, B):
    s = j['skins'][0]; names = [j['nodes'][i]['name'] for i in s['joints']]; ibm = acc(j, B, s['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1).astype(float)
    return names, dict(zip(names, np.linalg.inv(ibm)))
def rot(M): R = M[:3, :3].copy(); return R / np.linalg.norm(R, axis=0)
def between(a, b):
    a = a / np.linalg.norm(a); b = b / np.linalg.norm(b); v = np.cross(a, b); c = a @ b; K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]]); return np.eye(3) + K + K @ K / (1 + c)
def quat(R):
    w = np.sqrt(max(0, 1 + R[0, 0] + R[1, 1] + R[2, 2])) / 2; x = np.sqrt(max(0, 1 + R[0, 0] - R[1, 1] - R[2, 2])) / 2; y = np.sqrt(max(0, 1 - R[0, 0] + R[1, 1] - R[2, 2])) / 2; z = np.sqrt(max(0, 1 - R[0, 0] - R[1, 1] + R[2, 2])) / 2
    return [float(np.copysign(x, R[2, 1] - R[1, 2])), float(np.copysign(y, R[0, 2] - R[2, 0])), float(np.copysign(z, R[1, 0] - R[0, 1])), float(w)]
cj, cB = load(sys.argv[1]); dj, dB = load(sys.argv[2])
cn, cM = skin(cj, cB); dn, dM = skin(dj, dB); cp = cj['meshes'][0]['primitives'][0]; dp = dj['meshes'][0]['primitives'][0]
cV = acc(cj, cB, cp['attributes']['POSITION']).astype(float); dV = acc(dj, dB, dp['attributes']['POSITION']).astype(float)
print('mesh', cV.min(0).round(2), cV.max(0).round(2), '| donor', dV.min(0).round(2), dV.max(0).round(2))
P = {n: cM[n][:3, 3] for n in cn}; D = {n: dM[n][:3, 3] for n in dn}
for n in ['Hips', 'LeftArm', 'LeftHand', 'RightHand', 'LeftFoot', 'LeftToeBase', 'Head']: print(n, P[n].round(3), D[n].round(3))
nodes = dj['nodes']; idx = {nodes[i]['name']: i for i in dj['skins'][0]['joints']}; par = {}
for i, n in enumerate(nodes):
    for c in n.get('children', []): par[nodes[c].get('name')] = n.get('name')
MAIN = {'Hips': 'Spine02', 'Spine02': 'Spine01', 'Spine01': 'Spine', 'Spine': 'neck', 'neck': 'Head'}
for s in ('Left', 'Right'): MAIN.update({s + 'Shoulder': s + 'Arm', s + 'Arm': s + 'ForeArm', s + 'ForeArm': s + 'Hand', s + 'UpLeg': s + 'Leg', s + 'Leg': s + 'Foot', s + 'Foot': s + 'ToeBase'})
def wts(j, B, p, names):
    J = acc(j, B, p['attributes']['JOINTS_0']); W = acc(j, B, p['attributes']['WEIGHTS_0']).astype(float); F = np.zeros((len(J), len(names)))
    for k in range(4): np.add.at(F, (np.arange(len(J)), J[:, k]), W[:, k])
    return F / F.sum(1, keepdims=True)
cW = wts(cj, cB, cp, cn); dW = wts(dj, dB, dp, dn); scale = np.linalg.norm(dM['Hips'][:3, 0])
Q = {}; NP = {}
for n in dn:
    if n in P: NP[n] = P[n]
hands = {}
for s in ('Left', 'Right'):
    h = s + 'Hand'; f = [k for k, n in enumerate(dn) if n.startswith(h)]; a = cV[cW[:, cn.index(h)] > .6]; b = dV[dW[:, f].sum(1) > .6]; hands[h] = (a.mean(0) - P[h], b.mean(0) - D[h])
for n in dn:
    if n in MAIN: Q[n] = between(D[MAIN[n]] - D[n], P[MAIN[n]] - P[n]) @ rot(dM[n])
    elif n in hands: Q[n] = between(hands[n][1], hands[n][0]) @ rot(dM[n])
    elif n in P: Q[n] = rot(dM[n])
# fingers ride in the hand's own frame, scaled to his hand
for s in ('Left', 'Right'):
    h = s + 'Hand'; k = np.linalg.norm(hands[h][0]) / np.linalg.norm(hands[h][1]); X = Q[h] @ rot(dM[h]).T; print(h, 'size', round(k, 2))
    for n in dn:
        if n.startswith(h) and n != h: NP[n] = P[h] + X @ (D[n] - D[h]) * k; Q[n] = X @ rot(dM[n])
    f = [i for i, n in enumerate(dn) if n.startswith(h)]; a = np.where(cW[:, cn.index(h)] > .05)[0]; b = np.where(dW[:, f].sum(1) > .3)[0]
    A = (cV[a] - P[h]) @ X / k; Bv = dV[b] - D[h]; hands[h] = (a, [b[np.argsort(((Bv - q) ** 2).sum(1))[:4]] for q in A], f)
nW = np.zeros((len(cV), len(dn)))
for i, n in enumerate(cn): nW[:, dn.index(n if n in dn else 'Head')] += cW[:, i]
for h, (a, near, f) in hands.items():
    for v, q in zip(a, near): r = dW[q][:, f].mean(0); w = nW[v, dn.index(h)]; nW[v, dn.index(h)] = 0; nW[v, f] += w * r / r.sum()
o = np.argsort(-nW, 1)[:, :4]; w4 = np.take_along_axis(nW, o, 1); w4 /= w4.sum(1, keepdims=True)
# new bind pose, and each bone's rest place inside its parent
arm = next(n for n in nodes if n.get('name') == 'Armature'); q = arm.get('rotation', [0, 0, 0, 1]); x, y, z, w = q
aR = np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])
ibm = []; hip0 = np.array(nodes[idx['Hips']]['translation'])
for n in dn:
    M = np.eye(4); M[:3, :3] = Q[n] * scale; M[:3, 3] = NP[n]; ibm.append(np.linalg.inv(M).T.astype(np.float32)); p = par[n]; pr, pp = (Q[p], NP[p]) if p in Q else (aR, np.zeros(3))
    nd = nodes[idx[n]]; nd['translation'] = [float(v) for v in pr.T @ (NP[n] - pp) / scale]; nd['rotation'] = quat(pr.T @ Q[n]); nd.pop('matrix', None)
hk = float(P['Hips'][1] / D['Hips'][1]); print('hips x', round(hk, 4))
# write: the donor's file with his mesh, pictures, skeleton; donor clips kept (hips scaled)
out = {k: dj[k] for k in ('asset', 'scene', 'scenes', 'nodes', 'skins', 'animations', 'samplers') if k in dj}; bufs = []; views = []; accs = []
def view(data, **kw):
    off = sum(len(b) for b in bufs); data += b'\0' * (-len(data) % 4); bufs.append(data); views.append(dict(buffer=0, byteOffset=off, byteLength=len(data), **kw)); return len(views) - 1
def put(a, ct, ty, mm=False, tgt=None):
    a = np.ascontiguousarray(a); r = dict(bufferView=view(a.tobytes(), **({'target': tgt} if tgt else {})), componentType=ct, count=len(a), type=ty)
    if mm: r.update(min=[float(v) for v in a.reshape(len(a), -1).min(0)], max=[float(v) for v in a.reshape(len(a), -1).max(0)])
    accs.append(r); return len(accs) - 1
at = cp['attributes']; g = lambda k: acc(cj, cB, at[k]).astype(np.float32); I = acc(cj, cB, cp['indices'])
prim = dict(mode=4, material=0, indices=put(I.astype(np.uint16) if len(cV) < 65536 else I.astype(np.uint32), 5123 if len(cV) < 65536 else 5125, 'SCALAR', tgt=34963), attributes=dict(POSITION=put(g('POSITION'), 5126, 'VEC3', True, 34962), NORMAL=put(g('NORMAL'), 5126, 'VEC3', tgt=34962), TEXCOORD_0=put(g('TEXCOORD_0'), 5126, 'VEC2', tgt=34962), JOINTS_0=put(o.astype(np.uint8), 5121, 'VEC4', tgt=34962), WEIGHTS_0=put(w4.astype(np.float32), 5126, 'VEC4', tgt=34962)))
out['meshes'] = [dict(name='char1', primitives=[prim])]; out['skins'][0]['inverseBindMatrices'] = put(np.stack(ibm).reshape(-1, 16), 5126, 'MAT4')
memo = {}
for a in out.get('animations', []):
    hip = {c['sampler'] for c in a['channels'] if c['target']['path'] == 'translation' and c['target'].get('node') == idx['Hips']}
    a['channels'] = [c for c in a['channels'] if c['target']['path'] == 'rotation' or c['target'].get('node') == idx['Hips'] and c['target']['path'] == 'translation']
    for k, s in enumerate(a['samplers']):
        for io in ('input', 'output'):
            key = (s[io], io == 'output' and k in hip); src = dj['accessors'][s[io]]
            if key not in memo: v = acc(dj, dB, s[io]); memo[key] = put(v * np.float32(hk) if key[1] else v, src['componentType'], src['type'], io == 'input')
            s[io] = memo[key]
mats = json.loads(json.dumps(cj['materials'][:1])); mats[0]['doubleSided'] = False; out['materials'] = mats; out['images'] = []; out['textures'] = json.loads(json.dumps(cj['textures'])); out['samplers'] = cj.get('samplers', [])
for im in cj['images']: v = cj['bufferViews'][im['bufferView']]; s = v.get('byteOffset', 0); out['images'].append(dict(mimeType=im['mimeType'], bufferView=view(cB[s:s + v['byteLength']])))
out['extensionsUsed'] = out['extensionsRequired'] = ['EXT_texture_webp']; out['accessors'] = accs; out['bufferViews'] = views; B = b''.join(bufs); out['buffers'] = [dict(byteLength=len(B))]
J = json.dumps(out, separators=(',', ':')).encode(); J += b' ' * (-len(J) % 4); open(sys.argv[3], 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(J) + len(B)) + struct.pack('<II', len(J), 0x4E4F534A) + J + struct.pack('<II', len(B), 0x4E4942) + B); print('wrote', sys.argv[3], (28 + len(J) + len(B)) // 1024, 'KB')
