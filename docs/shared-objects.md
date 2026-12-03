# CORE Shared 3D Objects

Reusable procedural scenery lives in `core/objects/`, independent of any area. Initial models: oak, pine, cherry blossom (`cherry`), maple, cypress and palm.

## Static tree batch

```js
import { createTreeBatch } from '../../core/objects/index.js';

const trees = createTreeBatch(THREE, scene, { collide });
trees.add({ species: 'cherry', x: 12, z: -8, size: 4.5, variant: 2 });
trees.add({ species: 'pine', x: -5, z: 14, size: 5, base: 0.2 });
trees.add({ species: 'cypress', x: 2, z: 3, size: 1.75,
  base: 30.5, planter: true, collision: false });
trees.finish();
```

Options: world X/Z, positive nominal size (not exact total height), variant seed, base elevation, species, planter (omit soil patch), collision (default true). The optional collide callback registers trunk collision in the consuming area. Spatial InstancedMesh batches use CORE object distance culling for details. Create one batch per area visit; the world manager disposes scene-owned resources. Do not add trees after finish.

## Existing area batches

Use `createTreeGeometries(THREE)` for the primitive registry and `renderTree({part,collide}, x,z,size,variant,base,species,{planter})` to submit parts to an existing batch. The part callback accepts shape, color, position, dimensions and yaw/pitch/roll/cutoff options. `treeCanopyRadius`, `treeTrunkDiameter` and `treeRootClearance` expose clearance estimates.

Career City retains its city-wide batching and placement planner; roads, doors, paths and garage clearances remain area-specific. No other area is automatically migrated.

## Future objects

Add generic models (benches, rocks, lamps, fences) in separate modules with documented APIs. Keep placement and collision policy area-owned; avoid global GPU resource caches and per-frame allocation.
