import { createLaundryFurniture } from './laundry-furniture.js';
import { createLaundryWalls } from './laundry-walls.js';
import { addLaundryDecor } from './laundry-decor.js';
import { laundryCamera, laundryLayout, laundryRoomLook, laundryWallPalette, laundryFloorPalette } from './laundry-layout.js';
import { createShopRoom } from './shop-room.js';
import { createLaundryResidents } from './laundry-residents.js';
import { createLaundryVisits } from './laundry-visits.js';
import { attachLaundryGuide } from './laundry-guide.js';
import { laundryMusic, laundrySounds } from './laundry-audio.js';

// Scene 5 of Little Town: the self-service Laundry in the shared shop room: furniture, wall decor, two staff, eight
// customers and the tap-only visit (see laundry-visits.js). Nobody pays here. The glass door and the two CCTV cameras
// come with the shared shop room.
export function createLaundryScene(context) {
  let furniture = null;
  const room = createShopRoom(context, {
    id: 'laundry', title: 'Laundry', name: 'Laundry shell',
    layout: laundryLayout, camera: laundryCamera, roomExtras: laundryRoomLook,
    wallPalette: laundryWallPalette, floorPalette: laundryFloorPalette,
    createWalls: createLaundryWalls,
    createFurniture: (THREE, options) => (furniture = createLaundryFurniture(THREE, options)),
    decorate: addLaundryDecor,
    createResidents: (THREE, options) => createLaundryResidents(THREE, {
      ...options,
      createVisits: ctx => createLaundryVisits(THREE, { ...ctx, sceneId: ctx.template.config.id, furniture }),
    }),
    first: ['door'],
    sound: { sounds: laundrySounds, music: laundryMusic },
  });
  return attachLaundryGuide(Object.assign(room, { stations: furniture.stations }));
}
