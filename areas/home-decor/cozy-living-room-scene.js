import { createLivingRoomResidents } from './living-room-residents.js';
import { createLivingRoomFurniture } from './living-room-furniture.js';
import { createLivingRoomWalls } from './living-room-walls.js';
import { createLivingRoomCameras } from './living-room-cameras.js';


import { createRoomScene } from '../../core/room/room-scene.js';

export function createCozyLivingRoomScene({ THREE, scene, reducedMotion, startSceneRide, isSceneRide = () => false }) {
  scene.background = new THREE.Color(0xefe2d0);
  const daylight = new THREE.HemisphereLight(0xfff7ec, 0xb8a6a2, 2.05);
  const key = new THREE.DirectionalLight(0xffecd2, 2.1);
  key.position.set(4, 8, 5);
  scene.add(daylight, key);

  return createRoomScene({ THREE, scene, reducedMotion, startSceneRide, isSceneRide,
    roomOptions: { name: 'Cozy Living Room shell' },
    surroundings: { background: 0xefe2d0 },
    intro: { duration: 5, cameraOffset: [1.15, 0.7, 1.35] },
    sceneOptions: { id: 'cozy-living-room', title: 'Cozy Living Room', position: [7.7, 8.8, 10.7], target: [0, 0.44, 0], framing: { verticalFov: 37, minVerticalFov: 37, fitNarrow: true } },
    createWalls: createLivingRoomWalls, createCameras: createLivingRoomCameras,
    createFurniture: createLivingRoomFurniture, createResidents: createLivingRoomResidents,
    first: ['door', 'curtains', 'wall-painting'], floorId: 'living-room-floor',
  });
}
