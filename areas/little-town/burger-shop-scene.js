import { createBurgerShopFurniture } from './burger-shop-furniture.js';
import { createBurgerShopWalls } from './burger-shop-walls.js';
import { addBurgerShopDecor } from './burger-shop-decor.js';
import { burgerCamera, burgerLayout, burgerRoomLook } from './burger-shop-layout.js';
import { createBurgerShopResidents } from './burger-shop-residents.js';
import { createShopRoom } from './shop-room.js';
import { attachBurgerShopGuide } from './burger-shop-guide.js';
import { burgerShopMusic, burgerShopSounds } from './burger-shop-audio.js';

export function createBurgerShopScene(context) {
  const room = createShopRoom(context, {
    id: 'burger-shop', title: 'Burger Shop', name: 'Burger Shop shell',
    layout: burgerLayout, camera: burgerCamera, roomExtras: burgerRoomLook,
    // Side walls red, back wall cream; the wall colors can still be cycled by tapping them.
    wallPalette: [0xe0553f, 0xf7e8cf, 0xf2c14e, 0x4fa3a5, 0xf0a7b8],
    floorPalette: [0xf3ead6],
    createWalls: createBurgerShopWalls,
    createFurniture: createBurgerShopFurniture,
    decorate: addBurgerShopDecor,
    createResidents: createBurgerShopResidents,
    first: ['door'],
    sound: { sounds: burgerShopSounds, music: burgerShopMusic },
  });
  // The kitchen's items are tap targets; the visitors module decides where a tapped item goes.
  room.residents?.visits.bindItems(room.tapTargets.filter(target => target.kind));
  return attachBurgerShopGuide(room);
}
