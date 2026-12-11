import { createFamilyMassageFurniture } from './family-massage-furniture.js';
import { createMassageWalls } from './family-massage-walls.js';
import { addFamilyMassageDecor } from './family-massage-decor.js';
import { massageCamera, massageLayout, massageRoomLook, massageWallPalette, massageFloorPalette } from './family-massage-layout.js';
import { createShopRoom } from './shop-room.js';
import { createFamilyMassageResidents } from './family-massage-residents.js';
import { createFamilyMassageVisits } from './family-massage-visits.js';
import { attachFamilyMassageGuide } from './family-massage-guide.js';
import { familyMassageMusic, familyMassageSounds } from './family-massage-audio.js';

// Scene 4 of Little Town: the Family Massage ryokan in the shared shop room: furniture, wall decor, three kimono staff,
// ten guests in four families and the tap-only visit (see family-massage-visits.js). Nobody pays here: the tea is the
// reward. The wooden door with a noren curtain and the two CCTV cameras come with the shared shop room.
export function createFamilyMassageScene(context) {
  let furniture = null;
  const room = createShopRoom(context, {
    id: 'family-massage', title: 'Family Massage', name: 'Family Massage shell',
    layout: massageLayout, camera: massageCamera, roomExtras: massageRoomLook,
    wallPalette: massageWallPalette, floorPalette: massageFloorPalette,
    createWalls: createMassageWalls,
    createFurniture: (THREE, options) => (furniture = createFamilyMassageFurniture(THREE, options)),
    decorate: addFamilyMassageDecor,
    createResidents: (THREE, options) => createFamilyMassageResidents(THREE, {
      ...options,
      createVisits: ctx => createFamilyMassageVisits(THREE, { ...ctx, sceneId: ctx.template.config.id, furniture }),
    }),
    first: ['door'],
    sound: { sounds: familyMassageSounds, music: familyMassageMusic },
  });
  return attachFamilyMassageGuide(Object.assign(room, { stations: furniture.stations }));
}
