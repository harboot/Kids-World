import { createLaundryFurniture } from './laundry-furniture.js';
import { createLaundryWalls } from './laundry-walls.js';
import { addLaundryDecor } from './laundry-decor.js';
import { laundryCamera, laundryLayout, laundryRoomLook, laundryWallPalette, laundryFloorPalette } from './laundry-layout.js';
import { createShopRoom } from './shop-room.js';
import { createLaundryResidents } from './laundry-residents.js';

// Scene 5 of Little Town: the self-service Laundry in the shared shop room (furniture, wall decor, two staff and eight customers;
// the tap-only visit comes in a later phase). The glass door and the two CCTV cameras come with the shared shop room.
export function createLaundryScene(context) {
  let furniture = null;
  const room = createShopRoom(context, {
    id: 'laundry', title: 'Laundry', name: 'Laundry shell',
    layout: laundryLayout, camera: laundryCamera, roomExtras: laundryRoomLook,
    wallPalette: laundryWallPalette, floorPalette: laundryFloorPalette,
    createWalls: createLaundryWalls,
    createFurniture: (THREE, options) => (furniture = createLaundryFurniture(THREE, options)),
    decorate: addLaundryDecor,
    createResidents: (THREE, options) => createLaundryResidents(THREE, options),
    first: ['door'],
  });
  return Object.assign(room, { stations: furniture.stations });
}
