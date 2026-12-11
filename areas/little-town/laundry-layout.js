import { shopLayout, shopCamera, shopRoomLook, shopWallArea } from './shop-room.js';

// The Laundry is a bright self-service laundromat: sky blue and white with sunny yellow and a few soft accents. It
// shares the Burger Shop room, camera and wall decoration area (see shop-room.js).
export const laundry = { blue: 0x5aa7d6, blueDark: 0x2f6f9f, blueLight: 0xbfe0f2, white: 0xf7fafc, cream: 0xfff3d6,
  steel: 0xb8c4cc, steelDark: 0x7c8a94, yellow: 0xf4c95d, orange: 0xf29a4a, pink: 0xf08fb0, green: 0x7fc8a0, greenDark: 0x4f9a70,
  red: 0xe86a5a, purple: 0xa58ad8, glass: 0xcfeaf5, wood: 0xb98b5e, woodDark: 0x8a6240, charcoal: 0x3d4650, skin: 0xf2c9a0 };
export const laundryLayout = shopLayout;
export const laundryCamera = shopCamera;
export const laundryWallArea = shopWallArea;
export const laundryRoomLook = {
  ...shopRoomLook, doorStyle: 'glass', doorTrimColor: laundry.blue,
  // Mid-tone floors, clearly darker than the white machines so every piece stands out.
  floorTiles: [[0x9fb6c6, 0x93abbd], [0xb4b2a2, 0xa8a695], [0xa3bfb2, 0x97b3a6], [0xc2aa9c, 0xb69e90], [0xaaa8c0, 0x9e9cb5]],
};
// Soft blue walls first; every wall can be cycled by tapping it.
export const laundryWallPalette = [0xd8ecf5, 0xfff3d6, 0xe3f4e6, 0xf7dfe8, 0xe6e0f5];
export const laundryFloorPalette = [0x9fb6c6];
