import { createSceneTemplate } from '../../core/scene-template.js';
import { setupSceneLighting } from '../../core/scene-lighting.js';
import { createSceneKit } from '../../core/scene-kit.js';
import { createSoftShadows } from '../../core/soft-shadows.js';
import { addGroup } from '../../core/geometry.js';
import { seededRandom } from '../../core/random.js';
import { createInstanceBatcher } from '../../core/objects/instance-batcher.js';
import { createMeadowTreeGeometries, buildMeadowTree } from '../../core/objects/trees.js';
import { buildMeadowFlower, buildMeadowShrub } from '../../core/objects/vegetation.js';
import { buildBearsTreeHomeTerrain, addBearsTreeHomePath } from './bears-tree-home-terrain.js';
import { addBearsTreeHomeInventory } from './bears-tree-home-inventory.js';
import { createYardActors } from './bears-tree-home-actors.js';
import { createYardTaps } from './bears-tree-home-taps.js';

// Scene 1 of Imagination: a bear's wooden house built into a giant tree, with a yard to arrange.
export function createBearsTreeHomeScene({ THREE, scene = new THREE.Scene(), reducedMotion, playCue }) {
  scene.name = "Bear's Tree Home scene";
  setupSceneLighting(THREE, scene, { sky: 0xbfe6f2, fog: [28, 62], hemisphere: [0xfff7e3, 0x8da56b, 2.25], sun: { color: 0xffeac3, position: [-6, 12, 8] } });
  const kit = createSceneKit(THREE, scene), { box, facet, round, matte, mesh } = kit;
  const { ground, terrainMesh } = buildBearsTreeHomeTerrain(THREE, { scene, mesh, round, matte });
  addBearsTreeHomePath(THREE, { scene, ground });
  const template = createSceneTemplate({
    id: 'bears-tree-home', title: "Bear's Tree Home", renderScene: scene, ground, preset: 'wide-outdoor',
    position: [0, 5.4, 12], target: [0, 1.6, -1.7],
    framing: { verticalFov: 48, minVerticalFov: 44, fitNarrow: true, photoMagnification: 1.2 },
    arena: { minZ: -12, maxHalfWidth: 17, perspectiveOriginZ: 12, taper: .72 },
  });
  const batchParts = createInstanceBatcher(THREE);
  const yard = addBearsTreeHomeInventory(THREE, { scene, surface: terrainMesh, ground, constrainPosition: template.constrainPosition, kit });
  const { inventory, placement, models } = yard;

  // The giant tree house stays put; it blocks movement like a large object.
  const house = addGroup(THREE, scene, "Bear's tree house", 0, ground(0, -9), -9);
  models.house(house);
  placement.register(house, { halfX: 2.9, halfZ: 2.3 }, () => [new THREE.Vector3(0, 0, -8.6)]);

  // Fixed scenery around the yard keeps every camera angle full without taking play space.
  const rand = seededRandom(2203), treeGeometries = createMeadowTreeGeometries(THREE), scenery = addGroup(THREE, scene, 'Yard scenery');
  for (const [x, z, s] of [[-13.5, -4, 1.3], [13.5, -4, 1.25], [-11, -10, 1.2], [11, -10.5, 1.2], [-17, -1, 1.4], [17, -1, 1.3], [-6.8, -13, 1.0], [7, -13.5, 1.05], [-15, 5, 1.1], [15, 5, 1.0]]) {
    const g = addGroup(THREE, scenery, 'Meadow tree', x, ground(x, z), z);
    g.scale.setScalar(s);
    buildMeadowTree(g, { mesh, matte, round, ...treeGeometries, batchParts });
  }
  for (let i = 0; i < 34; i++) {
    const side = i % 2 ? 1 : -1, z = -9 + rand() * 14, x = side * (5.2 + rand() * 9 + Math.max(0, z + 2) * .3), y = ground(x, z);
    if (i % 4 === 0) buildMeadowShrub(scenery, { mesh, matte, round, ground, x, z, scale: .6 + rand() * .45 });
    else buildMeadowFlower(scenery, { mesh, matte, box, facet, round, x, y, z, h: .24 + rand() * .3, color: [0xffd24a, 0xf58bb3, 0xc5a2ed, 0xfff5d4][i % 4] });
  }
  batchParts(scenery);

  const actors = createYardActors(THREE, { scene, kit, ground, template, yard, reducedMotion });
  const taps = createYardTaps(THREE, { scene, kit, ground, house, yard, actors, playCue, reducedMotion });
  const shadows = createSoftShadows(THREE, { scene, ground, name: "Bear's Tree Home shadows", objects: [
    { object: house, rx: 3.4, rz: 2.3, dx: .5, dz: -.2 }, ...inventory.shadows,
    { object: actors.bruno.root, rx: .6, rz: .5 }, { object: actors.mimi.root, rx: .5, rz: .4 },
  ] });
  const tapTargets = [...actors.tapTargets, ...taps.tapTargets];
  return template.complete({
    tapTargets, dragTargets: inventory.dragTargets, dropZones: inventory.dropZones,
    inventory: { order: inventory.order, surface: terrainMesh }, tapGuide: true,
    update(dt) { actors.update(dt); taps.update(dt); shadows.update(); },
    reset() { inventory.reset(); actors.reset(); taps.reset(); shadows.update(); },
    captureState() { return { taps: taps.captureState() }; }, restoreState(state) { taps.restoreState(state?.taps); shadows.update(); },
  });
}
