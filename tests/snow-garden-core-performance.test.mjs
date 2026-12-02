import assert from 'node:assert/strict';
import {test} from 'node:test';
import * as THREE from '../vendor/three.module.min.js';
import {addSnowTerrain} from '../areas/snow-basin/terrain.js';
import {createTerrain,drawTerrain} from '../areas/flower-garden/garden-terrain.js';
import {createCollisionGrid} from '../core/collision-grid.js';
import {overlaps,PLAYER_RADIUS} from '../core/movement.js';
test('chunked terrain retains ground height and valid material groups',()=>{
 for(const kind of ['snow','garden']){
  const scene=new THREE.Scene();
  let height;
  if(kind==='snow')height=addSnowTerrain(THREE,scene,64,64).getGroundHeight;
  else {const terrain=createTerrain(48,48);drawTerrain(THREE,scene,terrain);height=terrain.getTerrainHeight;}
  assert.ok(scene.children.length>1);
  const ray=new THREE.Raycaster();
  for(let x=-15;x<=15;x+=2.3)for(let z=-15;z<=15;z+=2.1){
   ray.set(new THREE.Vector3(x,100,z),new THREE.Vector3(0,-1,0));
   const hits=ray.intersectObjects(scene.children);
   assert.ok(hits.length);
   assert.ok(Math.abs(hits[0].point.y-height(x,z))<.001);
  }
 }
});
test('fixed hinge envelope preserves exact rotating gate collision',()=>{
 let angle=0;const span=1.64,reach=span+.085;
 const obstacle={left:-reach,right:reach,front:-reach,back:reach,staticCollision:true,height:1.2,
 touches(x,z){const u=x*Math.cos(angle)-z*Math.sin(angle),v=x*Math.sin(angle)+z*Math.cos(angle);
 return Math.hypot(Math.max(0,-u,u-span),Math.max(0,Math.abs(v)-.085))<PLAYER_RADIUS;}};
 const grid=createCollisionGrid([obstacle]);
 for(angle=0;angle<=Math.PI/2;angle+=.1)for(let x=-3;x<=3;x+=.1)for(let z=-3;z<=3;z+=.1)
 if(overlaps(obstacle,x,z))assert.ok(grid.query(x,z).includes(obstacle));
});
