import { createLivingRoomCat } from './living-room-cat.js';
import { furnitureActivities } from './living-room-activities.js';

import { createResidentPerson } from '../../core/room/resident-animations.js';
import { createIdleVariations } from '../../core/humanoid/idle-variations.js';
import { seededRandom } from '../../core/random.js';

// Occasional idle gestures (core/humanoid/idle-variations.js): own random stream per resident, pause 7-14 s.
let idleCount = 0;
export const residentIdle = () => createIdleVariations({ random: seededRandom(9100 + idleCount++ * 37), minGap: 7, maxGap: 14 });

const grownup = {
  version: 1, id: 'living-room-mom',
  body: { preset: 'female', height: 1.66, headSize: 1.08 },
  skin: { color: '#AD7255' },
  face: { preset: 'oval', expression: 'smile', eyeColor: '#483B32' },
  hair: { style: 'bun', color: '#352724' },
  clothing: {
    top: { style: 'long_sleeve_shirt', color: '#AB6D71' },
    bottom: { style: 'trousers', color: '#586F79' },
    footwear: { style: 'shoes', color: '#F1D9BB' },
  },
};

const youngster = {
  version: 1, id: 'living-room-child',
  body: { preset: 'slim', height: 1.25, headSize: 1.25, shoulderWidth: 0.29, legLength: 0.87 },
  skin: { color: '#C58A64' },
  face: { preset: 'round', expression: 'smile', eyeColor: '#483B32' },
  hair: { style: 'side_parted', color: '#463129' },
  clothing: {
    top: { style: 't_shirt', color: '#E4AE57', trimColor: '#F2CC84' },
    bottom: { style: 'shorts', color: '#748E78' },
    footwear: { style: 'shoes', color: '#739ABC' },
  },
};

export function createHomeDecorMom(THREE) {
  return createResidentPerson(THREE, grownup, { idle: residentIdle() });
}

export function createHomeDecorChild(THREE) {
  return createResidentPerson(THREE, youngster, { child: true, idle: residentIdle() });
}

export function createHomeDecorCat(THREE) {
  const cat = createLivingRoomCat(THREE);
  const root = new THREE.Group(), visual = new THREE.Group();
  root.add(visual);
  visual.add(cat.root);
  return {
    root, visual,
    pose(distance, dt, time, still, use) {
      const curl = use?.blend ?? 0;
      cat.pose(distance, dt, time, still || !!use, use?.curl ? curl : 0);
      cat.root.scale.set(1 - 0.075 * curl, 1 - 0.36 * curl, 1 - 0.28 * curl);
      cat.root.rotation.z = 0.16 * curl;
    },
  };
}

import { createResidentEngine } from '../../core/room/resident-engine.js';

export function createLivingRoomResidents(THREE, { scene, template, placement, stations = [], reducedMotion = () => false }) {
  const actors = [
    { ...createHomeDecorMom(THREE), name: 'Mom', radius: 0.28, speed: 0.86, home: [-3.7, 0.27], delay: 0.8 },
    { ...createHomeDecorChild(THREE), name: 'Child', radius: 0.24, speed: 0.98, home: [1.64, -1.25], delay: 1.7 },
    { ...createHomeDecorCat(THREE), name: 'Cat', radius: 0.32, speed: 0.73, home: [3.75, 1.8], delay: 2.3 },
  ];
  const waypoints = [
    { x: -2.85, z: 0.35 }, { x: -1.52, z: -1.11 }, { x: 0.5, z: -1.78 },
    { x: 2.9, z: -1.64 }, { x: 3.34, z: 0.85 }, { x: 0.46, z: 1.48 },
    { x: -1.4, z: 1.1 }, { x: -3.1, z: -0.2 },
  ];

  actors.forEach((actor, index) => { actor.yaw = [1.25, -0.7, -1.65][index]; });
  actors[2].shadow = { rx: 0.2, rz: 0.41 };
  return createResidentEngine(THREE, { scene, template, placement, stations, reducedMotion, actors, waypoints, activities: furnitureActivities, name: 'Living Room Residents' });
}
