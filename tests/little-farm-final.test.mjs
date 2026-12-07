import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import {createLittleFarmScene} from '../areas/flower-garden/little-farm-scene.js';
import {farmTractorPlacementLimit} from '../areas/flower-garden/little-farm-extras.js';
import {farmMusic,farmSounds} from '../areas/flower-garden/little-farm-audio.js';
import {createSceneIntro} from '../core/cinematic.js';
import {createObjectQueue} from '../core/object-queue.js';
import {hasSceneIntroCompleted} from '../core/scene-state.js';
import {sceneVerticalFov} from '../core/scene-framing.js';
import {createDragDrop} from '../core/drag-drop.js';

test('Little Farm opening waits for Play, previews actions without camera ride, then resets and reveals box',()=>{
  let rides=0,ready=0,opacity,queue;
  const cues=[],r=createLittleFarmScene(THREE,{startSceneRide:()=>rides++,playCue:n=>cues.push(n)});
  const homes=r.objectQueue.map(e=>e.object.position.clone());
  const intro=createSceneIntro({setOpacity:a=>opacity=a});
  intro.mount(r,()=>{ready++;queue=createObjectQueue(r.objectQueue);});
  assert.equal(r.intro.duration,5);assert.equal(intro.waiting,true);assert.ok(intro.start());
  let water=false,wing=false,splash=false;
  for(let i=0;i<89;i++){
    intro.update(.05);r.update(.05);
    water||=r.captureState().activities.waterLevel>0;
    wing||=Math.abs(r.scene.getObjectByName('Hen 1').getObjectByName('Wing').rotation.z)>.15;
    splash||=r.scene.getObjectByName('Farm mud puddle 2').children.slice(3).some(o=>o.visible);
  }
  assert.ok(water&&wing&&splash);assert.equal(ready,0);assert.equal(rides,0);
  assert.ok(cues.includes(farmSounds.cow)&&cues.includes(farmSounds.hen)&&cues.includes(farmSounds.pump));
  intro.update(.06);assert.equal(ready,1);assert.equal(opacity,1);
  assert.equal(queue.remaining,21);
  assert.ok(r.objectQueue.every((e,i)=>!e.object.visible&&e.object.position.distanceTo(homes[i])<1e-8));
  assert.equal(r.captureState().activities.waterLevel,0);
  intro.update(.5);assert.equal(intro.active,false);assert.equal(opacity,0);
  assert.ok(hasSceneIntroCompleted(r));intro.mount(r,()=>ready++);assert.equal(ready,2);assert.equal(intro.active,false);
  queue.close();
});
test('All farm box models and tractor endpoints fit landscape and ultrawide camera bounds',()=>{
  const r=createLittleFarmScene(THREE),tractor=r.scene.getObjectByName('Mini farm tractor');
  for(const aspect of [4/3,16/9,2.4]){
    const camera=new THREE.PerspectiveCamera(sceneVerticalFov(aspect,r.config.framing),aspect,.1,100);
    camera.position.set(...r.config.position);camera.lookAt(...r.config.target);camera.updateMatrixWorld();
    const check=o=>{const b=new THREE.Box3().setFromObject(o);for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z]){
      const p=new THREE.Vector3(x,y,z).project(camera);assert.ok(Math.abs(p.x)<.94&&Math.abs(p.y)<.94,o.name+' '+aspect+' '+p.toArray());
    }};
    tractor.position.x=0;for(const item of r.objectQueue)check(item.object);
    for(const name of ['Hay feed station','Corn feed station','Farm warehouse'])check(r.scene.getObjectByName(name));
    for(const x of [-farmTractorPlacementLimit,farmTractorPlacementLimit]){tractor.position.x=x;check(tractor);}
  }
});
test('Dedicated farm audio provides distinct actions and sparse ambience',()=>{
  const cues=[],r=createLittleFarmScene(THREE,{playCue:(notes,p)=>cues.push({notes,p})});
  assert.equal(r.music,farmMusic);
  const tap=id=>r.tapTargets.find(t=>t.id==='tap-farm-'+id).onTap();
  assert.ok(tap('cow-1'));assert.ok(tap('mud-1'));assert.ok(tap('pump'));
  assert.ok(cues.some(c=>c.notes===farmSounds.cow&&c.p.range===28));
  assert.ok(cues.some(c=>c.notes===farmSounds.mud));
  assert.ok(cues.some(c=>c.notes===farmSounds.pump));
  for(let i=0;i<400;i++)r.update(.05);
  assert.ok(cues.some(c=>c.notes===farmSounds.birds));assert.ok(cues.some(c=>c.notes===farmSounds.breeze));
  for(const notes of Object.values(farmSounds))for(const [pitch,options,offset] of notes){
    assert.ok(Number.isFinite(pitch)&&options.duration>0&&options.level>0&&options.level<=.15&&offset>=0);
  }
});
test('Projected pointer drag transfers eggs and pail through real CORE picker and drop zones',()=>{
  const r=createLittleFarmScene(THREE),camera=new THREE.PerspectiveCamera(sceneVerticalFov(16/9,r.config.framing),16/9,.1,100);
  camera.position.set(...r.config.position);camera.lookAt(...r.config.target);camera.updateMatrixWorld();
  const drag=createDragDrop(THREE,{camera,canvas:{getBoundingClientRect:()=>({left:0,top:0,width:960,height:540})}});
  drag.setScene(r.config.id,r.dragTargets,r.dropZones);
  r.scene.updateMatrixWorld(true);
  const pointer=o=>{const p=new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3()).project(camera);return {clientX:(p.x+1)*480,clientY:(1-p.y)*270,pointerType:'touch'};};
  const move=(from,to)=>{drag.prepare(pointer(from));assert.ok(drag.move(pointer(to)));assert.ok(drag.finish(pointer(to)));};
  move(r.scene.getObjectByName('Egg 1-1'),r.scene.getObjectByName('Farm warehouse'));
  assert.equal(r.captureState().activities.count,1);
  move(r.scene.getObjectByName('Milk bucket'),r.scene.getObjectByName('Cow 1'));
  assert.equal(r.captureState().activities.milkCow,0);
  assert.ok(r.captureState().activities.milking);
  for(let i=0;i<60;i++)r.update(.05);
  r.scene.updateMatrixWorld(true);
  move(r.scene.getObjectByName('Milk bucket'),r.scene.getObjectByName('Farm warehouse'));
  assert.equal(r.captureState().activities.milkCount,1);
  assert.equal(r.captureState().activities.milkLevel,0);
});

test('Whole hay pile is a drag hit area while only its supply moves, trough is a pump tap target',()=>{
  const r=createLittleFarmScene(THREE),camera=new THREE.PerspectiveCamera(sceneVerticalFov(16/9,r.config.framing),16/9,.1,100);
  camera.position.set(...r.config.position);camera.lookAt(...r.config.target);camera.updateMatrixWorld();
  const drag=createDragDrop(THREE,{camera,canvas:{getBoundingClientRect:()=>({left:0,top:0,width:960,height:540})}});
  drag.setScene(r.config.id,r.dragTargets,r.dropZones);
  const hay=r.scene.getObjectByName('Hay feed station'),supply=r.dragTargets.find(t=>t.id==='farm-hay-supply');
  const original=hay.position.clone(),shelter=r.scene.getObjectByName('Open cow shelter');
  assert.equal(supply.pickObject,hay);
  const pointer=p=>{p.project(camera);return {clientX:(p.x+1)*480,clientY:(1-p.y)*270,pointerType:'touch'};};
  const start=pointer(hay.position.clone().add(new THREE.Vector3(-.7,.3,.4)));
  const end=pointer(shelter.position.clone().add(new THREE.Vector3(0,1,1)));
  drag.prepare(start);assert.ok(drag.move(end));assert.ok(hay.position.equals(original));assert.ok(drag.finish(end));
  assert.ok(r.scene.getObjectByName('Dropped hay').visible);
  assert.equal(r.tapTargets.find(t=>t.id==='tap-farm-pump').object,r.scene.getObjectByName('Farm water trough'));
});
