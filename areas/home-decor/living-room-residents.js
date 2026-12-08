import { createAnimalMotion } from '../../core/animal-motion.js';
import { createAnimalNavigator } from '../../core/animal-navigation.js';
import { createAnimationDistanceGate } from '../../core/animation-distance.js';
import { createHumanoidCharacter } from '../../core/humanoid/character-builder.js';
import { createNpcWalk } from '../../core/humanoid/walk.js';
import { createSoftShadows } from '../../core/soft-shadows.js';
import { createLivingRoomCat } from './living-room-cat.js';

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
  root.add(rig.root);
  const walk = createNpcWalk(rig);
  const head = rig.joints.get('head');
  const rest = head.rotation.clone();
  let facing = 0;
  return {
    root,
    pose(distance, dt, time, still) {
      const { weight } = walk.update(distance, dt, { still });
      const scan = still ? 0 : Math.sin(time * 1.7) * 0.48 * (1 - weight);
      facing = THREE.MathUtils.lerp(facing, scan, 1 - Math.exp(-dt * 7));
      head.rotation.y = rest.y + facing;
    },
  };
}

export function createLivingRoomResidents(THREE, { scene, template, placement, reducedMotion = () => false }) {
  const residents = new THREE.Group();
  residents.name = 'Living Room Residents';
  scene.add(residents);

  const actors = [
    { ...createPerson(THREE, grownup), name: 'Mom', radius: 0.28, speed: 0.86, home: [-3.7, 0.27], delay: 0.8 },
    { ...createPerson(THREE, youngster), name: 'Child', radius: 0.24, speed: 0.98, home: [1.64, -1.25], delay: 1.7 },
    { ...createLivingRoomCat(THREE), name: 'Cat', radius: 0.57, speed: 0.73, home: [3.75, 1.8], delay: 2.3 },
  ].map((actor, index) => {
    actor.root.name = actor.name;
    actor.root.position.set(actor.home[0], 0, actor.home[1]);
    actor.root.rotation.y = [1.25, -0.7, -1.65][index];
    residents.add(actor.root);
    placement.register(actor.root, actor.radius);
    return {
      ...actor, path: [], goal: null, blocked: 0, moving: false,
      pause: actor.delay, waypoint: index * 2, poseTime: index * 1.3,
      poseDt: 0, poseTravel: 0, shouldPose: createAnimationDistanceGate(),
    };
  });
  const { minZ, maxZ, maxHalfWidth: halfX } = template.arena;
  const heightAt = () => 0;
  const navigator = createAnimalNavigator(THREE, {
    boundary: [[-halfX, minZ], [halfX, minZ], [halfX, maxZ], [-halfX, maxZ]],
    contains: (x, z, radius) => Math.abs(x) + radius <= halfX && z - radius >= minZ && z + radius <= maxZ,
    heightAt, collision: placement, actors,
  });
  const motion = createAnimalMotion({ nav: navigator, heightAt, offsets: [0], turnRate: 7 });
  const waypoints = [
    { x: -2.85, z: 0.35 }, { x: -1.52, z: -1.11 }, { x: 0.5, z: -1.78 },
    { x: 2.9, z: -1.64 }, { x: 3.34, z: 0.85 }, { x: 0.46, z: 1.48 },
    { x: -1.4, z: 1.1 }, { x: -3.1, z: -0.2 },
  ];

  const shadows = createSoftShadows(THREE, {
    scene, ground: heightAt, heightAt: () => 0.034,
    objects: actors.map(({ root }, index) => ({
      object: root, rx: index === 2 ? 0.2 : 0.28, rz: index === 2 ? 0.41 : 0.28,
      getYaw: () => root.rotation.y,
    })),
    name: 'Resident contact shadows', color: 0x6d4835, opacity: 0.26,
  });

  function stop(actor, pause) {
    actor.goal = null;
    actor.path = [];
    actor.blocked = 0;
    actor.moving = false;
    actor.pause = pause;
  }
  function plan(actor, goal) {
    if (!navigator.clear(actor, goal.x, goal.z, true)) return false;
    if (Math.hypot(goal.x - actor.root.position.x, goal.z - actor.root.position.z) < 0.48) return false;
    if (!motion.routeTo(actor, goal, { exact: true, dynamic: true })) return false;
    actor.goal = goal;
    actor.blocked = 0;
    return true;
  }
  function walk(actor, dt) {
    if (actor.goal) {
      if (motion.followRoute(actor, dt)) {
        stop(actor, 0.9);
      } else if (actor.blocked > 0.22) {
        const goal = actor.goal;
        if (!plan(actor, goal)) stop(actor, 0.48);
      }
      return;
    }
    actor.pause -= dt;
    if (actor.pause > 0) return;
    const goal = waypoints[actor.waypoint];
    actor.waypoint = (actor.waypoint + 1) % waypoints.length;
    if (!plan(actor, goal)) actor.pause = 0.32;
  }
  return {
    update(dt, viewer) {
      const still = reducedMotion();
      for (const actor of actors) {
        const p = actor.root.position, { x, z } = p;
        if (!still) walk(actor, dt);
        actor.poseDt += dt;
        actor.poseTime += dt;
        actor.poseTravel += Math.hypot(p.x - x, p.z - z);
        if (actor.shouldPose(dt, viewer, p)) {
          actor.pose(actor.poseTravel, actor.poseDt, actor.poseTime, still);
          actor.poseDt = actor.poseTravel = 0;
        }
      }
      shadows.update();
    },
    captureState() {
      return actors.map(({ root, waypoint }) => ({ x: root.position.x, z: root.position.z, yaw: root.rotation.y, waypoint }));
    },
    restoreState(state) {
      if (!state) return;
      actors.forEach((actor, i) => {
        const { x, z, yaw, waypoint } = state[i];
        actor.root.position.set(x, 0, z);
        actor.root.rotation.y = yaw;
        actor.waypoint = waypoint;
        stop(actor, actor.delay);
      });
      shadows.update();
    },
  };
}
