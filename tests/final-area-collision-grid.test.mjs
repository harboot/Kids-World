import assert from 'node:assert/strict';
import {test} from 'node:test';
import {courtyardLayout} from '../areas/kung-fu-hustle/layout.js';
import {createCollisionGrid} from '../core/collision-grid.js';
import {overlaps,PLAYER_RADIUS} from '../core/movement.js';
test('courtyard grid retains exact hits for straight and sheared wing solids',()=>{
 const layout=courtyardLayout();
 layout.solid(0,0,2,4,2);
 layout.solid(12,3,2,8,2,1);
 layout.solid(-12,3,2,8,2,-1);
 const grid=createCollisionGrid(layout.obstacles,{radius:PLAYER_RADIUS});
 assert.equal(grid.staticIndexed,3);
 for(let x=-22;x<=22;x+=.17)for(let z=-8;z<=12;z+=.19)
 assert.equal(grid.query(x,z).some(o=>overlaps(o,x,z)),layout.obstacles.some(o=>overlaps(o,x,z)));
});
test('independent apartment zone grids use local solid coordinates and world walkable coordinates',()=>{
 const solid={left:-1,right:1,front:-1,back:1,staticCollision:true};
 const deck={left:87,right:89,front:-1,back:1,height:.2,staticCollision:true};
 const local=createCollisionGrid([solid]),world=createCollisionGrid([deck]);
 assert.ok(local.query(88-88,0).includes(solid));
 assert.ok(world.query(88,0).includes(deck));
 assert.equal(world.query(0,0).length,0);
});
