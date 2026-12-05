import { performance } from 'node:perf_hooks';
import * as THREE from '../vendor/three.module.min.js';
import { areas } from '../game.js';
import { createWorldManager } from '../core/world-manager.js';

const percentile = (values, p) => [...values].sort((a,b)=>a-b)[Math.ceil(values.length*p)-1];
const ms = value => Number(value.toFixed(3));
function snapshot(scene) {
  let meshes=0, triangles=0, visibleMeshes=0, visibleTriangles=0;
  const geometries=new Set(), materials=new Set();
  scene.traverse(object=>{
    if(!object.isMesh)return;
    meshes++;
    const geometry=object.geometry;
    const count=Math.floor((geometry.index?.count??geometry.attributes.position.count)/3)*(object.isInstancedMesh?object.count:1);
    triangles+=count;
    geometries.add(geometry);
    for(const material of Array.isArray(object.material)?object.material:[object.material])materials.add(material);
    for(let node=object;node;node=node.parent)if(!node.visible)return;
    visibleMeshes++;visibleTriangles+=count;
  });
  return {meshes,triangles,visibleMeshes,visibleTriangles,geometries:geometries.size,materials:materials.size};
}

const results=[];
for(const [id,area] of Object.entries(areas)){
  for(let sceneIndex=0;sceneIndex<area.sceneCount;sceneIndex++){
    const build=[],update=[],unload=[];
    let metrics,sceneId;
    for(let cycle=0;cycle<5;cycle++){
      const camera=new THREE.PerspectiveCamera();
      const world=createWorldManager(THREE,{areas,camera,touch:true,services:{isPlaying:()=>true,reducedMotion:()=>false,playCue:()=>{}}});
      const start=performance.now();
      const visit=await world.load(id,{sceneIndex});
      build.push(performance.now()-start);
      if(!visit.sceneSession)throw new Error('Benchmark requires an independent scene');
      const {config}=visit.sceneSession.current;
      sceneId=config.id;
      metrics=snapshot(config.renderScene);
      camera.position.set(...config.position);
      camera.lookAt(...config.target);
      for(let i=0;i<60;i++)world.update(1/60,camera.position,1/60);
      for(let i=0;i<300;i++){
        const stamp=performance.now();
        world.update(1/60,camera.position,1/60);
        update.push(performance.now()-stamp);
      }
      const end=performance.now();
      world.unload();
      unload.push(performance.now()-end);
      if(world.active||camera.parent)throw new Error('Scene did not unload');
    }
    results.push({area:id,scene:sceneId,...metrics,cycles:5,updateSamples:update.length,
      buildMedianMs:ms(percentile(build,.5)),updateMedianMs:ms(percentile(update,.5)),updateP95Ms:ms(percentile(update,.95)),unloadMedianMs:ms(percentile(unload,.5))});
  }
}
console.log(JSON.stringify({method:'CPU-only Node.js scene graph; no WebGL draw calls, GPU frame time or FPS',node:process.version,results},null,2));
