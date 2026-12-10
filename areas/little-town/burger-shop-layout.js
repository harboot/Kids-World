
// A larger room than the other shops: a fast-food restaurant needs space for the dining area.
export const burgerLayout = { width: 13, depth: 7.2, windowX: 0, doorZ: 2.0 };

export const burgerCamera = {
  position: [0, 6.62, 10.04],
  target: [0, 0.7, -0.2],
  // Still about 30 degrees down. The camera is dollied in 20% along that line (the earlier pose was
  // [0, 8.1, 12.6]), so the back wall and back floor stay in view while the front corners crop.
  framing: { verticalFov: 40, minVerticalFov: 40, fitNarrow: true, photoMagnification: 1.2 },
};

export const burgerRoomLook = {
  windowless: true,
  // Soft, low-contrast checker pairs the player can cycle by tapping the floor; the first is the default.
  floorTiles: [[0xefe5d2, 0xe4d7bf], [0xe6e9de, 0xd8ded0], [0xe5e9ec, 0xd6dde2], [0xf0e3dd, 0xe4d2ca], [0xe9e6e1, 0xd9d5ce]],
  doorStyle: 'glass',
  doorTrimColor: 0xd1503f,
};



// One large wall area for all movable decor: the upper part of the left, back and right walls.
export const burgerWallArea = { width: burgerLayout.width, depth: burgerLayout.depth, minY: 1.25, maxY: 2.8, doorZ: burgerLayout.doorZ, doorTop: 2.62 };
