import { createRoomScene } from '../../core/room/room-scene.js';
import { setupSceneLighting } from '../../core/scene-lighting.js';

// Shared Little Town shell: a wide room with the left, back and right walls visible and the
// front open. The camera sits on the room's center axis, above the furniture and looking slightly
// down, and keeps this pose through decorating and (later) service.
export const shopLayout = { width: 10.4, depth: 6, windowX: -2.2, doorZ: 1.5 };

export const shopCamera = {
  position: [0, 6.6, 10.4],
  target: [0, 0.75, -0.2],
  framing: { verticalFov: 47, minVerticalFov: 47, fitNarrow: true, photoMagnification: 1.2 },
};

// Offset keeps the introduction on the center axis: it dollies in from above the same target.
export const shopIntro = { duration: 5, cameraOffset: [0, 1.1, 1.9] };

export function wallPlanes({ width, depth }) {
  return { planeX: -width / 2 + 0.01, planeZ: -depth / 2 + 0.01 };
}

export function createShopRoom(context, { id, title, name, wallPalette, floorPalette, createWalls, createFurniture, first, createResidents,
  layout = shopLayout, camera = shopCamera, roomExtras = {}, decorate }) {
  const { THREE, scene } = context;
  setupSceneLighting(THREE, scene, {
    sky: 0xf6dcc3,
    hemisphere: [0xfff7ec, 0xb8a6a2, 2.05],
    sun: { color: 0xffecd2, intensity: 2.1, position: [3, 8, 6] },
  });
  const room = createRoomScene({
    THREE, scene, reducedMotion: context.reducedMotion, startSceneRide: context.startSceneRide,
    isSceneRide: context.isSceneRide,
    roomOptions: { name, ...layout, rightWall: true, wallPalette, floorPalette, ...roomExtras },
    surroundings: { backGardenOnly: true },
    intro: shopIntro,
    sceneOptions: { id, title, ...camera },
    createWalls: (THREE, options) => createWalls(THREE, { ...options, thickGuide: true }), createFurniture, createResidents, first, floorId: id + '-floor',
  });
  decorate?.(THREE, scene, layout);
  return room;
}
