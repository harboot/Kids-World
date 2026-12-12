import { setupSceneLighting } from '../../core/scene-lighting.js';
import { playBedroomSound } from './bedroom-audio.js';
import { createKitchenSpill } from './kitchen-spill.js';
import { buildKitchenExtinguisher } from './kitchen-fire.js';
import { createRoomCameras } from '../../core/room/cctv.js';
import { createKitchenResidents } from './kitchen-residents.js';
import { createObjectPlacement } from '../../core/object-placement.js';
import { createWallMount } from '../../core/room/wall-mount.js';
import { buildSpiceShelf, createKitchenFurniture } from './kitchen-furniture.js';
import { createRoomEngine } from '../../core/room/room-engine.js';
import { createRoomSurroundings } from '../../core/room/room-surroundings.js';
import { createSceneTemplate } from '../../core/scene-template.js';
import { roomCamera, roomLayout } from './room-layout.js';

export function createCozyKitchenScene({ THREE, scene, reducedMotion, playCue, startSceneRide, isSceneRide = () => false }) {
  setupSceneLighting(THREE, scene, { sky: 0xeee8f1, hemisphere: [0xfff8ed, 0xb0a1ba, 2.05], sun: { color: 0xffeedb, position: [3, 8, 5] } });

  const room = createRoomEngine(THREE, { scene, ...roomLayout,
    name: 'Cozy Kitchen shell',
    wallPalette: [0xd9e5d4, 0xf1e5d5],
    floorPalette: [0xdcc1a6, 0xe1c8ad, 0xd7bba2, 0xe5ccb2, 0xdec2a8],
  });
  room.room.add(room.windowAssembly, room.doorway);
  createRoomSurroundings(THREE, { scene, ...roomLayout, backGardenOnly: true });

  const template = createSceneTemplate({
    id: 'cozy-kitchen', title: 'Cozy Kitchen', ...roomCamera,
    renderScene: scene, ground: () => 0, arena: room.arena,
  });
  const placement = createObjectPlacement(THREE, template.constrainPosition);
  const furniture = createKitchenFurniture(THREE, {
    scene, floor: room.floor, template, placement, reducedMotion, floorId: 'kitchen-floor',
    onUse: station => residents.request(station),
    onChange: station => residents.cancel(station),
  });
  const spill = createKitchenSpill(THREE, {
    scene, template, placement, reducedMotion, mat: furniture.stations.find(station => station.id === 'doormat').object,
  });
  const fixtures = [
    { id: 'door', object: room.doorway, toggle: room.toggleDoor },
    { id: 'curtains', object: room.windowAssembly, toggle: room.toggleCurtains },
  ].map(({ id, object, toggle }) => ({
    id, object, sceneId: template.config.id, silent: true,
    onTap() {
      toggle();
      playBedroomSound(playCue, id, object);
    },
  }));
  const mount = createWallMount(THREE, { scene, sceneId: template.config.id, planeZ: -roomLayout.depth / 2 + .01 });
  mount.mount({
    id: 'spice-shelf', name: 'Spice Shelf', horizontal: -1.35, height: 2.32, span: 1.08, vertical: .35,
    build(root, yaw) { return buildSpiceShelf(root, mount.block, yaw); },
  });
  let extinguisher;
  mount.mount({
    id: 'extinguisher', name: 'Fire Extinguisher', side: true,
    horizontal: 2.72, height: 1.28, span: .34, vertical: .42, fixed: true,
    build(root, yaw) {
      root.rotation.y = yaw;
      const model = buildKitchenExtinguisher(THREE);
      model.position.set(0, 0, .18);
      root.add(model);
      extinguisher = { id: 'extinguisher', object: root, model, available: () => root.visible };
      return () => residents.request(extinguisher);
    },
  });
  const residents = createKitchenResidents(THREE, {
    scene, template, placement, reducedMotion, playCue, stations: furniture.stations, extinguisher,
  });
  const wall = mount.complete();
  const extinguisherTarget = wall.tapTargets.find(target => target.id === extinguisher.id);
  extinguisherTarget.guideRepeat = residents.canTakeExtinguisher;
  const cameras = createRoomCameras(THREE, { scene, sceneId: template.config.id, startSceneRide, cameras: [
    { mount: [-4.47, 2.93, 2.76], eye: [-4.07, 2.83, 2.68], target: [.65, .85, -1.45], side: true },
    { mount: [4.12, 2.93, -3.37], eye: [3.95, 2.84, -2.96], target: [-.95, .66, .68], side: false },
  ] });

  const kitchen = template.complete({
    intro: { duration: 5, cameraOffset: [1.05, 0.66, 1.2] },
    ...furniture,
    tapTargets: [...furniture.tapTargets, ...wall.tapTargets, ...fixtures, ...cameras, spill.tapTarget],
    dragTargets: [...furniture.dragTargets, ...wall.dragTargets],
    dropZones: [...furniture.dropZones, ...wall.dropZones],
    tapGuide: true,
    captureState: () => ({
      furniture: furniture.captureState(), residents: residents.captureState(), spill: spill.captureState(),
      doorOpen: room.doorOpen, curtainsClosed: room.curtainsClosed,
    }),
    restoreState(state) {
      furniture.restoreState(state?.furniture);
      residents.restoreState(state?.residents);
      spill.restoreState(state?.spill);
      room.setDoor(Boolean(state?.doorOpen));
      room.setCurtains(Boolean(state?.curtainsClosed));
    },
    update(dt, viewer) {
      furniture.update(dt);
      residents.update(dt, viewer);
      spill.update(dt);
      room.setEnclosed(isSceneRide());
    },
  });
  const objectQueue = [
    ...kitchen.objectQueue.slice(0, 3).map(item => ({ ...item, requireSurfaceHit: true })),
    ...wall.queue,
    ...kitchen.objectQueue.slice(3).map(item => ({ ...item, requireSurfaceHit: true })),
  ];
  return { ...kitchen, objectQueue };
}
