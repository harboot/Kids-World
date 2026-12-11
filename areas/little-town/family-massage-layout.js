import { shopLayout, shopCamera, shopRoomLook, shopWallArea } from './shop-room.js';

// The Family Massage room is a Japanese ryokan: black lacquer wood, vermilion red, cream shoji paper, tatami floor
// and gold accents. It shares the Burger Shop room, camera and wall decoration area (see shop-room.js).
export const massage = { black: 0x211b1d, lacquer: 0x3a2d2f, red: 0xc2382d, redDark: 0x8e2420, redLight: 0xe0705f,
  cream: 0xf2e8d0, shoji: 0xf8f1df, gold: 0xd9a93a, tatami: 0xcbbd7e, wood: 0x7a4a2e, woodLight: 0xb98b5e,
  steel: 0xa7b3bd, stone: 0x77746f, stoneDark: 0x4a4744, green: 0x4f8a45, greenLight: 0x7fb069, sand: 0xe9dfc3,
  white: 0xfbf7f2, pink: 0xf0b6c4, water: 0x9ed8e8, skin: 0xf2c9a0 };
export const massageLayout = shopLayout;
export const massageCamera = shopCamera;
export const massageWallArea = shopWallArea;
export const massageRoomLook = {
  ...shopRoomLook, doorStyle: 'wood', doorTrimColor: massage.black,
  // Tatami straw tones first; every pair stays clearly lighter or duller than the black and red furniture.
  floorTiles: [[0xcdbf86, 0xc2b47b], [0xb9ab72, 0xaea068], [0xa9b48a, 0x9eaa80], [0x8f9390, 0x848885], [0xb59a78, 0xa98e6d]],
};
// Cream shoji walls first; every wall can be cycled by tapping it.
export const massageWallPalette = [0xeadfc8, 0xb5362c, 0x4a4244, 0xd9c8a0, 0xf0c9cf];
export const massageFloorPalette = [0xcdbf86];
