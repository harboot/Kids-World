import { createRoomEngine } from '../../core/room/room-engine.js';
import { createSceneTemplate } from '../../core/scene-template.js';

export function createCozyBedroomScene({ THREE, scene }) {
  scene.background = new THREE.Color(0xeee8f1);
  const ambient = new THREE.HemisphereLight(0xfff8ed, 0xb0a1ba, 2.05);
  const daylight = new THREE.DirectionalLight(0xffeedb, 2.1);
  daylight.position.set(3, 8, 5);
  scene.add(ambient, daylight);

  const { room, arena, doorway, windowAssembly } = createRoomEngine(THREE, {
    scene,
    name: 'Cozy Bedroom shell',
    width: 9,
    depth: 6.8,
    windowX: 2.45,
    doorZ: 1.65,
    wallPalette: [0xe0d4ea, 0xf1e5d5, 0xcddccf, 0xc7d8ea, 0xe9cdd6],
    floorPalette: [0xdcc1a6, 0xe1c8ad, 0xd7bba2, 0xe5ccb2, 0xdec2a8],
  });
  room.add(doorway, windowAssembly);

  return createSceneTemplate({
    id: 'cozy-bedroom',
    title: 'Cozy Bedroom',
    renderScene: scene,
    ground: () => 0,
    arena,
    position: [8.3, 9.6, 12.1],
    target: [0, 0.58, 0],
    framing: { verticalFov: 38, minVerticalFov: 38, fitNarrow: true },
  }).complete();
}
