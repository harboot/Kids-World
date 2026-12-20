import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from '../vendor/three.module.min.js';
import { createObjectQueue } from '../core/object-queue.js';
import { createAccessMap } from '../core/shop/access.js';
import { createBeautySalonScene } from '../areas/little-town/beauty-salon-scene.js';
import { salonLayout } from '../areas/little-town/beauty-salon-layout.js';

const build = () => createBeautySalonScene({ THREE, scene: new THREE.Scene(), reducedMotion: () => true }, { arrange: true });
const wallIds = ['style-poster', 'scissors-sign', 'heart-frame', 'flower-art', 'bow-sign'];

test('Beauty Salon has the approved furniture and exactly five wall decorations', () => {
  const ids = build().objectQueue.map(item => item.id);
  assert.deepEqual(ids.filter(id => wallIds.includes(id)), wallIds);
  for (const id of ['door', 'reception-desk', 'wash-chair', 'comb-trolley', 'towel-shelf', 'dryer-stand', 'child-seat',
    'trash-bin', 'floor-mat', 'plant', 'magazine-rack', 'styling-set-a', 'styling-set-b',
    'supply-cabinet-a', 'supply-cabinet-b', 'bench-a', 'bench-b']) assert.ok(ids.includes(id), id);
  assert.equal(ids.length, 1 + 16 + wallIds.length);
});

test('test view places everything and the layout keeps the door and every piece reachable', () => {
  const room = build();
  const queue = createObjectQueue(room.objectQueue);
  assert.equal(queue.placeAll(), room.objectQueue.length);
  assert.equal(queue.remaining, 0);
  const { width, depth, doorZ } = salonLayout;
  const shapes = room.stations.filter(station => station.object.visible && station.id !== 'floor-mat').map(({ id, object, footprint }) =>
    ({ id, x: object.position.x, z: object.position.z, halfX: footprint.halfX, halfZ: footprint.halfZ, angle: object.rotation.y }));
  const sidesOf = ({ x, z, halfX, halfZ, angle }, gap = 0.45) => {
    const c = Math.cos(angle), s = Math.sin(angle);
    return [[halfX + gap, 0], [-halfX - gap, 0], [0, halfZ + gap], [0, -halfZ - gap]].map(([lx, lz]) => ({ x: x + lx * c + lz * s, z: z - lx * s + lz * c }));
  };
  const chairs = shapes.filter(shape => shape.id.startsWith('styling-set-'));
  const targets = shapes.filter(shape => ['styling-set-a', 'styling-set-b', 'wash-chair', 'comb-trolley', 'reception-desk'].includes(shape.id))
    .map(shape => ({ id: shape.id, sides: sidesOf(shape) }));
  const map = createAccessMap({ bounds: { minX: -width / 2 + 0.3, maxX: width / 2 - 0.3, minZ: -depth / 2 + 0.3, maxZ: depth / 2 - 0.3 }, cell: 0.1, actorRadius: 0.26,
    doors: [{ x: -width / 2 + 0.62, z: doorZ }], targets, obstacles: () => shapes });
  const result = map.blockedTargets();
  assert.equal(result.doorOpen, true);
  assert.deepEqual(result.blocked, []);
  for (const chair of chairs) for (const side of sidesOf(chair).slice(0, 3)) assert.ok(result.map.reached(side.x, side.z), `${chair.id} ${side.x},${side.z}`);
});

function salon(reducedMotion = false) {
  const scene = new THREE.Scene();
  const room = createBeautySalonScene({ THREE, scene, reducedMotion: () => reducedMotion });
  const flow = room.residents.visits.flow;
  const target = id => room.tapTargets.find(t => t.id === id);
  const run = seconds => { for (let t=0;t<seconds;t+=.05) room.update(.05); };
  const until = (condition, seconds=220) => {
    for (let t=0;t<seconds;t+=.05) { if (condition()) return true; room.update(.05); }
    return condition();
  };
  return {scene,room,flow,target,run,until};
}

test('normal salon completes repeated wash, comb, hairstyle and payment visits without taps', () => {
  const {room,flow,until,target} = salon();
  assert.deepEqual(room.objectQueue,[]);
  assert.deepEqual(room.dragTargets,[]);
  assert.equal(room.tapGuide,false);
  assert.ok(target('wash-chair').object.visible);
  const events = new Set(), chairs = new Set(), styles = new Set();
  flow.subscribe(e=>{events.add(e.type);if(e.type==='mirror'){chairs.add(e.visit.chair);styles.add(e.visit.style);}});
  let observedAccessorized=false;
  assert.ok(until(()=>{
    observedAccessorized ||= room.residents.actors.visitors.some(a=>a.hasAccessory());
    assert.ok(flow.visits.filter(v=>['to-wash','foam','rinse'].includes(v.state)).length<=1);
    assert.ok(flow.visits.filter(v=>v.state==='combing').length<=1);
    return flow.completedCount>=8;
  },600), JSON.stringify(flow.visits.map(v=>v.state)));
  for (const event of ['call','wash','foam','rinse','washed','comb','mirror','mirror-end','gone']) assert.ok(events.has(event),event);
  assert.ok(observedAccessorized);
  assert.equal(chairs.size,2);
  assert.ok(styles.size>=2);
});

test('salon surprises animate and reset without interrupting the rinse or styling',()=>{
  const {scene,room,flow,target,run,until}=salon();
  assert.ok(until(()=>flow.visits.some(v=>v.state==='rinse')));
  const wash=room.stations.find(s=>s.id==='wash-chair');
  assert.equal(wash.on,true);
  const comb=scene.getObjectByName('Comb');
  const initialY=comb.position.y;
  const bottle=scene.getObjectByName('Salon shelf bottle');
  const bottleY=bottle.position.y;
  const book=scene.getObjectByName('Salon magazine');
  const bookY=book.position.y;
  for(const id of ['wash-chair','comb-trolley','styling-set-a','styling-set-b','dryer-stand','reception-desk','towel-shelf','magazine-rack','trash-bin']) target(id).onTap();
  assert.equal(wash.on,true);
  run(.5);
  assert.ok(scene.getObjectByName('Salon shampoo bubble 0').visible);
  assert.ok(scene.getObjectByName('Salon dryer wind 0').visible);
  assert.ok(scene.getObjectByName('styling-set-a magic ribbon').visible);
  assert.ok(scene.getObjectByName('Salon gold coin 0').visible);
  assert.ok(comb.position.y>initialY+.1);
  assert.ok(bottle.position.y>bottleY+.1);
  assert.ok(book.position.y>bookY+.1);
  assert.ok(Math.abs(scene.getObjectByName('Trash lid').rotation.x)>.1);
  assert.equal(wash.on,true);
  assert.ok(until(()=>flow.visits.some(v=>v.state==='mirroring')));
  const visit=flow.visits.find(v=>v.state==='mirroring');
  const swivel=target(visit.chair).object.getObjectByName('Chair swivel');
  const y=swivel.rotation.y;
  target(visit.chair).onTap(); run(.4);
  assert.ok(swivel.rotation.y>=y);
  room.restoreState(undefined);
  assert.equal(flow.inside,0);
  assert.equal(wash.on,false);
  assert.equal(scene.getObjectByName('styling-set-a magic ribbon').visible,false);
  assert.equal(comb.position.y,initialY);
  assert.equal(bottle.position.y,bottleY);
  assert.equal(book.position.y,bookY);
  assert.equal(scene.getObjectByName('Trash lid').rotation.x,0);
  assert.ok(until(()=>flow.visits.some(v=>v.state==='foam')));
});

test('reduced-motion salon still completes customer visits',()=>{
  const {flow,until}=salon(true);
  assert.ok(until(()=>flow.completedCount>=1));
});
