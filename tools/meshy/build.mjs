// usage: node build.mjs <assetDir> <outGlb>  -- merges rigged.glb + anim_*.glb (if rigged) else model.glb; textures -> 1024 webp
import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {textureCompress, dedup, prune, resample} from '@gltf-transform/functions';
import sharp from 'sharp'; import fs from 'fs'; import path from 'path';
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS);
const [dir,out]=process.argv.slice(2);
const rigged=fs.existsSync(path.join(dir,'rigged.glb'));
const doc=await io.read(path.join(dir, rigged?'rigged.glb':'model.glb'));
const root=doc.getRoot(); const buf=root.listBuffers()[0];
const report={clips:[],warn:[]};
if(rigged){
  root.listAnimations().forEach(a=>a.dispose());
  const byName=new Map(root.listNodes().map(n=>[n.getName(),n]));
  const order=f=>{const id=f.slice(5,-4);return id==='0'?-3:id==='walking'?-2:id==='running'?-1:+id||0};
  const files=fs.readdirSync(dir).filter(f=>/^anim_.*\.glb$/.test(f)).sort((a,b)=>order(a)-order(b));
  for(const f of files){
    const src=await io.read(path.join(dir,f));
    // sanity: rest transforms should match
    for(const n of src.getRoot().listNodes()){const b=byName.get(n.getName()); if(!b){report.warn.push(f+': missing node '+n.getName());continue}
      const d=Math.max(...n.getScale().map((v,i)=>Math.abs(v-b.getScale()[i])));if(d>1e-4)report.warn.push(f+': scale differs on '+n.getName());}
    for(const sa of src.getRoot().listAnimations()){
      let name=sa.getName().replace(/^Armature\|/,'').replace(/\|baselayer$/,'').replace(/_/g,' ');
      if(name==='walking man')name='Walk'; if(name==='running')name='Run';
      const a=doc.createAnimation(name);
      for(const ch of sa.listChannels()){
        const tn=byName.get(ch.getTargetNode()?.getName()); if(!tn)continue;
        const s=ch.getSampler();
        const inp=doc.createAccessor().setType(s.getInput().getType()).setArray(s.getInput().getArray().slice()).setBuffer(buf);
        const outp=doc.createAccessor().setType(s.getOutput().getType()).setArray(s.getOutput().getArray().slice()).setBuffer(buf);
        const ns=doc.createAnimationSampler().setInput(inp).setOutput(outp).setInterpolation(s.getInterpolation());
        a.addSampler(ns).addChannel(doc.createAnimationChannel().setTargetNode(tn).setTargetPath(ch.getTargetPath()).setSampler(ns));
      }
      report.clips.push(name+' '+(a.listChannels().length)+'ch');
    }
  }
}
await doc.transform(resample(), dedup(), prune(), textureCompress({encoder:sharp,targetFormat:'webp',resize:[1024,1024],quality:88}));
await io.write(out,doc);
console.log(JSON.stringify({out,rigged,size:fs.statSync(out).size,...report}));
