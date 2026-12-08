import { createRoomCameras } from '../../core/room/cctv.js';
import { addBedroomLampPlacement } from './bedroom-lamp-placement.js';
import { createBedroomResidents } from './bedroom-residents.js';
import { createRoomScene } from '../../core/room/room-scene.js';
import { createBedroomFurniture } from './bedroom-furniture.js';
import { createWallMount } from '../../core/room/wall-mount.js';
import { createWallModels } from '../../core/room/wall-models.js';

const roomOptions = {
  name: 'Cozy Bedroom shell',
  width: 9,
  depth: 6.8,
  windowBackdrop: false,
  windowX: 2.45,
  doorZ: 1.65,
  wallPalette: [0xe0d4ea, 0xf1e5d5, 0xcddccf, 0xc7d8ea, 0xe9cdd6],
  floorPalette: [0xdcc1a6, 0xe1c8ad, 0xd7bba2, 0xe5ccb2, 0xdec2a8],
};

function createBedroomWalls(THREE, { scene, sceneId, windowAssembly, doorAssembly, toggleCurtains, toggleDoor }) {
  const { mount, decorate, block, complete } = createWallMount(THREE, {
    scene, sceneId, planeZ: -roomOptions.depth / 2 + 0.01,
  });
  function attach(assembly, action) {
    return root => {
      assembly.position.sub(root.position);
      root.add(assembly);
      return action;
    };
  }
  mount({ id: 'door', name: 'Door', side: true, horizontal: roomOptions.doorZ,
    height: 1.22, span: 0.73, vertical: 1.24, fixed: true, build: attach(doorAssembly, toggleDoor) });
  mount({ id: 'curtains', name: 'Window and curtains', horizontal: roomOptions.windowX,
    height: 1.92, span: 1.48, vertical: 0.89, fixed: true, build: attach(windowAssembly, toggleCurtains) });
  decorate('wall-photo', 'Framed Photo', { horizontal: -2.05, height: 2.2, span: 0.45, vertical: 0.4 },
    createWallModels(THREE, block)['wall-photo']);
  return complete();
}

function createBedroomCameras(THREE, { scene, sceneId, startSceneRide }) {
  return createRoomCameras(THREE, { scene, sceneId, startSceneRide, cameras: [
    { mount: [-4.47, 2.93, 2.76], eye: [-4.07, 2.83, 2.68], target: [0.68, 0.5, -0.95], side: true },
    { mount: [4.12, 2.93, -3.37], eye: [3.95, 2.84, -2.96], target: [-0.75, 0.5, 0.73], side: false },
  ] });
}

export function createCozyBedroomScene({ THREE, scene, reducedMotion, playCue, startSceneRide, isSceneRide }) {
  scene.background = new THREE.Color(0xeee8f1);
  const ambient = new THREE.HemisphereLight(0xfff8ed, 0xb0a1ba, 2.05);
  const daylight = new THREE.DirectionalLight(0xffeedb, 2.1);
  daylight.position.set(3, 8, 5);
  scene.add(ambient, daylight);

  const bedroom = createRoomScene({
    THREE, scene, reducedMotion, startSceneRide, isSceneRide, roomOptions, surroundings: { backGardenOnly: true }, createWalls: createBedroomWalls,
    intro: { duration: 5, cameraOffset: [1.05, 0.66, 1.2] },
    createCameras: createBedroomCameras, createFurniture: createBedroomFurniture, createResidents: createBedroomResidents, first: ['door', 'curtains', 'wall-photo'],
    floorId: 'bedroom-floor',
    sceneOptions: {
      id: 'cozy-bedroom', title: 'Cozy Bedroom',
      position: [7.35, 8.75, 10.65], target: [0, 0.19, 0],
      framing: { verticalFov: 38, minVerticalFov: 38, fitNarrow: true },
    },
  });
  const musicBox = bedroom.tapTargets.find(target => target.id === 'music-box');
  const playMusicBox = musicBox.onTap;
  const dancer = musicBox.object.getObjectByName('Music box dancer');
  musicBox.onTap = () => {
    const wasOpen = dancer.visible;
    playMusicBox();
    if (!wasOpen && dancer.visible) {
      const { x, y, z } = musicBox.object.position;
      playCue?.([
        [72, { duration: 0.22, level: 0.08 }],
        [76, { duration: 0.22, level: 0.07 }, 0.21],
        [79, { duration: 0.28, level: 0.07 }, 0.44],
        [84, { duration: 0.42, level: 0.06 }, 0.72],
      ], { x, z, eyeY: y + 0.4, range: 16, floorTolerance: 8 });
    }
  };
  return addBedroomLampPlacement(THREE, scene, bedroom);
}
