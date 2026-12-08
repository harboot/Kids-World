import { createResidentEngine } from '../../core/room/resident-engine.js';
import { createHomeDecorCat, createHomeDecorChild } from './living-room-residents.js';

const activities = {
  bed: { kind: 'recline', names: ['Child'], front: 1.45, side: 0.91, lateral: [-0.68, 0.68], seat: 0.84, seatZ: 0.66, seconds: 8 },
  'cat-basket': { kind: 'nap', names: ['Cat'], front: 0.43, side: 0.55, lateral: [-0.4, 0.4], seat: 0.17, seatZ: 0, seconds: 14 },
  bookshelf: { kind: 'read', names: ['Child'], front: 0.36, lateral: [-0.48, 0.48], seconds: 12 },
  'star-rug': { kind: 'play', names: ['Child'], front: 0.44, lateral: [-0.64, 0.64], seconds: 12 },
};

export function createBedroomResidents(THREE, options) {
  const actors = [
    { ...createHomeDecorChild(THREE), name: 'Child', radius: 0.24, speed: 0.98, home: [-0.42, 1.8], yaw: -0.6, delay: 1.7 },
    { ...createHomeDecorCat(THREE), name: 'Cat', radius: 0.32, speed: 0.73, home: [3.25, 0.35],
      yaw: -1.65, delay: 2.3, shadow: { rx: 0.2, rz: 0.41 } },
  ];
  const waypoints = [
    { x: -2.8, z: 0.75 }, { x: -1.3, z: -1.38 }, { x: 0.6, z: -1.85 },
    { x: 2.9, z: -1.22 }, { x: 3.45, z: 0.35 }, { x: 1.1, z: 2.18 },
  ];
  return createResidentEngine(THREE, { ...options, actors, waypoints, activities, name: 'Bedroom Residents' });
}
