import {sceneVerticalFov} from '../core/scene-framing.js';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import {createLittleFarmScene,farmGround} from '../areas/flower-garden/little-farm-scene.js';
import {cameraAnglePose} from '../core/scene-camera.js';
import {createSceneRide} from '../core/scene-ride.js';
import {farmRoadZ,farmRoadLimit,farmTractorPlacementLimit} from '../areas/flower-garden/little-farm-extras.js';
import {createObjectQueue} from '../core/object-queue.js';
import {captureSceneState,restoreSceneState} from '../core/scene-state.js';

test('Little Farm phase 4A has movable shelters, visible eggs and free-range animal models',()=>{
  const r=createLittleFarmScene(THREE),s=r.scene;
  assert.equal(r.config.id,'little-farm');
  const names=['Open cow shelter','Chicken coop','Cow 1','Cow 2','Calf','Hen 1','Hen 2','Rooster','Chick group'];
  for(const name of names){
    const obj=s.getObjectByName(name);assert.ok(obj,name);
    assert.equal(obj.position.y,farmGround(obj.position.x,obj.position.z));
    for(const aspect of [16/9,21/9]){
      const camera=new THREE.PerspectiveCamera(sceneVerticalFov(aspect,r.config.framing),aspect,.05,1000);
      camera.position.set(...r.config.position);camera.lookAt(...r.config.target);camera.updateMatrixWorld();
      const center=new THREE.Box3().setFromObject(obj).getCenter(new THREE.Vector3()).project(camera);
      assert.ok(Math.abs(center.x)<.95&&Math.abs(center.y)<.95,name+' framing');
    }
  }
  assert.equal(s.getObjectByName('Egg nesting rack').children.filter(o=>/^Nest /.test(o.name)).length,3);
  assert.ok(s.getObjectByName('Egg 2-1'));
  assert.ok(s.getObjectByName('Farm soft shadows'));
  assert.notDeepEqual(cameraAnglePose(r.config,0).position,cameraAnglePose(r.config,2).position);
  assert.equal(r.objectQueue.length,21);
  assert.ok(r.tapTargets.length>10);
});
test('Little Farm cloud and wind lifecycle honors reduced motion and restores state',()=>{
  let reduced=false;
  const r=createLittleFarmScene(THREE,{reducedMotion:()=>reduced});
  const cloud=r.dragTargets[0],initial=cloud.object.position.clone();
  r.update(.5);assert.notEqual(cloud.object.position.x,initial.x);
  const state=r.captureState(),saved=cloud.object.position.clone();
  reduced=true;r.update(.5);assert.ok(cloud.object.position.equals(saved));
  r.reset();assert.ok(cloud.object.position.distanceTo(initial)<1e-8);
  r.restoreState(state);assert.ok(cloud.object.position.distanceTo(saved)<1e-8);
});

const advance=(r,seconds)=>{for(let i=0;i<seconds*20;i++)r.update(.05);};
const target=(r,id)=>r.dragTargets.find(t=>t.id===id);
function drop(r,kind,x,z,existing=false){
  const zone=r.dropZones.find(t=>t.id==='farm-'+kind+'-drop');
  return zone.onDrop(target(r,'farm-'+kind+(existing?'-dropped':'-supply')),{point:new THREE.Vector3(x,0,z)});
}
test('Animals wander, tap reactions play cues, followers remain near mothers and shadows update',()=>{
  const cues=[],r=createLittleFarmScene(THREE,{playCue:(...args)=>cues.push(args)});
  const cow=r.scene.getObjectByName('Cow 1'),hen=r.scene.getObjectByName('Hen 1'),calf=r.scene.getObjectByName('Calf');
  const start=cow.position.clone(),wing=hen.getObjectByName('Wing');
  const tap=r.tapTargets.find(t=>t.object===hen);
  assert.ok(tap.onTap());assert.equal(tap.onTap(),false);advance(r,.3);
  assert.notEqual(wing.rotation.z,0);assert.equal(cues.length,1);
  advance(r,30);assert.ok(cow.position.distanceTo(start)>.2);
  assert.ok(calf.position.distanceTo(cow.position)<3);
  for(let i=1;i<=3;i++)assert.ok(r.scene.getObjectByName('Chick '+i).getWorldPosition(new THREE.Vector3()).distanceTo(hen.position)<3);
  assert.ok(tap.onTap());
  r.reset();assert.ok(cow.position.equals(start));
});
test('Hay and corn accept forgiving drops, are eaten by the appropriate animals and replenish',()=>{
  const r=createLittleFarmScene(THREE);
  assert.ok(activityDrop(r,'hay-supply','shelter-feed-drop'));assert.ok(drop(r,'corn',3,0));
  assert.equal(target(r,'farm-hay-supply').enabled(),false);
  assert.equal(target(r,'farm-corn-supply').enabled(),false);
  const state=r.captureState().wildlife;
  assert.ok(state.feeds[0].assignment.actor<3);
  assert.ok(state.feeds[1].assignment.actor>=3);
  advance(r,3);
  const saved=r.captureState(),rebuilt=createLittleFarmScene(THREE);
  rebuilt.restoreState(saved);
  assert.deepEqual(rebuilt.captureState().wildlife.feeds,saved.wildlife.feeds);
  assert.ok(drop(rebuilt,'corn',2,1,true));
  advance(rebuilt,75);
  assert.equal(target(rebuilt,'farm-hay-supply').enabled(),true);
  assert.equal(target(rebuilt,'farm-corn-supply').enabled(),true);
  assert.ok(activityDrop(rebuilt,'hay-supply','shelter-feed-drop'));
  assert.ok(drop(rebuilt,'corn',3,1));
  rebuilt.reset();assert.equal(target(rebuilt,'farm-hay-dropped').object.visible,false);
});
test('Food can be dragged without being consumed during the gesture',()=>{
  const r=createLittleFarmScene(THREE);assert.ok(drop(r,'corn',3,0));
  const t=target(r,'farm-corn-dropped');t.onDragState(true);
  const before=r.captureState().wildlife.feeds[1].remaining;advance(r,4);
  assert.equal(r.captureState().wildlife.feeds[1].remaining,before);t.onDragState(false);
  assert.ok(drop(r,'corn',3,1,true));advance(r,40);assert.equal(t.object.visible,false);
});

const activityTap=(r,id)=>r.tapTargets.find(t=>t.id==='tap-farm-'+id);
const activityDrop=(r,id,zone)=>r.dropZones.find(z=>z.id==='farm-'+zone).onDrop(target(r,'farm-'+id),{point:new THREE.Vector3()});
test('Collecting eggs fills basket and a hen lays a replacement after entering the coop',()=>{
  const r=createLittleFarmScene(THREE);
  assert.ok(activityDrop(r,'egg-0','warehouse-egg-drop'));
  assert.equal(r.captureState().activities.count,1);assert.equal(target(r,'farm-egg-0').object.visible,false);
  assert.equal(r.scene.getObjectByName('Collected egg 1'),undefined);assert.ok(r.captureState().activities.shake>0);
  let entered=false;
  for(let i=0;i<600;i++){r.update(.05);const s=r.captureState().activities;entered||=s.lay?.stage==='sit';if(s.eggs[0])break;}
  assert.ok(entered);assert.ok(target(r,'farm-egg-0').object.visible);
  assert.equal(r.captureState().activities.count,1);
  const restored=createLittleFarmScene(THREE);restored.restoreState(r.captureState());
  assert.equal(restored.captureState().activities.count,1);
  assert.equal(restored.scene.getObjectByName('Collected egg 1'),undefined);
});
test('Adult cow approaches stationary empty bucket, fills visibly and restores mid-action',()=>{
  const r=createLittleFarmScene(THREE),bucket=r.scene.getObjectByName('Milk bucket'),home=bucket.position.clone();
  advance(r,.1);const cow=r.scene.getObjectByName('Cow '+(r.captureState().activities.milkCow+1)),start=cow.position.clone();
  assert.equal(r.captureState().activities.milking,false);
  for(let i=0;i<700&&!r.captureState().activities.milking;i++)r.update(.05);
  assert.ok(r.captureState().activities.milking);assert.ok(cow.position.distanceTo(start)>.3);assert.ok(bucket.position.equals(home));
  const pos=cow.position.clone();
  advance(r,1);assert.ok(cow.position.equals(pos));
  assert.ok(r.scene.getObjectByName('Milk stream').visible);
  const state=r.captureState(),restored=createLittleFarmScene(THREE);restored.restoreState(state);
  assert.ok(restored.scene.getObjectByName('Milk stream').visible);
  advance(restored,3);
  assert.equal(restored.captureState().activities.milkLevel,1);
  assert.equal(restored.captureState().activities.milkCow,null);
  assert.ok(restored.scene.getObjectByName('Milk surface').visible);
  assert.ok(activityDrop(restored,'milk-bucket','warehouse-milk-drop'));
  assert.equal(restored.captureState().activities.milkLevel,0);
});
test('Pump refills trough and animals drink; grooming brush is removed',()=>{
  const r=createLittleFarmScene(THREE);
  assert.ok(!r.scene.getObjectByName('Cow grooming brush'));
  assert.ok(!r.scene.getObjectByName('Grooming heart'));
  assert.ok(!r.dragTargets.some(t=>t.id.includes('brush')));
  assert.ok(!r.dropZones.some(z=>z.id.includes('brush')));
  assert.ok(activityTap(r,'pump').onTap());
  advance(r,20);assert.ok(r.captureState().activities.waterLevel<1);
  r.reset();assert.equal(r.captureState().activities.waterLevel,0);assert.equal(r.captureState().activities.count,0);
});

test('Inventory box hides all twenty-one objects, including wildlife and shelters, and gates activities until placement',()=>{
  const r=createLittleFarmScene(THREE),q=createObjectQueue(r.objectQueue);
  assert.equal(q.remaining,21);assert.ok(r.objectQueue.every(i=>!i.object.visible));
  assert.ok(!r.scene.getObjectByName('Cow 1').visible);assert.ok(!r.scene.getObjectByName('Chicken coop').visible);
  assert.equal(target(r,'farm-hay-supply').enabled(),true);
  assert.equal(target(r,'farm-egg-0').enabled(),false);
  assert.equal(activityTap(r,'pump').enabled(),false);
  assert.equal(q.place(r.objectQueue[1],{point:new THREE.Vector3()}),false);
  while(q.current){const item=q.current;assert.ok(q.place(item,{point:item.object.position.clone()}),item.id);}
  assert.equal(q.remaining,0);assert.ok(r.objectQueue.every(i=>i.object.visible));
  assert.ok(target(r,'farm-hay-supply').enabled());assert.ok(target(r,'farm-egg-0').enabled());assert.ok(activityTap(r,'pump').enabled());
});
test('Fixed feed station and warehouse work after queue placement',()=>{
  const r=createLittleFarmScene(THREE),q=createObjectQueue(r.objectQueue);
  while(q.current){const item=q.current;assert.ok(q.place(item,{point:item.object.position.clone()}));}
  const groundZone=r.dropZones.find(z=>z.id==='farm-decoration-ground');
  const hay=r.scene.getObjectByName('Hay feed station'),source=target(r,'farm-hay-supply');
  assert.equal(source.object.parent,hay);
  assert.ok(!r.objectQueue.some(e=>e.object===hay));
  assert.ok(activityDrop(r,'egg-0','warehouse-egg-drop'));
  const water=target(r,'farm-water-trough');
  assert.ok(groundZone.onDrop(water,{point:new THREE.Vector3(0,0,1)}));
  assert.ok(activityTap(r,'pump').onTap());
  advance(r,1);assert.equal(groundZone.onDrop(water,{point:new THREE.Vector3(0,0,-1)}),false);
  const snapshot=captureSceneState(r),rebuilt=createLittleFarmScene(THREE);restoreSceneState(rebuilt,snapshot);
  const q2=createObjectQueue(rebuilt.objectQueue);
  assert.equal(q2.remaining,0);
  assert.deepEqual(rebuilt.scene.getObjectByName('Hay feed station').position.toArray(),hay.position.toArray());
  assert.equal(rebuilt.captureState().activities.count,1);
  assert.equal(rebuilt.captureState().activities.waterLevel,r.captureState().activities.waterLevel);
});
test('Hay drops into cow shelter, locks it while occupied and animals consume serving',()=>{
  const r=createLittleFarmScene(THREE);
  assert.ok(activityDrop(r,'hay-supply','shelter-feed-drop'));
  const tray=target(r,'farm-cow-shelter');
  assert.equal(tray.enabled(),false);
  assert.ok(target(r,'farm-hay-dropped').object.position.y>farmGround(0,0)+.15);
  advance(r,75);
  assert.ok(target(r,'farm-hay-supply').enabled());
  assert.ok(tray.enabled());
});

test('Tractor is constrained to foreground road and takes a seated ride with constant center focus',()=>{
  const camera=new THREE.PerspectiveCamera(68,16/9,.05,1000);
  camera.position.set(0,4.1,9.5);camera.lookAt(0,.95,-1.7);
  const original=camera.position.clone(),rotation=camera.quaternion.clone();
  const ride=createSceneRide(THREE,{camera});
  const r=createLittleFarmScene(THREE,{startSceneRide:c=>ride.start(c)});
  const tractor=target(r,'farm-tractor'),q=createObjectQueue(r.objectQueue);
  while(q.current){let i=q.current;assert.ok(q.place(i,{point:i===r.objectQueue.at(-1)?new THREE.Vector3(2,0,-5):i.object.position.clone()}));}
  assert.equal(tractor.object.position.z,farmRoadZ);assert.equal(tractor.object.position.x,2);
  assert.equal(tractor.constrainPosition(new THREE.Vector3(99,0,-99)).x,farmTractorPlacementLimit);
  const groundZone=r.dropZones.find(z=>z.id==='farm-decoration-ground');
  assert.ok(groundZone.onDrop(target(r,'farm-fence-1'),{point:new THREE.Vector3(-3,0,4.5)}));
  assert.ok(target(r,'farm-fence-1').object.position.z<3.83);
  assert.ok(activityTap(r,'tractor').onTap());assert.equal(tractor.enabled(),false);
  let low=Infinity,high=-Infinity;
  for(let i=0;i<440;i++){
    r.update(.05);ride.update(.05);
    low=Math.min(low,tractor.object.position.x);high=Math.max(high,tractor.object.position.x);
    assert.equal(tractor.object.position.z,farmRoadZ);
    if(i>20&&i<390){
      const expected=new THREE.Vector3(0,1.02,-1.3).sub(camera.position).normalize();
      assert.ok(camera.getWorldDirection(new THREE.Vector3()).dot(expected)>.999);
    }
  }
  assert.ok(low<-farmRoadLimit+.1&&high>farmRoadLimit-.1);
  assert.equal(tractor.object.position.x,2);assert.ok(tractor.enabled());
  assert.ok(camera.position.equals(original));assert.ok(camera.quaternion.equals(rotation));
});
test('Queued puddles have repeatable pooled splash particles',()=>{
  const r=createLittleFarmScene(THREE);
  for(let i=1;i<=2;i++){
    const tap=activityTap(r,'mud-'+i),root=tap.object,particles=root.children.slice(3);
    assert.ok(root.visible);assert.ok(r.objectQueue.some(q=>q.object===root));
    assert.ok(tap.onTap());advance(r,.4);
    assert.ok(particles.some(p=>p.visible&&p.position.y>.2));
    advance(r,1);assert.ok(particles.every(p=>!p.visible));
    assert.ok(tap.onTap());r.reset();assert.ok(particles.every(p=>!p.visible));
  }
});

test('Rear farm placement supports moved coop, animals and the combined pump',()=>{
  const r=createLittleFarmScene(THREE),q=createObjectQueue(r.objectQueue);
  const cow=r.scene.getObjectByName('Cow 1'),initial=cow.position.clone();
  advance(r,5);assert.ok(cow.position.equals(initial));
  assert.equal(activityTap(r,'cow-1').onTap(),false);
  assert.ok(q.place(q.current,{point:new THREE.Vector3(-8,0,-8)}));
  assert.ok(q.place(q.current,{point:new THREE.Vector3(7,0,-7)}));
  assert.ok(q.place(q.current,{point:new THREE.Vector3(-2,0,-7)}));
  assert.ok(cow.position.z<-6);
  while(q.current){const item=q.current;assert.ok(q.place(item,{point:item.object.position.clone()}),item.id);}
  const trough=target(r,'farm-water-trough').object,pump=r.scene.getObjectByName('Farm water pump');
  assert.equal(pump.parent,trough);assert.ok(!r.objectQueue.some(e=>e.object===pump));
  const zone=r.dropZones.find(z=>z.id==='farm-decoration-ground');
  assert.ok(zone.onDrop(target(r,'farm-water-trough'),{point:new THREE.Vector3(0,0,-6)}));
  assert.ok(trough.position.z<-5);assert.ok(activityTap(r,'pump').onTap());
  assert.ok(activityDrop(r,'egg-0','warehouse-egg-drop'));
  advance(r,60);
  assert.ok(target(r,'farm-egg-0').object.visible);
  const snapshot=captureSceneState(r),rebuilt=createLittleFarmScene(THREE);restoreSceneState(rebuilt,snapshot);
  assert.deepEqual(rebuilt.scene.getObjectByName('Chicken coop').position.toArray(),r.scene.getObjectByName('Chicken coop').position.toArray());
});

test('Chicks are a single queued group and face the camera while hopping sequentially',()=>{
  const r=createLittleFarmScene(THREE),group=r.scene.getObjectByName('Chick group');
  assert.equal(r.objectQueue.filter(e=>e.object===group).length,1);
  assert.equal(group.children.filter(c=>c.name.startsWith('Chick ')).length,3);
  assert.ok(activityTap(r,'chick-group').onTap());
  advance(r,.2);assert.ok(Math.abs(group.rotation.y-Math.atan2(-group.position.x,13-group.position.z))<1e-8);
  assert.ok(group.children[0].position.y>0);assert.equal(group.children[1].position.y,0);
  advance(r,.45);assert.ok(group.children[1].position.y>0);assert.equal(group.children[0].position.y,0);
  advance(r,4);assert.ok(group.children.every(c=>c.position.y===0));
});
test('Full milk bucket can be delivered to warehouse and refilled; stored milk survives revisit',()=>{
  const r=createLittleFarmScene(THREE);
  advance(r,8);assert.equal(r.captureState().activities.milkLevel,1);
  assert.ok(activityDrop(r,'milk-bucket','warehouse-milk-drop'));
  assert.equal(r.captureState().activities.milkCount,1);
  assert.equal(r.captureState().activities.milkLevel,0);
  assert.equal(r.scene.getObjectByName('Stored milk 1'),undefined);assert.ok(r.captureState().activities.shake>0);
  const rebuilt=createLittleFarmScene(THREE);rebuilt.restoreState(r.captureState());
  assert.equal(rebuilt.captureState().activities.milkCount,1);
  advance(rebuilt,15);assert.equal(rebuilt.captureState().activities.milkLevel,1);
});

test('Four independent fences snap end-to-end and can be separated again',()=>{
  const r=createLittleFarmScene(THREE),zone=r.dropZones.find(z=>z.id==='farm-decoration-ground');
  const fences=[1,2,3,4].map(i=>target(r,'farm-fence-'+i));
  const place=(f,x,z)=>zone.onDrop(f,{point:new THREE.Vector3(x,0,z)});
  assert.ok(place(fences[0],-10.5,-3));
  assert.ok(place(fences[1],-8.7,-2.7));
  assert.ok(Math.abs(fences[1].object.position.x-fences[0].object.position.x-1.92)<1e-7);
  assert.equal(fences[1].object.position.z,fences[0].object.position.z);
  const saved=fences[0].object.position.clone();
  assert.ok(place(fences[1],0,2.5));assert.ok(fences[0].object.position.equals(saved));
  assert.ok(fences[1].object.position.distanceTo(saved)>3);
  assert.equal(r.objectQueue.filter(i=>i.id.startsWith('farm-flowers-')).length,2);
});

test('Closed warehouse has unlimited produce deliveries and wobble returns to rest',()=>{
  const r=createLittleFarmScene(THREE),warehouse=r.scene.getObjectByName('Farm warehouse');
  for(let i=0;i<12;i++){
    const egg=target(r,'farm-egg-0');egg.object.visible=true;
    assert.ok(activityDrop(r,'egg-0','warehouse-egg-drop'));
  }
  assert.equal(r.captureState().activities.count,12);
  advance(r,.1);assert.notEqual(warehouse.rotation.z,0);
  advance(r,1);assert.equal(warehouse.rotation.z,0);
  assert.equal(r.scene.getObjectByName('Collected egg 1'),undefined);
});

test('Hen jumps before running; rooster attracts the three chicks while keeping its reaction',()=>{
  const r=createLittleFarmScene(THREE),hen=r.scene.getObjectByName('Hen 1'),rooster=r.scene.getObjectByName('Rooster'),chicks=r.scene.getObjectByName('Chick group');
  const origin=hen.position.clone();assert.ok(activityTap(r,'hen-1').onTap());advance(r,.28);
  assert.ok(hen.position.y-origin.y>.65);assert.equal(hen.position.x,origin.x);assert.equal(hen.position.z,origin.z);
  advance(r,.8);assert.ok(Math.hypot(hen.position.x-origin.x,hen.position.z-origin.z)>.2);
  const dist=()=>Math.hypot(chicks.position.x-rooster.position.x,chicks.position.z-rooster.position.z);
  const before=dist();assert.ok(activityTap(r,'rooster').onTap());advance(r,.25);
  assert.notEqual(rooster.getObjectByName('Wing').rotation.z,0);
  advance(r,5);assert.ok(dist()<before);assert.ok(dist()<1.8);
});

test('Auto milk waits for visible bucket and retargets after the bucket is moved',()=>{
  const r=createLittleFarmScene(THREE),bucket=target(r,'farm-milk-bucket');
  bucket.object.visible=false;advance(r,3);assert.equal(r.captureState().activities.milkCow,null);
  bucket.object.visible=true;advance(r,.1);assert.notEqual(r.captureState().activities.milkCow,null);
  bucket.onDragState(true);advance(r,.2);assert.equal(r.captureState().activities.milkCow,null);
  assert.ok(r.dropZones.find(z=>z.id==='farm-milk-ground').onDrop(bucket,{point:new THREE.Vector3(1,0,2.5)}));
  bucket.onDragState(false);const home=bucket.object.position.clone();advance(r,25);
  assert.equal(r.captureState().activities.milkLevel,1);assert.ok(bucket.object.position.equals(home));
});
