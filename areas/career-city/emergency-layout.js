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

// Stable lot IDs keep mission references valid when scenery is relocated.
const fireHouses = [
  ['fire-west-home', -1, 0, -96, 1],
  ['fire-market-west', 0, -1, 0, -21],
  ['fire-market-rowhouse', 0, -1, 0, -22],
  ['fire-market-east', 0, -1, -2, -18],
  ['fire-east-home', 1, 0, 97, 0],
];

export const incidents = {
  firefighter: fireHouses.map(([houseId, sideX, sideZ, roadOffsetX, roadOffsetZ]) => {
    const house = infillLots.find(lot => lot.id === houseId);
    if (!house) throw new Error('Fire incident references missing house: ' + houseId);
    const {x,z}=house;
    const roadX=sideX ? roadOffsetX : x+roadOffsetX;
    const roadZ=sideZ ? roadOffsetZ : z+roadOffsetZ;
    const turned = Math.abs(Math.sin(house.yaw)) > 0.5;
    const halfX = (turned ? house.depth : house.width) / 2;
    const halfZ = (turned ? house.width : house.depth) / 2;
    const facadeSpan = 2 * (sideX ? halfZ : halfX);
    // Use the actual wall normal and width rather than the road bearing.
    // Keep the flame origins close to the facade, just outside the wall.
    return { houseId, x: x + sideX * (halfX + 0.34), z: z + sideZ * (halfZ + 0.34),
      y: 1.25, roadX, roadZ, sideX, sideZ, facadeSpan, floors: house.floors };
  }),
  // Wreck and casualty occupy one lane; the response beam is in the
  // opposite lane, leaving an unobstructed vehicle approach.
  paramedic: [
    { roadX:-73, roadZ:-20, yaw:Math.PI/2 },
    { roadX:22, roadZ:28, yaw:Math.PI/2 },
    { roadX:65, roadZ:-20, yaw:-Math.PI/2 },
    { roadX:98, roadZ:4, yaw:0 },
    { roadX:-55, roadZ:94, yaw:-Math.PI/2 },
  ].map(({roadX,roadZ,yaw})=>{
    const c=Math.cos(yaw),s=Math.sin(yaw);
    const offset=(u,v)=>({x:roadX+c*u+s*v,z:roadZ-s*u+c*v});
    const crash=offset(-3.05,-3.0),patient=offset(-3.05,1.15),checkpoint=offset(2.8,1.15);
    return {...patient,roadX,roadZ,yaw,crash:{...crash,yaw:yaw+.12},checkpoint};
  }),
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
export const treatmentBed = { x: -9.35, z: -8.75 };
export const hospitalBed = { x: hospital.lot.x + treatmentBed.x, z: hospital.lot.z + treatmentBed.z };
