import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import {jumpHeight,arc,shakeAngle,wingFlap,actionEnvelope,interpolateYaw,blendPose,orbitPoint} from '../core/object-animation.js';
import {createInteractionSequence,sequenceProgress} from '../core/interaction-sequence.js';
import {createAnimalNavigator} from '../core/animal-navigation.js';
import {createAnimalMotion,recordTrail,pointBehind,chooseWanderGoal} from '../core/animal-motion.js';

test('shared animation curves are bounded and model independent',()=>{
  assert.equal(jumpHeight(.5,.8),.8);
  assert.ok(jumpHeight(.5,.8,2)<1e-8);
  assert.equal(arc(0),0);assert.ok(arc(1)<1e-8);
  assert.equal(shakeAngle(Math.PI/2,1,.4,.5),.2);
  assert.equal(wingFlap(Math.PI/2,1,.4,.5),.2);
  assert.equal(actionEnvelope(.5,2,.25),1);
  assert.equal(actionEnvelope(2,2,.25),0);
  assert.ok(Math.abs(interpolateYaw(Math.PI-.1,-Math.PI+.1,.5)-Math.PI)<1e-8);
  assert.equal(blendPose(2,4,.5),3);
  assert.deepEqual(orbitPoint(0,1,2,3,4),{x:3,z:6});
});
test('interaction sequence fires ordered markers once across long frames, restores without replay, and cancels when hidden',()=>{
  const events=[];let visible=true;
  const s=createInteractionSequence({duration:3,available:()=>visible,markers:[
    {at:2,run:()=>events.push(2)},{at:1,run:()=>events.push(1)},{at:3,run:()=>events.push(3)}]});
  assert.ok(s.start());assert.equal(s.start(),false);
  s.update(1.1);assert.deepEqual(events,[1]);
  const state=s.captureState();s.reset();s.restoreState(state);assert.deepEqual(events,[1]);
  s.update(5);assert.deepEqual(events,[1,2,3]);assert.equal(s.active,false);
  s.start();visible=false;s.update(.1);assert.equal(s.active,false);assert.equal(s.start(),false);
  assert.equal(sequenceProgress(1.5,1,1),.5);
});
test('generic navigation routes on configurable land surface around obstacles and rejects water/arena boundaries',()=>{
  const root=new THREE.Group();root.position.set(-2,0,0);
  const actor={root,radius:.2,speed:2,path:[],moving:false,blocked:0,reroute:0};
  const contains=(x,z,r)=>Math.abs(x)+r<=3&&Math.abs(z)+r<=2;
  const collision={free:(object,p,r)=>!(Math.abs(p.x)<.45+r&&Math.abs(p.z)<.65+r)};
  const nav=createAnimalNavigator(THREE,{boundary:[[-3,-2],[3,-2],[3,2],[-3,2]],contains,
    heightAt:(x,z)=>.1*x,collision,actors:[actor]});
  const goal={x:2,z:0};
  assert.equal(nav.line(actor,root.position,goal),false);
  assert.equal(nav.clear(actor,3,0),false);
  assert.ok(nav.route(actor,goal,{exact:true}).length>1);
  const motion=createAnimalMotion({nav,heightAt:(x,z)=>.1*x});
  assert.ok(motion.routeTo(actor,goal,{exact:true}));
  for(let i=0;i<240&&actor.path.length;i++){
    motion.followRoute(actor,.025);
    assert.ok(contains(root.position.x,root.position.z,actor.radius));
    assert.ok(collision.free(root,root.position,actor.radius));
    assert.ok(Math.abs(root.position.y-.1*root.position.x)<1e-7);
  }
  assert.ok(root.position.distanceTo(new THREE.Vector3(2,.2,0))<.1);
  assert.ok(chooseWanderGoal(nav,actor,[{x:100,z:100},{x:-2,z:0}]).length);
  assert.ok(motion.routeTo(actor,{x:-2,z:0},{exact:true}));
});
test('leader breadcrumb follow uses actual path with bounded history',()=>{
  const trail=[];
  for(let x=0;x<5;x++)recordTrail(trail,{x,z:0},{capacity:3});
  assert.equal(trail.length,3);
  assert.deepEqual(pointBehind(trail,{x:4,z:0},Math.PI/2,1.5),{x:2.5,z:0});
});
