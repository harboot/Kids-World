import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createCollisionGrid,beginCollisionFrame,readCollisionMetrics} from '../core/collision-grid.js';
const box=(x,z,h=2)=>({left:x-.5,right:x+.5,front:z-.5,back:z+.5,height:h,staticCollision:true});
test('dynamic membership follows boundary crossing, invalid bounds and reset',()=>{
 const moving={...box(0,0),staticCollision:false,dynamicCollision:true};
 const obstacles=[box(-8,0),moving,box(16,0)];
 const grid=createCollisionGrid(obstacles);
 assert.equal(grid.dynamicIndexed,1);
 for(const x of [8.1,-16.2,0]){
  Object.assign(moving,{left:x-.5,right:x+.5});grid.refreshDynamic();
  assert.ok(grid.query(x,0).includes(moving));
  assert.ok(!grid.query(80,0).includes(moving));
 }
 moving.left=NaN;grid.refreshDynamic();assert.equal(grid.dynamicIndexed,0);assert.ok(grid.query(80,0).includes(moving));
 moving.left=-.5;grid.refreshDynamic();assert.equal(grid.dynamicIndexed,1);
});
