import { infillLots, siteFootprint, sites, workplaceLots } from './layout.js';

export const services = [
  { id: 'firefighter', site: 'fire-station', title: 'Firefighter', vehicle: 'Fire Engine',
    color: 0xe95942, width: 2.65, depth: 5.85, height: 2.92, speed: 12.3 },
  { id: 'paramedic', site: 'hospital', title: 'Paramedic', vehicle: 'Ambulance',
    color: 0x47b7ab, width: 2.45, depth: 5.15, height: 2.72, speed: 13.2 },
  { id: 'police', site: 'police-station', title: 'Police Officer', vehicle: 'Patrol Car',
    color: 0x4165a4, width: 2.2, depth: 4.45, height: 1.94, speed: 14.5 },
].map(service => {
  const lot = workplaceLots.find(item => item.id === service.site);
  const { front, openings } = siteFootprint(sites[service.site]);
  return { ...service, lot, bayX: openings[0].x, front };
});

// Parked patrol cars use the central forecourt, away from the garage
// on the left and public entrance on the right.
export const policeParking = { centers: [-3.65,-0.55,2.55], frontOffset: 3.85, spacing: 3.10 };

const fireHouses = [
  [-81, -47, -1, 0, -96, -46],
  [-62, -6, 0, -1, -62, -21],
  [-47, -9, 0, -1, -47, -22],
  [-20, -4, 0, -1, -22, -18],
  [84, -40, 1, 0, 97, -40],
];

export const incidents = {
  firefighter: fireHouses.map(([x, z, sideX, sideZ, roadX, roadZ]) => {
    const house = infillLots.find(lot => lot.x === x && lot.z === z);
    const turned = Math.abs(Math.sin(house.yaw)) > 0.5;
    const halfX = (turned ? house.depth : house.width) / 2;
    const halfZ = (turned ? house.width : house.depth) / 2;
    const facadeSpan = 2 * (sideX ? halfZ : halfX);
    // Use the actual wall normal and width rather than the road bearing.
    // Keep the flame origins close to the facade, just outside the wall.
    return { x: x + sideX * (halfX + 0.34), z: z + sideZ * (halfZ + 0.34),
      y: 1.25, roadX, roadZ, sideX, sideZ, facadeSpan, floors: house.floors };
  }),
  paramedic: [
    { x: -73, z: -12, roadX: -73, roadZ: -17 },
    { x: 26.2, z: 19.6, roadX: 26.2, roadZ: 25 },
    { x: 58, z: -11.3, roadX: 58, roadZ: -17 },
    { x: 89.6, z: 4, roadX: 95, roadZ: 4 },
    { x: -59, z: 36.2, roadX: -59, roadZ: 31 },
  ],
  police: [
    [[-70, -27], [-74, -25], [-80, -20], [-74, -16], [-66, -18], [-64, -23]],
    [[-58, -26], [-54, -24], [-50, -21], [-55, -17], [-62, -17], [-62, -23]],
    [[-75, -23], [-78, -19], [-71, -15], [-64, -15], [-61, -20], [-69, -22]],
    [[-66, -18], [-68, -23], [-59, -23], [-51, -20], [-55, -16]],
    [[-53, -19], [-57, -22], [-65, -22], [-71, -20], [-67, -16], [-57, -16]],
  ].map(route => ({ x: route[0][0], z: route[0][1], route })),
};

const hospital = services.find(service => service.id === 'paramedic');
export const hospitalDrop = { x: hospital.lot.x + hospital.bayX, z: hospital.lot.z + hospital.front + 5.4 };
export const treatmentBed = { x: 5.6, z: -8.8 };
export const hospitalBed = { x: hospital.lot.x + treatmentBed.x, z: hospital.lot.z + treatmentBed.z };
