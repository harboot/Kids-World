import { addGroup } from '../../core/geometry.js';
import { createObjectInventory } from '../../core/object-inventory.js';
import { createFenceSnaps } from '../../core/outdoor/fence-snap.js';
import { createBearsTreeHomeModels } from './bears-tree-home-models.js';

const fenceHalf = .75, fenceShape = turn => (turn % 2 ? { halfX: .14, halfZ: fenceHalf } : { halfX: fenceHalf, halfZ: .14 });
// The yard front: items stay in front of the house and away from the camera edge.
export const yardBackLimit = -6.3;

// Box order: large items first. [id, name, kind, x, z, footprint, shadow radius]
export const bearsTreeHomeItems = [
  ['daisy-bed', 'Daisy bed', 'daisyBed', -5.0, 1.2, .98, 1.1],
  ['beehive-1', 'Beehive 1', 'beehive', 4.6, -1.0, .36, .55],
  ['beehive-2', 'Beehive 2', 'beehive', 5.8, -.1, .36, .55],
  ['beehive-3', 'Beehive 3', 'beehive', 6.3, -1.9, .36, .55],
  ['beehive-4', 'Beehive 4', 'beehive', 4.4, -2.7, .36, .55],
  ['fence-1', 'Wooden fence 1', 'fence', -9.0, -4.2, fenceShape(0), .8],
  ['fence-2', 'Wooden fence 2', 'fence', -7.5, -4.2, fenceShape(0), .8],
  ['fence-3', 'Wooden fence 3', 'fence', -6.0, -4.2, fenceShape(0), .8],
  ['fence-4', 'Wooden fence 4', 'fence', -4.5, -4.2, fenceShape(0), .8],
  ['gate', 'Garden gate', 'gate', -3.0, -4.2, fenceShape(0), .8],
  ['apple-tree', 'Apple tree', 'smallTree', 8.2, 1.8, .42, 1.0],
  ['pumpkin-1', 'Pumpkin 1', 'pumpkin', -2.4, -2.6, .34, .5],
  ['pumpkin-2', 'Pumpkin 2', 'pumpkin', -1.2, -2.9, .34, .5],
  ['berry-bush', 'Berry bush', 'bush', -7.0, 1.0, .52, .7],
  ['bucket', 'Bucket and shovel', 'bucket', -3.2, .8, .36, .5],
  ['wooden-chair', 'Wooden chair', 'chair', 2.7, -4.7, .45, .6],
  ['sundial', 'Sundial', 'sundial', -2.2, 2.4, .42, .55],
  ['lantern', 'Garden lantern', 'lantern', 3.1, -6.0, .22, .3],
  ['path-stones', 'Stepping stones', 'stones', -1.0, -5.4, .5, .6, true],
];

export function addBearsTreeHomeInventory(THREE, { scene, surface, ground, constrainPosition, kit }) {
  const models = createBearsTreeHomeModels(THREE, kit);
  const constrain = (p, margin = 0) => { constrainPosition(p, margin); p.z = Math.max(p.z, yardBackLimit + margin * .5); p.y = ground(p.x, p.z); return p; };
  const inventory = createObjectInventory(THREE, { sceneId: 'bears-tree-home', surface, constrainPosition: constrain });
  const { placement } = inventory;
  const fences = new Set(), fenceSnaps = createFenceSnaps(THREE, { halfLength: fenceHalf, snapDistance: .6 });
  const roots = new Map();

  // Join pieces end to end; a snap that would sit inside another item is refused.
  function snapFence(point, record) {
    const object = record.object;
    for (const c of fenceSnaps.candidates(object, point)) {
      const p = constrain(c.position.clone(), record.margin);
      if (Math.hypot(p.x - c.position.x, p.z - c.position.z) > .05) continue;
      const shape = fenceShape(c.turn);
      if (placement.blockers(object, p, shape).some(o => !fences.has(o))) continue;
      object.rotation.y = c.turn * Math.PI / 2;
      placement.register(object, shape);
      return p;
    }
    return null;
  }
  for (const [id, name, kind, x, z, footprint, shadowR, overlap] of bearsTreeHomeItems) {
    const root = addGroup(THREE, scene, name, x, ground(x, z), z);
    models[kind](root);
    root.userData.kind = kind;
    const isFence = kind === 'fence' || kind === 'gate';
    inventory.add(id, root, { x, z, footprint, overlap: !!overlap, margin: isFence ? .8 : undefined, dropMargin: isFence ? .3 : undefined,
      snap: isFence ? snapFence : undefined, shadow: { rx: shadowR, rz: shadowR * .8 },
      target: overlap ? {} : undefined });
    if (isFence) { fences.add(root); fenceSnaps.register(root); }
    roots.set(id, root);
  }
  const baseReset = inventory.reset;
  inventory.reset = () => { baseReset(); for (const f of fences) { f.rotation.y = 0; placement.register(f, fenceShape(0)); } };
  return { inventory, placement, roots, fences, models, constrain };
}
