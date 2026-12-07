import {playPondSound,pondSounds} from './duck-pond-audio.js';

// One bounded, reusable petal pool per tree; no geometry or material allocation per frame.
export function createSakuraEffects(THREE,{scene,trees,playCue,reducedMotion=()=>false}){
  const count=30,geometry=new THREE.IcosahedronGeometry(1,0),dummy=new THREE.Object3D();
  const effects=trees.map((tree,i)=>{
    const material=new THREE.MeshLambertMaterial({color:0xffaacd,transparent:true,depthWrite:false});
    const mesh=new THREE.InstancedMesh(geometry,material,count);
    mesh.name='Falling sakura petals '+(i+1);mesh.visible=false;mesh.frustumCulled=false;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);scene.add(mesh);
    return {tree,mesh,time:0,origin:tree.position.clone()};
  });
  function pose(e){
    const {mesh,time,origin,tree}=e;
    mesh.visible=tree.visible&&time>0&&time<4;
    if(!mesh.visible)return;
    for(let i=0;i<count;i++){
      const t=Math.max(0,time-i%6*.13),a=i*2.399963,r=.35+(i%7)*.18;
      const y=Math.max(.09,2.6+(i%5)*.21-t*(.74+i%3*.11));
      dummy.position.set(origin.x+Math.cos(a)*r+.28*t+Math.sin(a+t*2)*.19,origin.y+y,origin.z+Math.sin(a)*r+.16*Math.cos(t*2+a));
      dummy.rotation.set(a+t*1.7,a+t*.7,a-t*1.4);
      const scale=t>0?(.075+(i%3)*.015)*Math.min(1,t*8):0;
      dummy.scale.set(scale,.035*scale/.09,scale*.72);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);
    }
    mesh.material.opacity=Math.min(1,(4-time)/1.35);mesh.instanceMatrix.needsUpdate=true;
  }
  return {tapTargets:effects.map((e,i)=>({id:'tap-pond-sakura-'+(i+1),sceneId:'duck-pond',object:e.tree,silent:true,onTap(){
    if(!e.tree.visible||e.time)return false;e.time=.001;e.origin.copy(e.tree.position);playPondSound(playCue,pondSounds.bloom(1),e.origin);pose(e);return true;
  }})),update(dt){for(const e of effects){if(!e.time)continue;e.time+=dt*(reducedMotion()?1.5:1);if(e.time>=4||!e.tree.visible)e.time=0;pose(e);}},
  reset(){for(const e of effects){e.time=0;pose(e);}},
  captureState(){return effects.map(e=>({time:e.time,origin:e.origin.toArray()}));},
  restoreState(state){for(const [i,e] of effects.entries()){e.time=state?.[i]?.time??0;if(state?.[i])e.origin.fromArray(state[i].origin);pose(e);}}};
}
