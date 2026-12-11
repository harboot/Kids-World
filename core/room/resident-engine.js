import { createActivityEngine } from './activity-engine.js';
import { createAnimalMotion } from '../animal-motion.js';
import { createAnimalNavigator } from '../animal-navigation.js';
import { createAnimationDistanceGate } from '../animation-distance.js';
import { createSoftShadows } from '../soft-shadows.js';
import { createCollisionRecovery } from './collision-recovery.js';
import { createPassThrough } from '../npc/pass-through.js';

export function createResidentEngine(THREE, { scene, template, placement, actors: definitions, waypoints, activities = {}, stations = [], navigationArena = template.arena, navigationContains, requestAuto, reducedMotion = () => false, name = 'Room Residents' }) {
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
  const { minZ, maxZ, maxHalfWidth: halfX } = navigationArena;
  const heightAt = () => 0;
  const navigator = createAnimalNavigator(THREE, {
    boundary: [[-halfX, minZ], [halfX, minZ], [halfX, maxZ], [-halfX, maxZ]],
    contains: navigationContains ?? ((x, z, radius) => Math.abs(x) + radius <= halfX && z - radius >= minZ && z + radius <= maxZ),
    heightAt, collision: placement, actors,
  });
  const motion = createAnimalMotion({ nav: navigator, heightAt, offsets: [0, 0.46, -0.46, 0.85, -0.85], turnRate: 7 });
  const shadows = createSoftShadows(THREE, {
    scene, ground: heightAt, heightAt: () => 0.034,
    objects: actors.map(({ root, shadow }) => ({
      object: root, rx: shadow?.rx ?? 0.28, rz: shadow?.rz ?? 0.28,
      getYaw: () => root.rotation.y,
    })),
    name: 'Resident contact shadows', color: 0x6d4835, opacity: 0.26,
  });

  const { endActivity, cancel, request, requestAction, updateActivity } = createActivityEngine(THREE, { actors, activities, navigator, motion, stop, reducedMotion, onStuck: (actor, goal) => passThrough(actor, goal) });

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
    if (actor.goal !== goal) actor.replans = 0;
    actor.goal = goal;
    actor.blocked = 0;
    return true;
  }
  // Last resort (core/npc/pass-through.js): an actor with no route, or one that stays blocked, walks straight through objects.
  const through = createPassThrough({ placement });
  // Only toward a spot that is itself free (never into furniture) and not right where the actor already stands.
  function passThrough(actor, goal) {
    if (!navigator.clear(actor, goal.x, goal.z, true) ||
        Math.hypot(goal.x - actor.root.position.x, goal.z - actor.root.position.z) < 0.48) return false;
    through.begin(actor, goal);
    return true;
  }
  const recover = createCollisionRecovery(THREE, { placement, navigator, motion, arena: navigationArena, endActivity, stop });
  function walk(actor, dt) {
    if (actor.goal) {
      if (motion.followRoute(actor, dt)) {
        stop(actor, 4 + actors.indexOf(actor) * 1.5);
      } else if (actor.blocked > 0.22) {
        const goal = actor.goal;
        // A second blocked replan on the same leg means the gap is too narrow: go straight through (latched until arrival).
        actor.replans = (actor.replans ?? 0) + 1;
        if (actor.replans > 1 || !plan(actor, goal)) { actor.replans = 0; stop(actor, 2); passThrough(actor, goal); }
      }
      return;
    }
    actor.pause -= dt;
    if (actor.pause > 0) return;
    if (!waypoints.length) return;
    const goal = waypoints[actor.waypoint];
    actor.waypoint = (actor.waypoint + 1) % waypoints.length;
    if (plan(actor, goal)) through.planWorked(actor);
    else {
      actor.pause = 2;
      // Boxed in (several plans in a row failed): walk straight to this waypoint instead of standing still.
      if (through.planFailed(actor)) passThrough(actor, goal);
    }
  }
  return {
    update(dt, viewer) {
      const still = reducedMotion();
      for (const actor of actors) {
        const p = actor.root.position, { x, z } = p;
        const passing = through.active(actor);
        if (passing) {
          if (through.step(actor, dt)) stop(actor, 2);
        }
        const escaping = passing || recover(actor, dt);
        if (!escaping && actor.activity) updateActivity(actor, dt);
        else if (!escaping && !still) {
          actor.autoDelay -= dt;
          if (actor.autoDelay <= 0 && !actor.goal && stations.length) {
            const station = stations[actor.activityCursor++ % stations.length];
            actor.autoDelay = (requestAuto ?? request)(station, actor, request) ? 8 : 0.85;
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
    request, requestAction, cancel,
    cancelActor(name) {
      const actor = actors.find(candidate => candidate.name === name);
      if (actor) endActivity(actor);
    },
    captureState() {
      return actors.map(({ root, waypoint }) => ({ x: root.position.x, z: root.position.z, yaw: root.rotation.y, waypoint }));
    },
    restoreState(state) {
      if (!state) return;
      actors.forEach((actor, i) => {
        endActivity(actor);
        through.end(actor);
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
