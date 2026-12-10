
// A larger room than the other shops: a fast-food restaurant needs space for the dining area.
export const burgerLayout = { width: 13, depth: 7.2, windowX: 0, doorZ: 2.0 };

export const burgerCamera = {
  position: [0, 10.2, 9.0],
  target: [0, 0.2, 0.3],
  // Higher and tilted down about 48 degrees; photo magnification is a gentle 1.2x.
  framing: { verticalFov: 53, minVerticalFov: 53, fitNarrow: true, photoMagnification: 1.2 },
};

export const burgerRoomLook = {
  windowless: true,
  floorTiles: [0xf3ead6, 0x7fc4b8],
  doorStyle: 'glass',
  doorTrimColor: 0xd1503f,
};


