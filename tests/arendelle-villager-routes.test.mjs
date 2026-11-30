import assert from 'node:assert/strict';
import {test} from 'node:test';
import {planVillageStroll,sampleVillageStroll} from '../areas/arendelle-village/villager-routes.js';
test('village stroll is a long closed path and avoids unsupported terrain',()=>{
 const site={x:0,z:0,yaw:0,heading:0};
 const route=planVillageStroll(site,()=>0,()=>false,[]);
 assert.equal(route.span,10);assert.ok(route.length>20);
 const a=sampleVillageStroll(route,0,{}),b=sampleVillageStroll(route,route.length-.01,{});
 assert.ok(Math.hypot(a.x-b.x,a.z-b.z)<.02);
 assert.equal(planVillageStroll(site,()=>0,()=>true,[]),null);
 const safe=planVillageStroll(site,()=>0,(x,z)=>z>2,[]);
 assert.ok(safe);assert.ok(safe.points.every(p=>p.z<=2));
});
