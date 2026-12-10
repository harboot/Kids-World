import { createObjectPlacement } from '../object-placement.js';
import { createSceneTemplate } from '../scene-template.js';
import { createRoomSurroundings } from './room-surroundings.js';
import { createRoomEngine } from './room-engine.js';

export function createRoomScene({ THREE, scene, reducedMotion, startSceneRide, isSceneRide = () => false, roomOptions = {}, surroundings = false, sceneOptions, intro, createWalls, createCameras, createFurniture, createResidents, first = [], floorId }) {
  const room = createRoomEngine(THREE, { ...roomOptions, scene });
  if (surroundings) createRoomSurroundings(THREE, { ...roomOptions, ...surroundings, scene });
  const { floor, enclosure, windowAssembly, doorway, sideFinish, rearFinish, floorFinish } = room;
  const template = createSceneTemplate({ ...sceneOptions, renderScene: scene, ground: () => 0, arena: room.arena });
  const walls = createWalls(THREE, {
    scene, sceneId: template.config.id, room, windowAssembly, doorAssembly: doorway,
    toggleCurtains: room.toggleCurtains, toggleDoor: room.toggleDoor,
  });
  const cameras = createCameras?.(THREE, { scene, sceneId: template.config.id, startSceneRide }) ?? [];
  const placement = createObjectPlacement(THREE, template.constrainPosition);
  const furniture = createFurniture(THREE, {
    scene, floor, template, placement, reducedMotion, floorId,
    onUse: station => residents?.request(station),
    onChange: station => residents?.cancel(station),
  });
  const residents = createResidents?.(THREE, {
    scene, template, placement, reducedMotion, stations: furniture.stations,
  });
  const surfaceTaps = [sideFinish, rearFinish].map((wall, i) => ({
    id: i === 0 ? 'side-wall-color' : 'rear-wall-color',
    sceneId: template.config.id,
    object: wall.group,
    onTap: wall.cycle,
  }));
  // Rooms with tiled floors let the player cycle the tile colors by tapping the floor.
  if (floorFinish) surfaceTaps.push({ id: 'floor-color', sceneId: template.config.id, object: floorFinish.mesh, onTap: floorFinish.cycle });
  const result = template.complete({
    ...furniture,
    intro,
    // Residents may add their own interactions (for example a shop's serving drop zones).
    tapTargets: [...furniture.tapTargets, ...walls.tapTargets, ...cameras, ...surfaceTaps, ...(residents?.tapTargets ?? [])],
    dragTargets: [...furniture.dragTargets, ...walls.dragTargets, ...(residents?.dragTargets ?? [])],
    dropZones: [...furniture.dropZones, ...walls.dropZones, ...(residents?.dropZones ?? [])],
    tapGuide: true,
    update(dt, viewer) {
      room.setEnclosed(isSceneRide());
      furniture.update(dt);
      residents?.update(dt, viewer);
    },
    captureState: () => ({ furniture: furniture.captureState(), residents: residents?.captureState(), walls: walls.captureState(), paint: [sideFinish.index, rearFinish.index, floorFinish?.index ?? 0], curtainsClosed: room.curtainsClosed, doorOpen: room.doorOpen }),
    restoreState(state) {
      sideFinish.setColor(state?.paint?.[0]);
      rearFinish.setColor(state?.paint?.[1]);
      floorFinish?.setColor(state?.paint?.[2]);
      room.setCurtains(!!state?.curtainsClosed);
      room.setDoor(!!state?.doorOpen);
      walls.restoreState(state?.walls);
      furniture.restoreState(state?.furniture);
      residents?.restoreState(state?.residents);
    },
  });
  const objectQueue = [
    ...first.map(id => walls.queue.find(item => item.id === id)).filter(Boolean),
    ...result.objectQueue.map(item => ({ ...item, requireSurfaceHit: true })),
    ...walls.queue.filter(item => !first.includes(item.id)),
  ];
  return {
    ...result,
    objectQueue,
    residents,
    floor,
    constrainPosition: template.constrainPosition,
  };
}
