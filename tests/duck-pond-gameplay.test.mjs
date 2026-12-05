import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import {createDuckPondScene} from '../areas/flower-garden/duck-pond-scene.js';
import {buildDuckPondTerrain} from '../areas/flower-garden/duck-pond-terrain.js';
import {createObjectQueue} from '../core/object-queue.js';
import {captureSceneState,restoreSceneState,markSceneIntroCompleted} from '../core/scene-state.js';

const V=(x,z)=>new THREE.Vector3(x,0,z);
const get=(r,id)=>r.objectQueue.find(e=>e.id===id).object;
const tap=(r,id)=>r.tapTargets.find(t=>t.id===id).onTap();
const tick=(r,time)=>{for(let i=0;i<Math.round(time*20);i++)r.update(.05);};
const make=(cues=[])=>createDuckPondScene(THREE,{reducedMotion:()=>false,playCue:n=>cues.push(n)});

test('mother swims and visible ducklings follow without leaving water',()=>{
  const cues=[],r=make(cues),ducks=['pond-mother-duck','pond-duckling-1','pond-duckling-2','pond-duckling-3'].map(id=>get(r,id));
  const {water}=buildDuckPondTerrain(THREE,{scene:new THREE.Scene(),matte:c=>new THREE.MeshLambertMaterial({color:c})});
  const homes=ducks.map(d=>d.position.clone()),travel=[0,0,0,0],previous=homes.map(p=>p.clone());
  assert.equal(tap(r,'tap-pond-mother-duck'),true);
  for(let n=0;n<200;n++){
    r.update(.05);
    ducks.forEach((d,i)=>{
      assert.ok(water.contains(d.position.x,d.position.z,i===0?.65:.43));
      travel[i]+=d.position.distanceTo(previous[i]);previous[i].copy(d.position);
    });
  }
  assert.ok(travel[0]>3,JSON.stringify(travel));
  assert.ok(travel.slice(1).some(d=>d>.5),JSON.stringify(travel));
  assert.ok(cues.length);
});

test('duckling flaps, frog splashes and returns, lily opens and closes',()=>{
  const cues=[],r=make(cues),child=get(r,'pond-duckling-1'),frog=get(r,'pond-frog'),lily=get(r,'pond-lily-1');
  const wing=child.getObjectByName('Duck wing'),petal=lily.getObjectByName('Lily petal'),start=petal.rotation.x;
  const home=frog.position.clone(),frogTarget=r.dragTargets.find(t=>t.id==='pond-frog');
  assert.equal(tap(r,'tap-pond-duckling-1'),true);
  r.update(.18);assert.ok(Math.abs(wing.rotation.z)>.01);
  assert.equal(tap(r,'tap-pond-frog'),true);assert.equal(frogTarget.enabled(),false);
  tick(r,.4);assert.ok(frog.position.y>home.y+.2);
  tick(r,.45);assert.ok(r.scene.getObjectByName('Frog splash droplets').visible);
  tick(r,1.4);assert.ok(frog.position.distanceTo(home)<1e-7);assert.equal(frogTarget.enabled(),true);
  assert.equal(tap(r,'tap-pond-lily-1'),true);tick(r,1);
  assert.ok(Math.abs(petal.rotation.x-start)>.2);
  markSceneIntroCompleted(r);const rebuilt=make();restoreSceneState(rebuilt,captureSceneState(r));
  assert.ok(Math.abs(get(rebuilt,'pond-lily-1').getObjectByName('Lily petal').rotation.x-petal.rotation.x)<1e-7);
  assert.equal(tap(r,'tap-pond-lily-1'),true);tick(r,1);
  assert.ok(Math.abs(petal.rotation.x-start)<1e-7);
  assert.ok(cues.length>=5);
});

test('food is replenished, attracts nearby ducks and is eaten; hidden ducks remain inactive',()=>{
  const r=make(),mother=get(r,'pond-mother-duck'),p=mother.position.clone();
  const target=r.dragTargets.find(t=>t.id==='pond-food-0'),zone=r.dropZones.find(z=>z.id==='duck-pond-food-drop');
  const floating=r.scene.getObjectByName('Floating duck food');
  const ducks=r.objectQueue.filter(e=>e.id.includes('duck')),homes=ducks.map(e=>e.object.position.clone());
  assert.equal(zone.onDrop(target,{point:V(p.x+1.45,p.z)}),true);
  assert.ok(floating.visible&&target.enabled()&&target.object.visible);
  tick(r,9);
  assert.ok(ducks.some((e,i)=>e.object.position.distanceTo(homes[i])>.1));
  assert.equal(floating.visible,false);
  r.reset();const queue=createObjectQueue(r.objectQueue);
  assert.equal(queue.remaining,11);
  assert.equal(tap(r,'tap-pond-mother-duck'),false);
  assert.equal(zone.onDrop(target,{point:V(p.x,p.z)}),true);tick(r,3);
  assert.ok(floating.visible);
  assert.ok(ducks.every((e,i)=>!e.object.visible&&e.object.position.distanceTo(homes[i])<1e-7));
  queue.close();
});
