import { createObjectPlacement } from '../../core/object-placement.js';
import { createLivingRoomResidents } from './living-room-residents.js';
import { createSceneTemplate } from '../../core/scene-template.js';
import { getQueueIndex } from '../../core/scene-state.js';
import { createLivingRoomFurniture } from './living-room-furniture.js';
import { createLivingRoomWalls } from './living-room-walls.js';
import { createLivingRoomCameras } from './living-room-cameras.js';

import { createRoomEngine } from '../../core/room/room-engine.js';

export function createCozyLivingRoomScene({ THREE, scene, reducedMotion, startSceneRide, isSceneRide = () => false }) {
  scene.background = new THREE.Color(0xefe2d0);
  const daylight = new THREE.HemisphereLight(0xfff7ec, 0xb8a6a2, 2.05);
  const key = new THREE.DirectionalLight(0xffecd2, 2.1);
  key.position.set(4, 8, 5);
  scene.add(daylight, key);

  const room = createRoomEngine(THREE, { scene, name: 'Cozy Living Room shell' });
  const { floor, enclosure, windowAssembly, doorway, sideFinish, rearFinish } = room;
  // Raised 3/4 view keeps the open front and the full rectangular floor available.
  const template = createSceneTemplate({
    id: 'cozy-living-room',
    title: 'Cozy Living Room',
    renderScene: scene,
    ground: () => 0,
    position: [7.7, 8.4, 10.7],
    target: [0, 0.52, 0],
    framing: { verticalFov: 37, minVerticalFov: 37, fitNarrow: true },
    arena: room.arena,
  });

  const walls = createLivingRoomWalls(THREE, {
    scene, sceneId: template.config.id, windowAssembly, doorAssembly: doorway,
    toggleCurtains: room.toggleCurtains, toggleDoor: room.toggleDoor,
  });
  const cameras = createLivingRoomCameras(THREE, { scene, sceneId: template.config.id, startSceneRide });
  const placement = createObjectPlacement(THREE, template.constrainPosition);
  const furniture = createLivingRoomFurniture(THREE, {
    scene, floor, template, placement, reducedMotion,
    onUse: station => residents.request(station),
    onChange: station => residents.cancel(station),
  });
  const residents = createLivingRoomResidents(THREE, {
    scene, template, placement, reducedMotion, stations: furniture.stations,
  });
  const surfaceTaps = [sideFinish, rearFinish].map((wall, i) => ({
    id: i === 0 ? 'side-wall-color' : 'rear-wall-color',
    sceneId: template.config.id,
    object: wall.group,
    onTap: wall.cycle,
  }));
  const result = template.complete({
    ...furniture,
    tapTargets: [...furniture.tapTargets, ...walls.tapTargets, ...cameras, ...surfaceTaps],
    dragTargets: [...furniture.dragTargets, ...walls.dragTargets],
    dropZones: [...furniture.dropZones, ...walls.dropZones],
    tapGuide: true,
    update(dt, viewer) {
      room.setEnclosed(isSceneRide());
      walls.showMount(enclosure.visible ? null : objectQueue[getQueueIndex(objectQueue)]?.id);
      furniture.update(dt);
      residents.update(dt, viewer);
    },
    captureState: () => ({ furniture: furniture.captureState(), residents: residents.captureState(), walls: walls.captureState(), paint: [sideFinish.index, rearFinish.index], curtainsClosed: room.curtainsClosed, doorOpen: room.doorOpen }),
    restoreState(state) {
      sideFinish.setColor(state?.paint?.[0]);
      rearFinish.setColor(state?.paint?.[1]);
      room.setCurtains(!!state?.curtainsClosed);
      room.setDoor(!!state?.doorOpen);
      walls.restoreState(state?.walls);
      furniture.restoreState(state?.furniture);
      residents.restoreState(state?.residents);
    },
  });
  const first = ['door', 'curtains', 'wall-painting'];
  const objectQueue = [
    ...first.map(id => walls.queue.find(item => item.id === id)),
    ...result.objectQueue.map(item => ({ ...item, requireSurfaceHit: true })),
    ...walls.queue.filter(item => !first.includes(item.id)),
  ];
  return {
    ...result,
    objectQueue,
    floor,
    constrainPosition: template.constrainPosition,
  };
}
