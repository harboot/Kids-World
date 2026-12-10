import { shopLayout, shopCamera, shopRoomLook, shopWallArea } from './shop-room.js';

// The Burger Shop defines the shared Little Town room (see shop-room.js); it only adds its own door style.
export const burgerLayout = shopLayout;
export const burgerCamera = shopCamera;
export const burgerRoomLook = { ...shopRoomLook, doorStyle: 'glass', doorTrimColor: 0xd1503f };
export const burgerWallArea = shopWallArea;
