import { createResidentEngine } from '../../core/room/resident-engine.js';
import { createBurgerShopVisitors } from './burger-shop-visitors.js';
import { seededRandom } from '../../core/random.js';
import { createIdleVariations } from '../../core/humanoid/idle-variations.js';
import { createBurgerShopPerson, staffRoles, visitorProfiles, waiterProfile } from './burger-shop-people.js';
import { burgerLayout } from './burger-shop-layout.js';

// People of the Burger Shop. Four kitchen staff each keep one station (grill, register, fries,
// drinks); a separate waiter transports food. Ten visitors form a pool; their visits (arrive, order, be served,
// eat, leave) are run by burger-shop-visitors.js.

// Local standing spots around a station, per side. They turn and move with the furniture, so a
// staff member follows a station that the player moves or turns.
function sideSpots({ halfX, halfZ }) {
  const z = halfZ + .46, x = halfX + .46;
  return {
    front: [[0, z], [-halfX * .55, z], [halfX * .55, z]],
    back: [[0, -z], [-halfX * .55, -z], [halfX * .55, -z]],
    ends: [[-x, 0], [x, 0]],
  };
}

export function createBurgerShopResidents(THREE, { scene, template, placement, stations, reducedMotion = () => false, audio = null }) {
  const byId = new Map(stations.map(station => [station.id, station]));
  const rand = seededRandom(20260);
  const doorPoint = new THREE.Vector3(-burgerLayout.width / 2 + .62, 0, burgerLayout.doorZ);

  const staff = staffRoles.map(role => ({ role, station: byId.get(role.station) }));
  const staffActors = staff.map(({ role, station }) => {
    // Own random stream per staff member and a longer pause than the default, so idling stays occasional.
    const idle = createIdleVariations({ random: seededRandom(7100 + role.name.length * 31 + staffRoles.indexOf(role)), minGap: 7, maxGap: 14 });
    const person = createBurgerShopPerson(THREE, role, { reducedMotion, role, idle });
    const first = sideSpots(station.footprint)[role.side[0]][0];
    const home = new THREE.Vector3(first[0], 0, first[1]).applyQuaternion(station.object.quaternion).add(station.object.position);
    const { maxHalfWidth, minZ, maxZ } = template.arena;
    home.x = THREE.MathUtils.clamp(home.x, -maxHalfWidth + .4, maxHalfWidth - .4);
    home.z = THREE.MathUtils.clamp(home.z, minZ + .4, maxZ - .4);
    return Object.assign(person, { home: [home.x, home.z], yaw: station.object.rotation.y + (role.side[0] === 'back' ? 0 : Math.PI) });
  });
  const visitorActors = visitorProfiles.map((definition, i) => {
    const person = createBurgerShopPerson(THREE, definition, { child: definition.radius < .25, reducedMotion });
    person.root.visible = false;
    // The visit loop walks visitors outside the room by script; their gait follows that distance too.
    const pose = person.pose;
    person.pose = (travel, ...rest) => { const extra = person.extraTravel || 0; person.extraTravel = 0; pose(travel + extra, ...rest); };
    return Object.assign(person, { home: [doorPoint.x, doorPoint.z], yaw: -Math.PI / 2, bodyHeight: definition.profile.body.height });
  });
  const waiter = createBurgerShopPerson(THREE, waiterProfile, { reducedMotion });
  const waiterPose = waiter.pose;
  waiter.pose = (travel, ...rest) => {
    const extra = waiter.extraTravel || 0; waiter.extraTravel = 0;
    waiterPose(travel + extra, ...rest);
  };
  waiter.home = [2.7, .65];
  waiter.yaw = 0;
  const actors = [...staffActors, ...visitorActors, waiter];
  const engine = createResidentEngine(THREE, {
    scene, template, placement, reducedMotion, actors, waypoints: [], stations: [], activities: {}, name: 'Burger Shop Residents',
  });

  // Staff ------------------------------------------------------------------------------------
  function jobFor(role, station) {
    const spots = sideSpots(station.footprint);
    return {
      kind: role.job, names: [role.name], approaches: role.side.flatMap(side => spots[side]), preferApproach: true,
      faceStation: true, seconds: Infinity, manual: true,
    };
  }
  const jobs = staff.map(({ role, station }) => jobFor(role, station));
  let retry = 0;
  function updateStaff(dt) {
    retry -= dt;
    staff.forEach(({ station }, i) => { staffActors[i].root.visible = station.object.visible; });
    if (retry > 0) return;
    retry = .7;
    staff.forEach(({ station }, i) => {
      if (!staffActors[i].root.userData.activity) engine.requestAction(station, jobs[i], staffActors[i].name);
    });
  }

  // Visitors: the whole visit loop (arrivals, seats, bubbles, serving, trash) lives in burger-shop-visitors.js.
  const visits = createBurgerShopVisitors(THREE, {
    scene, sceneId: template.config.id, engine, template, placement, stations, actors: visitorActors, staff: staffActors, waiter, doorPoint, random: rand, reducedMotion, audio,
  });

  return {
    ...engine,
    actors: { staff: staffActors, visitors: visitorActors, waiter },
    visits,
    tapTargets: [...visits.tapTargets, ...actors.map(actor => ({
      id: 'burger-person-' + actor.name.toLowerCase().replaceAll(' ', '-'),
      sceneId: template.config.id, object: actor.root, silent: true,
      enabled: () => actor.root.visible, onTap: () => { actor.root.userData.playReact?.(); audio?.play('food-play', actor.root); },
    }))],
    service: visits.floor,
    cancel(station) { engine.cancel(station); visits.cancel(station); },
    update(dt, viewer) {
      updateStaff(dt);
      visits.update(dt, viewer);
      engine.update(dt, viewer);
    },
    captureState() {
      return engine.captureState().map((state, i) => ({ ...state, visible: actors[i].root.visible }));
    },
    restoreState(state) {
      // Old saves have fourteen people; the new waiter starts at its authored home.
      if (state) {
        const defaults = engine.captureState();
        engine.restoreState(defaults.map((value, i) => state[i] ?? value));
      }
      visits.reset();
      actors.forEach(actor => actor.root.userData.resetReaction?.());
    },
  };
}
