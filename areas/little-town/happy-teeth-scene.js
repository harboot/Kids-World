import { createHappyTeethFurniture } from './happy-teeth-furniture.js';
import { createTeethWalls } from './happy-teeth-walls.js';
import { addHappyTeethDecor } from './happy-teeth-decor.js';
import { teethCamera, teethLayout, teethRoomLook, teethWallPalette, teethFloorPalette } from './happy-teeth-layout.js';
import { createShopRoom } from './shop-room.js';
import { createHappyTeethResidents } from './happy-teeth-residents.js';
import { createObjectQueue } from '../../core/object-queue.js';
import { attachHappyTeethPlay } from './happy-teeth-play.js';
import { attachHappyTeethGuide } from './happy-teeth-guide.js';
import { happyTeethMusic, happyTeethSounds } from './happy-teeth-audio.js';

// Scene 2 of Little Town: the Happy Teeth dentist, in the shared shop room: furniture, wall decor, two
// doctors with assistants, ten patients and the check-up game (see happy-teeth-visits.js).
export function createHappyTeethScene(context, { arrange = false } = {}) {
  let furniture = null;
  const room = createShopRoom(context, {
    id: 'happy-teeth', title: 'Happy Teeth', name: 'Happy Teeth shell',
    layout: teethLayout, camera: teethCamera, roomExtras: teethRoomLook,
    wallPalette: teethWallPalette, floorPalette: teethFloorPalette,
    createWalls: createTeethWalls,
    createFurniture: (THREE, options) => (furniture = createHappyTeethFurniture(THREE, options)),
    decorate: addHappyTeethDecor,
    createResidents: (THREE, options) => createHappyTeethResidents(THREE, { ...options, furniture, automatic: !arrange }),
    first: ['door'],
    sound: { sounds: happyTeethSounds, music: happyTeethMusic },
  });
  Object.assign(room, { stations: furniture.stations });
  if (arrange) return attachHappyTeethGuide(room);
  const queue = createObjectQueue(room.objectQueue);
  queue.placeAll();
  queue.close();
  room.objectQueue = [];
  room.dragTargets = [];
  room.dropZones = [];
  room.tutorial = false;
  room.tapGuide = false;
  for (const target of room.tapTargets) delete target.onRotate;
  return attachHappyTeethPlay(context.THREE, room, context.reducedMotion);
}
