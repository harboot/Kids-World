export const roadHalfWidth = 6;
export const sidewalkWidth = 2;
export const park = { x: 0, z: 4 };
export const marketSquare = { x: -46, z: 6 };
export const meadow = { x: 83, z: 92 };

// The loop follows the outskirts. Two cross-town streets share a short diagonal link.
const loop = [
  [-91, -64], [-67, -92], [25, -92], [79, -78], [99, -47], [99, -7], [96, 36],
  [74, 72], [38, 93], [-65, 93], [-99, 64], [-99, 22], [-99, -28],
];
const civicWest = [-75, -20];
const civicEast = [47, -20];
const marketWest = [-69, 28];
const marketEast = [33, 28];
const gardenBend = [47, 5];
export const roadRoutes = [
  [...loop, loop[0]],
  [loop[12], civicWest, civicEast, loop[5]],
  [loop[11], marketWest, marketEast, loop[6]],
  [civicEast, gardenBend, marketEast],
];
export const roadEdges = roadRoutes.flatMap(route => route.slice(1).map((end, i) => [route[i], end]));

export const workplaceLots = [
  { id: 'school', x: -38, z: -72, yaw: Math.PI },
  { id: 'bank', x: -62, z: -40, yaw: 0 },
  { id: 'hospital', x: -32, z: -40, yaw: 0 },
  { id: 'fire-station', x: -1, z: -40, yaw: 0 },
  { id: 'police-station', x: 29, z: -40, yaw: 0 },
  { id: 'animal-clinic', x: -79, z: 2, yaw: -Math.PI / 2 },
  { id: 'restaurant', x: -36, z: 48, yaw: Math.PI },
  { id: 'post-office', x: 3, z: 48, yaw: Math.PI },
  { id: 'construction-site', x: -47, z: 73, yaw: 0 },
  { id: 'auto-workshop', x: -13, z: 73, yaw: 0 },
  { id: 'city-services', x: 21, z: 73, yaw: 0 },
];

const north = Math.PI;
const east = Math.PI / 2;
const west = -east;

// Each group faces a different frontage or walking court.
const infill = [
  // Orchard Hill
  ['house', -73, -60, -0.82, 8, 8],
  ['house', -65, -70, -0.4, 9, 9],
  ['house', -55, -76, 2.85, 8, 9],
  ['house', -81, -46.3, -1.24, 9, 8],
  ['rowhouse', -14, -74, 3.02, 10, 9, 2],
  ['rowhouse', -2, -73, 3.02, 9, 10, 2],
  ['house', 10, -74, 3.02, 8, 8],
  ['offices', 9, -57.4, -0.16, 12, 7, 11],
  ['apartments', -8, -58.5, 0.08, 10, 7, 7],
  ['apartments', 28, -74, -3.03, 17, 12, 8],
  ['offices', 50, -67, -2.86, 15, 12, 12],
  ['offices', 69, -57, -2.55, 15, 11, 9],
  ['house', 84, -40, 1.2, 8, 8],
  ['shops', 67, -38, 0.16, 15, 9, 1, 'CORNER MARKET'],
  ['house', 56, -49, 0.36, 8, 8],
  // West neighborhood and the market walk
  ['house', -62, -6, 0.34, 8, 8],
  ['rowhouse', -47, -9, 0.08, 9, 6, 2],
  ['house', -33, -5, -0.22, 8, 8],
  ['house', -20, -4, -0.18, 7, 8],
  ['rowhouse', -60, 12, 0.18, 9, 8, 2],
  ['shops', -46, 18, north, 12, 7, 1, 'BAKERY'],
  ['shops', -32, 17, north - 0.08, 11, 8, 1, 'BOOKSHOP'],
  ['shops', -20, 14, 0.06, 8, 8, 1, 'FLORIST'],
  // City Park promenade
  ['shops', 20, -6, west + 0.15, 9, 8, 1, 'ICE CREAM'],
  ['shops', 20, 6, west - 0.12, 9, 8, 1, 'TOY SHOP'],
  ['shops', 20, 15.2, west - 0.24, 6, 6, 1, 'CAFÉ'],
  ['apartments', 31.4, -4, west - 0.08, 13, 11, 6],
  ['rowhouse', 29.7, 9.5, west - 0.2, 7.5, 6, 2],
  ['offices', 65, 1.5, north + 0.15, 16, 10, 10],
  ['shops', 82, 5, east + 0.06, 11, 8, 1, 'BIKE SHOP'],
  ['apartments', 81.5, 19, 0.09, 13, 9, 7],
  ['rowhouse', 62, 16, 0.17, 12, 9, 2],
  // South gardens and warehouse court
  ['house', -80, 42, 2.8, 9, 8],
  ['house', -82, 57, -0.77, 9, 8],
  ['house', -69, 64, -0.62, 8, 8],
  ['rowhouse', -69, 46, 2.8, 9, 10, 2],
  ['apartments', -55, 49, north, 12, 11, 3],
  ['house', -63, 56.9, -0.32, 5, 5.4],
  ['shops', -16, 47, north, 10, 10, 1, 'PANTRY'],
  ['shops', 22, 47, -3.05, 11, 10, 1, 'GROCERY'],
  ['apartments', 41, 46, -2.98, 16, 12, 6],
  ['offices', 62, 48, -2.97, 17, 12, 9],
  ['rowhouse', 41, 63, 0.27, 10, 9, 2],
  ['shops', 56, 65, 0.33, 13, 9, 1, 'GARDEN SUPPLY'],
  ['house', 40, 77, 0.45, 8, 9],
];
export const infillLots = infill.map(([kind, x, z, yaw, width, depth, floors = 1, label]) =>
  ({ kind, x, z, yaw, width, depth, floors, label }));

export const footpaths = [
  [[-72, -13], [-55, 3], [-29, 5], [-14, 4]],
  [[-55, 3], [-55, 15], [-54, 22]],
  [[-11, -65], [12, -63], [32, -62], [54, -55], [65, -47]],
  [[0, -14], [0, -5]],
  [[0, 13], [0, 22]],
  [[13, 4], [23, 1], [27, 3], [26, 18], [26, 22]],
  [[-69, 34], [-62, 41], [-62, 54], [-61, 58], [-64, 72], [-64, 86]],
  [[16, 35], [15, 42], [15, 55], [29, 58], [46, 55], [73, 57]],
  [[76, -4], [75, 5], [73, 12], [72, 24]],
  [[70, 84], [77, 80], [88, 80], [97, 86], [99, 95], [91, 102],
    [79, 104], [69, 100], [65, 92], [70, 84]],
  [[70, 84], [62, 87]],
];

export function worldPoint({ x, z, yaw }, localX, localZ) {
  const sin = Math.sin(yaw);
  const cos = Math.cos(yaw);
  return [x + localX * cos + localZ * sin, z - localX * sin + localZ * cos];
}

// Width, depth and entry clearance are shared by the shell and its collision walls.
export const sites = {
  'fire-station': { name: 'Fire Station', color: 0xdf5047, trim: 0xffbd74, width: 23, depth: 15, height: 7, bays: 3, feature: 'tower' },
  hospital: { name: 'Hospital', color: 0xeef2e9, trim: 0x31b6a7, width: 24, depth: 15, height: 7.8, bays: 2, feature: 'cross' },
  'police-station': { name: 'Police Station', color: 0x638fd8, trim: 0x243e73, width: 23, depth: 14, height: 7.4, bays: 2, feature: 'shield' },
  'construction-site': { name: 'Construction Site', color: 0xeeb85a, trim: 0x984b3e, width: 23, depth: 14, height: 6.4, bays: 2, feature: 'crane' },
  'auto-workshop': { name: 'Auto Workshop', color: 0x4ba8b7, trim: 0x27535c, width: 23, depth: 15, height: 6.7, bays: 3, feature: 'sawtooth' },
  restaurant: { name: 'Restaurant', color: 0xf39765, trim: 0xb52d57, width: 22, depth: 14, height: 6.8, bays: 1, feature: 'awning' },
  'post-office': { name: 'Post Office', color: 0xffd15d, trim: 0x525695, width: 22, depth: 14, height: 7, bays: 2, feature: 'envelope' },
  school: { name: 'School', color: 0xffb45f, trim: 0xbd6051, width: 24, depth: 15, height: 7, bays: 1, feature: 'clock' },
  'animal-clinic': { name: 'Animal Clinic', color: 0xc7a5e1, trim: 0x685091, width: 22, depth: 14, height: 7, bays: 1, feature: 'paw' },
  'city-services': { name: 'City Services', color: 0x7caf89, trim: 0x375e52, width: 23, depth: 15, height: 7, bays: 3, feature: 'tanks' },
  bank: { name: 'Bank', color: 0xe9d3af, trim: 0x4d8879, width: 23, depth: 14, height: 7.8, bays: 1, feature: 'portico' },
};
