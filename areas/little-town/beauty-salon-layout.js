import { shopLayout, shopCamera, shopRoomLook, shopWallArea } from './shop-room.js';

// The Beauty Salon shares the Burger Shop room, camera and wall decoration area (see shop-room.js); it only
// adds its own look: soft pink and cream with gold trim, lilac and mint accents, and a glass shopfront door.
export const salon = { rose: 0xe0507f, roseDark: 0xa63562, roseLight: 0xf5a3bf, cream: 0xfff1e2, white: 0xfbf7f5,
  gold: 0xe0a82e, lilac: 0x9a7ad0, lilacDark: 0x6f52a8, mint: 0x6cc7a4, steel: 0xa7b3bd, charcoal: 0x3d3a3f,
  yellow: 0xf4c95d, glass: 0xdcf0f8, wood: 0xb87a4a, skin: 0xf2c9a0, brown: 0x7a4a2e };
export const salonLayout = shopLayout;
export const salonCamera = shopCamera;
export const salonWallArea = shopWallArea;
export const salonRoomLook = {
  ...shopRoomLook, doorStyle: 'glass', doorTrimColor: salon.rose,
  // Mid-tone floors, clearly darker than the white and pink furniture so every piece stands out.
  floorTiles: [[0xa59cb4, 0x9990a9], [0xb3a69c, 0xa69990], [0x9db3ad, 0x91a79f], [0xb8aa8c, 0xab9d80], [0xaaa5b0, 0x9e99a4]],
};
// Side walls soft pink first; every wall can be cycled by tapping it.
export const salonWallPalette = [0xf6d6df, 0xf3f6f7, 0xe3d9f3, 0xd8efe6, 0xf7e8a8];
export const salonFloorPalette = [0xa59cb4];
