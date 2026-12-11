import { createSceneTemplate } from '../../core/scene-template.js';
import { setupSceneLighting } from '../../core/scene-lighting.js';
import { createSceneKit } from '../../core/scene-kit.js';
import { buildBearsTreeHomeTerrain, addBearsTreeHomePath } from './bears-tree-home-terrain.js';

// Scene 1 of Imagination. This frame holds the lawn, path, light and camera;
// the tree house, the yard items and the characters are added in later phases.
export function createBearsTreeHomeScene({ THREE, scene = new THREE.Scene() }) {
  scene.name = "Bear's Tree Home scene";
  setupSceneLighting(THREE, scene, { sky: 0xbfe6f2, fog: [28, 62], hemisphere: [0xfff7e3, 0x8da56b, 2.25], sun: { color: 0xffeac3, position: [-6, 12, 8] } });
  const { round, matte, mesh } = createSceneKit(THREE, scene);
  const { ground, terrainMesh } = buildBearsTreeHomeTerrain(THREE, { scene, mesh, round, matte });
  addBearsTreeHomePath(THREE, { scene, ground });
  const template = createSceneTemplate({
    id: 'bears-tree-home', title: "Bear's Tree Home", renderScene: scene, ground, preset: 'wide-outdoor',
    position: [0, 5.4, 12], target: [0, 1.6, -1.7],
    framing: { verticalFov: 48, minVerticalFov: 44, fitNarrow: true, photoMagnification: 1.2 },
    arena: { minZ: -12, maxHalfWidth: 17, perspectiveOriginZ: 12, taper: .72 },
  });
  return template.complete({ tapTargets: [], dragTargets: [], dropZones: [], tapGuide: false });
}
