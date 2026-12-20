import { createResidentEngine } from '../../core/room/resident-engine.js';
import { seededRandom } from '../../core/random.js';
import { createIdleVariations } from '../../core/humanoid/idle-variations.js';
import { createLaundryPerson, staffRoles, customers } from './laundry-people.js';
import { staffPosts, postSpots } from './laundry-posts.js';
import { laundryConfig } from './laundry-config.js';

// People of the Laundry: two staff (an Attendant at the laundry cart and a Helper at the detergent shelf) and a pool of
// eight customers who come one by one. Each staff member keeps a virtual post that follows its furniture
// (laundry-posts.js), so they keep working when it is moved or turned. The visit flow is plugged in with
// `createVisits(context)`; it gets the hidden customer actors and the staff and drives the customers by script.
export function createLaundryResidents(THREE, { scene, template, placement, stations, reducedMotion = () => false, audio = null, createVisits = null, doorPoint: door = null }) {
  const byId = new Map(stations.map(station => [station.id, station]));
  const rand = seededRandom(20271);
  const config = laundryConfig;
  const clampHome = home => {
    const { maxHalfWidth, minZ, maxZ } = template.arena;
    home.x = THREE.MathUtils.clamp(home.x, -maxHalfWidth + .4, maxHalfWidth - .4);
    home.z = THREE.MathUtils.clamp(home.z, minZ + .4, maxZ - .4);
    return home;
  };
  const toWorld = (furniture, [x, z]) => new THREE.Vector3(x, 0, z).applyQuaternion(furniture.object.quaternion).add(furniture.object.position);

  // Occasional idle gestures: own random stream per staff member, pause 7-14 s.
  let idleCount = 0;
  const staffIdle = name => createIdleVariations({ random: seededRandom(8400 + name.length * 29 + idleCount++ * 19), minGap: 7, maxGap: 14 });

  const staff = staffPosts.flatMap(def => {
    const furniture = byId.get(def.furniture), role = staffRoles.find(item => item.name === def.name);
    if (!furniture || !role) return [];
    const object = new THREE.Group();
    object.name = `Laundry post ${def.name}`;
    scene.add(object);
    const post = { id: `${def.name}-post`, object, footprint: furniture.footprint, available: () => furniture.object.visible && furniture.available() };
    const spots = postSpots(furniture.footprint, def.sides);
    const person = createLaundryPerson(THREE, role, { reducedMotion, role, idle: staffIdle(role.name) });
    person.bodyHeight = role.profile.body.height;
    person.speed = role.speed ?? config.staffSpeed;
    const home = clampHome(toWorld(furniture, spots[0]));
    Object.assign(person, { home: [home.x, home.z], yaw: furniture.object.rotation.y + Math.PI });
    const job = { kind: def.job, names: [def.name], approaches: spots, preferApproach: true, faceStation: true, seconds: Infinity, manual: true };
    return [{ def, role, furniture, post, person, job }];
  });
  const syncPosts = () => {
    for (const { furniture, post } of staff) {
      post.object.position.copy(furniture.object.position);
      post.object.quaternion.copy(furniture.object.quaternion);
      post.object.updateMatrixWorld(true);
    }
  };
  syncPosts();

  // The customer pool starts hidden at the door (the visit flow shows and walks them in).
  const doorPoint = door ? door.clone() : new THREE.Vector3(-template.arena.maxHalfWidth + .62, 0, 2);
  const visitors = customers.map(definition => {
    const person = createLaundryPerson(THREE, definition, { reducedMotion });
    person.root.visible = false;
    // The visit loop walks visitors outside the room by script; their gait follows that distance too.
    const pose = person.pose;
    person.pose = (travel, ...rest) => { const extra = person.extraTravel || 0; person.extraTravel = 0; pose(travel + extra, ...rest); };
    return Object.assign(person, { home: [doorPoint.x, doorPoint.z], yaw: -Math.PI / 2, bodyHeight: definition.profile.body.height, child: !!definition.child });
  });

  const staffActors = staff.map(item => item.person);
  const actors = [...staffActors, ...visitors];
  const engine = createResidentEngine(THREE, {
    scene, template, placement, reducedMotion, actors, waypoints: [], stations: [], activities: {}, name: 'Laundry Residents',
  });
  const visits = createVisits?.({ scene, engine, template, placement, stations, actors: visitors, staff, staffActors, doorPoint, random: rand, reducedMotion, audio, config }) ?? null;

  let retry = 0;
  function updateStaff(dt) {
    syncPosts();
    retry -= dt;
    for (const { furniture, person } of staff) person.root.visible = furniture.object.visible;
    if (retry > 0) return;
    retry = config.staffRetry;
    for (const { post, job, person } of staff) {
      if (person.root.visible && !person.root.userData.activity) engine.requestAction(post, job, person.name);
    }
  }

  return {
    ...engine,
    actors: { staff: staffActors, visitors },
    staff,
    visits,
    tapTargets: visits?.tapTargets ?? [],
    cancel(station) {
      engine.cancel(station);
      visits?.cancel?.(station);
      for (const { furniture, post } of staff) if (furniture === station) engine.cancel(post);
    },
    update(dt, viewer) {
      updateStaff(dt);
      visits?.update?.(dt, viewer);
      engine.update(dt, viewer);
    },
    captureState() {
      return engine.captureState().map((state, i) => ({ ...state, visible: actors[i].root.visible }));
    },
    restoreState(state) {
      for (const actor of actors) engine.cancelActor(actor.name);
      engine.restoreState(state);
      retry = 0;
      visits?.reset?.();
      for (const actor of actors) actor.root.userData.resetReaction?.();
    },
  };
}
