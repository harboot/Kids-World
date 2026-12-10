import { createHappyTeethFurniture } from './happy-teeth-furniture.js';
import { createTeethWalls } from './happy-teeth-walls.js';
import { addHappyTeethDecor } from './happy-teeth-decor.js';
import { teethCamera, teethLayout, teethRoomLook, teethWallPalette, teethFloorPalette } from './happy-teeth-layout.js';
import { createShopRoom } from './shop-room.js';

// Scene 2 of Little Town: the Happy Teeth dentist, in the shared shop room. Furniture and wall decor
// only for now (no staff, visitors or visit yet).
export function createHappyTeethScene(context) {
  let furniture = null;
  const room = createShopRoom(context, {
    id: 'happy-teeth', title: 'Happy Teeth', name: 'Happy Teeth shell',
    layout: teethLayout, camera: teethCamera, roomExtras: teethRoomLook,
    wallPalette: teethWallPalette, floorPalette: teethFloorPalette,
    createWalls: createTeethWalls,
    createFurniture: (THREE, options) => (furniture = createHappyTeethFurniture(THREE, options)),
    decorate: addHappyTeethDecor,
    first: ['door'],
  });
  // The furniture stations (id, object, footprint) for the visit that is built on top of this room later.
  return Object.assign(room, { stations: furniture.stations });
}
