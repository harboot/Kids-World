import { createLaundryFurniture } from './laundry-furniture.js';
import { createLaundryWalls } from './laundry-walls.js';
import { addLaundryDecor } from './laundry-decor.js';
import { laundryCamera, laundryLayout, laundryRoomLook, laundryWallPalette, laundryFloorPalette } from './laundry-layout.js';
import { createShopRoom } from './shop-room.js';

// Scene 5 of Little Town: the self-service Laundry in the shared shop room (furniture and wall decor first; people and
// the tap-only visit come in later phases). The glass door and the two CCTV cameras come with the shared shop room.
export function createLaundryScene(context) {
  let furniture = null;
  const room = createShopRoom(context, {
    id: 'laundry', title: 'Laundry', name: 'Laundry shell',
    layout: laundryLayout, camera: laundryCamera, roomExtras: laundryRoomLook,
    wallPalette: laundryWallPalette, floorPalette: laundryFloorPalette,
    createWalls: createLaundryWalls,
    createFurniture: (THREE, options) => (furniture = createLaundryFurniture(THREE, options)),
    decorate: addLaundryDecor,
    first: ['door'],
  });
  return Object.assign(room, { stations: furniture.stations });
}
