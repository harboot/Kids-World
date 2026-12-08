import { createHumanoidCharacter } from '../../core/humanoid/character-builder.js';
import { createNpcWalk } from '../../core/humanoid/walk.js';
import { createLivingRoomCat } from './living-room-cat.js';
import { createResidentProps, furnitureActivities } from './living-room-activities.js';

const handActions = new Set(['read', 'tea', 'water', 'play', 'toys']);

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

function createPerson(THREE, config) {
  const rig = createHumanoidCharacter(config);
  const root = new THREE.Group();
  const visual = new THREE.Group();
  root.add(visual);
  visual.add(rig.root);
  const walk = createNpcWalk(rig);
  const joint = name => rig.joints.get(name);
  const head = joint('head');
  const headRest = head.rotation.clone();
  const hips = joint('hips');
  const hipHeight = hips.position.y;
  const legs = ['left', 'right'].map(side => ({
    hip: joint(side + 'Hip'), knee: joint(side + 'Knee'), ankle: joint(side + 'Ankle'),
  }));
  const arm = joint('rightShoulder'), elbow = joint('rightElbow');
  const showProp = createResidentProps(THREE, rig.sockets, config === youngster);
  let facing = 0;
  return {
    root, visual,
    pose(distance, dt, time, still, use) {
      const { weight } = walk.update(distance, dt, { still: still || !!use });
      const scan = still || use ? 0 : Math.sin(time * 1.7) * 0.48 * (1 - weight);
      facing = THREE.MathUtils.lerp(facing, scan, 1 - Math.exp(-dt * 7));
      head.rotation.set(headRest.x, headRest.y + facing, headRest.z);
      showProp(use?.kind, use?.kind === 'water' ? 0.5 * use.blend : 0);
      if (!use) return;
      const { kind, seat, blend, time: t } = use;
      const low = kind === 'watch' || kind === 'play';
      if (seat || low) {
        const height = seat || 0.26;
        hips.position.y = THREE.MathUtils.lerp(hipHeight, height + 0.055, blend);
        for (const { hip, knee, ankle } of legs) {
          hip.rotation.x = -1.52 * blend;
          knee.rotation.x = (low ? 2.12 : 1.49) * blend;
          ankle.rotation.x = -0.35 * blend;
        }
      }
      if (handActions.has(kind)) {
        arm.rotation.x -= (kind === 'tea' ? 0.92 : 0.67) * blend;
        elbow.rotation.x -= (0.77 + 0.15 * Math.sin(t * 3)) * blend;
        head.rotation.x += (kind === 'tea' ? 0.07 : 0.24) * blend;
      }
    },
  };
}

function createPet(THREE) {
  const cat = createLivingRoomCat(THREE);
  const root = new THREE.Group(), visual = new THREE.Group();
  root.add(visual);
  visual.add(cat.root);
  return {
    root, visual,
    pose(distance, dt, time, still, use) {
      cat.pose(distance, dt, time, still || !!use);
      const curl = use?.blend ?? 0;
      cat.root.scale.set(1 - 0.075 * curl, 1 - 0.36 * curl, 1 - 0.28 * curl);
      cat.root.rotation.z = 0.16 * curl;
    },
  };
}

import { createResidentEngine } from '../../core/room/resident-engine.js';

export function createLivingRoomResidents(THREE, { scene, template, placement, stations = [], reducedMotion = () => false }) {
  const actors = [
    { ...createPerson(THREE, grownup), name: 'Mom', radius: 0.28, speed: 0.86, home: [-3.7, 0.27], delay: 0.8 },
    { ...createPerson(THREE, youngster), name: 'Child', radius: 0.24, speed: 0.98, home: [1.64, -1.25], delay: 1.7 },
    { ...createPet(THREE), name: 'Cat', radius: 0.57, speed: 0.73, home: [3.75, 1.8], delay: 2.3 },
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
