import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import {createRotationalAnimation,createPendulumAnimation,createWindResponse} from '../core/mechanical-animation.js';
import {createSceneRide} from '../core/scene-ride.js';
import {createWindmillMeadowScene} from '../areas/flower-garden/windmill-meadow-scene.js';
import {createObjectQueue} from '../core/object-queue.js';
import {captureSceneState,restoreSceneState} from '../core/scene-state.js';
const advance=(r,t)=>{for(let i=0;i<Math.ceil(t*60);i++)r.update(1/60);};
const tap=(r,id)=>r.tapTargets.find(t=>t.id==='tap-meadow-'+id);
function place(r){const q=createObjectQueue(r.objectQueue);while(q.current)assert.ok(q.place(q.current,{point:q.current.object.position.clone()}));}
test('CORE wind gust, rotational response and pendulum state are bounded and restorable',()=>{
  const wind=createWindResponse(),r=createRotationalAnimation(),p=createPendulumAnimation();
  const initial=wind.strength;wind.gust();assert.ok(wind.strength>initial);
  for(let i=0;i<100;i++){wind.update(.016);r.update(.016,wind.strength);assert.ok(Math.abs(p.update(.016,wind.strength))<=.525);}
  assert.ok(r.speed>0&&r.angle>0);const snapshot=wind.captureState(),rot=r.captureState(),pend=p.captureState();
  wind.reset();r.reset();p.reset();wind.restoreState(snapshot);r.restoreState(rot);p.restoreState(pend);
  assert.deepEqual(wind.captureState(),snapshot);assert.deepEqual(r.captureState(),rot);assert.deepEqual(p.captureState(),pend);
});
test('all six rotors follow common wind and tap increases speed; hidden inventory stays still',()=>{
  const r=createWindmillMeadowScene(THREE),mill=tap(r,'windmill').object,rotor=mill.getObjectByName('Large windmill rotor');
  const queue=createObjectQueue(r.objectQueue);advance(r,1);assert.equal(rotor.rotation.z,0);assert.equal(tap(r,'windmill').onTap(),false);
  while(queue.current)assert.ok(queue.place(queue.current,{point:queue.current.object.position.clone()}));
  advance(r,2);const before=r.captureState().mechanics.rotors[0][1];
  assert.ok(tap(r,'pinwheels').onTap());advance(r,.5);
  assert.ok(Math.abs(r.captureState().mechanics.rotors[0][1])>Math.abs(before));
  const pins=tap(r,'pinwheels').object.getObjectsByProperty('name','Small windmill rotor');
  assert.equal(pins.length,5);assert.ok(pins.every(p=>p.rotation.z!==0));
  const restored=createWindmillMeadowScene(THREE);restoreSceneState(restored,captureSceneState(r));
  assert.ok(Math.abs(tap(restored,'windmill').object.getObjectByName('Large windmill rotor').rotation.z-rotor.rotation.z)<1e-8);
});
test('swing camera follows seat and returns on finish or cancellation',()=>{
  const camera=new THREE.PerspectiveCamera(),original=new THREE.Vector3(0,4,9);camera.position.copy(original);camera.lookAt(0,1,0);
  const quaternion=camera.quaternion.clone(),flags=[];
  const ride=createSceneRide(THREE,{camera,setActive:v=>flags.push(v)});
  const r=createWindmillMeadowScene(THREE,{startSceneRide:config=>ride.start(config)});place(r);
  const swing=tap(r,'swing-tree').object.getObjectByName('Swing pivot');
  assert.ok(tap(r,'swing-tree').onTap());assert.ok(ride.active);
  advance(r,1);ride.update(1);assert.ok(Math.abs(swing.rotation.x)>.03);
  const eye=swing.localToWorld(new THREE.Vector3(0,-1.04,-.12));assert.ok(camera.position.distanceTo(eye)<1e-8);
  ride.update(8);assert.ok(!ride.active);assert.ok(camera.position.equals(original));assert.ok(camera.quaternion.equals(quaternion));
  advance(r,9);assert.equal(swing.rotation.x,0);
  assert.ok(tap(r,'swing-tree').onTap());ride.update(.8);ride.cancel();assert.ok(camera.position.equals(original));assert.deepEqual(flags,[true,false,true,false]);
});
test('kite stays connected to animated hand and responds to wind',()=>{
  const r=createWindmillMeadowScene(THREE);place(r);
  const t=tap(r,'kite-child'),root=t.object,kite=root.getObjectByName('Kite flight pivot'),line=root.getObjectByName('Kite string'),hand=root.getObjectByName('rightHand');
  const original=kite.position.clone();assert.ok(t.onTap());advance(r,1.2);assert.notDeepEqual(kite.position.toArray(),original.toArray());
  root.updateMatrixWorld(true);
  const a=line.localToWorld(new THREE.Vector3(0,-.5,0)),b=line.localToWorld(new THREE.Vector3(0,.5,0));
  assert.ok(a.distanceTo(hand.getWorldPosition(new THREE.Vector3()))<1e-6);
  assert.ok(b.distanceTo(kite.localToWorld(new THREE.Vector3(0,-.62,0)))<1e-6);
});

test('new chimes ring and scarecrow dances, then both can be replayed',()=>{
  const cues=[],r=createWindmillMeadowScene(THREE,{playCue:(...args)=>cues.push(args)});place(r);
  const chime=tap(r,'wind-chimes'),scare=tap(r,'scarecrow');
  assert.ok(chime.onTap());assert.equal(cues.length,1);
  assert.ok(scare.onTap());advance(r,.8);
  assert.ok(chime.object.getObjectsByProperty('name','Chime pivot').some(p=>Math.abs(p.rotation.z)>.05));
  assert.ok(Math.abs(scare.object.getObjectByName('Scarecrow dance pivot').rotation.z)>.05);
  advance(r,7);assert.ok(Math.abs(scare.object.getObjectByName('Scarecrow dance pivot').rotation.z)<1e-8);
  assert.ok(scare.onTap());assert.ok(chime.onTap());
});
test('kite is held before and after a fifteen-second flight; rotor boost is substantial',()=>{
  const r=createWindmillMeadowScene(THREE);place(r);
  const kid=tap(r,'kite-child'),kite=kid.object.getObjectByName('Kite flight pivot'),home=kite.position.clone();
  advance(r,2);assert.ok(kite.position.distanceTo(home)<1e-8);
  assert.ok(kid.onTap());advance(r,4);assert.ok(kite.position.y-home.y>2);
  advance(r,6);assert.ok(kite.position.y-home.y>2);
  advance(r,5.1);assert.ok(kite.position.distanceTo(home)<1e-8);
  const base=Math.abs(r.captureState().mechanics.rotors[0][1]);assert.ok(tap(r,'windmill').onTap());advance(r,1);
  assert.ok(Math.abs(r.captureState().mechanics.rotors[0][1])>base*2);
  advance(r,8);assert.equal(r.captureState().mechanics.boost,0);
});
test('sunset transitions to night and moon returns to sunset, preserving state',()=>{
  const r=createWindmillMeadowScene(THREE,{reducedMotion:()=>true}),day=r.scene.background.clone();
  const sun=tap(r,'sun'),moon=tap(r,'moon');
  assert.ok(sun.onTap());advance(r,4.2);
  assert.ok(!sun.object.visible&&moon.object.visible);
  assert.ok(r.scene.getObjectByName('Meadow night stars').visible);
  assert.ok(!r.scene.background.equals(day));
  const saved=r.captureState();r.reset();assert.ok(r.scene.background.equals(day));
  r.restoreState(saved);assert.ok(moon.object.visible);assert.ok(moon.onTap());advance(r,4.2);
  assert.ok(sun.object.visible&&!moon.object.visible&&r.scene.background.equals(day));
});
