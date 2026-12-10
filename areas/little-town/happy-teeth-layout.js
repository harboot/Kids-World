import { shopLayout, shopCamera, shopRoomLook, shopWallArea } from './shop-room.js';

// Happy Teeth shares the Burger Shop room, camera and wall decoration area (see shop-room.js); it only
// adds its own look: a clean white and teal clinic with a glass shopfront door.
export const teeth = { teal: 0x2a9bb0, tealDark: 0x1d6f7f, tealLight: 0x6bbccb, white: 0xf4f8f8, cream: 0xf6efdc,
  steel: 0xa7b3bd, charcoal: 0x3d3a3f, yellow: 0xf4c95d, pink: 0xe0587f, mint: 0x6cc7a4, glass: 0xcfeaf5, wood: 0xa9733f };
export const teethLayout = shopLayout;
export const teethCamera = shopCamera;
export const teethWallArea = shopWallArea;
export const teethRoomLook = {
  ...shopRoomLook, doorStyle: 'glass', doorTrimColor: teeth.teal,
  // Mid-tone floors, clearly darker than the white and teal furniture so every piece stands out.
  floorTiles: [[0xc4b8a4, 0xb8ab96], [0xa9b4bd, 0x9ca7b0], [0xbfa9a0, 0xb29b92], [0xb0b8a4, 0xa3ab97], [0xb8a8b8, 0xab9bab]],
};
// Side walls light blue first; every wall can be cycled by tapping it.
export const teethWallPalette = [0xcfe6ee, 0xf3f6f7, 0xbfe6df, 0xf6d6df, 0xf7e8a8];
export const teethFloorPalette = [0xc4b8a4];
