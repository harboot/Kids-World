
// A larger room than the other shops: a fast-food restaurant needs space for the dining area.
export const burgerLayout = { width: 13, depth: 7.2, windowX: 0, doorZ: 2.0 };

export const burgerCamera = {
  position: [0, 8.1, 12.6],
  target: [0, 0.7, -0.2],
  // About 30 degrees down. A narrower field of view brings the room closer: the whole floor and
  // the back wall stay in view, while the top front corners of the side walls may crop slightly.
  framing: { verticalFov: 40, minVerticalFov: 40, fitNarrow: true, photoMagnification: 1.2 },
};

export const burgerRoomLook = {
  windowless: true,
  floorTiles: [0xf3ead6, 0x7fc4b8],
  doorStyle: 'glass',
  doorTrimColor: 0xd1503f,
};


