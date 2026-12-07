import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import {createVegetableGardenScene} from '../areas/flower-garden/vegetable-garden-scene.js';
import {vegetableMusic,vegetableSounds} from '../areas/flower-garden/vegetable-garden-audio.js';
import {createSceneIntro} from '../core/cinematic.js';
import {createObjectQueue} from '../core/object-queue.js';
import {captureSceneState,restoreSceneState,hasSceneIntroCompleted} from '../core/scene-state.js';
import {createTapGuideProjector} from '../core/tap-guide.js';
import {sceneVerticalFov} from '../core/scene-framing.js';

const tap=(r,id)=>r.tapTargets.find(t=>t.id==='tap-vegetable-'+id);
const drag=(r,id)=>r.dragTargets.find(t=>t.id===id);
const zone=(r,id)=>r.dropZones.find(z=>z.id===id);
const advance=(r,seconds)=>{for(let i=0;i<Math.ceil(seconds*60);i++)r.update(1/60);};
const state=r=>r.captureState();

test('5E opening waits for Play, previews planting, watering, fruit, corn and wildlife under CORE camera',()=>{
  const cues=[];let rides=0,opacity,ready=0,queue;
  const r=createVegetableGardenScene(THREE,{startSceneRide:()=>rides++,playCue:notes=>cues.push(notes)});
  const homes=r.objectQueue.map(e=>e.object.position.clone());
  const intro=createSceneIntro({setOpacity:a=>opacity=a});
  intro.mount(r,()=>{ready++;queue=createObjectQueue(r.objectQueue);});
  assert.equal(r.intro.duration,5);assert.equal(intro.waiting,true);
  intro.update(10);assert.equal(cues.length,0);assert.equal(ready,0);
  assert.ok(intro.start());
  let watering=false,ripe=false,fall=false,corn=false,bird=false;
  for(let i=0;i<89;i++){
    intro.update(.05);r.update(.05);
    const s=state(r);
    watering||=s.planting.watering?.id==='left-front';
    ripe||=s.planting.plots[0].state==='ripe';
    fall||=s.harvest.fruits.some(f=>f.state==='ground');
    corn||=r.scene.getObjectByName('Popping corn kernel').visible;
    bird||=r.scene.getObjectByName('Sparrow 1').position.y>1;
  }
  assert.ok(watering&&ripe&&fall&&corn&&bird);
  assert.equal(rides,0);assert.equal(ready,0);
  for(const key of ['plant','water','tomato','flowers','corn','sparrow','ripe'])assert.ok(cues.includes(vegetableSounds[key]),key);
  intro.update(.06);assert.equal(ready,1);assert.equal(opacity,1);
  assert.equal(queue.remaining,27);
  assert.ok(r.objectQueue.every((e,i)=>!e.object.visible&&e.object.position.distanceTo(homes[i])<1e-8));
  assert.ok(state(r).planting.plots.every(p=>p.state==='empty'));
  assert.ok(state(r).harvest.fruits.every(f=>f.state==='branch'));
  assert.deepEqual(state(r).harvest.baskets,[[],[]]);
  assert.deepEqual(state(r).actions,{});
  assert.equal(state(r).ambientWait,8);
  intro.update(.5);assert.equal(intro.active,false);assert.equal(opacity,0);
  assert.ok(hasSceneIntroCompleted(r));
  const fresh=createVegetableGardenScene(THREE);restoreSceneState(fresh,captureSceneState(r));
  intro.mount(fresh,()=>ready++);assert.equal(ready,2);assert.equal(intro.waiting,false);
  queue.close();
});
test('5E cancelled cinematic cleans all preview state and remains replayable',()=>{
  const r=createVegetableGardenScene(THREE),intro=createSceneIntro({setOpacity(){}});
  intro.mount(r,()=>assert.fail('cancelled intro should not initialize queue'));
  assert.ok(intro.start());
  for(let i=0;i<58;i++){intro.update(.05);r.update(.05);}
  assert.ok(state(r).harvest.fruits.some(f=>f.state==='ground'));
  intro.cancel();assert.ok(!hasSceneIntroCompleted(r));
  assert.ok(state(r).planting.plots.every(p=>p.state==='empty'));
  assert.ok(state(r).harvest.fruits.every(f=>f.state==='branch'));
  assert.deepEqual(state(r).actions,{});
  intro.mount(r,()=>{});assert.ok(intro.waiting);intro.cancel();
});
test('5E dedicated audio responds only to accepted actions; no restore replay and sparse ambience',()=>{
  const cues=[],r=createVegetableGardenScene(THREE,{playCue:(notes,p)=>cues.push({notes,p})});
  assert.equal(r.music,vegetableMusic);
  for(const bar of vegetableMusic.bars){assert.ok(bar.chord.every(Number.isFinite));assert.ok(bar.melody.every(([beat,pitch])=>beat>=0&&beat<4&&Number.isFinite(pitch)));}
  for(const notes of Object.values(vegetableSounds))for(const [pitch,o,offset] of notes){
    assert.ok(Number.isFinite(pitch)&&o.duration>0&&o.level>0&&o.level<=.15&&offset>=0);
  }
  const q=createObjectQueue(r.objectQueue),homes=r.objectQueue.map(e=>e.object.position.clone());
  assert.equal(tap(r,'tomato-1').onTap(),false);assert.equal(cues.length,0);
  for(const p of homes)assert.ok(q.place(q.current,{point:p}));
  assert.ok(tap(r,'tomato-1').onTap());assert.equal(tap(r,'tomato-1').onTap(),false);
  assert.equal(cues.filter(c=>c.notes===vegetableSounds.tomato).length,1);
  assert.ok(cues[0].p.range===28);
  assert.ok(tap(r,'plant-left-front').onTap());
  const can=drag(r,'move-vegetable-watering-can'),water=zone(r,'vegetable-water-left-front');
  assert.ok(water.onDrop(can));assert.equal(water.onDrop(can),false);
  const fresh=createVegetableGardenScene(THREE,{playCue:()=>assert.fail('restore must not replay effects')});
  restoreSceneState(fresh,captureSceneState(r));
  advance(r,3.4);assert.ok(tap(r,'plant-left-front').onTap());advance(r,1);
  const basket=zone(r,'vegetable-harvest-drop-vegetable-basket-1');
  const fruits=r.dragTargets.filter(t=>t.id.startsWith('move-vegetable-harvest-vegetable-tomato-1'));
  for(const f of fruits)assert.ok(basket.onDrop(f,{point:basket.object.position.clone()}));
  assert.equal(basket.onDrop(drag(r,'move-vegetable-harvest-planted-left-front')),false);
  advance(r,.5);assert.ok(tap(r,'basket-1').onTap());
  for(const key of ['plant','water','ripe','pull','collect','full','empty'])assert.ok(cues.some(c=>c.notes===vegetableSounds[key]),key);
  advance(r,23);
  for(const key of ['birds','breeze','irrigation'])assert.equal(cues.filter(c=>c.notes===vegetableSounds[key]).length,1,key);
});
test('5E planting guidance advances through sow, water, harvest and collection without advertising another empty plot',()=>{
  const r=createVegetableGardenScene(THREE),p=tap(r,'plant-left-front'),other=tap(r,'plant-right-front'),can=drag(r,'move-vegetable-watering-can');
  assert.ok(p.guideRepeat()&&other.guideRepeat());
  assert.ok(p.onTap());assert.ok(can.guideRepeat());assert.equal(can.guideDestination,p.object);
  assert.equal(other.guideRepeat(),false);assert.ok(other.enabled(),'manual planting still allowed');
  const camera=new THREE.PerspectiveCamera(sceneVerticalFov(16/9,r.config.framing),16/9,.1,100);
  camera.position.set(...r.config.position);camera.lookAt(...r.config.target);camera.updateMatrixWorld();
  const canvas={getBoundingClientRect:()=>({left:0,top:0,width:960,height:540})};
  const project=createTapGuideProjector(THREE,{camera,canvas});
  assert.ok(project(can,r.dragTargets)?.to);
  assert.ok(zone(r,'vegetable-water-left-front').onDrop(can));assert.equal(can.guideRepeat(),false);
  advance(r,3.4);assert.ok(p.guideRepeat());assert.ok(p.onTap());advance(r,1);
  const fruit=drag(r,'move-vegetable-harvest-planted-left-front');
  assert.ok(fruit.guideRepeat());assert.ok(project(fruit,r.dragTargets)?.to);
  const basket=zone(r,'vegetable-harvest-drop-vegetable-basket-1');
  assert.ok(basket.onDrop(fruit,{point:basket.object.position.clone()}));advance(r,.5);
  assert.ok(other.guideRepeat());r.reset();assert.equal(can.guideDestination,undefined);
});
