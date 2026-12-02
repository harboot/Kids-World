import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createCollisionGrid,beginCollisionFrame,readCollisionMetrics} from '../core/collision-grid.js';
import {walkElevation,floorHeight} from '../core/movement.js';
const box=(x,z,h=2)=>({left:x-.5,right:x+.5,front:z-.5,back:z+.5,height:h,staticCollision:true});
test('indexed queries preserve movement and floors at cell boundaries and moving fallback',()=>{
 const obstacles=[box(-8,0),box(8,0,.15),box(0,8),{...box(20,20),staticCollision:false}];
 const grid=createCollisionGrid(obstacles);
 const normal={obstacles}, indexed={obstacles,collisionGrid:grid};
 for(const feet of [0,.2,2,3])for(let x=-10;x<=10;x+=.25)for(let z=-1;z<=9;z+=.5){
   assert.equal(floorHeight(indexed,x,z,feet),floorHeight(normal,x,z,feet));
   assert.equal(walkElevation(indexed,{x,z},x,z,feet,true),walkElevation(normal,{x,z},x,z,feet,true));
 }
 Object.assign(obstacles[3],{left:-.5,right:.5,front:-.5,back:.5});
 assert.equal(walkElevation(indexed,{x:0,z:0},0,0,0,true),null);
 obstacles.push(box(0,0));assert.equal(grid.query(0,0),obstacles);
});
test('debug counts broad-phase candidates and actual overlap calls',()=>{
 const obstacles=Array.from({length:100},(_,i)=>box(i*16,0));
 const world={obstacles,collisionGrid:createCollisionGrid(obstacles)};
 beginCollisionFrame(world,true);walkElevation(world,{x:0,z:0},0,0,0,true);
 const stats=readCollisionMetrics(world);
 assert.equal(stats.collisionBaseline,100);assert.equal(stats.collisionCandidates,1);
 assert.equal(stats.collisionChecks,1);
 beginCollisionFrame(world,false);assert.deepEqual(readCollisionMetrics(world),{});
});
