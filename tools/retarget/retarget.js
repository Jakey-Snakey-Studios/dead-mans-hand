async function retarget(GLB, FILES){const T=THREE;
 const MAP={Hips:'Hips',Spine:'Spine02',Spine1:'Spine01',Spine2:'Spine',Neck:'neck',Head:'Head'};
 for(const s of ['Left','Right']){for(const b of ['Shoulder','Arm','ForeArm','Hand','UpLeg','Leg','Foot','ToeBase'])MAP[s+b]=s+b}
 const CHILD={Hips:'Spine',Spine:'Spine1',Spine1:'Spine2',Spine2:'Neck',Neck:'Head',LeftShoulder:'LeftArm',LeftArm:'LeftForeArm',LeftForeArm:'LeftHand',RightShoulder:'RightArm',RightArm:'RightForeArm',RightForeArm:'RightHand',LeftUpLeg:'LeftLeg',LeftLeg:'LeftFoot',LeftFoot:'LeftToeBase',RightUpLeg:'RightLeg',RightLeg:'RightFoot',RightFoot:'RightToeBase'};
 /* 0.14: Mixamo auto-rigged outlaws have finger bones; carry them when both rigs have them */
 const FING=[]; for(const s of ['Left','Right'])for(const f of ['Thumb','Index','Middle','Ring','Pinky'])for(let i=1;i<=3;i++){const k=s+'Hand'+f+i; FING.push(k); MAP[k]=k; if(i<3) CHILD[k]=s+'Hand'+f+(i+1)}
 let ORD=null;
 const ORDER=['Hips','Spine','Spine1','Spine2','Neck','Head','LeftShoulder','LeftArm','LeftForeArm','LeftHand','RightShoulder','RightArm','RightForeArm','RightHand','LeftUpLeg','LeftLeg','LeftFoot','LeftToeBase','RightUpLeg','RightLeg','RightFoot','RightToeBase'];
 const h=await glb(GLB); const hs=h.scene; hs.updateMatrixWorld(true); const tb={}; hs.traverse(o=>{if(o.isBone)tb[o.name]=o});
 const rest={}; for(const n in tb) rest[n]=tb[n].quaternion.clone();
 const wq=o=>o.getWorldQuaternion(new T.Quaternion()), wp=o=>o.getWorldPosition(new T.Vector3());

 const clips=[], speeds={};
 let Qt0=null, Qs0=null, srcHipY=0, tgtHipY=0, tgtHip0=null;
 for(const f of FILES){ const s=await fbx('fbx/'+f+'.fbx'); const sb={}; s.traverse(o=>{if(o.isBone){const k=o.name.replace(/^mixamorig\d*:?/,'');sb[k]=o}}); if(!ORD) ORD=ORDER.concat(FING.filter(k=>tb[k]&&sb[k]));
  // source rest = the FBX node defaults (T-pose)
  s.updateMatrixWorld(true);
  if(!Qt0){ Qs0={}; for(const k of ORD) Qs0[k]=wq(sb[k]); srcHipY=wp(sb.Hips).y;
   // pose the target to the source rest by aligning each bone->child direction, top-down
   for(const n in tb) tb[n].quaternion.copy(rest[n]); hs.updateMatrixWorld(true);
   for(const k of ORD){ const c=CHILD[k]; if(!c) continue; const tB=tb[MAP[k]], tC=tb[MAP[c]];
     const sd=wp(sb[c]).sub(wp(sb[k])).normalize(), td=wp(tC).sub(wp(tB)).normalize();
     if(k==='Hips'){ continue }
     const r=new T.Quaternion().setFromUnitVectors(td,sd); const W=r.multiply(wq(tB)); const pw=wq(tB.parent); tB.quaternion.copy(pw.invert().multiply(W)); tB.updateMatrixWorld(true) }
   hs.updateMatrixWorld(true); Qt0={}; for(const k of ORD) Qt0[k]=wq(tb[MAP[k]]); tgtHipY=wp(tb.Hips).y; tgtHip0=tb.Hips.position.clone();
  }
  const clip=s.animations[0]; const mx=new T.AnimationMixer(s); const a=mx.clipAction(clip); a.play();
  const fps=30, N=Math.max(2,Math.round(clip.duration*fps)+1), times=[]; const qv={}, pv=[]; for(const k of ORD) qv[k]=[];
  const k2=tgtHipY/srcHipY; const hp=[];
  for(let i=0;i<N;i++){ const t=Math.min(clip.duration,i/fps); times.push(t); mx.setTime(Math.min(t,clip.duration-1e-3)); s.updateMatrixWorld(true);
   for(const k of ORD){ const tB=tb[MAP[k]]; const Wt=wq(sb[k]).multiply(Qs0[k].clone().invert()).multiply(Qt0[k]); const pw=wq(tB.parent); tB.quaternion.copy(pw.invert().multiply(Wt)); tB.updateMatrixWorld(true); qv[k].push(...tB.quaternion.toArray()) }
   hp.push(wp(sb.Hips)) }
  // hips: vertical bob and sway scaled to the hero; travel removed (in place), measured as the clip's speed
  const P0=hp[0], P1=hp[N-1], death=/death/i.test(f); speeds[f]=Math.hypot(P1.x-P0.x,P1.z-P0.z)*k2/clip.duration/ (1);
  const par=tb.Hips.parent; par.updateMatrixWorld(true); const inv=par.matrixWorld.clone().invert();
  for(let i=0;i<N;i++){ const u=i/(N-1); const p=hp[i]; let x=(p.x-(death?P0.x:P0.x+(P1.x-P0.x)*u))*k2, z=(p.z-(death?P0.z:P0.z+(P1.z-P0.z)*u))*k2, y=(p.y-srcHipY)*k2;
   if(death){ x=(p.x-P0.x)*k2*0.0; z=(p.z-P0.z)*k2*0.0 }
   const w=wp(tb.Hips); // target rest world of hips
   const v=new T.Vector3(x,y,z).applyMatrix4(new T.Matrix4().extractRotation(inv)); const sc=new T.Vector3(); par.matrixWorld.decompose(new T.Vector3(),new T.Quaternion(),sc); v.divide(sc).add(tgtHip0); pv.push(v.x,v.y,v.z) }
  const tracks=[new T.VectorKeyframeTrack('Hips.position',times,pv)]; for(const k of ORD) tracks.push(new T.QuaternionKeyframeTrack(MAP[k]+'.quaternion',times,qv[k]));
  const name='R '+f.replace(/\b\w/g,c=>c.toUpperCase()); const ac=new T.AnimationClip(name,clip.duration,tracks); ac.optimize(); clips.push(ac); speeds[name]=speeds[f]; delete speeds[f];
 }
 const js={clips:clips.map(c=>{const j=T.AnimationClip.toJSON(c); for(const t of j.tracks){t.times=t.times.map(v=>+v.toFixed(3)); t.values=t.values.map(v=>+v.toFixed(4))} return j}), speeds};
 return js}
