import { createBurgerShopFurniture } from './burger-shop-furniture.js';
import { createBurgerShopWalls } from './burger-shop-walls.js';
import { createShopRoom } from './shop-room.js';

export function createBurgerShopScene(context) {
  return createShopRoom(context, {
    id: 'burger-shop', title: 'Burger Shop', name: 'Burger Shop shell',
    wallPalette: [0xf3d9a4, 0xf1c9b6, 0xcfe0c6, 0xc7d8ea, 0xe9cdd6],
    floorPalette: [0xe6d9bd, 0xd9c9a8, 0xe0d0b0, 0xd4c3a1, 0xdccdac],
    createWalls: createBurgerShopWalls,
    createFurniture: createBurgerShopFurniture,
    first: ['door', 'curtains'],
  });
}
