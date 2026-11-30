import assert from 'node:assert/strict';
import {test} from 'node:test';
import {planStroll,sampleStroll,strollObstacle} from '../areas/princess-gallery/stroll-routes.js';

test('strolls cover a long corridor and close without teleporting',()=>{
  const path=planStroll({heading:0},()=>false);
  assert.ok(path.span>=8);
  assert.ok(path.length>20);
  assert.ok(Math.hypot(path.points.at(-1).x,path.points.at(-1).z)<1e-9);
  const first=sampleStroll(path,0,{}),last=sampleStroll(path,path.length-.01,{});
  assert.ok(Math.hypot(first.x-last.x,first.z-last.z)<.02);
  let previous=first;
  for(let d=.1;d<path.length;d+=.1){
    const next=sampleStroll(path,d,{});
    assert.ok(Math.hypot(next.x-previous.x,next.z-previous.z)<=.101);
    previous=next;
  }
});
test('stroll planner selects a different direction when blocked',()=>{
  const obstacles=[{left:-1,right:1,front:2,back:4,height:2}];
  const blocked=(x,z)=>strollObstacle(obstacles,x,z,.6);
  const path=planStroll({heading:0},blocked);
  assert.ok(path&&path.span>=8);
  for(const p of path.points)assert.equal(blocked(p.x,p.z),false);
  assert.equal(planStroll({heading:0},()=>true),null);
});
