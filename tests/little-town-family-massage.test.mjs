import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from '../vendor/three.module.min.js';
import { createObjectQueue } from '../core/object-queue.js';
import { createAccessMap } from '../core/shop/access.js';
import { createFamilyMassageScene } from '../areas/little-town/family-massage-scene.js';
import { massageLayout } from '../areas/little-town/family-massage-layout.js';

const build = () => createFamilyMassageScene({ THREE, scene: new THREE.Scene(), reducedMotion: () => true }, { arrange: true });
const wallIds = ['scroll', 'fan', 'sakura-frame', 'lanterns', 'lucky-cat'];
const floorIds = ['massage-mat-a', 'massage-mat-b', 'massage-chair', 'waiting-bench-a', 'waiting-bench-b', 'tea-table', 'shoe-shelf',
  'towel-shelf', 'hot-stone-tray', 'foot-bath', 'byobu-a', 'byobu-b', 'ikebana', 'andon-lamp', 'bamboo', 'bonsai', 'zen-garden'];

test('Family Massage has 17 floor pieces and exactly five wall decorations', () => {
  const ids = build().objectQueue.map(item => item.id);
  assert.deepEqual(ids.filter(id => wallIds.includes(id)), wallIds);
  for (const id of floorIds) assert.ok(ids.includes(id), id);
  assert.equal(ids.length, 1 + floorIds.length + wallIds.length);
});

test('test view places everything and keeps the door and the massage places reachable', () => {
  const room = build();
  const queue = createObjectQueue(room.objectQueue);
  assert.equal(queue.placeAll(), room.objectQueue.length);
  const { width, depth, doorZ } = massageLayout;
  const shapes = room.stations.filter(station => station.object.visible).map(({ id, object, footprint }) =>
    ({ id, x: object.position.x, z: object.position.z, halfX: footprint.halfX, halfZ: footprint.halfZ, angle: object.rotation.y }));
  const sidesOf = ({ x, z, halfX, halfZ, angle }, gap = 0.45) => {
    const c = Math.cos(angle), s = Math.sin(angle);
    return [[halfX + gap, 0], [-halfX - gap, 0], [0, halfZ + gap], [0, -halfZ - gap]].map(([lx, lz]) => ({ x: x + lx * c + lz * s, z: z - lx * s + lz * c }));
  };
  const targets = shapes.filter(shape => ['massage-mat-a', 'massage-mat-b', 'massage-chair', 'foot-bath', 'tea-table', 'waiting-bench-a', 'waiting-bench-b', 'shoe-shelf'].includes(shape.id))
    .map(shape => ({ id: shape.id, sides: sidesOf(shape) }));
  const map = createAccessMap({ bounds: { minX: -width / 2 + 0.3, maxX: width / 2 - 0.3, minZ: -depth / 2 + 0.3, maxZ: depth / 2 - 0.3 }, cell: 0.1, actorRadius: 0.26,
    doors: [{ x: -width / 2 + 0.62, z: doorZ }], targets, obstacles: () => shapes });
  const result = map.blockedTargets();
  assert.equal(result.doorOpen, true);
  assert.deepEqual(result.blocked, []);
});

function spa(reducedMotion=false) {
  const scene=new THREE.Scene();
  const room=createFamilyMassageScene({THREE,scene,reducedMotion:()=>reducedMotion});
  const flow=room.residents.visits.flow;
  const target=id=>room.tapTargets.find(t=>t.id===id);
  const run=seconds=>{for(let t=0;t<seconds;t+=.05)room.update(.05);};
  const until=(condition,seconds=240)=>{
    for(let t=0;t<seconds;t+=.05){if(condition())return true;room.update(.05);}
    return condition();
  };
  return {scene,room,flow,target,run,until};
}

test('normal spa completes adult massage and child foot bath, tea and departure with no taps',()=>{
  const {room,flow,until,target}=spa();
  assert.deepEqual(room.objectQueue,[]);
  assert.deepEqual(room.dragTargets,[]);
  assert.equal(room.tapGuide,false);
  assert.ok(target('shoe-shelf').object.visible);
  const steps=new Set(),kinds=new Set(),finished=new Set(),aborted=[];
  flow.subscribe(e=>{
    if(e.type==='start')steps.add(e.step);
    if(e.type==='call')kinds.add(e.visit.kind);
    if(e.type==='gone'){
      if(e.visit.aborted)aborted.push(e.visit.id);
      else finished.add(e.visit.id);
    }
  });
  assert.ok(until(()=>{
    assert.ok(flow.visits.filter(v=>v.kind==='bath'&&['settling','stones','steam'].includes(v.state)).length<=1);
    return finished.size>=8;
  },640),JSON.stringify({finished:[...finished],aborted,states:flow.visits.map(v=>v.state)}));
  assert.deepEqual([...kinds].sort(),['bath','mat']);
  for(const step of ['towel','shoulder','back','feet','stones','steam','tea'])assert.ok(steps.has(step),step);
});

test('spa decorative reactions cannot trigger treatment steps and reset safely',()=>{
  const {scene,room,flow,target,run,until}=spa();
  assert.ok(until(()=>flow.visits.some(v=>v.state==='steam')));
  const tray=room.stations.find(s=>s.id==='hot-stone-tray');
  const state=tray.on;
  for(const id of ['shoe-shelf','towel-shelf','hot-stone-tray','tea-table','foot-bath','ikebana','bonsai','zen-garden','massage-chair','massage-mat-a','bamboo','andon-lamp','lucky-cat'])target(id).onTap();
  assert.equal(tray.on,state);
  run(.5);
  for(const name of ['Dancing display shoes 0','Floating display towel 0','Balancing display stone 0','Dancing display teacup 0','Foot bath magic bubble 0','Flower falling petal 0','Bonsai magic leaf 0','Zen sand ripple 0','massage-chair magic heart 0','massage-mat-a magic heart 0'])assert.ok(scene.getObjectByName(name).visible,name);
  assert.ok(Math.abs(scene.getObjectByName('Bamboo stalk').rotation.z)>.01);
  const paw=scene.getObjectByName('Cat paw').parent;
  assert.ok(Math.abs(paw.rotation.z)>.01);
  assert.equal(tray.on,state);
  room.restoreState(undefined);
  assert.equal(flow.inside,0);
  assert.equal(tray.on,false);
  assert.equal(scene.getObjectByName('Dancing display shoes 0').visible,false);
  assert.equal(scene.getObjectByName('Bamboo stalk').rotation.z,0);
  assert.equal(paw.rotation.z,0);
  assert.ok(until(()=>flow.visits.some(v=>v.state==='tea')));
});

test('reduced motion spa completes tea and exits automatically',()=>{
  const {flow,until}=spa(true);
  let completed=0;
  flow.subscribe(e=>{if(e.type==='gone'&&!e.visit.aborted)completed++;});
  assert.ok(until(()=>completed>=2,300));
});
