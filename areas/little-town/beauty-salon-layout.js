import { shopLayout, shopCamera, shopRoomLook, shopWallArea } from './shop-room.js';

// The Beauty Salon shares the Burger Shop room, camera and wall decoration area (see shop-room.js); it only
// adds its own look: soft pink and cream with gold trim, lilac and mint accents, and a glass shopfront door.
export const salon = { rose: 0xe8789a, roseDark: 0xc2577a, roseLight: 0xf8cfdc, cream: 0xfff1e2, white: 0xfbf7f5,
  gold: 0xe5b756, lilac: 0xb7a0dc, lilacDark: 0x8f77bd, mint: 0xa9dfc9, steel: 0xc9d3d9, charcoal: 0x3d3a3f,
  yellow: 0xf4c95d, glass: 0xdcf0f8, wood: 0xd7a77a, skin: 0xf2c9a0, brown: 0x7a4a2e };
export const salonLayout = shopLayout;
export const salonCamera = shopCamera;
export const salonWallArea = shopWallArea;
export const salonRoomLook = {
  ...shopRoomLook, doorStyle: 'glass', doorTrimColor: salon.rose,
  floorTiles: [[0xf6e8e2, 0xeed7d2], [0xf3eef5, 0xe4dcec], [0xeef3ee, 0xdde8df], [0xf5efe0, 0xe8dfc6], [0xf1e4ea, 0xe5d0da]],
};
// Side walls soft pink first; every wall can be cycled by tapping it.
export const salonWallPalette = [0xf6d6df, 0xf3f6f7, 0xe3d9f3, 0xd8efe6, 0xf7e8a8];
export const salonFloorPalette = [0xefe2dc];
