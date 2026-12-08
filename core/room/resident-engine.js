import { createAnimalMotion } from '../animal-motion.js';
import { createAnimalNavigator } from '../animal-navigation.js';
import { createAnimationDistanceGate } from '../animation-distance.js';
import { createSoftShadows } from '../soft-shadows.js';
import { createCollisionRecovery } from './collision-recovery.js';

export function createResidentEngine(THREE, { scene, template, placement, actors: definitions, waypoints, activities = {}, stations = [], reducedMotion = () => false, name = 'Room Residents' }) {
  const residents = new THREE.Group();
  residents.name = name;
  scene.add(residents);

  const actors = definitions.map((actor, index) => {
    actor.root.name = actor.name;
    actor.root.position.set(actor.home[0], 0, actor.home[1]);
    actor.root.rotation.y = actor.yaw ?? 0;
    residents.add(actor.root);
    placement.register(actor.root, actor.radius);
    return {
      ...actor, path: [], goal: null, blocked: 0, moving: false,
      pause: actor.delay, waypoint: (index * 2) % Math.max(1, waypoints.length), poseTime: index * 1.3,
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
  const shadows = createSoftShadows(THREE, {
    scene, ground: heightAt, heightAt: () => 0.034,
    objects: actors.map(({ root, shadow }) => ({
      object: root, rx: shadow?.rx ?? 0.28, rz: shadow?.rz ?? 0.28,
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
    const action = activities[station.id];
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
  const recover = createCollisionRecovery(THREE, { placement, navigator, motion, arena: template.arena, endActivity, stop });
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
    if (!waypoints.length) return;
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
