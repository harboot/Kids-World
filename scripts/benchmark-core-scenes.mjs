import * as THREE from '../vendor/three.module.min.js';
import {createRabbitHillScene} from '../areas/flower-garden/rabbit-hill-scene.js';
import {createDuckPondScene} from '../areas/flower-garden/duck-pond-scene.js';
import {performance} from 'node:perf_hooks';
function stats(scene){
  let meshes=0,triangles=0,visibleMeshes=0,visibleTriangles=0;
  const geometries=new Set(),materials=new Set();
  scene.traverse(o=>{
    if(!o.isMesh)return;
    meshes++;const n=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.isInstancedMesh?o.count:1);
    triangles+=n;geometries.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])materials.add(m);
    let visible=true;for(let p=o;p;p=p.parent)if(!p.visible){visible=false;break;}
    if(visible){visibleMeshes++;visibleTriangles+=n;}
  });return {meshes,triangles,visibleMeshes,visibleTriangles,geometries:geometries.size,materials:materials.size};
}
for(const [id,build] of [['rabbit',createRabbitHillScene],['pond',createDuckPondScene]]){
  const builds=[],updates=[];let metrics;
  for(let cycle=0;cycle<5;cycle++){
    const start=performance.now(),r=build(THREE,{reducedMotion:()=>false});builds.push(performance.now()-start);metrics=stats(r.scene);
    for(let i=0;i<300;i++){const t=performance.now();r.update(1/60);updates.push(performance.now()-t);}
    const geometries=new Set(),materials=new Set();r.scene.traverse(o=>{if(o.geometry)geometries.add(o.geometry);if(o.material)for(const m of Array.isArray(o.material)?o.material:[o.material])materials.add(m);});
    for(const g of geometries)g.dispose();for(const m of materials)m.dispose();
  }
  const q=(a,p)=>a.sort((x,y)=>x-y)[Math.floor((a.length-1)*p)].toFixed(3);
  console.log(JSON.stringify({id,...metrics,buildMedian:q(builds,.5),updateMedian:q(updates,.5),updateP95:q(updates,.95)}));
}
