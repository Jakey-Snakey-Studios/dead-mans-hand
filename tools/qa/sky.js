/* why is the train sky black: jump to the riders, read the storm numbers and draw the sky with parts of the shader off */
const T=D.THREE,out=[];let t=0;while(D.game.area<10&&t++<60*200){D.player.lives=5;D.tick(1/60)}
for(let i=0;i<150;i++){D.player.lives=5;D.tick(1/60)}
const c=document.createElement('canvas');c.width=1280;c.height=1080;const x=c.getContext('2d');let n=0;const S=D.STORM.u;
const sky=[];D.scene.traverse(o=>{if(o.isMesh&&o.material.uniforms&&o.material.uniforms.sOn)sky.push(o)});
out.push(JSON.stringify(Object.fromEntries(Object.entries(S).map(([k,v])=>[k,String(v.value)]))),sky.map(o=>[o.visible,o.position.toArray().map(v=>v.toFixed(1)),o.material===sky[0].material,o.layers.mask,o.renderOrder,o.material.uniforms.gain.value]).join(' | '),'cam '+D.camera.position.toArray().map(v=>v.toFixed(1))+' far '+D.camera.far);
const shot=l=>{D.render();x.drawImage(D.renderer.domElement,n%2*640,(n/2|0)*360,640,360);x.fillStyle='#fff';x.fillText(l,n%2*640+8,(n/2|0)*360+14);n++};
shot('as is');S.sOn.value=0;shot('storm off');S.sOn.value=1;S.sFl.value=0;shot('no flash');const b=D.LOOK.bloom;if(b)b.enabled=false;shot('no bloom');if(b)b.enabled=true;D.scene.traverse(o=>{if(o.isPoints||o.isSprite||o.material&&o.material.transparent)o.visible=false});shot('no smoke');
return{out:out.join('\n'),images:{sky:c.toDataURL('image/jpeg',.9)}};
