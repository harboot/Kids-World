import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from '../vendor/three.module.min.js';
import { areas } from '../game.js';
import { militaryBase } from '../areas/military-base/index.js';
import { antennas, checkpoints, fence, headquarters, helipad, hospital, lookout, motorPool, repairTank, supplyDepot, northPost, generatorSite } from '../areas/military-base/layout.js';
import { hangarSite } from '../areas/military-base/robot-hangar.js';
import { walkElevation } from '../core/movement.js';
import { createPlayer, EYE_HEIGHT } from '../core/player.js';
import { createWorldManager } from '../core/world-manager.js';

async function fixture(reducedMotion, notify) {
  const camera = new THREE.PerspectiveCamera();
  const worlds = createWorldManager(THREE, {
    areas,
    camera,
    services: { reducedMotion, notify },
  });
  const visit = await worlds.load('military-base');
  const player = createPlayer(THREE, camera);
  const step = new THREE.Vector2();
  function spawn(x, z) { player.reset({ x, z }, worlds.active.area); }
  function walk(x, z, advanceArea=false) {
    for (let i = 0; i < 1500; i++) {
      step.set(x - camera.position.x, z - camera.position.z);
      if (step.length() < .095) {
        player.stop();
        return;
      }
      if(advanceArea)visit.area.update(1/60,camera.position);
      player.move(1 / 60, step.normalize(), worlds.active);
    }
    assert.fail(`Could not walk to ${x}, ${z} from ${camera.position.x.toFixed(2)}, ${camera.position.z.toFixed(2)}`);
  }
  spawn(militaryBase.spawn.x, militaryBase.spawn.z);
  function settle() {
    player.stop();
    step.set(0, 0);
    for (let i = 0; i < 30; i++) player.move(1 / 60, step, worlds.active);
    assert.ok(player.grounded, 'player settles on the floor');
  }
  return { worlds, visit, camera, spawn, walk, settle };
}

test('the South Gate leads to a walkable HQ lobby and the physical stairs work in both directions', async t => {
  const { worlds, visit, camera, walk } = await fixture();
  t.after(worlds.unload);
  visit.area.interactions.find(i=>i.label==='Start Generator').act();
  assert.equal(camera.position.y, EYE_HEIGHT);
  const { x, z, yaw } = headquarters;
  const lobby = distance => walk(x + Math.sin(yaw) * distance, z + Math.cos(yaw) * distance,true);
  walk(0, 17.35);
  lobby(18);
  lobby(5.0);
  assert.ok(Math.abs(camera.position.y - EYE_HEIGHT - .68) < 1e-6);
  lobby(18);
  assert.equal(camera.position.y, EYE_HEIGHT);
});

test('the motor pool service bay, logistics dock, and flight apron are walkable', async t => {
  const { worlds, camera, spawn, walk } = await fixture();
  t.after(worlds.unload);
  spawn(0, 49.9);
  walk(motorPool.x + 9, 49.9);
  walk(motorPool.x + 9, 39.9);
  walk(motorPool.x + 10.7, 39.9);
  walk(motorPool.x + 10.7, 35);
  assert.equal(camera.position.y, EYE_HEIGHT);

  spawn(8, 18.55);
  walk(supplyDepot.x + 4, 18.55);
  walk(supplyDepot.x + 4, supplyDepot.z + 8.65);
  assert.ok(Math.abs(camera.position.y - EYE_HEIGHT - .475) < 1e-6);

  spawn(7.5, -15.5);
  walk(helipad.x, -15.5);
  walk(helipad.x, -28.5);
  assert.ok(Math.hypot(camera.position.x - helipad.x, camera.position.z - helipad.z) < helipad.radius);
});

test('the robot hangar replaces service sheds and the roadway wraps around the HQ apron', async t => {
  const { worlds, visit, camera, spawn, walk } = await fixture();
  t.after(worlds.unload);
  assert.equal(visit.scene.getObjectByName('Service Shed 01'),undefined);
  assert.ok(visit.scene.getObjectByName('Titan maintenance mech'));
  assert.ok(visit.scene.getObjectByName('Robot inspection catwalk'));
  spawn(-39.5,-27.5);
  walk(-39.5,-30.1);
  assert.ok(Math.abs(camera.position.y-EYE_HEIGHT-hangarSite.lowerStop)<1e-6);

  const road = visit.scene.getObjectByName('Road network around the district islands');
  const hitsRoad = (x, z) => {
    const ray = new THREE.Raycaster(new THREE.Vector3(x, .10, z), new THREE.Vector3(0, -1, 0));
    return ray.intersectObject(road).length > 0;
  };
  assert.ok(hitsRoad(8, 5));
  assert.ok(hitsRoad(-30, 5));
  assert.equal(hitsRoad(headquarters.x, headquarters.z), false);
});

test('the South Lookout ramp and deck support normal player movement with guardrails', async t => {
  const { worlds, visit, camera, spawn, walk } = await fixture();
  t.after(worlds.unload);
  const { area } = visit;
  const { x, z, height } = lookout;
  const approach = lookout.rampEnd + 1.0;
  spawn(x - 7.5, z + 2.0);
  walk(x - 7.5, approach);
  walk(x, approach);
  walk(x, z);
  assert.equal(camera.position.y, EYE_HEIGHT + height);
  walk(x + 1.6, z - 1);
  assert.equal(walkElevation(area, { x: x + 2.41, z }, x + 2.56, z, height, true), null);
  walk(x, z);
  walk(x, approach);
  assert.equal(camera.position.y, EYE_HEIGHT);
  assert.equal(walkElevation(area, { x: x + 3.01, z }, x + 2.78, z, 0, true), null);

  visit.scene.updateMatrixWorld(true);
  for (const sampleZ of [z + .25, z + 4.1, z + 5.8, z + 8.2]) {
    const y = area.getGroundHeight(x, sampleZ);
    const ray = new THREE.Raycaster(new THREE.Vector3(x, y + .04, sampleZ), new THREE.Vector3(0, -1, 0), 0, .08);
    const hits = ray.intersectObject(visit.scene, true);
    assert.ok(hits.some(hit => Math.abs(hit.point.y - y) < 1e-5), `surface at ${sampleZ} matches the rendered ramp/deck`);
  }
});

test('fences, closed buildings and parked vehicles use Core collision', async t => {
  const { worlds, visit, camera, spawn } = await fixture();
  t.after(worlds.unload);
  const { area } = visit;
  const blocked = (x, z) => walkElevation(area, camera.position, x, z, 0, true) === null;
  for (const [x, z] of [[fence.east, 40], [-fence.gate, fence.south + 4], [0, fence.approach],
    [hospital.x + Math.cos(-.14)*6.85, hospital.z-Math.sin(-.14)*6.85], [repairTank.x, repairTank.z],
    [-5.65, 41.6], [helipad.x, helipad.z], [30.15, 9.1]]) {
    assert.ok(blocked(x, z), `expected a collision at ${x}, ${z}`);
  }
  spawn(0, militaryBase.spawn.z);
  assert.equal(walkElevation(area, camera.position, 0, fence.south, 0, true), 0);
});

test('mission sites are in the environment and animated scenery resets with the visit', async t => {
  let reduced = false;
  const { worlds, visit } = await fixture(() => reduced);
  t.after(worlds.unload);
  const { area, scene } = visit;
  assert.deepEqual(area.missionStatus.missions.map(({ current, total }) => [current, total]),
    [[0, 3], [0, 1], [0, 1], [0, 1], [0, 1], [0, 3], [0, 1], [0, 5], [0, 1], [0, 1]]);
  assert.ok(area.interactions.some(({ label }) => label === 'Board Helicopter'));
  for (const { name } of checkpoints.slice(1)) assert.ok(scene.getObjectByName(name));
  assert.ok(scene.getObjectByName('Open South Gate'));
  for (const { kind } of antennas) assert.ok(scene.getObjectByName('Radar ' + kind));
  for (const name of ['Tank 04 under repair', 'Supply Depot', 'Field Hospital', 'Utility helicopter', 'Helipad H']) {
    assert.ok(scene.getObjectByName(name));
  }
  const radar = scene.getObjectByName('Rotating radar antenna');
  const rotor = scene.getObjectByName('Main rotor');
  const flagGeometry = scene.getObjectByName('Animated base flag').geometry;
  const flag = flagGeometry.attributes.position;
  const patrol = scene.getObjectByName('West road patrol');
  const snapshot = () => [radar.rotation.y, rotor.rotation.y, flag.getZ(flag.count - 1), patrol.position.z];
  const initial = snapshot();
  worlds.update(.5);
  assert.equal(snapshot()[0], initial[0], 'the radar waits for activation');
  snapshot().slice(1).forEach((value, i) => assert.notEqual(value, initial[i + 1]));
  worlds.reset();
  assert.deepEqual(snapshot(), initial);
  reduced = true;
  worlds.update(.5);
  assert.deepEqual(snapshot(), initial);
  let disposed = false;
  flagGeometry.addEventListener('dispose', () => { disposed = true; });
  const reentered = await worlds.load('military-base');
  assert.ok(disposed);
  assert.equal(scene.children.length, 0);
  assert.equal(reentered.scene.getObjectByName('Rotating radar antenna').rotation.y, initial[0]);
});

test('both barracks have walkable open doors, clear aisles, and collidable bunk beds', async t => {
  const { worlds, visit, camera, spawn, walk, settle } = await fixture();
  t.after(worlds.unload);
  visit.scene.updateMatrixWorld(true);
  for (const [name, width, depth] of [['Barracks 01',10.8,14],['Barracks 02',10.45,15]]) {
    const hall = visit.scene.getObjectByName(name);
    const local = (x,z) => new THREE.Vector3(x,0,z).applyMatrix4(hall.matrixWorld);
    const approach = local(0,depth/2+1.1);
    spawn(approach.x,approach.z);
    const middle = local(0,0), rear = local(0,-4.4);
    walk(middle.x,middle.z);
    assert.equal(camera.position.y,EYE_HEIGHT+.135);
    walk(rear.x,rear.z);
    const bed = local(width/2-1.34,-4.65);
    assert.equal(walkElevation(visit.area,camera.position,bed.x,bed.z,.135,true),null);
    const wall = local(width/2-.12,0);
    assert.equal(walkElevation(visit.area,camera.position,wall.x,wall.z,.135,true),null);
    assert.equal(hall.children.filter(o=>o.name.startsWith(name+' bunk ')).length,8);
    walk(middle.x,middle.z);
    walk(approach.x,approach.z);
    settle();
    assert.equal(camera.position.y,EYE_HEIGHT);
  }
  for (const name of ['COMMAND AVE','EAST SERVICES','MOTOR POOL','BARRACKS','FLIGHT LINE','SOUTH LOOKOUT'])
    assert.equal(visit.scene.getObjectByName(name+' wayfinding'),undefined);
  assert.ok(visit.scene.children.some(o=>o.name==='Night street lamp' && o.getObjectByName('HOSPITAL →')));
});

test('North Post is walkable through its open front and contains a solid monitoring desk', async t => {
  const { worlds, visit, camera, spawn, walk, settle } = await fixture();
  t.after(worlds.unload);
  const {x,z,depth,floor}=northPost;
  const outside=z+depth/2+1.0;
  spawn(x,outside);
  walk(x,z+.30);assert.equal(camera.position.y,EYE_HEIGHT+floor);
  assert.ok(visit.scene.getObjectByName('CCTV control desk'));
  assert.equal(walkElevation(visit.area,camera.position,x,z-1.28,floor,true),null);
  walk(x,outside);settle();assert.equal(camera.position.y,EYE_HEIGHT);
});

test('Generator has an open walkable entrance, accessible start control and solid equipment', async t => {
  const {worlds,visit,camera,spawn,walk,settle}=await fixture();
  t.after(worlds.unload);
  const {x,z,depth,floor}=generatorSite;
  assert.equal(visit.scene.getObjectByName('Weather and communications lodge'),undefined);
  assert.ok(visit.scene.getObjectByName('Generator electrical panels'));
  const outside=z+depth/2+.85;
  spawn(x,outside);walk(x,z);assert.equal(camera.position.y,EYE_HEIGHT+floor);
  walk(x,z-1.25);
  const prompt=visit.area.interactions.find(i=>i.label==='Start Generator');
  assert.ok(Math.hypot(camera.position.x-prompt.x,camera.position.z-prompt.z)<prompt.radius);
  assert.equal(walkElevation(visit.area,camera.position,x-2.22,z-.95,floor,true),null);
  prompt.act();assert.equal(visit.area.missionStatus.missions.find(m=>m.id==='restore-power').complete,true);
  walk(x,z);walk(x,outside);settle();assert.equal(camera.position.y,EYE_HEIGHT);
});

test('every street and perimeter lamp sits clear of the actual asphalt', async t => {
  const {worlds,visit}=await fixture();t.after(worlds.unload);
  const road=visit.scene.getObjectByName('Road network around the district islands');
  const ray=new THREE.Raycaster(),down=new THREE.Vector3(0,-1,0);
  const poles=visit.scene.children.filter(o=>['Night street lamp','Perimeter floodlight'].includes(o.name));
  assert.ok(poles.length>=12);
  for(const pole of poles)for(const [dx,dz] of [[0,0],[.5,0],[-.5,0],[0,.5],[0,-.5]]){
    ray.set(new THREE.Vector3(pole.position.x+dx,12,pole.position.z+dz),down);
    assert.equal(ray.intersectObject(road,false).length,0,'asphalt under '+pole.position.toArray());
  }
});

test('ambient patrol actors move, reset and respect reduced motion', async t => {
  const { worlds, visit } = await fixture(() => false);
  t.after(worlds.unload);
  const { scene, area }=visit;
  const drones=scene.children.filter(o=>o.name.startsWith('Ambient patrol drone '));
  const robots=scene.children.filter(o=>o.name.startsWith('Ambient astromech patrol '));
  const guards=scene.children.filter(o=>o.name.startsWith('Ambient soldier patrol '));
  assert.equal(drones.length,4);
  assert.ok(robots.length>=2);
  assert.ok(guards.length>=6);
  const actors=[...drones,...robots,...guards];
  const snapshot=()=>actors.map(o=>o.position.toArray());
  const initial=snapshot();
  area.update(3,{x:0,y:1.7,z:0});
  snapshot().forEach((position,i)=>assert.notDeepEqual(position,initial[i]));
  area.reset();
  assert.deepEqual(snapshot(),initial);
  const quiet=await fixture(()=>true);
  t.after(quiet.worlds.unload);
  const drone=quiet.visit.scene.getObjectByName('Ambient patrol drone 1');
  const before=drone.position.toArray();
  quiet.visit.area.update(3,{x:0,y:1.7,z:0});
  assert.deepEqual(drone.position.toArray(),before);
});

test('military NPCs block player walking and stop/resume without teleporting', async t=>{
  const {worlds,visit}=await fixture(()=>false);t.after(worlds.unload);
  const {area,scene}=visit;
  const guard=scene.getObjectByName('West road patrol');
  const {x,z}=guard.position;
  assert.equal(walkElevation(area,{x:x-2,z},x,z,0,true),null);
  const initial=guard.position.clone();
  for(let i=0;i<120;i++)area.update(1/60,{x,y:1.68,z:z+.72});
  assert.ok(guard.position.distanceTo(initial)<.12);
  for(let i=0;i<120;i++)area.update(1/60,{x:0,y:1.68,z:0});
  assert.ok(guard.position.distanceTo(initial)>.5);
  area.reset();
  assert.deepEqual(guard.position.toArray(),initial.toArray());
});

test('supply forklift transports a lumber pallet, yields to the player, and resets', async t=>{
  const {worlds,visit}=await fixture(()=>false);t.after(worlds.unload);
  const {area,scene}=visit;
  const forklift=scene.getObjectByName('Supply Depot forklift');
  const pallet=scene.getObjectByName('Supply Depot lumber pallet');
  assert.ok(forklift&&pallet&&forklift.getObjectByName('Forklift seated driver'));
  const start=forklift.position.clone(),cargo=pallet.position.clone();
  area.update(1,{x:0,y:1.68,z:0});
  assert.ok(pallet.position.y>cargo.y);
  area.update(3,{x:0,y:1.68,z:0});
  assert.ok(forklift.position.distanceTo(start)>.5);
  const stopped=forklift.position.clone();
  area.update(.1,{x:stopped.x+.8,y:1.68,z:stopped.z});
  assert.deepEqual(forklift.position.toArray(),stopped.toArray());
  area.reset();
  assert.deepEqual(forklift.position.toArray(),start.toArray());
  assert.deepEqual(pallet.position.toArray(),cargo.toArray());
});

test('passing transport remains above helicopter cruise altitude and cycles off-screen',async t=>{
  const {worlds,visit}=await fixture(()=>false);t.after(worlds.unload);
  const aircraft=visit.scene.getObjectByName('Passing military aircraft');
  assert.ok(aircraft&&!aircraft.visible);
  visit.area.update(12,{x:0,y:1.68,z:0});
  assert.ok(aircraft.visible&&aircraft.position.y>=64);
  const x=aircraft.position.x;
  visit.area.update(2,{x:0,y:1.68,z:0});
  assert.ok(aircraft.position.x>x);
  visit.area.update(22,{x:0,y:1.68,z:0});
  assert.equal(aircraft.visible,false);
  visit.area.reset();assert.equal(aircraft.visible,false);
});
test('ambient boxing, conversation and map NPCs are present and animated',async t=>{
  const {worlds,visit}=await fixture(()=>false);t.after(worlds.unload);
  const {scene,area}=visit;
  const boxers=scene.children.filter(o=>o.name.startsWith('Boxing practice soldier '));
  assert.equal(boxers.length,3);
  assert.ok(scene.getObjectByName('Conversation soldier 1'));
  assert.ok(scene.getObjectByName('Conversation soldier 2'));
  assert.ok(scene.getObjectByName('Field map reading soldier')?.getObjectByName('Unfolded field map'));
  const bag=boxers[0].getObjectByName('Boxing bag swinging pad');
  const before=bag.rotation.x;
  area.update(.42,boxers[0].position);
  assert.notEqual(bag.rotation.x,before);
  const {x,z}=boxers[0].position;
  assert.equal(walkElevation(area,{x:x-1,z},x,z,0,true),null);
});

test('robot maintenance station replaces the old workshop and includes animated repair soldiers',async t=>{
  const {worlds,visit}=await fixture(()=>false);t.after(worlds.unload);
  const {scene,area}=visit;
  const station=scene.getObjectByName('Robot Maintenance Station');
  assert.ok(station);
  assert.equal(scene.getObjectByName('Maintenance'),undefined);
  const tech=station.getObjectByName('Robot repair soldier 1');
  assert.ok(tech&&station.getObjectByName('Robot repair soldier 2'));
  assert.ok(station.getObjectByName('Robot under repair 1'));
  assert.ok(station.getObjectByName('Robot under repair 2'));
  assert.equal(station.children.filter(o=>o.name==='Robot component storage rack').length,2);
  const tool=tech.getObjectByName('Robot repair spanner');
  const previous=tool.rotation.y,center=new THREE.Vector3();
  tech.getWorldPosition(center);
  area.update(.6,center);
  assert.notEqual(tool.rotation.y,previous);
  assert.equal(walkElevation(area,{x:center.x-1,z:center.z},center.x,center.z,0,true),null);
  area.reset();assert.equal(tool.rotation.y,previous);
});

test('Titan maintenance crew works on ground and catwalk, with bounded welding effects',async t=>{
  const {worlds,visit}=await fixture(()=>false);t.after(worlds.unload);
  const {scene,area}=visit;
  const hangar=scene.getObjectByName('Robot Hangar'),deck=hangar.getObjectByName('Robot inspection catwalk');
  const names=['Titan left leg welder','Titan right leg welder','Titan ground inspector'];
  for(const name of names)assert.ok(hangar.getObjectByName(name));
  const bridge=deck.getObjectByName('Titan upper bridge inspector');
  assert.ok(bridge&&deck.getObjectByName('Titan upper bridge technician'));
  const world=new THREE.Vector3();bridge.getWorldPosition(world);
  assert.equal(world.y,hangarSite.deck);
  assert.equal(walkElevation(area,{x:world.x-.9,z:world.z},world.x,world.z,hangarSite.deck,true),null);
  assert.equal(area.getGroundHeight(hangarSite.x,hangarSite.z+4.25,hangarSite.deck),hangarSite.deck);
  const sparks=hangar.getObjectByName('Titan welding sparks');
  assert.ok(sparks.isLineSegments&&!sparks.visible);
  const welder=hangar.getObjectByName('Titan left leg welder');
  welder.getWorldPosition(world);world.y+=1.68;
  area.update(.25,world);
  assert.ok(sparks.visible);
  assert.equal(sparks.geometry.getAttribute('position').count,72);
  area.update(.25,{x:70,y:1.68,z:70});
  assert.equal(sparks.visible,false);
  area.reset();assert.equal(sparks.visible,false);
});

test('hospital glass doors require generator power and close when clear',async t=>{
  const messages=[];
  const {worlds,visit}=await fixture(()=>false,m=>messages.push(m));t.after(worlds.unload);
  const {scene,area}=visit,root=scene.getObjectByName('Field Hospital');
  const left=root.getObjectByName('Hospital glass door left');
  assert.ok(left.getObjectByName('Transparent hospital door glass').material.transparent);
  const point=(x,z)=>root.localToWorld(new THREE.Vector3(x,1.68,z));
  const outside=point(0,6.0),threshold=point(0,4.77),inside=point(0,0);
  assert.equal(walkElevation(area,outside,threshold.x,threshold.z,0,true),null);
  area.update(1,outside);area.update(1,outside);
  assert.equal(left.position.x,-.805);
  assert.equal(messages.filter(m=>m.includes('Hospital door locked')).length,1);
  area.interactions.find(i=>i.label==='Start Generator').act();
  area.update(1,outside);
  assert.ok(left.position.x<-2.4);
  assert.equal(walkElevation(area,outside,threshold.x,threshold.z,0,true),0);
  assert.equal(walkElevation(area,threshold,inside.x,inside.z,0,true),0);
  area.update(1,threshold);assert.ok(left.position.x<-2.4);
  area.update(1,inside);assert.equal(left.position.x,-.805);
  assert.ok(root.getObjectByName('Hospital doctor examining patient'));
  assert.ok(root.getObjectByName('Hospital doctor reviewing chart'));
  assert.ok(root.getObjectByName('Hospital reception nurse'));
  assert.ok(root.getObjectByName('Hospital resting patient'));
  area.reset();assert.equal(left.position.x,-.805);
});

test('ambient duty soldiers have varied activities and collision outside traffic lanes',async t=>{
  const {worlds,visit}=await fixture(()=>false);t.after(worlds.unload);
  const {scene,area}=visit;
  const workers=scene.children.filter(o=>o.name.startsWith('Ambient duty '));
  assert.ok(workers.length>=8);
  const road=scene.getObjectByName('Road network around the district islands');
  const ray=new THREE.Raycaster(),down=new THREE.Vector3(0,-1,0);
  for(const worker of workers){
    const {x,z}=worker.position;
    ray.set(new THREE.Vector3(x,12,z),down);
    assert.equal(ray.intersectObject(road,false).length,0);
    assert.equal(walkElevation(area,{x:x-1,z},x,z,0,true),null);
  }
  const worker=workers.find(o=>o.getObjectByName('Training dumbbell'))??workers.find(o=>o.getObjectByName('Inspection clipboard'))??workers[0];
  const head=worker.getObjectByName('head'),before=head.rotation.toArray();
  const arm=worker.getObjectByName('rightShoulder'),armBefore=arm.rotation.toArray();
  area.update(.7,worker.position);
  assert.ok(JSON.stringify(head.rotation.toArray())!==JSON.stringify(before)||JSON.stringify(arm.rotation.toArray())!==JSON.stringify(armBefore));
});

test('ambient joggers stay on pedestrian aprons and reset their routes',async t=>{
  const {worlds,visit}=await fixture(()=>false);t.after(worlds.unload);
  const {scene,area}=visit;
  const joggers=scene.children.filter(o=>o.name.startsWith('Ambient jogger '));
  assert.ok(joggers.length>0);
  const road=scene.getObjectByName('Road network around the district islands');
  const ray=new THREE.Raycaster(),down=new THREE.Vector3(0,-1,0);
  const before=joggers.map(o=>o.position.clone());
  area.update(.8,{x:0,y:1.68,z:0});
  for(const [i,jogger] of joggers.entries()){
    assert.ok(jogger.position.distanceTo(before[i])>.1);
    ray.set(new THREE.Vector3(jogger.position.x,12,jogger.position.z),down);
    assert.equal(ray.intersectObject(road,false).length,0);
  }
  area.reset();for(const [i,jogger] of joggers.entries())assert.deepEqual(jogger.position.toArray(),before[i].toArray());
});

test('hospital interior upgrades retain clear central aisle and medical mission',async t=>{
  const {worlds,visit}=await fixture(()=>false);t.after(worlds.unload);
  const {scene,area}=visit,root=scene.getObjectByName('Field Hospital');
  for(const name of ['Hospital privacy curtain west','Hospital privacy curtain east','Hospital wheelchair','Hospital oxygen cylinder','Hospital handwashing station','Hospital pharmacy supplies shelf','Hospital waiting patient','Hospital pharmacy nurse'])
    assert.ok(root.getObjectByName(name),name);
  const p=(x,z)=>root.localToWorld(new THREE.Vector3(x,1.68,z));
  for(let z=3.4;z>=-2.4;z-=.4){
    const a=p(0,z+.2),b=p(0,z);
    assert.equal(walkElevation(area,a,b.x,b.z,0,true),0,'center aisle at '+z);
  }
  const chair=root.getObjectByName('Hospital wheelchair');
  const c=chair.getWorldPosition(new THREE.Vector3());
  assert.equal(walkElevation(area,{x:c.x+.9,z:c.z},c.x,c.z,0,true),null);
  assert.ok(area.interactions.some(i=>i.label==='Deliver Supplies'));
});

test('HQ command room keeps the stair access, central aisle and solid workstations',async t=>{
  const {worlds,visit,camera,spawn,walk}=await fixture();t.after(worlds.unload);
  const {scene,area}=visit,hq=scene.getObjectByName('Central Headquarters');
  const interior=hq.getObjectByName('Headquarters command interior');
  assert.ok(interior);
  assert.equal(interior.children.filter(o=>o.name.startsWith('HQ operator workstation ')).length,4);
  assert.equal(interior.getObjectByName('Headquarters main video wall').children.filter(o=>o.name.startsWith('HQ video wall display ')).length,6);
  for(let i=1;i<=8;i++)assert.ok(interior.getObjectByName('HQ operator position '+i));
  for(const name of ['HQ tactical command table','HQ briefing table','HQ security reception','HQ communications server rack 1'])
    assert.ok(interior.getObjectByName(name),name);
  const at=(x,z)=>hq.localToWorld(new THREE.Vector3(x,0,z));
  area.interactions.find(i=>i.label==='Start Generator').act();
  const outside=at(0,13);spawn(outside.x,outside.z);
  for(const z of [8,5,0,-4,-7]){
    const p=at(0,z);walk(p.x,p.z,true);
    assert.ok(Math.abs(camera.position.y-EYE_HEIGHT-.68)<1e-6);
  }
  const desk=interior.getObjectByName('HQ operator workstation 1');
  const p=desk.getWorldPosition(new THREE.Vector3());
  assert.equal(walkElevation(area,{x:p.x,z:p.z+1},p.x,p.z,.68,true),null);
  walk(outside.x,outside.z,true);
  assert.equal(camera.position.y,EYE_HEIGHT);
});

test('HQ phase 3 crew uses seated operators and preserves the central aisle',async t=>{
  const {worlds,visit}=await fixture(()=>false);t.after(worlds.unload);
  const {scene,area}=visit,root=scene.getObjectByName('Headquarters command interior');
  for(let i=1;i<=8;i++){
    const chair=root.getObjectByName('HQ operator chair '+i);
    assert.ok(chair.getObjectByName('HQ seated '+(i<=6?'PC operator ':'laptop operator ')+i));
  }
  for(const name of ['HQ commander','HQ operations officer','HQ security receptionist','HQ briefing officer','HQ server technician','HQ briefing attendee 1'])
    assert.ok(root.getObjectByName(name),name);
  const hq=scene.getObjectByName('Central Headquarters');
  const at=z=>hq.localToWorld(new THREE.Vector3(0,.68,z));
  for(let z=8;z>=-7;z-=.4){
    const a=at(z+.2),b=at(z);
    assert.equal(walkElevation(area,a,b.x,b.z,.68,true),.68);
  }
  const commander=root.getObjectByName('HQ commander'),p=commander.getWorldPosition(new THREE.Vector3());
  assert.equal(walkElevation(area,{x:p.x-.9,z:p.z},p.x,p.z,.68,true),null);
});
test('HQ animated screens stay on independently of generator power and reset',async t=>{
  const {worlds,visit}=await fixture(()=>false);t.after(worlds.unload);
  const {scene,area}=visit;
  const sweep=scene.getObjectByName('HQ radar scanning beam');
  assert.equal(sweep.scale.x,1);
  const generator=area.interactions.find(i=>i.label==='Start Generator');
  generator.act();generator.act();
  const root=scene.getObjectByName('Headquarters command interior');
  const viewer=root.getWorldPosition(new THREE.Vector3());
  viewer.y+=1.68;
  area.update(.5,viewer);assert.equal(sweep.scale.x,1);
  const angle=sweep.rotation.z;
  area.update(.5,viewer);assert.notEqual(sweep.rotation.z,angle);
  area.reset();assert.equal(sweep.scale.x,1);
});

test('HQ armored doors require generator power and keep threshold clear',async t=>{
  const messages=[];
  const {worlds,visit}=await fixture(()=>false,m=>messages.push(m));t.after(worlds.unload);
  const {scene,area}=visit,hq=scene.getObjectByName('Central Headquarters');
  const left=hq.getObjectByName('HQ steel door left');
  const point=z=>hq.localToWorld(new THREE.Vector3(0,.68+EYE_HEIGHT,z));
  const front=point(10),threshold=point(9.02),inside=point(3);
  assert.equal(left.position.x,-1.28);
  assert.equal(walkElevation(area,front,threshold.x,threshold.z,.68,true),null);
  area.update(1,front);area.update(1,front);
  assert.equal(left.position.x,-1.28);
  assert.equal(messages.filter(m=>m.includes('Headquarters door locked')).length,1);
  area.interactions.find(i=>i.label==='Start Generator').act();
  area.update(1,front);
  assert.ok(left.position.x<-3.8);
  assert.equal(walkElevation(area,front,threshold.x,threshold.z,.68,true),.68);
  area.update(2,threshold);assert.ok(left.position.x<-3.8);
  area.update(2,inside);assert.equal(left.position.x,-1.28);
  area.reset();assert.equal(left.position.x,-1.28);
});
test('HQ seated operators reach real keyboard anchors',async t=>{
  const {worlds,visit}=await fixture(()=>false);t.after(worlds.unload);
  const {scene,area}=visit,root=scene.getObjectByName('Headquarters command interior');
  const operator=root.getObjectByName('HQ seated PC operator 1');
  const key=root.getObjectByName('HQ keyboard left 1');
  area.update(.25,operator.getWorldPosition(new THREE.Vector3()));
  const wrist=operator.getObjectByName('leftWrist');
  const fingertip=wrist.localToWorld(new THREE.Vector3(0,-.085,.005));
  assert.ok(fingertip.distanceTo(key.getWorldPosition(new THREE.Vector3()))<.14);
});

test('major military buildings have exterior utility details',async t=>{
  const {worlds,visit}=await fixture();t.after(worlds.unload);
  for(const name of ['Central Headquarters','Field Hospital','Barracks 01','Barracks 02','Equipment Stores','Helicopter Hangar','Supply Depot','Motor Pool Garage','Air Traffic Control','Robot Maintenance Station','Generator building','North Post CCTV room','Radar Control Station','Robot Hangar']){
    const building=visit.scene.getObjectByName(name);
    assert.ok(building?.getObjectByName('Exterior utility details'),name);
  }
});

test('four ambient drones visit charging pads without moving fixed CCTV cameras',async t=>{
  const {worlds,visit}=await fixture(()=>false);t.after(worlds.unload);
  const {scene,area}=visit,station=scene.getObjectByName('Drone Docking Station');
  assert.ok(station);
  const drones=scene.children.filter(o=>o.name.startsWith('Ambient patrol drone '));
  const cameras=Array.from({length:5},(_,i)=>scene.getObjectByName('CCTV camera '+(i+1)));
  const fixed=Array.from({length:5},(_,i)=>scene.getObjectByName('Stationary CCTV drone '+(i+1)));
  assert.ok(fixed.every(Boolean));
  const fixedBefore=fixed.map(o=>o.position.toArray());
  const before=cameras.map(o=>o.position.toArray()),charged=new Set(),flew=new Set(),ranges=[0,0,0,0];
  for(let t=0;t<140;t++){
    area.update(1,{x:0,y:1.68,z:65});
    for(const [i,d] of drones.entries()){
      assert.ok(d.position.y<28);
      if(d.userData.dockingState==='charging'){
        const pad=station.getObjectByName('Drone charging pad '+(i+1)).getWorldPosition(new THREE.Vector3());
        assert.ok(Math.hypot(d.position.x-pad.x,d.position.z-pad.z)<.001);
        charged.add(i);
      }
      if(d.userData.dockingState==='patrol'){
        flew.add(i);
        const pad=station.getObjectByName('Drone charging pad '+(i+1)).getWorldPosition(new THREE.Vector3());
        ranges[i]=Math.max(ranges[i],Math.hypot(d.position.x-pad.x,d.position.z-pad.z));
        assert.ok(Math.hypot(d.position.x-21,d.position.z+35)>12,'helicopter takeoff clearance');
        assert.ok(d.position.x<-54||d.position.x>-25||d.position.z<-49||d.position.z>-24,'Titan gantry clearance');
      }
    }
  }
  assert.equal(charged.size,4);assert.equal(flew.size,4);
  assert.deepEqual(cameras.map(o=>o.position.toArray()),before);
  assert.deepEqual(fixed.map(o=>o.position.toArray()),fixedBefore);
  assert.ok(ranges.every(r=>r>30),'all patrol circuits leave the docking district');
  area.reset();assert.deepEqual(fixed.map(o=>o.position.toArray()),fixedBefore);
});

test('automated assembly and Titan service arms follow power and reset',async t=>{
  const {worlds,visit}=await fixture(()=>false);t.after(worlds.unload);
  const {scene,area}=visit;
  const assembly=scene.getObjectByName('Assembly robotic arm');
  const left=scene.getObjectByName('Titan left service robotic arm');
  const right=scene.getObjectByName('Titan right service robotic arm');
  const component=scene.getObjectByName('Robot assembly component');
  assert.ok(assembly&&left&&right&&component);
  const initial=component.position.clone(),elbow=assembly.getObjectByName('Robotic forearm link');
  const parked=elbow.position.clone(),viewer=assembly.getWorldPosition(new THREE.Vector3());
  area.update(2,viewer);assert.deepEqual(elbow.position.toArray(),parked.toArray());
  area.interactions.find(i=>i.label==='Start Generator').act();
  area.update(2.5,viewer);
  assert.equal(assembly.userData.active,true);
  assert.equal(assembly.userData.holdingComponent,true);
  assert.ok(component.position.y>initial.y+.2);
  assert.notDeepEqual(elbow.position.toArray(),parked.toArray());
  const tip=assembly.getObjectByName('Robotic tool tip').getWorldPosition(new THREE.Vector3());
  assert.ok(component.getWorldPosition(new THREE.Vector3()).distanceTo(tip)<1e-6);
  area.update(2.1,viewer);
  assert.equal(assembly.userData.holdingComponent,false);
  assert.ok(component.position.x>0);
  for(const arm of [left,right]){
    assert.equal(arm.userData.active,true);
    const p=arm.getObjectByName('Robotic tool tip').getWorldPosition(new THREE.Vector3());
    assert.ok(p.y>17&&p.z<-39);
  }
  area.reset();assert.equal(assembly.userData.active,false);
  assert.deepEqual(component.position.toArray(),initial.toArray());
  assert.deepEqual(elbow.position.toArray(),parked.toArray());
});

test('hospital has one waiting bench, divided treatment bays and always-on recovery pod',async t=>{
  const {worlds,visit}=await fixture(()=>false);t.after(worlds.unload);
  const {scene,area}=visit,root=scene.getObjectByName('Field Hospital');
  assert.equal(root.children.filter(o=>o.name==='Hospital waiting bench').length,1);
  assert.equal(root.children.filter(o=>o.name==='Hospital examination bed').length,1);
  for(const name of ['Hospital privacy curtain west','Hospital privacy curtain east','Hospital rear privacy divider west','Hospital rear privacy divider east'])
    assert.ok(root.getObjectByName(name),name);
  const pod=root.getObjectByName('Medical Recovery Pod');
  assert.ok(pod.getObjectByName('Recovery pod patient'));
  assert.ok(pod.getObjectByName('Recovery pod vital signs monitor'));
  assert.ok(pod.getObjectByName('Recovery pod transparent canopy').material.transparent);
  const scan=pod.getObjectByName('Recovery pod body scanner');
  assert.equal(scan.visible,true);
  const player=root.localToWorld(new THREE.Vector3(0,1.68,0));
  area.update(.5,player);assert.equal(scan.visible,true);
  const z=scan.position.z;area.update(.5,player);assert.notEqual(scan.position.z,z);
  const at=(x,z)=>root.localToWorld(new THREE.Vector3(x,1.68,z));
  for(let z=3.2;z>=-2.4;z-=.4){
    const a=at(0,z+.2),b=at(0,z);
    assert.equal(walkElevation(area,a,b.x,b.z,0,true),0);
  }
  const center=at(4.65,-2.65),from=at(2.8,-2.65);
  assert.equal(walkElevation(area,from,center.x,center.z,0,true),null);
  area.reset();assert.equal(scan.visible,true);
});

test('rectangular district blocks preserve the outer loop and central streets',async t=>{
  const {worlds,visit}=await fixture();t.after(worlds.unload);
  const road=visit.scene.getObjectByName('Road network around the district islands');
  const ray=new THREE.Raycaster(),down=new THREE.Vector3(0,-1,0);
  for(const [x,z] of [[-61,0],[61,0],[0,-52],[-40,49],[8,0],[-31,0],[-12,22],[34,21],[0,67]]){
    ray.set(new THREE.Vector3(x,3,z),down);assert.ok(ray.intersectObject(road,false).length,'street at '+x+','+z);
  }
});

test('all four lookout towers have a guard and roof searchlight, with clear binocular corner',async t=>{
  const {worlds,visit}=await fixture();t.after(worlds.unload);
  const {scene}=visit;
  for(const name of ['West lookout','Northwest lookout','Northeast lookout','South lookout']){
    assert.ok(scene.getObjectByName(name+' roof searchlight'));
    assert.ok(scene.getObjectByName(name+' searchlight beam'));
    const guard=scene.getObjectByName(name==='South lookout'?'Lookout checkpoint guard':name+' tower guard');
    assert.ok(guard);assert.equal(guard.position.y,lookout.height);
  }
  const guard=scene.getObjectByName('Lookout checkpoint guard');
  const binocular=scene.getObjectByName('Night vision binoculars').getWorldPosition(new THREE.Vector3());
  assert.ok(Math.hypot(guard.position.x-binocular.x,guard.position.z-binocular.z)>3);
  const road=scene.getObjectByName('Road network around the district islands');
  const ray=new THREE.Raycaster(),down=new THREE.Vector3(0,-1,0);
  for(const [x,z] of [[0,-23],[0,-17],[35,-23],[35,-15]]){
    ray.set(new THREE.Vector3(x,3,z),down);assert.ok(ray.intersectObject(road,false).length,'widened street at '+x+','+z);
  }
});

test('Supply Depot loading dock opens into furnished walkable warehouse',async t=>{
  const {worlds,visit,camera,spawn,walk}=await fixture();t.after(worlds.unload);
  const root=visit.scene.getObjectByName('Supply Depot garage interior');
  assert.ok(root);
  for(let i=1;i<=4;i++)assert.ok(root.getObjectByName('Supply Depot storage rack '+i));
  assert.ok(root.getObjectByName('Supply Depot packing workbench'));
  spawn(supplyDepot.x+4,supplyDepot.z+8.65);
  walk(supplyDepot.x,supplyDepot.z+8);
  walk(supplyDepot.x,supplyDepot.z+4);
  walk(supplyDepot.x,supplyDepot.z);
  assert.ok(Math.abs(camera.position.y-EYE_HEIGHT-.475)<1e-6);
  const at=(x,z)=>({x:supplyDepot.x+x,z:supplyDepot.z+z});
  const shelf=at(-1.9,-5);
  assert.equal(walkElevation(visit.area,at(-1.9,-3.4),shelf.x,shelf.z,.475,true),null);
  assert.ok(visit.scene.getObjectByName('Always-on interior light / Supply Depot'));
});
