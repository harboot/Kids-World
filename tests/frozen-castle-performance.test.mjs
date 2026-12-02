import assert from 'node:assert/strict';
import {test} from 'node:test';
import * as THREE from '../vendor/three.module.min.js';
import {createPalaceBuilder} from '../areas/frozen-castle/palace.js';
import {createCollisionGrid} from '../core/collision-grid.js';
import {walkElevation,floorHeight} from '../core/movement.js';
test('castle solids opt into static collision without changing movement',()=>{
 const scene=new THREE.Scene(),obstacles=[];
 const builder=createPalaceBuilder(THREE,scene,obstacles);
 builder.solid(-8,0,2,2,2);builder.solid(8,0,2,2,.15);
 const grid=createCollisionGrid(obstacles);
 assert.equal(grid.staticIndexed,2);
 const plain={obstacles},indexed={obstacles,collisionGrid:grid};
 for(const feet of [0,.2,2,3])for(let x=-12;x<=12;x+=.25){
  assert.equal(walkElevation(indexed,{x,z:0},x,0,feet,true),walkElevation(plain,{x,z:0},x,0,feet,true));
  assert.equal(floorHeight(indexed,x,0,feet),floorHeight(plain,x,0,feet));
 }
});
test('castle spatial batches preserve instance count and flags',()=>{
 const scene=new THREE.Scene(),builder=createPalaceBuilder(THREE,scene,[]);
 for(let i=0;i<80;i++)builder.part(builder.architecture,'box',builder.materials.frost,i<40?-20:20,0,i%4,1,1,1);
 builder.batchArchitecture();
 const meshes=scene.children.filter(o=>o.isInstancedMesh);
 assert.equal(meshes.length,2);
 assert.equal(meshes.reduce((n,m)=>n+m.count,0),80);
});
