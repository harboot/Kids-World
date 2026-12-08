import { createRoomEngine } from '../../core/room/room-engine.js';
import { createRoomSurroundings } from '../../core/room/room-surroundings.js';
import { createSceneTemplate } from '../../core/scene-template.js';
import { roomCamera, roomLayout } from './room-layout.js';

function createKitchenFixtures(THREE, scene) {
  const fixtures = new THREE.Group();
  fixtures.name = 'Fixed kitchen fixtures';
  scene.add(fixtures);

  const geometry = new THREE.BoxGeometry();
  const materials = new Map();
  function box(name, position, size, color) {
    if (!materials.has(color)) materials.set(color, new THREE.MeshStandardMaterial({ color, flatShading: true }));
    const mesh = new THREE.Mesh(geometry, materials.get(color));
    mesh.name = name;
    mesh.position.set(...position);
    mesh.scale.set(...size);
    fixtures.add(mesh);
  }

  const sage = 0x9fb9a3;
  const cream = 0xf3dfc3;
  const hardware = 0x8e775d;
  for (const x of [-2.12, -0.83, 0.46, 1.75, 3.04]) {
    box('Base cabinet', [x, .47, -2.76], [1.25, .94, 1.03], sage);
    box('Cabinet door', [x, .5, -2.226], [1.13, .77, .05], 0xadc5af);
    box('Cabinet pull', [x, .72, -2.181], [.25, .04, .04], hardware);
  }
  box('Rear countertop', [-.515, .99, -2.76], [4.55, .13, 1.12], cream);
  box('Countertop right edge', [3.355, .99, -2.76], [.71, .13, 1.12], cream);
  for (const z of [-3.22, -2.3]) {
    box('Countertop sink edge', [2.38, .99, z], [1.24, .13, .2], cream);
  }
  box('Sink basin', [2.38, .95, -2.76], [1.23, .05, .72], 0x849b9e);
  box('Sink faucet stem', [2.38, 1.2, -3.19], [.07, .3, .07], 0xbfcbd0);
  box('Sink faucet spout', [2.38, 1.36, -3.07], [.07, .07, .3], 0xbfcbd0);

  box('Return cabinet', [-2.14, .47, -1.68], [1.21, .94, 1.14], sage);
  box('Return cabinet door', [-1.52, .5, -1.68], [.05, .77, 1.04], 0xadc5af);
  box('Return cabinet pull', [-1.475, .72, -1.68], [.04, .04, .25], hardware);
  box('Return countertop', [-2.14, .99, -1.634], [1.34, .13, 1.132], cream);

  box('Fridge body', [-3.57, 1.05, -2.7], [1.34, 2.1, 1.16], 0xe5d3ba);
  box('Fridge door', [-3.57, .73, -2.09], [1.28, 1.37, .08], 0xf5e7cf);
  box('Freezer door', [-3.57, 1.75, -2.09], [1.28, .61, .08], 0xf5e7cf);
  box('Fridge handle', [-3.16, 1.12, -2.018], [.065, .32, .064], hardware);
  box('Freezer handle', [-3.16, 1.74, -2.018], [.065, .23, .064], hardware);
}

export function createCozyKitchenScene({ THREE, scene }) {
  scene.background = new THREE.Color(0xeee8f1);
  const daylight = new THREE.DirectionalLight(0xffeedb, 2.1);
  daylight.position.set(3, 8, 5);
  scene.add(new THREE.HemisphereLight(0xfff8ed, 0xb0a1ba, 2.05), daylight);

  const room = createRoomEngine(THREE, { scene, ...roomLayout,
    name: 'Cozy Kitchen shell',
    wallPalette: [0xd9e5d4, 0xf1e5d5],
    floorPalette: [0xdcc1a6, 0xe1c8ad, 0xd7bba2, 0xe5ccb2, 0xdec2a8],
  });
  room.room.add(room.windowAssembly, room.doorway);
  createRoomSurroundings(THREE, { scene, ...roomLayout, backGardenOnly: true });
  createKitchenFixtures(THREE, scene);

  const template = createSceneTemplate({
    id: 'cozy-kitchen', title: 'Cozy Kitchen', ...roomCamera,
    renderScene: scene, ground: () => 0, arena: room.arena,
  });
  return template.complete();
}
