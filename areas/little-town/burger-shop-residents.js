import { createResidentEngine } from '../../core/room/resident-engine.js';
import { createAccessMap, pickInteractionSide } from '../../core/shop/access.js';
import { seededRandom } from '../../core/random.js';
import { createBurgerShopPerson, staffRoles, visitorProfiles } from './burger-shop-people.js';
import { burgerLayout } from './burger-shop-layout.js';

// People of the Burger Shop. Four kitchen staff each keep one station (grill, register, fries,
// drinks); there is no waiter. Six visitors form a pool: a few at a time come in at the door,
// sit at a free table seat that core/shop/access.js reports as reachable, stay a while and leave.
// The visit gameplay itself (ordering, serving) is not part of this module.
const walkOver = new Set(['floor-mat']);
const maxInside = 4;
const seatAction = { seat: .43, seatSide: .78, seatZ: 0 };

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

export function createBurgerShopResidents(THREE, { scene, template, placement, stations, reducedMotion = () => false }) {
  const byId = new Map(stations.map(station => [station.id, station]));
  const rand = seededRandom(20260);
  const doorPoint = new THREE.Vector3(-burgerLayout.width / 2 + .62, 0, burgerLayout.doorZ);

  const staff = staffRoles.map(role => ({ role, station: byId.get(role.station) }));
  const staffActors = staff.map(({ role, station }) => {
    const person = createBurgerShopPerson(THREE, role, { reducedMotion, role });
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
    return Object.assign(person, { home: [doorPoint.x, doorPoint.z], yaw: -Math.PI / 2 });
  });
  const actors = [...staffActors, ...visitorActors];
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

  // Visitors ---------------------------------------------------------------------------------
  const occupied = new Set();
  const visitors = visitorActors.map((actor, index) => ({
    actor, status: 'away', timer: 1.5 + index * 3.2, exit: makeDoor(index), tries: 0,
  }));
  function makeDoor(index) {
    const object = new THREE.Group();
    object.name = 'Burger Shop door mark ' + (index + 1);
    object.position.copy(doorPoint);
    object.updateMatrixWorld(true);
    return { id: 'burger-door-' + index, object, footprint: { halfX: .1, halfZ: .1 }, available: () => true };
  }
  const idle = actor => !actor.root.userData.activity;
  const solid = () => stations.filter(s => s.object.visible && !walkOver.has(s.id));
  function accessMap() {
    const { minZ, maxZ, maxHalfWidth } = template.arena;
    return createAccessMap({
      bounds: { minX: -maxHalfWidth, maxX: maxHalfWidth, minZ, maxZ }, cell: .1, actorRadius: .26,
      doors: [{ x: doorPoint.x, z: doorPoint.z }],
      obstacles: () => solid().map(({ id, object, footprint }) =>
        ({ id, x: object.position.x, z: object.position.z, halfX: footprint.halfX, halfZ: footprint.halfZ, angle: object.rotation.y })),
    }).analyze();
  }
  function seatSides() {
    const sides = [];
    for (const station of stations.filter(s => s.id.startsWith('table-set') && s.available())) {
      for (const [side, sign] of [['left', -1], ['right', 1]]) {
        const local = sign * (station.footprint.halfX + .4);
        const point = new THREE.Vector3(local, 0, 0).applyQuaternion(station.object.quaternion).add(station.object.position);
        sides.push({ id: station.id + ':' + side, station, local, x: point.x, z: point.z, priority: Math.floor(rand() * 3) });
      }
    }
    return sides;
  }
  function seat(visitor) {
    const map = accessMap();
    if (!map.doorOpen) return false;
    const { side } = pickInteractionSide(seatSides(), {
      from: doorPoint, isBlocked: s => occupied.has(s.id), reachable: s => map.reached(s.x, s.z),
    });
    if (!side) return false;
    const { actor } = visitor;
    actor.root.position.copy(doorPoint);
    actor.root.rotation.y = -Math.PI / 2;
    actor.root.visible = true;
    const started = engine.requestAction(side.station, {
      kind: 'sit', names: [actor.name], approaches: [[side.local, 0]], ...seatAction, faceStation: true,
      seconds: 18 + rand() * 14, manual: true,
      onFinish: () => { visitor.status = 'leave'; visitor.tries = 0; },
    }, actor.name);
    if (!started) { actor.root.visible = false; return false; }
    occupied.add(side.id);
    visitor.seatId = side.id;
    visitor.status = 'sitting';
    return true;
  }
  function hide(visitor) {
    visitor.actor.root.visible = false;
    visitor.actor.root.position.copy(doorPoint);
    visitor.status = 'away';
    visitor.timer = 4 + rand() * 6;
  }
  function leave(visitor) {
    const { actor } = visitor;
    const started = engine.requestAction(visitor.exit, {
      kind: 'leave', names: [actor.name], approaches: [[0, 0]], seconds: .05, manual: true,
      onFinish: () => hide(visitor),
    }, actor.name);
    visitor.tries++;
    if (started) visitor.status = 'leaving';
    else if (visitor.tries > 4) hide(visitor);
  }
  let spawnCooldown = 0;
  function updateVisitors(dt) {
    spawnCooldown -= dt;
    let inside = visitors.filter(v => v.status !== 'away').length;
    for (const visitor of visitors) {
      const { actor } = visitor;
      if (visitor.seatId && (visitor.status !== 'sitting' || idle(actor))) {
        occupied.delete(visitor.seatId);
        visitor.seatId = null;
      }
      if (visitor.status === 'away') {
        visitor.timer -= dt;
        if (visitor.timer <= 0 && inside < maxInside && spawnCooldown <= 0) {
          if (seat(visitor)) { inside++; spawnCooldown = 3; } else visitor.timer = 2;
        }
      } else if (visitor.status === 'sitting' && idle(actor)) {
        // The seat was taken away (furniture moved or turned): head for the door.
        visitor.status = 'leave';
        visitor.tries = 0;
      } else if (visitor.status === 'leave' && idle(actor)) leave(visitor);
      else if (visitor.status === 'leaving' && idle(actor)) visitor.status = 'leave';
    }
  }

  return {
    ...engine,
    actors: { staff: staffActors, visitors: visitorActors },
    update(dt, viewer) {
      updateStaff(dt);
      updateVisitors(dt);
      engine.update(dt, viewer);
    },
    captureState() {
      return engine.captureState().map((state, i) => ({ ...state, visible: actors[i].root.visible }));
    },
    restoreState(state) {
      engine.restoreState(state);
      occupied.clear();
      visitors.forEach((visitor, i) => {
        visitor.seatId = null;
        visitor.tries = 0;
        const shown = !!state?.[staffActors.length + i]?.visible;
        visitor.actor.root.visible = shown;
        visitor.status = shown ? 'leave' : 'away';
        visitor.timer = 2 + i * 2;
      });
    },
  };
}
