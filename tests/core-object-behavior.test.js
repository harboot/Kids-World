import assert from 'node:assert/strict';
import {nearbyActors,findAttractionPosition} from '../core/object-attraction.js';
import {createObjectSpawner} from '../core/object-spawner.js';
import {createObjectAction,advanceProgress} from '../core/object-animation.js';
import {createEnvironmentClock,wrappedDrift,createInstancedWind,cyclePhase} from '../core/environment-animation.js';
class V{constructor(x,y,z){Object.assign(this,{x,y,z})}clone(){return new V(this.x,this.y,this.z)}}
const target=new V(0,0,0),a=new V(3,0,0),b=new V(1,0,0);
assert.deepEqual(nearbyActors([a,b],target,{radius:4,position:x=>x}),[b,a]);
const opts={origin:b,target,radius:1.12,immediateReach:true,ground:()=>.5};
assert.equal(findAttractionPosition({Vector3:V},opts).immediate,true);
const far=findAttractionPosition({Vector3:V},{...opts,origin:a,free:p=>p.z<0});assert(far&&!far.immediate&&far.to.z<0);
assert.equal(findAttractionPosition({Vector3:V},{...opts,origin:a,free:()=>false}),null);
let value=0;const item={visible:true,scale:{setScalar:v=>value=v}};const spawn=createObjectSpawner([item],{delay:8,scale:2.05});
assert(spawn.consume(0));assert(!item.visible);spawn.update(5);assert(!spawn.ready(0));spawn.update(1);assert(item.visible&&!spawn.ready(0));spawn.update(2);assert(spawn.ready(0));assert.equal(value,2.05);spawn.consume(0);spawn.reset();assert(spawn.ready(0));
const instant=createObjectSpawner([item],{delay:0});assert(instant.consume(0));assert(instant.ready(0));
const action=createObjectAction(2);assert(action.start());assert(!action.start());action.update(1);assert.equal(action.progress,.5);assert(action.start({restart:true}));assert.equal(action.progress,0);action.update(2);assert(!action.active);assert.equal(advanceProgress(.8,1,2),1);assert.equal(advanceProgress(.2,1,2,-1),0);
let reduced=false;const clock=createEnvironmentClock(()=>reduced);assert(clock.update(2));reduced=true;assert(!clock.update(1));assert.equal(clock.time,2);clock.reset();assert.equal(clock.time,0);assert.equal(wrappedDrift(24,2,1,-25,25),-24);assert.equal(wrappedDrift(-24,2,-1,-25,25),24);
let writes=0;class Obj{constructor(){this.position=this.rotation=this.scale={set(){}};this.matrix={}}updateMatrix(){}}
const batch={instanceMatrix:{},setMatrixAt(){writes++}};const wind=createInstancedWind({Object3D:Obj},batch,[{x:0,z:0,y:0,h:1,lean:0,phase:0}]);wind(1);assert.equal(writes,1);assert(batch.instanceMatrix.needsUpdate);
assert.equal(cyclePhase(2,.5,.25),.25);
console.log('PASS: attraction reach, blocked targets, respawn/growth/reset, action timing, reduced motion, wrap and instanced wind');
