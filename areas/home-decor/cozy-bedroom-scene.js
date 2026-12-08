import { bedroomMusic, bedroomSounds, playBedroomSound } from './bedroom-audio.js';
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
    createCameras: createBedroomCameras, createFurniture: createBedroomFurniture, createResidents: (THREE, options) => createBedroomResidents(THREE, { ...options, playCue }), first: ['door', 'curtains', 'wall-photo'],
    floorId: 'bedroom-floor',
    sceneOptions: {
      id: 'cozy-bedroom', title: 'Cozy Bedroom',
      position: [7.35, 8.75, 10.65], target: [0, 0.19, 0],
      framing: { verticalFov: 38, minVerticalFov: 38, fitNarrow: true },
    },
  });
  bedroom.music = bedroomMusic;
  for (const target of bedroom.tapTargets) {
    if (!bedroomSounds[target.id]) continue;
    const onTap = target.onTap;
    const dancer = target.id === 'music-box' ? target.object.getObjectByName('Music box dancer') : null;
    target.silent = true;
    target.onTap = (...args) => {
      if (!target.object.visible || target.enabled?.() === false) return false;
      const wasOpen = dancer?.visible;
      const result = onTap(...args);
      if (result !== false && (!dancer || (!wasOpen && dancer.visible))) {
        playBedroomSound(playCue, target.id, target.object);
      }
      return result;
    };
  }
  return addBedroomLampPlacement(THREE, scene, bedroom);
}
