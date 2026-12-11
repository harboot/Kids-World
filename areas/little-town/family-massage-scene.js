import { createFamilyMassageFurniture } from './family-massage-furniture.js';
import { createMassageWalls } from './family-massage-walls.js';
import { addFamilyMassageDecor } from './family-massage-decor.js';
import { massageCamera, massageLayout, massageRoomLook, massageWallPalette, massageFloorPalette } from './family-massage-layout.js';
import { createShopRoom } from './shop-room.js';

// Scene 4 of Little Town: the Family Massage ryokan in the shared shop room: furniture and wall decor only (the
// staff and the visit come in a later phase). The wooden door with a noren curtain and the two CCTV cameras come
// with the shared shop room.
export function createFamilyMassageScene(context) {
  let furniture = null;
  const room = createShopRoom(context, {
    id: 'family-massage', title: 'Family Massage', name: 'Family Massage shell',
    layout: massageLayout, camera: massageCamera, roomExtras: massageRoomLook,
    wallPalette: massageWallPalette, floorPalette: massageFloorPalette,
    createWalls: createMassageWalls,
    createFurniture: (THREE, options) => (furniture = createFamilyMassageFurniture(THREE, options)),
    decorate: addFamilyMassageDecor,
    first: ['door'],
  });
  return Object.assign(room, { stations: furniture.stations });
}
