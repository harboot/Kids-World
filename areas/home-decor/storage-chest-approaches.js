// Candidate offsets are in the rotated chest's local floor plane.
export function chestApproaches(halfX, halfZ) {
  const x = halfX + .34, z = halfZ + .34;
  const alongX = halfX * .85, alongZ = halfZ >= .55 ? halfZ + .05 : halfZ * .78;
  return [
    [-alongX, z], [0, z], [alongX, z],
    [-alongX, -z], [0, -z], [alongX, -z],
    [-x, -alongZ], [-x, 0], [-x, alongZ],
    [x, -alongZ], [x, 0], [x, alongZ],
  ];
}
