/* node tools/qa/pieces.mjs hd/covered_wagon 20 (from the repo root): the loose pieces of a one-mesh model and their boxes, to find wheels, doors or lids */
import fs from 'node:fs';import {pathToFileURL} from 'node:url';
const R=process.cwd()+'/';const {MeshoptDecoder:M}=await import(pathToFileURL(R+'lib/addons/libs/meshopt_decoder.module.js'));await M.ready;
const b=fs.readFileSync(R+'assets/models/'+process.argv[2]+'.glb'),L=b.readUInt32LE(12),j=JSON.parse(b.subarray(20,20+L)),B=b.subarray(28+L);
const views=j.bufferViews.map(v=>{const e=v.extensions&&v.extensions.EXT_meshopt_compression;if(!e)return B.subarray(v.byteOffset||0,(v.byteOffset||0)+v.byteLength);const o=new Uint8Array(e.count*e.byteStride);M.decodeGltfBuffer(o,e.count,e.byteStride,B.subarray(e.byteOffset||0,(e.byteOffset||0)+e.byteLength),e.mode,e.filter);return o});
const T={5120:[Int8Array,127],5121:[Uint8Array,255],5122:[Int16Array,32767],5123:[Uint16Array,65535],5125:[Uint32Array,1],5126:[Float32Array,1]},N={SCALAR:1,VEC3:3};
const acc=i=>{const a=j.accessors[i],v=j.bufferViews[a.bufferView],[C,q]=T[a.componentType],c=N[a.type],s=((v.extensions&&v.extensions.EXT_meshopt_compression)||v).byteStride||C.BYTES_PER_ELEMENT*c,d=views[a.bufferView],o=[];for(let k=0;k<a.count;k++){const p=new C(Uint8Array.from(d.subarray((a.byteOffset||0)+k*s,(a.byteOffset||0)+k*s+C.BYTES_PER_ELEMENT*c)).buffer);for(const x of p)o.push(a.normalized?x/q:x)}return o};
const p=j.meshes[0].primitives[0],P=acc(p.attributes.POSITION),I=acc(p.indices),n=P.length/3,key=new Map(),w=[];
for(let i=0;i<n;i++){const k=[0,1,2].map(c=>Math.round(P[i*3+c]*1000)).join();if(!key.has(k))key.set(k,key.size);w.push(key.get(k))}
const par=[...Array(key.size).keys()],f=x=>{while(par[x]!==x)x=par[x]=par[par[x]];return x};for(let t=0;t<I.length;t+=3)for(const k of[1,2]){const a=f(w[I[t]]),c=f(w[I[t+k]]);if(a!==c)par[c]=a}
const G=new Map();for(let i=0;i<n;i++){const r=f(w[i]);let g=G.get(r);if(!g)G.set(r,g={t:0,a:[9,9,9],b:[-9,-9,-9]});for(let c=0;c<3;c++){g.a[c]=Math.min(g.a[c],P[i*3+c]);g.b[c]=Math.max(g.b[c],P[i*3+c])}}
for(let t=0;t<I.length;t+=3)G.get(f(w[I[t]])).t++;
const all=[...G.values()];console.log(j.nodes[0],'pieces',all.length,'tris',I.length/3);const F=g=>g.t+' ['+g.a.map(x=>x.toFixed(3))+'] ['+g.b.map(x=>x.toFixed(3))+']';
console.log(all.sort((a,b)=>b.t-a.t).slice(0,+process.argv[3]||14).map(F).join('\n'));
