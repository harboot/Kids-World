import { createBeautySalonFurniture } from './beauty-salon-furniture.js';
import { createSalonWalls } from './beauty-salon-walls.js';
import { addBeautySalonDecor } from './beauty-salon-decor.js';
import { salonCamera, salonLayout, salonRoomLook, salonWallPalette, salonFloorPalette } from './beauty-salon-layout.js';
import { createShopRoom } from './shop-room.js';

// Scene 3 of Little Town: the Beauty Salon in the shared shop room. For now the box only: furniture, wall
// decor and the glass door. People and the hair-styling game come in later phases.
export function createBeautySalonScene(context) {
  let furniture = null;
  const room = createShopRoom(context, {
    id: 'beauty-salon', title: 'Beauty Salon', name: 'Beauty Salon shell',
    layout: salonLayout, camera: salonCamera, roomExtras: salonRoomLook,
    wallPalette: salonWallPalette, floorPalette: salonFloorPalette,
    createWalls: createSalonWalls,
    createFurniture: (THREE, options) => (furniture = createBeautySalonFurniture(THREE, options)),
    decorate: addBeautySalonDecor,
    first: ['door'],
  });
  return Object.assign(room, { stations: furniture.stations });
}
