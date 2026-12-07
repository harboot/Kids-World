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

## Shared vegetation

Flower Garden provides the original five-petal wildflower, sunflower, and hill grass recipes. Its existing instance rows, wind anchors, terrain sampling, colors and seeded placements remain area-owned and unchanged. Career City uses the same recipes plus new variations in existing landscape drifts, pots and rooftop planters.

| Category | Species IDs |
| --- | --- |
| Flowers | wildflower, sunflower, daisy, tulip, lavender, rose |
| Shrubs | round, hedge, flowering, fern |
| Grass | tuft, meadow, reed, ornamental |

```js
import { createVegetationBatch } from '../../core/objects/index.js';
const plants = createVegetationBatch(THREE, scene, { collide });
plants.add({kind:'flower',species:'tulip',x:2,z:4,size:.5,variant:2});
plants.add({kind:'shrub',species:'flowering',x:4,z:4,size:.8,collision:true});
plants.add({kind:'grass',species:'reed',x:8,z:4,size:.65,base:.12});
plants.finish();
```

Use `size` as nominal plant scale, `base` for terrain/planter elevation, `variant` for color variation, `yaw` for facing, `color` for override, `cutoff` for distance culling (0 disables it). Shrubs only register collision when explicitly requested. Flowers and grass are decorative. Existing area batches can use `createVegetationGeometries` with `renderFlower`, `renderShrub`, and `renderGrass`. The static batch API does not animate wind; use the row recipes with an area wind adapter when required. Tree and vegetation batches reuse the same scene-local static batch implementation.

## Shared civilian cars

Ten faceted low-poly body styles: sedan, hatchback, suv, mpv, pickup, coupe,
crossover, station-wagon, van, convertible. Vehicle fronts point along +Z.
All models are static scenery, with independent body dimensions, paint, wheel
arches, glazing, bumpers, lamps, mirrors and style-specific roof/cargo details.

```js
import { createCivilianCarBatch } from '../../core/objects/index.js';
const cars = createCivilianCarBatch(THREE, scene, { collide });
cars.add({ type:'sedan', x:12, z:-8, yaw:Math.PI/2 });
cars.add({ type:'pickup', x:5, z:4, color:0xd9574e, base:.075 });
cars.finish();
```

Optional scale (positive), yaw (radians), base elevation, numeric paint color,
and collision (default true). The batch has no movement or driving behavior.
Existing area batches can register `createCivilianCarGeometries(THREE)` and use
`renderCivilianCar(kit, options)`. Dimensions are available from
`civilianCarDimensions(type)`. Career City distributes one of each style across
its five parking courts. Emergency vehicles retain their area-specific models.

## Shared motorcycles

Four static civilian motorcycle styles: `scooter`, `sport`, `commuter`,
`delivery`. All have independent silhouettes, two wheels, forks, swingarm,
handlebars, lights, mirrors, exhaust and kickstand. Delivery adds a cargo box;
scooters have a step-through body. Local +Z is forward.

```js
import { createMotorcycleBatch } from '../../core/objects/index.js';
const bikes=createMotorcycleBatch(THREE,scene,{collide});
bikes.add({type:'scooter',x:4,z:6,yaw:Math.PI,color:0x549eaa});
bikes.add({type:'delivery',x:6,z:6});
bikes.finish();
```

Options mirror the civilian car API: `base`, `scale`, `yaw`, `color`,
and `collision` (default true). Register `createMotorcycleGeometries` and
call `renderMotorcycle` to integrate with existing scene batches.
`motorcycleDimensions` provides placement clearances. No driving physics
or animations are included. Career City uses eight bikes in the northeast
parking court, preserving the existing car bays and middle aisle.

## Interactive playset models (Phase 4)

- `createRabbitModel(THREE, options)`: returns root, body, head and ears for independent animation.
- `createSquirrelModel(THREE, options)`: returns root, body, head, paws and tail. `createCompactSquirrelModel` preserves the legacy vertex-colored segment variant.
- `createMeadowTreeGeometries` and `buildMeadowTree`: movable tree with shared geometry per scene; use `meadowTreeTrunkRadius(scale)` for its solid footprint.
- `createOrchardTreeModel`: returns tree, crown pivot, materials and trunk radius. Fruit, shaking, drops and collection remain area-owned.
- `buildMeadowFlower`, `buildMeadowShrub`, `buildMeadowSunflower`, `createWindBladeGeometry`: lightweight meadow variants that preserve Rabbit Hill appearance and existing batching.

The consuming scene supplies its mesh/material factories and owns resources, placement, behavior and reset. No scene-specific props (burrow, picnic, basket, etc.) are promoted solely for the sake of sharing.

## Water playset animals (Phase 2C)

`createPondAnimalGeometries(THREE)` allocates a reusable rounded, faceted and bill geometry kit once per scene. `createDuckModel(THREE, options)` accepts the same caller-owned mesh/material factories as the rabbit model, plus `duckling: true` for yellow juvenile proportions. It returns `root, body, head, wings, feet`. `createFrogModel(THREE, options)` returns `root, body, head, hindLegs, frontLegs`. Both face +Z and anchor at the surface; swimming, hopping, feeding, placement and sound remain scene-owned. Willow, bench and lily are now shared as part of CORE-C (below).

## CORE-C — Shared interactive models

All factories accept caller-owned scene-local primitives, material factory,
mesh factory and optional batch callback (where applicable). They never
register gameplay or navigation targets and do not start animation loops.
Use the returned root for inventory/placement, and the returned pivots for
CORE-B pose primitives. Assign placement, scale, interaction rules and state
in the scene. Existing Rabbit Hill models remain in their original CORE modules.

| Module | Factory | Returned rig |
| --- | --- | --- |
| willow.js | createWillowModel | Root group; accepts meadow tree geometry kit |
| water-lily.js | createLilyGeometries | Reusable leaf and petal geometry kit |
| water-lily.js | createWaterLilyModel | root, blossom, petals (pivot/closed/open) |
| pond-wildlife.js | createTurtleModel | root, limbs |
| pond-wildlife.js | createKoiModel | root, tail; configurable colors and placement |
| pond-wildlife.js | createDragonflyModel | root, wings |
| playset-characters.js | createMonkeyModel | root |
| playset-characters.js | createFishermanModel | root, wave, elbow, rod, rodArm |
| park-props.js | createParkBenchModel | Root group |
| park-props.js | createToySailboatModel | root, body |
| park-props.js | createArchedBridgeModel | root, deckY, footprint |

Example: build one koi or form a group in the consuming scene.

```js
const {root, tail} = createKoiModel(THREE, {
  parent, mesh, matte, round, batchParts, color: 0xf4ebdf,
  spotColor: 0xdf6737, name: 'Orange koi',
});
```

Bridge takes the world-space ground sampler, bx/bz center, half-length and
segment count. Its deckY returns world elevation at Z; keep its home
transform fixed when using that sampler. Fisherman accepts position and
waterY for fishing line length. The model is a lightweight playset rig,
not a universal humanoid controller. Koi grouping, lily grouping, fixed
bridge/fisherman placement, jump sequence, monkey peek and other interactions
remain local to Duck Pond.

No additional geometry is introduced by model migration. Duck Pond uses
all ten extracted model factories without changing the original model
dimensions, names, placements, inventory IDs, and animation pivots.

Rabbit Hill and Windmill Meadow share the pinwheel cluster, sheep/lamb and
colorful mushroom factories in `core/objects/meadow-play-props.js` and the
sheep and mushroom poses in `core/objects/meadow-play-poses.js`.
Rabbit Hill and Little Farm also share the short wooden fence builder and
independent-neighbor snapping helper. Rabbit Hill's split shrub and rabbit
reveal are scene-local, with a reusable articulated rabbit model.
