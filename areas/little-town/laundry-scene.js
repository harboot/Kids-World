import { createLaundryFurniture } from './laundry-furniture.js';
import { createLaundryWalls } from './laundry-walls.js';
import { addLaundryDecor } from './laundry-decor.js';
import { laundryCamera, laundryLayout, laundryRoomLook, laundryWallPalette, laundryFloorPalette } from './laundry-layout.js';
import { createShopRoom } from './shop-room.js';
import { createLaundryResidents } from './laundry-residents.js';
import { createLaundryVisits } from './laundry-visits.js';
import { createObjectQueue } from '../../core/object-queue.js';
import { attachLaundryPlay } from './laundry-play.js';
import { attachLaundryGuide } from './laundry-guide.js';
import { laundryMusic, laundrySounds } from './laundry-audio.js';

// Scene 5 of Little Town: the self-service Laundry in the shared shop room: furniture, wall decor, two staff, eight
// customers and the automatic visit (see laundry-visits.js). Nobody pays here. The glass door and the two CCTV cameras
// come with the shared shop room.
export function createLaundryScene(context, { arrange = false } = {}) {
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
      createVisits: ctx => createLaundryVisits(THREE, { ...ctx, sceneId: ctx.template.config.id, furniture, automatic: !arrange }),
    }),
    first: ['door'],
    sound: { sounds: laundrySounds, music: laundryMusic },
  });
  Object.assign(room, { stations: furniture.stations });
  if (arrange) return attachLaundryGuide(room);
  const queue = createObjectQueue(room.objectQueue);
  queue.placeAll();
  queue.close();
  room.objectQueue = [];
  room.dragTargets = [];
  room.dropZones = [];
  room.tutorial = false;
  room.tapGuide = false;
  for (const target of room.tapTargets) delete target.onRotate;
  return attachLaundryPlay(context.THREE, room, context.reducedMotion);
}
