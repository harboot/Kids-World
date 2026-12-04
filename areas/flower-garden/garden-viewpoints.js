// Fixed first-person viewpoints at clear observation/interaction spots.
 // Coordinates are world-space; the CORE resolves terrain height and camera yaw.
export const gardenViewpoints = [
  { x: 0, z: 9, lookX: 0, lookZ: 0 }, // Entrance
  { x: -5.35, z: -.35, lookX: -5.35, lookZ: -6 }, // Cow gate
  { x: -5.35, z: -5.85, lookX: -7.45, lookZ: -6.96, pitch: -.12 }, // Cows
  { x: 5.1, z: -.35, lookX: 5.1, lookZ: -5 }, // Chicken gate
  { x: 5.1, z: -4.9, lookX: 3.1, lookZ: -4.6, pitch: -.3 }, // Chickens
  { x: 10.1, z: 3.5, lookX: 11.6, lookZ: 3.5, pitch: -.32 }, // Carrots
  { x: 15.24, z: 2.5, lookX: 15.24, lookZ: 4.04, pitch: -.35 }, // Rabbits
  { x: 8.7, z: 7.15, lookX: 8.7, lookZ: 8.35, pitch: -.3 }, // Basket
  { x: 11.2, z: 6.1, lookX: 11.2, lookZ: 8.25 }, // Apple tree
  { x: 16.6, z: 13.7, lookX: -1, lookZ: 4 }, // Hill
  { x: 0, z: 18.1, lookX: .04, lookZ: 21.39 }, // Balloon
  { x: -4.9, z: 14.75, lookX: -4.9, lookZ: 16.4, pitch: -.12 }, // Swing
  { x: -6.2, z: 21.9, lookX: -6.2, lookZ: 23.9, pitch: -.2 }, // Picnic
  { x: 4.3, z: 22.6, lookX: 4.3, lookZ: 25.5, pitch: .12 }, // Windmills
  { x: -14, z: 13.5, lookX: -9, lookZ: 13.5, pitch: -.2 }, // Bridge
  { x: -6.4, z: 13.46, lookX: -9.66, lookZ: 13.46, pitch: -.25 }, // Fish feeder
  { x: -16.3, z: -7.4, lookX: -16.3, lookZ: -9.3, pitch: .25 }, // Monkey
  { x: -17.6, z: -14.75, elevation: 1.02, lookX: -17.6, lookZ: -16.1 }, // Cabin door
  { x: -19.43, z: -15.6, elevation: 1.02, lookX: -19.43, lookZ: -14.58, pitch: -.25 }, // Table
  { x: -15.05, z: -15.65, elevation: 1.02, lookX: -15.05, lookZ: -14.65, pitch: -.25 }, // Bench
  { x: -1.6, z: -23.05, lookX: .44, lookZ: -23.05 }, // Cave entrance
];
