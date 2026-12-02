import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createCollisionGrid} from '../core/collision-grid.js';
import {PLAYER_RADIUS,walkElevation,floorHeight} from '../core/movement.js';
test('village static obstacles preserve movement and floor results',()=>{
 const obstacles=Array.from({length:40},(_,i)=>({left:i-20,right:i-19.5,front:-1,back:1,height:i%2?.15:2,staticCollision:true}));
 const grid=createCollisionGrid(obstacles,{radius:PLAYER_RADIUS});
 const full={obstacles}, indexed={obstacles,collisionGrid:grid};
 for(let x=-22;x<22;x+=.13)for(const feet of [0,.2,2,3]){
   assert.equal(walkElevation(indexed,{x,z:0},x,0,feet,true),walkElevation(full,{x,z:0},x,0,feet,true));
   assert.equal(floorHeight(indexed,x,0,feet),floorHeight(full,x,0,feet));
 }
});
test('moving villager broad phase never removes a possible circle hit',()=>{
 const actor={position:{x:0,z:0}};
 const entry={dynamicCollision:true,get left(){return actor.position.x-.27},get right(){return actor.position.x+.27},get front(){return actor.position.z-.27},get back(){return actor.position.z+.27}};
 const grid=createCollisionGrid([entry],{radius:PLAYER_RADIUS});
 for(const x of [-16.1,-8,0,7.9,8.2,24]){
   actor.position.x=x;grid.refreshDynamic();
   for(let dx=-.6;dx<=.6;dx+=.1)assert.ok(grid.query(x+dx,0).includes(entry));
   assert.equal(grid.query(x+40,0).length,0);
 }
});
