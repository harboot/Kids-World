import { shopLayout, shopCamera, shopRoomLook, shopWallArea } from './shop-room.js';

// Happy Teeth shares the Burger Shop room, camera and wall decoration area (see shop-room.js); it only
// adds its own look: a clean white and teal clinic with a glass shopfront door.
export const teeth = { teal: 0x4fb3c1, tealDark: 0x2f8a99, tealLight: 0x9bd5dc, white: 0xf4f8f8, cream: 0xf6efdc,
  steel: 0xc9d3d9, charcoal: 0x3d3a3f, yellow: 0xf4c95d, pink: 0xf08aa3, mint: 0xa9dfc9, glass: 0xcfeaf5, wood: 0xc79a6b };
export const teethLayout = shopLayout;
export const teethCamera = shopCamera;
export const teethWallArea = shopWallArea;
export const teethRoomLook = {
  ...shopRoomLook, doorStyle: 'glass', doorTrimColor: teeth.teal,
  floorTiles: [[0xeef3f1, 0xdde8e6], [0xeaf0f4, 0xd8e2e9], [0xf3efe6, 0xe5ded0], [0xeef0f4, 0xdcdfe9], [0xf2eaee, 0xe4d9df]],
};
// Side walls light blue first; every wall can be cycled by tapping it.
export const teethWallPalette = [0xcfe6ee, 0xf3f6f7, 0xbfe6df, 0xf6d6df, 0xf7e8a8];
export const teethFloorPalette = [0xe6e9e7];
