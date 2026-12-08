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

export function createCozyBedroomScene({ THREE, scene, reducedMotion, playCue }) {
  scene.background = new THREE.Color(0xeee8f1);
  const ambient = new THREE.HemisphereLight(0xfff8ed, 0xb0a1ba, 2.05);
  const daylight = new THREE.DirectionalLight(0xffeedb, 2.1);
  daylight.position.set(3, 8, 5);
  scene.add(ambient, daylight);

  const bedroom = createRoomScene({
    THREE, scene, reducedMotion, roomOptions, surroundings: { backGardenOnly: true }, createWalls: createBedroomWalls,
    createFurniture: createBedroomFurniture, createResidents: createBedroomResidents, first: ['door', 'curtains', 'wall-photo'],
    floorId: 'bedroom-floor',
    sceneOptions: {
      id: 'cozy-bedroom', title: 'Cozy Bedroom',
      position: [7.95, 9.25, 11.85], target: [0, 0.92, 0],
      framing: { verticalFov: 41, minVerticalFov: 41, fitNarrow: true },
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
