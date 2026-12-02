import assert from 'node:assert/strict';
import {test} from 'node:test';
import {collisionIndex} from '../areas/waterfall-valley/index.js';
test('valley circular CORE broad phase matches exact checks for player, boat and large radius',()=>{
 const items=Array.from({length:60},(_,i)=>({x:i%10*4-20,z:Math.floor(i/10)*6-18,radius:.2+i%5*.4}));
 const blocks=collisionIndex(items);
 for(const radius of [.18,.2,.34,.8,2])for(let x=-25;x<=25;x+=.27)for(let z=-22;z<=22;z+=.43){
  const expected=items.some(o=>(o.x-x)**2+(o.z-z)**2<(o.radius+radius)**2);
  assert.equal(blocks(x,z,radius),expected);
 }
});
