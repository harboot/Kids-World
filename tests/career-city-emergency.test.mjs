import assert from 'node:assert/strict';
import { test } from 'node:test';
import city from '../areas/career-city/index.js';
import { incidents, services } from '../areas/career-city/emergency-layout.js';
import { fireStationDeck } from '../areas/career-city/fire-station.js';
import { createDynamicMissions } from '../core/dynamic-missions.js';
import { nearestInteraction } from '../core/interactions.js';
import { createPlayer, EYE_HEIGHT } from '../core/player.js';
import { roadRoutes } from '../areas/career-city/layout.js';
import { floorHeight, overlaps, walkElevation } from '../core/movement.js';
import { canPlaceVehicle } from '../core/vehicle-driving.js';
import { createWorldManager } from '../core/world-manager.js';
import { areas as activeAreas } from '../game.js';
const areas = { ...activeAreas, 'career-city': { ...city, show: true, loadModule: async () => ({ default: city }) } };
import * as THREE from '../vendor/three.module.min.js';

function harness(random = () => 0, hud) {
  const camera = new THREE.PerspectiveCamera();
  const scene = new THREE.Scene();
  const completed = [];
  const world = city.load({ THREE, scene, camera, random, hud, completeLevel: id => completed.push(id) });
  const { interactions } = world;
  const item = label => interactions.find(entry => entry.label === label);
  const row = id => world.missionStatus.missions.find(entry => entry.id === id);
  const object = name => scene.getObjectByName(name);
  const hulls = new Map(services.map(service => {
    const position = object(service.vehicle).position;
    return [service.id, world.obstacles.find(obstacle => obstacle.footprint?.x === position.x &&
      obstacle.footprint.z === position.z)];
  }));
  const visit = (x, z) => {
    camera.position.set(x, 1.72, z);
    world.update(0, camera.position);
  };
  const run = (seconds, input = { x: 0, y: 0 }) => {
    for (let i = 0; i < Math.ceil(seconds / 0.05); i++) {
      control?.drive(0.05, input);
      world.update(0.05, camera.position);
    }
  };
  let control;
  const board = service => {
    const action = item('Drive ' + service.vehicle);
    assert.ok(action.active, service.vehicle + ' is available');
    visit(action.x, action.z);
    assert.equal(nearestInteraction(interactions, camera.position), action);
    action.act({ guideCamera(look, options) {
      control = options;
      return position => { control = undefined; visit(position.x, position.z); };
    } });
    assert.ok(control, 'CORE driving begins');
  };
  const relocateVehicle = (service, x, z, yaw) => {
    assert.ok(control, 'vehicle must be occupied to synchronize its pose');
    const collision = { obstacles: world.obstacles, own: new Set([hulls.get(service.id)]),
      collisionGrid: world.collisionGrid, traversal: {}, width: city.width, depth: city.depth };
    assert.ok(canPlaceVehicle(x, z, yaw, collision, { ...service, eyeHeight: service.height - 0.45 }),
      service.vehicle + ' fits the authored staging position');
    object(service.vehicle).position.set(x, 0, z);
    object(service.vehicle).rotation.y = yaw;
    control.drive(0, { x: 0, y: 0 });
    world.update(0, camera.position);
  };
  function faceVehicle(service, yaw) {
    const model = object(service.vehicle);
    for (let attempt = 0; attempt < 52; attempt++) {
      const delta = yaw - model.rotation.y;
      const turn = Math.atan2(Math.sin(delta), Math.cos(delta));
      if (Math.abs(turn) < 0.012) return;
      run(0.05, { x: -THREE.MathUtils.clamp(turn / 0.081, -1, 1), y: 0 });
    }
    assert.fail(service.vehicle + ' cannot turn at ' + model.position.toArray());
  }
  function travel(service, x, z, reverse = false) {
    const model = object(service.vehicle);
    const heading = Math.atan2(x - model.position.x, z - model.position.z);
    faceVehicle(service, heading + (reverse ? Math.PI : 0));
    for (let attempt = 0; attempt < 800; attempt++) {
      const forward = Math.sin(heading) * (x - model.position.x) + Math.cos(heading) * (z - model.position.z);
      if (forward <= 0.055 || object('Fire engine water').visible) break;
      const throttle = Math.min(0.62, Math.max(0.04, forward * 0.14));
      run(0.05, { x: 0, y: (reverse ? 1 : -1) * throttle });
    }
    run(0.45);
    assert.ok(Math.hypot(x - model.position.x, z - model.position.z) < (object('Fire engine water').visible ? 1.85 : 0.28),
      service.vehicle + ' did not reach ' + [x, z] + ' from ' + model.position.toArray());
  }
  function tell(label) {
    const action = item(label);
    assert.ok(action.active, label);
    assert.equal(nearestInteraction(interactions, camera.position), action);
    action.act();
  }
  function exit() {
    assert.ok(control);
    control.prompt.act();
    assert.equal(control, undefined, 'CORE found room to exit');
  }
  return { world, row, object, completed, item, visit, run, board, relocateVehicle, travel, tell, exit, camera, prompt: () => control?.prompt };
}

const [fire, medical, police] = services;
const marker = 'Emergency objective marker';

test('dynamic mission controller allows one incident, avoids immediate repeats, and retains completed rows on reset', () => {
  const visited = [], clears = [], finished = [];
  const missions = createDynamicMissions(['a', 'b'].map(id => ({
    id, title: id, total: 2, points: [1, 2, 3],
    begin: ({ point }) => visited.push(point), clear: () => clears.push(id),
  })), { random: () => 0, onFinish: (...args) => finished.push(args) });
  assert.equal(missions.start('a'), true);
  assert.equal(missions.start('b'), false);
  missions.advance('next');
  assert.equal(missions.rows[0].current, 1);
  missions.finish();
  missions.start('a');
  assert.equal(missions.rows[0].complete, false);
  missions.reset();
  assert.equal(missions.rows[0].complete, true);
  missions.start('b');
  missions.finish();
  assert.deepEqual(visited, [1, 2, 1]);
  assert.deepEqual(clears, ['a', 'a', 'b']);
  assert.deepEqual(finished, [['a', false], ['b', true]]);
});

test('every emergency garage can be driven onto the road and dispatch requires actual movement', () => {
  for (const service of services) {
    const h = harness();
    h.board(service);
    h.run(0.65);
    assert.equal(h.object(marker).visible, false, 'sitting does not dispatch');
    h.run(0.42, { x: 1, y: 0 });
    assert.equal(h.object(marker).visible, false, 'turning in place does not dispatch');
    h.exit();
    h.world.reset();
    h.board(service);
    h.run(2.8, { x: 0, y: -1 });
    assert.ok(h.object(service.vehicle).position.z > -24, service.vehicle + ' clears the apron');
    assert.equal(h.object(marker).visible, true);
    for (const other of services.filter(other => other !== service)) assert.equal(h.item('Drive ' + other.vehicle).active, false);
    assert.equal(h.prompt().active, false);
    h.prompt().act();
    assert.ok(h.prompt(), 'the driver remains seated during the incident');
    h.world.reset();
    assert.equal(h.object(marker).visible, false);
  }
});

test('Firefighter automatically sprays at five scenes and completes after parking', () => {
  for (const [index, point] of incidents.firefighter.entries()) {
    const h = harness(() => (index + 0.1) / 5);
    const truck = h.object(fire.vehicle);
    const roof = truck.getObjectByName('Cab roof');
    const home = truck.position.clone();
    const beam = h.object('Fire response checkpoint');
    assert.ok(roof.visible);
    h.board(fire);
    h.run(0.7, { x: 0, y: -1 });
    assert.equal(roof.visible, false);
    assert.equal(h.prompt().active, false);
    assert.equal(h.object('House fire').position.x, point.x);
    assert.deepEqual([beam.position.x, beam.position.z], [point.roadX, point.roadZ]);
    assert.equal(beam.children[0].material.color.getHex(), 0xffd34d);
    const yaw = point.roadX === -96 || point.roadX === 97 ? 0 : Math.PI / 2;
    if (index === 0) {
      h.run(0.8);
      h.travel(fire, h.object(fire.vehicle).position.x, -20);
      h.travel(fire, -96, -20);
      h.travel(fire, point.roadX, point.roadZ);
    } else h.relocateVehicle(fire, point.roadX, point.roadZ, yaw);
    assert.equal(h.prompt().active, false);
    assert.equal(h.object('Fire engine water').visible, true);
    const parked = truck.position.clone();
    h.run(0.7, { x: 1, y: -1 });
    assert.deepEqual(truck.position.toArray(), parked.toArray(), 'the turret view locks driving');
    assert.ok(h.camera.position.y > 3.6, 'the camera has moved above the truck');
    h.run(1.9);
    assert.equal(h.object('Fire engine water').visible, true);
    assert.ok(h.object('House fire').scale.x < 0.65);
    assert.ok(h.row(fire.id).current > 0);
    h.run(3.1);
    assert.equal(h.row(fire.id).complete, false, 'putting out the fire does not complete the mission');
    assert.equal(h.object('House fire').visible, false);
    assert.equal(h.object('Fire engine water').visible, false);
    assert.equal(h.prompt().active, false);
    assert.equal(beam.children[0].material.color.getHex(), 0xffd34d);
    assert.ok(Math.abs(beam.position.x - home.x) < 0.05);
    if (index === 0) {
      h.travel(fire, truck.position.x, -20);
      h.travel(fire, home.x, -20);
      h.travel(fire, beam.position.x, beam.position.z, true);
    } else {
      h.relocateVehicle(fire, beam.position.x, -34, 0);
      assert.equal(h.row(fire.id).complete, false, 'the apron does not count as the garage');
      h.relocateVehicle(fire, beam.position.x, beam.position.z, 0);
    }
    assert.equal(h.row(fire.id).complete, true);
    assert.equal(beam.visible, false);
    assert.equal(h.prompt().label, 'Exit Fire Engine');
    h.run(0.5);
    assert.equal(h.row(fire.id).complete, true, 'the next incident requires boarding again');
    h.exit();
    h.run(0.05);
    assert.equal(roof.visible, true);
    h.board(fire);
    h.run(0.9, { x: 0, y: -1 });
    assert.equal(h.row(fire.id).complete, false);
    assert.notDeepEqual(h.object('House fire').position.toArray(), [point.x, point.y, point.z]);
  }
});

test('the fire engine reaches and turns through every perimeter junction on drivable pavement', () => {
  const h = harness(() => 0.25);
  const hull = h.world.obstacles.find(o => o.footprint?.x === h.object(fire.vehicle).position.x);
  const collision = { obstacles: h.world.obstacles, own: new Set([hull]), collisionGrid: h.world.collisionGrid,
    traversal: {}, width: city.width, depth: city.depth };
  const dimensions = { ...fire, eyeHeight: 2.46 };
  const road = h.object('Career City streets and sidewalks');
  const ray = new THREE.Raycaster(new THREE.Vector3(), new THREE.Vector3(0, -1, 0));
  for (const [index, [x, z]] of roadRoutes[0].entries()) {
    ray.ray.origin.set(x, 2, z);
    assert.equal(ray.intersectObject(road, false)[0]?.point.y, 0, 'the center of the bend is asphalt');
    for (let yaw = 0; yaw < 2 * Math.PI; yaw += Math.PI / 12) {
      assert.ok(canPlaceVehicle(x, z, yaw, collision, dimensions), `turning at ${x},${z}`);
    }
    if (!index) continue;
    const [a, b] = roadRoutes[0][index - 1];
    const yaw = Math.atan2(x - a, z - b);
    const steps = Math.ceil(Math.hypot(x - a, z - b) / 0.4);
    for (let step = 1; step < steps; step++) {
      assert.ok(canPlaceVehicle(a + (x - a) * step / steps, b + (z - b) * step / steps,
        yaw, collision, dimensions), `driving on the edge from ${a},${b} to ${x},${z}`);
    }
  }
  assert.equal(canPlaceVehicle(103.1, -52, 0, collision, dimensions), true, 'the outer curb is traversable');
  h.board(fire);
  h.travel(fire, h.object(fire.vehicle).position.x, -20);
  for (const [x, z] of [[98, -20], [98, 94], [-98, 94], [-98, -94], [98, -94], [98, -20]]) {
    h.travel(fire, x, z);
  }
});

test('fire station stairs reach the upper landing and the fire pole slides back to the ground', () => {
  const h = harness(), player = createPlayer(THREE, h.camera);
  const move = (x, z, steps) => {
    for (let frame = 0; frame < steps; frame++) player.move(0.02, { x, y: z }, { area: h.world, definition: city });
    for (let frame = 0; frame < 22; frame++) player.move(0.02, { x: 0, y: 0 }, { area: h.world, definition: city });
  };
  const pole = h.item('Slide down the fire pole');
  player.reset({ x: 15.62, z: -37.14, elevation: 0.12 }, h.world, 0.12);
  assert.equal(pole.reachable(h.camera.position), false);
  move(1, 0, 27);
  move(0, -1, 98);
  assert.ok(h.camera.position.y >= EYE_HEIGHT + 4.71, 'walked above the garage level');
  move(-1, 0, 38);
  assert.equal(nearestInteraction(h.world.interactions, h.camera.position), pole);
  let exit;
  pole.act({ guideCamera: () => pose => { exit = pose; } });
  h.run(0.45);
  assert.ok(h.camera.position.y < EYE_HEIGHT + 4.6);
  h.run(0.55);
  assert.equal(exit.elevation, 0.12);
  assert.ok(h.camera.position.y < EYE_HEIGHT + 0.16);
});

test('the connected firehouse has four reachable crew rooms and only Bay 01 can dispatch', () => {
  const h = harness();
  const { world } = h;
  const corridor = { x: 16.4, z: -42.62 };
  for (const [x, z] of [[0.2, -46.4], [7.8, -47.0], [0.18, -39.5], [7.55, -39.7]]) {
    let prior = corridor;
    for (const waypoint of [{ x, z: corridor.z }, { x, z }]) {
      const steps = Math.ceil(Math.hypot(waypoint.x - prior.x, waypoint.z - prior.z) / 0.12);
      for (let step = 1; step <= steps; step++) {
        const next = {
          x: prior.x + (waypoint.x - prior.x) * step / steps,
          z: prior.z + (waypoint.z - prior.z) * step / steps,
        };
        assert.equal(walkElevation(world, prior, next.x, next.z, fireStationDeck, true), fireStationDeck);
      }
      prior = waypoint;
    }
  }
  assert.equal(world.getGroundHeight(0.2, -46.4, 0.12), 0, 'upstairs floor stays clear from the apparatus bay');
  assert.equal(world.interactions.filter(item => item.label === 'Drive Fire Engine').length, 2, 'both doors belong to Bay 01');
  assert.ok(!world.interactions.some(item => /ask the firefighter|ask the police officer|drive .*ladder|drive .*tender/i.test(item.label)));
  assert.equal(world.collisionGrid.dynamicIndexed, 4, 'three emergency vehicles and one courier motorcycle have moving footprints');
  for (const name of ['Reserve ladder engine', 'Fire rescue tender']) {
    const vehicle = h.object(name);
    const { x, z } = vehicle.position;
    assert.ok(world.collisionGrid.query(x, z).some(obstacle => obstacle.staticCollision &&
      obstacle.footprint?.x === x && obstacle.footprint?.z === z && overlaps(obstacle, x, z)));
  }
  for (const name of ['Firefighter at dispatch', 'Firefighter checking gear', 'Firefighter near the pole',
    'Firefighter in the locker room', 'Firefighter seated in the locker room', 'Firefighter locker conversation 2', 'Firefighter locker conversation 3']) assert.ok(h.object(name));
});

test('Paramedic responds to each crash, automatically rescues the patient and returns to the garage', () => {
  for (const [index, point] of incidents.paramedic.entries()) {
    const h=harness(()=>(index+.1)/5);
    const car=h.object(medical.vehicle),home=car.position.clone();
    const patient=h.object('Injured patient'),stretcher=h.object('Wheeled stretcher');
    const wreck=h.object('Paramedic crashed car'),debris=h.object('Paramedic crash debris');
    const beam=h.object('Paramedic response checkpoint');
    const crew=[h.object('Rescue paramedic 1'),h.object('Rescue paramedic 2')];
    assert.equal(wreck.visible,false);assert.equal(patient.visible,false);
    assert.equal(h.item('Lift patient onto stretcher'),undefined);
    assert.equal(h.item('Unload patient at Hospital'),undefined);
    h.board(medical);h.run(.7,{x:0,y:-1});
    assert.equal(wreck.visible,true);assert.equal(debris.visible,true);
    assert.equal(patient.visible,true);assert.equal(stretcher.visible,false);
    assert.equal(beam.visible,true);assert.equal(beam.children[0].material.color.getHex(),0xffd34d);
    assert.deepEqual([beam.position.x,beam.position.z],[point.checkpoint.x,point.checkpoint.z]);
    assert.equal(h.prompt().active,false);
    assert.ok(h.world.obstacles.some(o=>o.dynamicCollision&&o.footprint?.x===wreck.position.x&&o.height>0));
    h.relocateVehicle(medical,point.checkpoint.x,point.checkpoint.z,point.yaw);
    assert.equal(stretcher.visible,true);
    assert.ok(crew.every(a=>a.visible));
    assert.equal(beam.visible,false);
    const parked=car.position.clone();
    h.run(.5,{x:1,y:-1});
    assert.deepEqual(car.position.toArray(),parked.toArray());
    h.run(4.1);
    assert.equal(patient.visible,true);
    assert.equal(stretcher.visible,true);
    h.run(2.6);
    assert.equal(wreck.visible,false);assert.equal(debris.visible,false);
    assert.equal(patient.visible,false);assert.equal(stretcher.visible,false);
    assert.ok(crew.every(a=>!a.visible));
    assert.equal(h.row(medical.id).complete,false);
    assert.equal(h.row(medical.id).current,1);
    assert.equal(beam.visible,true);assert.equal(beam.children[0].material.color.getHex(),0xffd34d);
    h.relocateVehicle(medical,home.x,home.z,0);
    assert.equal(h.row(medical.id).complete,true);
    assert.equal(beam.visible,false);
    assert.equal(h.prompt().label,'Exit Ambulance');
    h.exit();
    h.world.reset();
    assert.equal(wreck.visible,false);assert.equal(patient.visible,false);
  }
});

test('Police captures from the patrol car and completes only after returning to the garage', () => {
  for (const [index, point] of incidents.police.entries()) {
    const h = harness(() => (index + 0.1) / 5);
    const car=h.object(police.vehicle), home=car.position.clone();
    const suspect=h.object('Bank suspect'), beam=h.object('Police response checkpoint');
    const officer=h.object('Arresting officer');
    h.board(police);
    h.run(0.7,{x:0,y:-1});
    assert.equal(h.item('Ask suspect to stop'),undefined);
    assert.equal(h.prompt().active,false);
    assert.equal(beam.visible,true);
    assert.ok(Math.hypot(beam.position.x-suspect.position.x,beam.position.z-suspect.position.z)<0.01);
    const collision={obstacles:h.world.obstacles,own:new Set(h.world.obstacles.filter(o=>o.footprint?.x===car.position.x)),
      traversal:{},width:city.width,depth:city.depth,collisionGrid:h.world.collisionGrid};
    // Try clear approach points around the suspect, keeping the car hull out of its footprint.
    for(let attempt=0;attempt<24&&!officer.visible;attempt++){
      const a=attempt*Math.PI/12,x=suspect.position.x+3.75*Math.sin(a),z=suspect.position.z+3.75*Math.cos(a);
      const yaw=a+Math.PI;
      if(!canPlaceVehicle(x,z,yaw,collision,{...police,eyeHeight:1.6}))continue;
      h.relocateVehicle(police,x,z,yaw);
      h.run(0.05);
    }
    assert.equal(officer.visible,true,'capture cinematic started for route '+index);
    const parked=car.position.clone();
    h.run(0.5,{x:1,y:-1});
    assert.deepEqual(car.position.toArray(),parked.toArray());
    assert.equal(h.row(police.id).complete,false);
    h.run(4);
    assert.equal(officer.visible,false);
    assert.equal(suspect.visible,false);
    assert.equal(h.row(police.id).current,1);
    assert.equal(h.row(police.id).complete,false);
    assert.equal(beam.visible,true);
    assert.equal(beam.children[0].material.color.getHex(),0xffd34d);
    assert.equal(h.prompt().active,false);
    h.relocateVehicle(police,home.x,home.z,0);
    assert.equal(h.row(police.id).complete,true);
    assert.equal(beam.visible,false);
    assert.equal(h.prompt().label,'Exit Patrol Car');
    h.exit();
  }
});

test('leaving Career City during dispatch releases incident visuals and another area loads normally', async t => {
  const camera = new THREE.PerspectiveCamera();
  const manager = createWorldManager(THREE, { areas, camera });
  t.after(manager.unload);
  const { scene, area } = await manager.load('career-city');
  const item = area.interactions.find(action => action.label === 'Drive Fire Engine');
  let control;
  item.act({ guideCamera(look, options) { control = options; return () => {}; } });
  for (let i = 0; i < 20; i++) {
    control.drive(0.05, { x: 0, y: -1 });
    manager.update(0.05, camera.position);
  }
  const fire = scene.getObjectByName('House fire');
  assert.equal(fire.visible, true);
  const next = await manager.load('garden');
  assert.equal(fire.visible, false);
  assert.equal(scene.children.length, 0);
  assert.notEqual(next.area.missionStatus, area.missionStatus);
  const returning = await manager.load('career-city');
  assert.equal(returning.scene.getObjectByName(marker).visible, false);
  assert.ok(returning.area.missionStatus.missions.every(row => !row.complete && row.current === 0));
});

test('patrol car cabin clears the driving view and three parked cars stay static', () => {
  const h=harness(), car=h.object(police.vehicle);
  const roof=car.getObjectByName('Cab roof'), upper=car.getObjectByName('Patrol car upper cabin');
  assert.ok(roof.visible && upper.visible);
  assert.ok(car.getObjectByName('Patrol car dashboard'));
  assert.ok(car.getObjectByName('Patrol car steering wheel'));
  for(let i=1;i<=3;i++){
    const parked=h.object('Parked patrol car '+i);
    assert.ok(parked?.getObjectByName('Patrol car upper cabin').visible);
    assert.ok(h.world.obstacles.some(o=>o.staticCollision && o.footprint?.x===parked.position.x && o.footprint?.z===parked.position.z));
    assert.equal(h.item('Drive Parked patrol car '+i),undefined);
  }
  h.board(police);h.run(0.25);
  assert.equal(upper.visible,false);
  h.exit();h.run(0.05);
  assert.equal(upper.visible,true);
});

test('CORE emergency cinematic uses occupied vehicle lease and clears fade on reset',()=>{
 const elements=new Set();
 const hud={ownerDocument:{createElement(){return {style:{},setAttribute(){},remove(){elements.delete(this);}};}},appendChild(node){elements.add(node);}};
 const h=harness(()=>0,hud),point=incidents.firefighter[0];
 h.board(fire);h.run(.7,{x:0,y:-1});
 h.relocateVehicle(fire,point.roadX,point.roadZ,0);
 assert.equal(elements.size,1);assert.ok(h.object('Fire engine water').visible);
 const parked=h.object(fire.vehicle).position.clone();
 h.run(.4,{x:1,y:-1});
 assert.deepEqual(h.object(fire.vehicle).position.toArray(),parked.toArray());
 assert.equal(h.prompt().active,false);
 h.world.reset();assert.equal(elements.size,0);
 assert.equal(h.object('Fire engine water').visible,false);
 assert.equal(h.object('House fire').visible,false);
 assert.equal(h.row(fire.id).current,0);
 h.board(fire);h.run(.7,{x:0,y:-1});assert.equal(h.object(marker).visible,true);
});
