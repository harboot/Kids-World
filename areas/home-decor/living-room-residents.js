import { createAnimalMotion } from '../../core/animal-motion.js';
import { createAnimalNavigator } from '../../core/animal-navigation.js';
import { createAnimationDistanceGate } from '../../core/animation-distance.js';
import { createHumanoidCharacter } from '../../core/humanoid/character-builder.js';
import { createNpcWalk } from '../../core/humanoid/walk.js';
import { createSoftShadows } from '../../core/soft-shadows.js';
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

export function createLivingRoomResidents(THREE, { scene, template, placement, stations = [], reducedMotion = () => false }) {
  const residents = new THREE.Group();
  residents.name = 'Living Room Residents';
  scene.add(residents);

  const actors = [
    { ...createPerson(THREE, grownup), name: 'Mom', radius: 0.28, speed: 0.86, home: [-3.7, 0.27], delay: 0.8 },
    { ...createPerson(THREE, youngster), name: 'Child', radius: 0.24, speed: 0.98, home: [1.64, -1.25], delay: 1.7 },
    { ...createPet(THREE), name: 'Cat', radius: 0.57, speed: 0.73, home: [3.75, 1.8], delay: 2.3 },
  ].map((actor, index) => {
    actor.root.name = actor.name;
    actor.root.position.set(actor.home[0], 0, actor.home[1]);
    actor.root.rotation.y = [1.25, -0.7, -1.65][index];
    residents.add(actor.root);
    placement.register(actor.root, actor.radius);
    return {
      ...actor, path: [], goal: null, blocked: 0, moving: false,
      pause: actor.delay, waypoint: index * 2, poseTime: index * 1.3,
      activity: null, autoDelay: 8 + index * 2, activityCursor: index,
      poseDt: 0, poseTravel: 0, shouldPose: createAnimationDistanceGate(),
    };
  });
  placement.residents = actors.map(actor => actor.root);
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

  const up = new THREE.Vector3(0, 1, 0);
  const visualOffset = new THREE.Vector3();
  const reservations = new Map();
  function endActivity(actor) {
    const activity = actor.activity;
    if (!activity) return;
    reservations.delete(activity.station);
    if (activity.kind === 'rock') activity.station.model.rotation.x = 0;
    actor.activity = null;
    actor.root.userData.activity = '';
    actor.visual.position.set(0, 0, 0);
    actor.visual.rotation.y = 0;
    actor.pose(0, 0, actor.poseTime, true);
    actor.autoDelay = 7;
    stop(actor, 0.7);
  }
  function cancel(station) {
    const actor = reservations.get(station);
    if (actor) endActivity(actor);
  }
  function start(actor, station, action) {
    let goal, path, seatX = 0;
    const isRug = action.kind === 'play';
    for (const x of [0, ...(action.lateral ?? [])]) {
      const candidate = new THREE.Vector3(x, 0, action.front + (isRug ? 0 : actor.radius + 0.13))
        .applyQuaternion(station.object.quaternion).add(station.object.position);
      if (!navigator.clear(actor, candidate.x, candidate.z, true)) continue;
      const distance = Math.hypot(candidate.x - actor.root.position.x, candidate.z - actor.root.position.z);
      const route = distance < 0.09 ? [] : navigator.route(actor, candidate, { exact: true, dynamic: true });
      if (distance >= 0.09 && !route.length) continue;
      goal = candidate;
      path = route;
      if (action.kind === 'sit') seatX = x * 0.82;
      break;
    }
    if (!goal) return false;

    endActivity(actor);
    stop(actor, 0);
    actor.path = path;
    actor.goal = goal;
    const yaw = station.object.rotation.y;
    const seatPoint = new THREE.Vector3(seatX, 0, action.kind === 'nap' ? 0.08 : 0.12)
      .applyQuaternion(station.object.quaternion).add(station.object.position);
    actor.activity = {
      ...action, station, goal, seatPoint, time: 0, approachTime: 0, blend: 0, arrived: false,
      yaw: action.kind === 'watch' || action.kind === 'read'
        ? Math.atan2(station.object.position.x - goal.x, station.object.position.z - goal.z)
        : yaw + (action.seat && action.kind !== 'hide' ? 0 : Math.PI),
    };
    actor.root.userData.activity = 'approach:' + action.kind;
    reservations.set(station, actor);
    return true;
  }
  function request(station, onlyActor) {
    const action = furnitureActivities[station.id];
    if (!action || !station.available() || reservations.has(station) ||
        (action.kind === 'watch' && !station.on)) return false;
    return actors.some(actor => (!onlyActor || actor === onlyActor) &&
      action.names.includes(actor.name) && start(actor, station, action));
  }
  function updateActivity(actor, dt) {
    const activity = actor.activity;
    if (!activity.station.available()) {
      endActivity(actor);
      return;
    }
    if (!activity.arrived) {
      activity.approachTime += dt;
      if (!motion.followRoute(actor, dt)) {
        if (activity.approachTime > 14 || !navigator.clear(actor, activity.goal.x, activity.goal.z)) {
          endActivity(actor);
        } else if (actor.blocked > 0.55) {
          const path = navigator.route(actor, activity.goal, { exact: true, dynamic: true });
          if (path.length) actor.path = path;
          actor.blocked = 0;
        }
        return;
      }
      activity.arrived = true;
      actor.root.userData.activity = activity.kind;
      stop(actor, 0);
    }
    activity.time += dt;
    if (activity.time >= activity.seconds) {
      endActivity(actor);
      return;
    }
    activity.blend = Math.min(1, activity.time / 0.38, (activity.seconds - activity.time) / 0.34);
    motion.turn(actor, activity.yaw, dt);
    if (activity.seat) {
      const { root } = actor;
      visualOffset.copy(activity.seatPoint).sub(root.position);
      visualOffset.applyAxisAngle(up, -root.rotation.y).multiplyScalar(activity.blend);
      if (activity.kind === 'hide' || activity.kind === 'nap') visualOffset.y = activity.seat * activity.blend;
      actor.visual.position.copy(visualOffset);
    }
    if (activity.kind === 'rock') {
      const rocking = reducedMotion() ? 0 : Math.sin(activity.time * 4) * 0.105 * activity.blend;
      activity.station.model.rotation.x = rocking;
      actor.visual.position.y += Math.abs(rocking) * 0.12;
    }
  }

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
  function recover(actor, dt) {
    const p = actor.root.position;
    const blockers = placement.blockers(actor.root, p, actor.radius, placement.residents);
    if (!blockers.length) { actor.escape = null; return false; }
    if (actor.activity) endActivity(actor);
    stop(actor, 0);
    const ignored = [...placement.residents, ...blockers];
    const clear = q => Math.abs(q.x) + actor.radius <= halfX &&
      q.z - actor.radius >= minZ && q.z + actor.radius <= maxZ &&
      placement.free(actor.root, q, actor.radius, ignored);
    const reachable = q => {
      const n = Math.max(1, Math.ceil(p.distanceTo(q) / 0.1));
      for (let i = 1; i <= n; i++) if (!clear(p.clone().lerp(q, i / n))) return false;
      return true;
    };
    if (!actor.escape || !navigator.clear(actor, actor.escape.x, actor.escape.z) || !reachable(actor.escape)) {
      actor.escape = null;
      for (let d = 0.1; d <= 10 && !actor.escape; d += 0.1) {
        for (let i = 0; i < 32; i++) {
          const a = i * Math.PI / 16;
          const q = new THREE.Vector3(p.x + Math.cos(a)*d, 0, p.z + Math.sin(a)*d);
          if (navigator.clear(actor, q.x, q.z) && reachable(q)) { actor.escape = q; break; }
        }
      }
    }
    if (actor.escape) {
      const delta = actor.escape.clone().sub(p);
      motion.turn(actor, Math.atan2(delta.x, delta.z), dt);
      p.addScaledVector(delta, Math.min(1, actor.speed * dt / Math.max(delta.length(), 1e-6)));
    }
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
        const escaping = recover(actor, dt);
        if (!escaping && actor.activity) updateActivity(actor, dt);
        else if (!escaping && !still) {
          actor.autoDelay -= dt;
          if (actor.autoDelay <= 0 && !actor.goal && stations.length) {
            const station = stations[actor.activityCursor++ % stations.length];
            actor.autoDelay = request(station, actor) ? 8 : 0.85;
          }
          if (!actor.activity) walk(actor, dt);
        }
        actor.poseDt += dt;
        actor.poseTime += dt;
        actor.poseTravel += Math.hypot(p.x - x, p.z - z);
        if (actor.shouldPose(dt, viewer, p)) {
          actor.pose(actor.poseTravel, actor.poseDt, actor.poseTime, still && !actor.activity && !escaping, actor.activity?.arrived ? actor.activity : null);
          actor.poseDt = actor.poseTravel = 0;
        }
      }
      shadows.update();
    },
    request, cancel,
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
