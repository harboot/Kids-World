import { hideShopBubbles } from '../../core/shop/speech-bubbles.js';
import { createRoomScene } from '../../core/room/room-scene.js';
import { createRoomCameras } from '../../core/room/cctv.js';
import { setupSceneLighting } from '../../core/scene-lighting.js';
import { createShopAudio } from '../../core/shop/shop-audio.js';

// Shared Little Town shell: a wide room with the left, back and right walls visible and the
// front open. The camera sits on the room's center axis, above the furniture and looking slightly
// down, and keeps this pose through decorating and (later) service.
// The shared room is the Burger Shop size: a fast-food restaurant needs the most space, so the
// other shops use the same room, camera and wall decoration area for a consistent look.
export const shopLayout = { width: 13, depth: 7.2, windowX: 0, doorZ: 2.0 };

export const shopCamera = {
  position: [0, 6.62, 10.04],
  target: [0, 0.7, -0.2],
  // About 30 degrees down, dollied in so the back wall and back floor stay in view while the front corners crop.
  framing: { verticalFov: 40, minVerticalFov: 40, fitNarrow: true, photoMagnification: 1.2 },
};

// Offset keeps the introduction on the center axis: it dollies in from above the same target.
export const shopIntro = { duration: 5, cameraOffset: [0, 1.1, 1.9] };

export const shopRoomLook = {
  windowless: true,
  // Soft, low-contrast checker pairs the player can cycle by tapping the floor; the first is the default.
  floorTiles: [[0xefe5d2, 0xe4d7bf], [0xe6e9de, 0xd8ded0], [0xe5e9ec, 0xd6dde2], [0xf0e3dd, 0xe4d2ca], [0xe9e6e1, 0xd9d5ce]],
};

// One large wall area for all movable decor: the upper part of the left, back and right walls.
export const shopWallArea = { width: shopLayout.width, depth: shopLayout.depth, minY: 1.25, maxY: 2.8, doorZ: shopLayout.doorZ, doorTop: 2.62 };

// Two fixed CCTV cameras like Home Decor's: one on the left wall beside the door, one on the right wall.
// Tapping a camera opens its live feed; the front wall and ceiling close in then.
export function createShopCameras(THREE, { scene, sceneId, startSceneRide }) {
  return createRoomCameras(THREE, { scene, sceneId, startSceneRide, cameras: [
    { mount: [-6.47, 2.93, 0.3], eye: [-6.07, 2.83, 0.22], target: [2.0, 0.5, 1.6], side: true },
    { mount: [6.47, 2.93, -0.8], eye: [6.07, 2.83, -0.72], target: [-2.0, 0.5, 0.9], mountYaw: -Math.PI / 2 },
  ] });
}

export function wallPlanes({ width, depth }) {
  return { planeX: -width / 2 + 0.01, planeZ: -depth / 2 + 0.01 };
}

export function createShopRoom(context, { id, title, name, wallPalette, floorPalette, createWalls, createFurniture, first, createResidents,
  layout = shopLayout, camera = shopCamera, roomExtras = shopRoomLook, decorate, sound = {} }) {
  const { THREE, scene } = context;
  setupSceneLighting(THREE, scene, {
    sky: 0xf6dcc3,
    hemisphere: [0xfff7ec, 0xb8a6a2, 2.05],
    sun: { color: 0xffecd2, intensity: 2.1, position: [3, 8, 6] },
  });
  // Sound effects (core/shop/shop-audio.js) go to furniture and residents as `options.audio`; `sound.music` is the
  // looping background score, which the game plays while the scene is open.
  const audio = createShopAudio({ THREE, playCue: context.playCue, isPhoto: context.isScenePhoto, isRide: context.isSceneRide, sounds: sound.sounds });
  const room = createRoomScene({
    THREE, scene, reducedMotion: context.reducedMotion, startSceneRide: context.startSceneRide,
    isSceneRide: context.isSceneRide,
    roomOptions: { name, ...layout, rightWall: true, wallPalette, floorPalette, ...roomExtras },
    surroundings: { backGardenOnly: true },
    intro: shopIntro,
    sceneOptions: { id, title, ...camera },
    createCameras: createShopCameras, createWalls: (THREE, options) => createWalls(THREE, { ...options, thickGuide: true }), createFurniture: (THREE, options) => createFurniture(THREE, { ...options, audio }),
    createResidents: createResidents && ((THREE, options) => createResidents(THREE, { ...options, audio })),
    first, floorId: id + '-floor',
  });
  decorate?.(THREE, scene, layout);
  room.music = sound.music;
  room.audio = audio;
  // No picture bubbles in the CCTV views or in photo mode.
  const update = room.update;
  room.update = (...args) => {
    const result = update?.(...args);
    if (context.isSceneRide?.() || context.isScenePhoto?.()) hideShopBubbles(scene);
    return result;
  };
  return room;
}
