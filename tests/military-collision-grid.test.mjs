import assert from 'node:assert/strict';
import {test} from 'node:test';
import * as THREE from '../vendor/three.module.min.js';
import {createScenery} from '../areas/military-base/scenery.js';
import {createCollisionGrid} from '../core/collision-grid.js';
import {PLAYER_RADIUS,overlaps,walkElevation,floorHeight} from '../core/movement.js';
test('military rotated static and moving footprints preserve player collision',()=>{
 const scene=new THREE.Scene(),kit=createScenery(THREE,scene,undefined,PLAYER_RADIUS);
 const fixed=new THREE.Group(),vehicle=new THREE.Group();
 scene.add(fixed,vehicle);fixed.position.set(-9,0,0);fixed.rotation.y=.7;
 kit.solid(fixed,0,0,3,5,2);
 const sync=kit.movingSolid(vehicle,0,0,3,5,2);
 const grid=createCollisionGrid(kit.obstacles,{radius:PLAYER_RADIUS});
 assert.equal(grid.staticIndexed,1);assert.equal(grid.dynamicIndexed,1);
 const full={obstacles:kit.obstacles}, indexed={...full,collisionGrid:grid};
 for(const [x,z,yaw] of [[0,0,0],[8.1,-8.2,.8],[-17,12,1.6]]){
  vehicle.position.set(x,0,z);vehicle.rotation.y=yaw;sync();grid.refreshDynamic();
  for(let px=-22;px<=14;px+=.5)for(let pz=-14;pz<=16;pz+=.5){
   for(const o of kit.obstacles)if(overlaps(o,px,pz))assert.ok(grid.query(px,pz).includes(o));
   assert.equal(walkElevation(indexed,{x:px,z:pz},px,pz,0,true),walkElevation(full,{x:px,z:pz},px,pz,0,true));
   assert.equal(floorHeight(indexed,px,pz,3),floorHeight(full,px,pz,3));
  }
 }
 sync(false);grid.refreshDynamic();
 assert.equal(sync.obstacle.height,-Infinity);
});
