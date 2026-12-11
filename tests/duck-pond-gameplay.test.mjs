import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import {createDuckPondScene} from '../areas/flower-garden/duck-pond-scene.js';
import {buildDuckPondTerrain,POND_Z_OFFSET} from '../areas/flower-garden/duck-pond-terrain.js';
import {createObjectQueue} from '../core/object-queue.js';
import {captureSceneState,restoreSceneState,markSceneIntroCompleted} from '../core/scene-state.js';

const V=(x,z)=>new THREE.Vector3(x,0,z);
const get=(r,id)=>r.objectQueue.find(e=>e.id===id).object;
const tap=(r,id)=>r.tapTargets.find(t=>t.id===id).onTap();
const tick=(r,time)=>{for(let i=0;i<Math.round(time*20);i++)r.update(.05);};
const make=(cues=[])=>createDuckPondScene(THREE,{reducedMotion:()=>false,playCue:n=>cues.push(n)});

test('mother swims and visible ducklings follow without leaving water',()=>{
  const cues=[],r=make(cues),ducks=['pond-mother-duck','pond-duckling-1','pond-duckling-2'].map(id=>get(r,id));
  const {water}=buildDuckPondTerrain(THREE,{scene:new THREE.Scene(),matte:c=>new THREE.MeshLambertMaterial({color:c})});
  const homes=ducks.map(d=>d.position.clone()),travel=[0,0,0],previous=homes.map(p=>p.clone());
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

test('duckling flaps, frog splashes and crosses to another bank, lily opens and closes',()=>{
  const cues=[],r=make(cues),child=get(r,'pond-duckling-1'),frog=get(r,'pond-frog'),lily=get(r,'pond-lily-1');
  const wing=child.getObjectByName('Duck wing'),petal=lily.getObjectByName('Lily petal'),start=petal.rotation.x;
  const home=frog.position.clone(),frogTarget=r.dragTargets.find(t=>t.id==='pond-frog');
  assert.equal(tap(r,'tap-pond-duckling-1'),true);
  r.update(.18);assert.equal(Math.abs(wing.rotation.z),0);
  tick(r,.55);assert.ok(Math.abs(wing.rotation.z)>.01);
  assert.ok(Math.abs(child.rotation.y-Math.atan2(-child.position.x,9.5-child.position.z))<.01);
  assert.equal(tap(r,'tap-pond-frog'),true);assert.equal(frogTarget.enabled(),false);
  tick(r,.4);assert.ok(frog.position.y>home.y+.2);
  tick(r,.45);assert.ok(r.scene.getObjectByName('Frog splash droplets').visible);
  const {water}=buildDuckPondTerrain(THREE,{scene:new THREE.Scene(),matte:c=>new THREE.MeshLambertMaterial({color:c})});
  tick(r,1.4);assert.ok(water.contains(frog.position.x,frog.position.z));assert.equal(frogTarget.enabled(),false);
  tick(r,12);assert.ok(frog.position.distanceTo(home)>4);assert.equal(frogTarget.enabled(),true);
  assert.ok(!water.contains(frog.position.x,frog.position.z));
  const next=frog.position.clone();assert.ok(tap(r,'tap-pond-frog'));tick(r,12);assert.ok(frog.position.distanceTo(next)>4);assert.ok(frogTarget.enabled());
  assert.equal(tap(r,'tap-pond-lily-1'),true);tick(r,1);
  assert.ok(Math.abs(petal.rotation.x-start)>.2);
  markSceneIntroCompleted(r);const rebuilt=make();restoreSceneState(rebuilt,captureSceneState(r));
  assert.ok(Math.abs(get(rebuilt,'pond-lily-1').getObjectByName('Lily petal').rotation.x-petal.rotation.x)<1e-7);
  tick(r,4);
  assert.ok(Math.abs(petal.rotation.x-start)<1e-7);
  assert.ok(cues.length>=5);
});

test('food is replenished, attracts nearby ducks and is eaten; hidden ducks remain inactive',()=>{
  const r=make(),mother=get(r,'pond-mother-duck'),p=mother.position.clone();
  const target=r.tapTargets.find(t=>t.id==='tap-pond-food-0');
  const floating=r.scene.getObjectByName('Floating duck food');
  const ducks=r.objectQueue.filter(e=>e.id.includes('duck')),homes=ducks.map(e=>e.object.position.clone());
  assert.equal(target.onTap(),true);tick(r,1);
  assert.ok(floating.visible&&!target.enabled());
  tick(r,9);
  assert.ok(ducks.some((e,i)=>e.object.position.distanceTo(homes[i])>.1));
  assert.equal(floating.visible,false);
  r.reset();const queue=createObjectQueue(r.objectQueue);
  assert.equal(queue.remaining,21);
  assert.equal(tap(r,'tap-pond-mother-duck'),false);
  assert.equal(target.onTap(),true);tick(r,4);
  assert.ok(floating.visible);
  assert.ok(ducks.every((e,i)=>!e.object.visible&&e.object.position.distanceTo(homes[i])<1e-7));
  queue.close();
});

test('expanded main basin routes around repositioned lilies without leaving the visible arena',()=>{
  const r=make(),mother=get(r,'pond-mother-duck'),lilies=['pond-lily-1'].map(id=>get(r,id));
  const ducks=['pond-mother-duck','pond-duckling-1','pond-duckling-2'].map(id=>get(r,id));
  assert.equal(tap(r,'tap-pond-mother-duck'),true);
  tick(r,1.5);
  const before=mother.position.clone(),route=r.captureState().gameplay.actors[0].path;
  const target=r.dragTargets.find(t=>t.id==='pond-lily-1'),zone=r.dropZones[0];
  const ahead=route.find(p=>Math.hypot(p.x-before.x,p.z-before.z)>1.4);
  assert.ok(ahead);
  assert.equal(zone.onDrop(target,{point:V(ahead.x,ahead.z)}),true);
  let travelled=0,last=mother.position.clone(),front=false;
  for(let i=0;i<300;i++){
    r.update(.05);travelled+=mother.position.distanceTo(last);last.copy(mother.position);
    front ||= mother.position.z>2.4+POND_Z_OFFSET;
    ducks.forEach(({position:p},j)=>{
      const radius=j===0?.65:.43;
      assert.ok(p.z>=-12+radius-1e-6&&p.z<=4.5-radius+1e-6);
      assert.ok(Math.abs(p.x)<=Math.min(17,(12.2-p.z)*.72)-radius+1e-6);
      for(const lily of lilies)assert.ok(Math.hypot(p.x-lily.position.x,p.z-lily.position.z)>=radius+.98-1e-5);
    });
  }
  assert.ok(travelled>10,'mother must continue moving: '+travelled);
  assert.ok(front,'mother should visit the expanded foreground');
});

test('willow shakes and monkey peeks; fisherman waves and returns to fishing',()=>{
  const r=make(),willow=get(r,'pond-willow'),monkey=r.scene.getObjectByName('Peekaboo monkey');
  const arm=r.scene.getObjectByName('Fisherman waving arm');
  assert.equal(monkey.visible,false);
  assert.equal(tap(r,'tap-pond-willow'),true);
  tick(r,.65);assert.ok(monkey.visible);assert.ok(Math.abs(willow.rotation.z)>.01);
  assert.equal(tap(r,'tap-pond-fisherman'),true);
  tick(r,.65);assert.ok(Math.abs(arm.rotation.z)>1);
  tick(r,3);assert.equal(monkey.visible,false);assert.equal(willow.rotation.z,0);assert.equal(Math.abs(arm.rotation.z),0);
});

test('new grouped objects animate and fisherman faces pond until greeted',()=>{
  const r=make(),turtle=get(r,'pond-turtle'),koi=get(r,'pond-koi'),boat=get(r,'pond-boat'),lily=get(r,'pond-lily-1');
  const limbs=turtle.getObjectByName('Turtle retractable limbs'),fish=[1,2,3].map(i=>koi.getObjectByName('Koi '+i));
  const hull=boat.getObjectByName('Rocking sailboat'),fly=lily.getObjectByName('Lily dragonfly'),blossoms=lily.getObjectsByProperty('name','Lily blossom');
  const fisherman=get(r,'pond-fisherman'),idle=fisherman.rotation.y;
  assert.equal(idle,Math.PI/2);
  for(const id of ['turtle','boat','lily-1','fisherman'])assert.equal(tap(r,'tap-pond-'+id),true,id);
  assert.equal(tap(r,'tap-pond-koi'),true);
  r.tapTargets.find(t=>t.id==='duck-pond-water').onTap({hit:{point:V(3,-1)}});
  tick(r,.65);
  assert.ok(limbs.scale.x<.3);
  assert.ok(fish[0].position.y>.05&&fish[1].position.y>.05&&fish[2].position.y===0);
  assert.ok(hull.position.y<-.08&&Math.abs(hull.rotation.z)>.05);
  assert.ok(blossoms.length===2&&blossoms.every(b=>b.scale.x>1.2));
  assert.ok(fly.position.y>.7);
  assert.ok(fisherman.rotation.y<idle-.5);
  tick(r,3);
  assert.equal(limbs.scale.x,1);assert.ok(fish.every(f=>f.position.y===0));
  assert.equal(Math.abs(hull.position.y),0);assert.equal(fisherman.rotation.y,idle);
});

test('dragonfly perches before and after timed flight; koi circle slowly; fisherman is nearer camera',()=>{
  const r=make(),lily=get(r,'pond-lily-1'),fly=lily.getObjectByName('Lily dragonfly'),perch=fly.position.clone();
  const fish=get(r,'pond-koi').getObjectByName('Koi 1'),start=fish.position.clone(),yaw=fly.rotation.y;
  tick(r,1);
  assert.ok(fly.position.equals(perch)&&fly.rotation.y===yaw);
  assert.ok(fish.position.distanceTo(start)>.1&&fish.position.distanceTo(start)<.35);
  assert.ok(Math.abs(Math.hypot(fish.position.x,fish.position.z)-.48)<1e-8);
  assert.equal(tap(r,'tap-pond-lily-1'),true);tick(r,1.3);
  assert.ok(fly.position.y>perch.y+.4);
  tick(r,4);
  assert.ok(fly.position.equals(perch)&&fly.rotation.y===yaw);
  assert.ok(lily.getObjectsByProperty('name','Lily blossom').every(b=>b.scale.x===1));
  assert.ok(get(r,'pond-fisherman').position.z>2.5+POND_Z_OFFSET);
});

test('water click makes koi jump in overlapping succession without moving the group',()=>{
  const r=make(),koi=get(r,'pond-koi'),origin=koi.position.clone(),goal=V(3,-1);
  const waterTap=r.tapTargets.find(t=>t.id==='duck-pond-water');
  assert.equal(waterTap.onTap({hit:{point:goal}}),true);
  tick(r,.65);
  assert.ok(koi.position.equals(origin));
  assert.ok(koi.getObjectByName('Koi 1').position.y>.1);
  const fish=[1,2,3].map(i=>koi.getObjectByName('Koi '+i)),jumped=new Set();let overlapAB=false,overlapBC=false;
  for(let i=0;i<65;i++){
    r.update(.05);
    const airborne=fish.filter(f=>f.position.y>.001);
    overlapAB ||= airborne.includes(fish[0])&&airborne.includes(fish[1]);
    overlapBC ||= airborne.includes(fish[1])&&airborne.includes(fish[2]);
    airborne.forEach(f=>jumped.add(f));
    assert.ok(koi.position.equals(origin));
  }
  assert.equal(jumped.size,3);assert.ok(overlapAB&&overlapBC);
  assert.ok(fish.every(f=>f.position.y===0));
  const target=r.dragTargets.find(t=>t.id==='pond-koi');
  assert.equal(waterTap.onTap({hit:{point:V(-2,-1)}}),true);
  assert.equal(target.place(V(3,-1)),true);
  const placed=koi.position.clone();tick(r,3);assert.ok(koi.position.equals(placed));
});

test('three sakura trees have independent replayable falling petal effects',()=>{
  const r=make(),trees=[1,2,3].map(i=>get(r,'pond-sakura-'+i));
  const petals=[1,2,3].map(i=>r.scene.getObjectByName('Falling sakura petals '+i));
  trees[2].visible=false;
  assert.equal(tap(r,'tap-pond-sakura-3'),false);
  assert.ok(tap(r,'tap-pond-sakura-1'));assert.equal(tap(r,'tap-pond-sakura-1'),false);
  tick(r,1);assert.ok(petals[0].visible&&!petals[1].visible&&!petals[2].visible);
  assert.ok(tap(r,'tap-pond-sakura-2'));tick(r,2);
  assert.ok(petals[0].material.opacity<1&&petals[1].visible);
  const state=r.captureState(),rebuilt=make();rebuilt.restoreState(state);
  assert.ok(rebuilt.scene.getObjectByName('Falling sakura petals 1').visible);
  tick(r,3);assert.ok(petals.every(p=>!p.visible));
  assert.ok(tap(r,'tap-pond-sakura-1'));r.reset();assert.ok(petals.every(p=>!p.visible));
});

test('frog crossing resumes from saved state and lands on the reserved shore',()=>{
  const r=make(),q=createObjectQueue(r.objectQueue);
  while(q.current){const item=q.current;assert.ok(q.place(item,{point:item.object.position.clone()}));}
  markSceneIntroCompleted(r);
  assert.ok(tap(r,'tap-pond-frog'));tick(r,2);
  const state=captureSceneState(r),rebuilt=make();restoreSceneState(rebuilt,state);
  const frog=get(rebuilt,'pond-frog'),target=rebuilt.dragTargets.find(t=>t.id==='pond-frog');
  assert.ok(frog.position.distanceTo(get(r,'pond-frog').position)<1e-7);assert.equal(target.enabled(),false);
  tick(r,12);tick(rebuilt,12);
  assert.ok(frog.position.distanceTo(get(r,'pond-frog').position)<1e-7);assert.ok(target.enabled());q.close();
});

test('second turtle retracts independently and resets',()=>{
  const r=make(),first=get(r,'pond-turtle').getObjectByName('Turtle retractable limbs'),second=get(r,'pond-turtle-2').getObjectByName('Turtle retractable limbs');
  assert.ok(tap(r,'tap-pond-turtle-2'));r.update(.5);
  assert.ok(second.scale.x<1);assert.equal(first.scale.x,1);
  r.reset();assert.equal(second.scale.x,1);
});

test('bridge tap shakes the deck, panics nearby animals, then calms down; trees sway; food bowl has a big tap area',()=>{
  const r=make(),bridge=get(r,'pond-bridge'),fisher=get(r,'pond-fisherman'),home=fisher.position.y;
  assert.equal(tap(r,'tap-pond-bridge'),true);tick(r,.5);
  assert.ok(Math.abs(bridge.rotation.z)>0||Math.abs(bridge.position.y)>0);
  assert.equal(tap(r,'tap-pond-bridge'),false);
  tick(r,4);assert.equal(bridge.rotation.z,0);assert.equal(bridge.position.y,0);assert.equal(fisher.position.y,home);
  assert.equal(tap(r,'sway-pond-tree-0'),true);assert.equal(tap(r,'sway-pond-movable-tree-1'),true);
  tick(r,.4);tick(r,3);
  const food=r.tapTargets.find(t=>t.id==='tap-pond-food-0');
  assert.equal(food.object.name,'Duck food supply');assert.ok(food.object.getObjectByName('Duck food tap area'));
});
