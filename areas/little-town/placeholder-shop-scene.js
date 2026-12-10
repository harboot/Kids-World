import { createFurniturePlacement } from '../../core/room/furniture-placement.js';
import { createWallMount } from '../../core/room/wall-mount.js';
import { metadata } from './metadata.js';
import { createShopRoom, shopLayout, wallPlanes } from './shop-room.js';

const palettes = {
  'happy-teeth': { wall: [0xcfe6ee, 0xe8f2f4], floor: [0xe6dccb, 0xdcd1bd] },
  'beauty-salon': { wall: [0xf0cfdc, 0xf7e3e8], floor: [0xe2c7bd, 0xd9bcb2] },
  'family-massage': { wall: [0xdbd3b8, 0xe9e0c8], floor: [0xd2b48c, 0xc9aa82] },
  'cafe-cake': { wall: [0xf3d9c3, 0xe9c7a8], floor: [0xd9b08a, 0xcfa57f] },
};

// Empty shop room (no furniture box yet) so the area keeps its five-scene order.
export function createPlaceholderShopScene(context, id) {
  const { title } = metadata.scenes.find(scene => scene.id === id);
  const { wall, floor } = palettes[id];
  return createShopRoom(context, {
    id, title, name: title + ' shell', wallPalette: wall, floorPalette: floor,
    createWalls(THREE, { scene, sceneId, windowAssembly, doorAssembly, toggleCurtains, toggleDoor, thickGuide }) {
      const { mount, complete } = createWallMount(THREE, { scene, sceneId, thickGuide, ...wallPlanes(shopLayout) });
      const fit = (root, assembly) => { assembly.position.sub(root.position); root.add(assembly); };
      mount({ id: 'door', name: 'Door', side: true, horizontal: shopLayout.doorZ, height: 1.22, span: 0.73,
        vertical: 1.24, fixed: true, build(root) { fit(root, doorAssembly); return toggleDoor; } });
      mount({ id: 'curtains', name: 'Window and curtains', horizontal: shopLayout.windowX, height: 1.92,
        span: 1.48, vertical: 0.89, fixed: true, build(root) { fit(root, windowAssembly); return toggleCurtains; } });
      return complete();
    },
    createFurniture(THREE, options) {
      return createFurniturePlacement(THREE, options).complete();
    },
    first: ['door', 'curtains'],
  });
}
