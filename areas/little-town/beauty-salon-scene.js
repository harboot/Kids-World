import { createBeautySalonFurniture } from './beauty-salon-furniture.js';
import { createSalonWalls } from './beauty-salon-walls.js';
import { addBeautySalonDecor } from './beauty-salon-decor.js';
import { salonCamera, salonLayout, salonRoomLook, salonWallPalette, salonFloorPalette } from './beauty-salon-layout.js';
import { createShopRoom } from './shop-room.js';
import { createBeautySalonResidents } from './beauty-salon-residents.js';
import { createObjectQueue } from '../../core/object-queue.js';
import { attachBeautySalonPlay } from './beauty-salon-play.js';
import { attachBeautySalonGuide } from './beauty-salon-guide.js';
import { beautySalonMusic, beautySalonSounds } from './beauty-salon-audio.js';

// Scene 3 of Little Town: the Beauty Salon in the shared shop room: furniture, wall decor, two hairdressers with
// assistants, a cashier, ten customers and the hair care game (see beauty-salon-visits.js). The glass door and the two
// CCTV cameras come with the shared shop room.
export function createBeautySalonScene(context, { arrange = false } = {}) {
  let furniture = null;
  const room = createShopRoom(context, {
    id: 'beauty-salon', title: 'Beauty Salon', name: 'Beauty Salon shell',
    layout: salonLayout, camera: salonCamera, roomExtras: salonRoomLook,
    wallPalette: salonWallPalette, floorPalette: salonFloorPalette,
    createWalls: createSalonWalls,
    createFurniture: (THREE, options) => (furniture = createBeautySalonFurniture(THREE, options)),
    decorate: addBeautySalonDecor,
    createResidents: (THREE, options) => createBeautySalonResidents(THREE, { ...options, furniture, automatic: !arrange }),
    first: ['door'],
    sound: { sounds: beautySalonSounds, music: beautySalonMusic },
  });
  Object.assign(room, { stations: furniture.stations });
  if (arrange) return attachBeautySalonGuide(room);
  const queue = createObjectQueue(room.objectQueue);
  queue.placeAll();
  queue.close();
  room.objectQueue = [];
  room.dragTargets = [];
  room.dropZones = [];
  room.tutorial = false;
  room.tapGuide = false;
  for (const target of room.tapTargets) delete target.onRotate;
  return attachBeautySalonPlay(context.THREE, room, furniture, context.reducedMotion);
}
