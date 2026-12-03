export const roadHalfWidth = 6;
export const sidewalkWidth = 2;
export const park = { x: 0, z: 4 };
export const marketSquare = { x: -46, z: 6 };
export const meadow = { x: 75, z: 74 };

// Cross streets meet the perimeter at different positions, creating unequal blocks.
const northWest = [-98, -94];
const northEnd = [-13, -94];
const northEast = [98, -94];
const civicWest = [-98, -20];
const civicNorth = [-13, -20];
const civicSouth = [43, -20];
const civicEast = [98, -20];
const marketWest = [-98, 28];
const marketCross = [43, 28];
const marketEast = [98, 28];
const southWest = [-98, 94];
const southEnd = [43, 94];
const southEast = [98, 94];
export const roadRoutes = [
  [northWest, northEnd, northEast, civicEast, marketEast, southEast,
    southEnd, southWest, marketWest, civicWest, northWest],
  [civicWest, civicNorth, civicSouth, civicEast],
  [marketWest, marketCross, marketEast],
  [northEnd, civicNorth],
  [civicSouth, marketCross, southEnd],
];
export const roadEdges = roadRoutes.flatMap(route => route.slice(1).map((end, i) => [route[i], end]));

export const workplaceLots = [
  { id: 'school', x: -36, z: -69.15, yaw: -Math.PI/2 },
  { id: 'bank', x: -62, z: -40, yaw: 0 },
  { id: 'hospital', x: -34, z: -40, yaw: 0 },
  { id: 'fire-station', x: 8, z: -40, yaw: 0 },
  { id: 'police-station', x: 34, z: -40, yaw: 0 },
  { id: 'animal-clinic', x: -78, z: 2, yaw: -Math.PI / 2 },
  { id: 'restaurant', x: -36, z: 48, yaw: Math.PI },
  { id: 'post-office', x: 3, z: 48, yaw: Math.PI },
  { id: 'construction-site', x: -47, z: 74, yaw: 0 },
  { id: 'auto-workshop', x: -13, z: 74, yaw: 0 },
  { id: 'city-services', x: 21, z: 74, yaw: 0 },
];

const north = Math.PI;
const east = Math.PI / 2;
const west = -east;

export const parkingLots = [
  { x: 77, z: -76, yaw: north, bays: 7, depth: 18, curbDistance: 12, occupied: [0, 2, 6], carTypes: ['sedan','suv','station-wagon'] },
  { x: -84, z: -34, yaw: west, bays: 4, depth: 14, curbDistance: 8, occupied: [0, 2], carTypes: ['hatchback','crossover'] },
  { x: -79, z: 80, yaw: 0, bays: 7, depth: 14, curbDistance: 8, occupied: [1, 5], carTypes: ['pickup','van'] },
  { id: 'sunny-mart', x: 52.4, z: -35.5, yaw: 0, bays: 3, depth: 15, curbDistance: 9.5, occupied: [0, 2], carTypes: ['mpv','coupe'] },
  { id: 'cedar', x: 1.5, z: -66.65, yaw: west, bays: 2, depth: 11.8, curbDistance: 8.5, occupied: [1], carTypes: ['convertible'] },
];

// Lots face their local street or pedestrian court. Setbacks vary by frontage.
const infill = [
  // Northwest homes and school neighborhood
  ['rowhouse', -82.5, -81.2, west, 8.4, 8, 2],
  ['rowhouse', -82.5, -69.6, west, 8.4, 8, 2],
  ['rowhouse', -82.5, -58, west, 8.4, 8, 2],
  null, // preserve variant indices for all unrelated buildings
  ['rowhouse', -82.5, -46.4, west, 8.4, 8, 2, 'fire-west-home'],
  // North and east skyline
  ['rowhouse', 0, -76.5, north, 8.4, 8, 2],
  ['house', 10, -76.5, north, 8.4, 8],
  ['apartments', 14.5, -65.3, west, 5.8, 13, 6, 'cedar'],
  ['offices', 9, -56.15, west, 7.8, 24, 10, 'slate'],
  ['apartments', 38.2, -74.5, north, 16.4, 12, 8, 'terraces'],
  ['offices', 55.8, -74.5, north, 15, 12, 12, 'beacon'],
  ['offices', 69, -57, east, 15, 11, 8, 'arcade'],
  ['house', 81.5, -43.5, east, 8, 8, 1, 'fire-east-home'],
  ['shops', 67.1, -40, 0, 17.2, 14, 1, 'SUNSET MART', 'sunny-mart'],
  ['house', 81.5, -33.5, east, 8, 8],
  // Market neighborhood
  ['house', -62, -6, 0, 8, 8, 1, 'fire-market-west'],
  ['rowhouse', -47, -9, 0, 9, 6, 2, 'fire-market-rowhouse'],
  ['house', -33, -5, 0, 8, 8],
  ['house', -20, -4, 0, 7, 8, 1, 'fire-market-east'],
  ['rowhouse', -60, 12, 0, 9, 8, 2],
  ['shops', -46, 17, north, 12, 7, 1, 'BAKERY'],
  ['shops', -32, 16, north, 11, 8, 1, 'BOOKSHOP'],
  ['shops', -20, 14, 0, 8, 8, 1, 'FLORIST'],
  // City Park promenade and East Street
  ['shops', 20, -6, west, 9, 8, 1, 'ICE CREAM'],
  ['shops', 20, 6, west, 9, 8, 1, 'TOY SHOP'],
  ['shops', 20, 15, west, 6, 6, 1, 'CAFÉ'],
  ['apartments', 30, -4, east, 13, 8, 6, 'parkview'],
  ['rowhouse', 30, 10, east, 8, 6, 2],
  ['offices', 61.5, -5.5, north, 16, 10, 15, 'npidia'],
  ['shops', 80, 0, east, 17, 16, 1, 'BIKE SHOP', 'bicycle'],
  ['apartments', 81, 15, 0, 14, 8, 7, 'brick'],
  ['rowhouse', 61.5, 15, 0, 14, 8, 2],
  // South courtyards and meadow frontage
  ['house', -81, 41, north, 9, 8],
  ['house', -81, 58, west, 9, 8],
  ['house', -70, 69, 0, 8, 8],
  ['rowhouse', -69, 46, north, 9, 10, 2],
  ['apartments', -55, 49, north, 12, 11, 3, 'court'],
  ['house', -63, 58, west, 5, 5.4],
  ['shops', -16, 47, north, 10, 10, 1, 'DONUT SHOP', 'donut'],
  ['shops', 22, 47, north, 11, 10, 1, 'GROCERY'],
  ['apartments', 58, 46, north, 13, 12, 5, 'garden'],
  ['offices', 81, 46, north, 17, 12, 9, 'atlas'],
  ['rowhouse', 56, 58, east, 9, 7, 2],
  ['shops', 55, 75, east, 12, 7, 1, 'GARDEN SUPPLY', 'garden'],
  ['house', 30, 56, east, 7, 7],
  // Third north-row home appended so unrelated building style seeds do not change.
  ['house', 20, -76.5, north, 8.4, 8],
];
export const infillLots = infill.flatMap((entry,styleSeed) => {
  if(!entry)return [];
  const [kind,x,z,yaw,width,depth,floors=1,identity,display]=entry;
  return [{
  kind, x, z, yaw, width, depth, floors, styleSeed,
  ...(kind === 'shops' ? { label: identity, display } : kind === 'house' || kind === 'rowhouse' ? { id: identity } : { tower: identity }),
  ...(z === -76.5 && yaw === north && x >= 0 && x <= 20 ? { frontage: 'north-home' } : {}),
  ...(['terraces','beacon'].includes(identity) ? { frontage: 'north-tower' } : {}),
  ...(kind==='house' && x===81.5 && yaw===east ? {frontage:'east-home'} : {}),
  ...(kind==='rowhouse' && x===-82.5 && yaw===west ? {frontage:'west-home'} : {}),
  }];
});

// The entire school precinct is separated from the neighbouring civic lots.
export const schoolCampus=Object.freeze({
 left:-76.25,right:-21.7,north:-85.1,south:-53.2,
 northGateX:-65,northGateWidth:6.0,
 courtX:-58.5,courtZ:-73.5,gardenX:-65,gardenZ:-59.5,
 playgroundX:-49.0,playgroundZ:-59.6,
});
export const northFrontage = Object.freeze({ sidewalkZ: -86, fenceZ: -85.25, houseFrontZ: -80.5, houseBackZ: -72.5, rearFenceZ: -71.1, plotWidth: 10 });

export const eastFrontage=Object.freeze({sidewalkX:90,fenceX:89.35,frontX:85.5,backX:77.5,rearFenceX:76.15,plotWidth:10});
export const koiGarden=Object.freeze({x:41,z:-61,width:34.8,depth:13.4,rx:9.8,rz:3.9,bridgeHalfWidth:1.30,bridgeHalfLength:5.85});

export const footpaths = [
  [[-63.5, -86], [-63.5, -85.1]],
  // West-facing entrances and a path between the enlarged office and Cedar.
  [[6.1, -65.3], [8, -65.3]],
  [[-5, -56.15], [-3, -56.15]],
  [[-5, -61.23], [22.6, -61.23], [22.6, -53.5], [56, -53.5], [56, -58]],
  [[-72, -12], [-72, 5], [-54, 5], [-30, 5], [-30, 1], [-13, 1]],
  [[-54, 5], [-55, 14], [-55, 20]],
  [[0, -14], [0, -5]],
  [[0, 13], [0, 22]],
  [[13, 4], [15, 4], [15, 21.2], [31, 21.2], [35, 18.5]],
  [[51, 18.5], [52, 21.2], [70.75, 21.2], [70.75, 10.25], [89.6, 10.25], [89.6, 0]],
  [[70.75, 10.25], [70.75, -12]],
  [[67.5, 4.8], [70.75, 4.8]],
  [[-91, 53], [-75, 53], [-75, 57], [-71, 57], [-71, 73], [-61, 73], [-61, 86]],
  [[-23, 36], [-23, 54], [-8, 54], [-8, 57], [14, 57], [14, 53], [27, 53]],
  [[51, 54], [65, 54], [65, 58], [75, 58], [75, 62]],
  [[75, 62], [84, 63], [90, 68], [91, 77], [86, 83], [76, 85],
    [66, 84], [60, 78], [59, 72], [65, 65], [75, 62]],
  [[91, 77], [92, 81]],
];
export const walkingRoutes = [
  { label: 'Market', points: [[0, 16.3], [-3.7, 14.1], [-3.7, 4], [-12.8, 4], [-16, 1],
    [-30, 1], [-30, 5.45], [-46, 5.45]] },
  { label: 'Bike Shop', points: [[0, 16.3], [0, 21.2], [31, 21.2], [35, 18.5], [51, 18.5],
    [54.9, 21.2], [70.75, 21.2], [70.75, 10.25], [89.6, 10.25], [89.6, 0]] },
  { label: 'Donut Shop', points: [[0, 16.3], [0, 35.1], [-16, 35.1], [-16, 40.2]] },
];

export function worldPoint({ x, z, yaw }, localX, localZ) {
  const sin = Math.sin(yaw);
  const cos = Math.cos(yaw);
  return [x + localX * cos + localZ * sin, z - localX * sin + localZ * cos];
}

// Width, depth and entry clearance are shared by the shell and its collision walls.
export const sites = {
  'fire-station': { name: 'Fire Station', color: 0xdf5047, trim: 0xffbd74, width: 23, depth: 15, height: 5.1, bays: 2 },
  hospital: { name: 'Hospital', color: 0xeef2e9, trim: 0x31b6a7, width: 24, depth: 15, height: 8.6, bays: 1, bayWidth: 3.9, bayHeight: 3.45, entryX: 0, entryWidth: 3.6, feature: 'cross' },
  'police-station': { name: 'Police Station', color: 0x638fd8, trim: 0x243e73, width: 23, depth: 14, height: 7.65, bays: 1, bayWidth: 3.9, bayHeight: 3.25, feature: 'shield' },
  'construction-site': { name: 'Construction Site', color: 0xeeb85a, trim: 0x984b3e, width: 23, depth: 14, height: 6.4, bays: 2, feature: 'crane' },
  'auto-workshop': { name: 'Auto Workshop', color: 0x4ba8b7, trim: 0x27535c, width: 23, depth: 15, height: 6.7, bays: 3, feature: 'sawtooth' },
  restaurant: { name: 'Restaurant', color: 0xf39765, trim: 0xb52d57, width: 22, depth: 14, height: 6.8, bays: 1, feature: 'awning' },
  'post-office': { name: 'Post Office', color: 0xffd15d, trim: 0x525695, width: 22, depth: 14, height: 7, bays: 2, feature: 'envelope' },
  school: { name: 'School', color: 0xffb45f, trim: 0xbd6051, width: 30, depth: 18, height: 8.4, bays: 1, feature: 'clock' },
  'animal-clinic': { name: 'Animal Clinic', color: 0xc7a5e1, trim: 0x685091, width: 22, depth: 14, height: 7, bays: 1, feature: 'paw' },
  'city-services': { name: 'City Services', color: 0x7caf89, trim: 0x375e52, width: 23, depth: 15, height: 7, bays: 3, feature: 'tanks' },
  bank: { name: 'Bank', color: 0xe9d3af, trim: 0x4d8879, width: 23, depth: 14, height: 7.8, bays: 1, feature: 'portico' },
};

export function siteFootprint(site, x = 0, z = 0) {
  const front = z - 3.8 + site.depth / 2;
  const back = front - site.depth;
  const left = x - site.width / 2;
  const right = x + site.width / 2;
  const bayWidth = site.bayWidth ?? 5.1;
  const openings = Array.from({ length: site.bays }, (_, index) => ({
    x: left + 1 + bayWidth / 2 + index * (bayWidth + 0.85),
    width: bayWidth,
    height: site.bayHeight ?? 4.1,
  }));
  openings.push({ x: site.entryX === undefined ? right - 2.25 : x + site.entryX, width: site.entryWidth ?? 2.2, height: 2.85 });
  return { left, right, front, back, openings };
}
