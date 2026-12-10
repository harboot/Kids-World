export const roomLayout = { width: 9, depth: 6.8, windowX: 2.45, doorZ: 1.65 };

export const roomCamera = {
  // Dollied in 20% along the line to the target (the earlier pose was [7.35, 8.75, 10.65]).
  position: [5.88, 7.038, 8.52],
  target: [0, 0.19, 0],
  // PHOTO magnifies 1.2x relative to this play camera (the default crop would be about 1.72x).
  framing: { verticalFov: 38, minVerticalFov: 38, fitNarrow: true, photoMagnification: 1.2 },
};
