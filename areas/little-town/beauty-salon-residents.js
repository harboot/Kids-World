import { createResidentEngine } from '../../core/room/resident-engine.js';
import { seededRandom } from '../../core/random.js';
import { createSalonPerson, staffRoles, cashierRole, customerProfiles } from './beauty-salon-people.js';
import { createBeautySalonVisits } from './beauty-salon-visits.js';
import { salonLayout } from './beauty-salon-layout.js';

// People of the Beauty Salon: two hairdressers with one assistant each, who stand at their own swivel chair (and follow
// it when it is moved or turned), a cashier behind the reception desk, and a pool of ten customers whose visits are run
// by beauty-salon-visits.js.

// Local standing spots around a chair, per side (they turn and move with the chair).
function sideSpots({ halfX, halfZ }, flip) {
  const z = halfZ + .46, x = halfX + .5, f = flip ? -1 : 1;
  return {
    front: [[0, z], [-halfX * .55, z], [halfX * .55, z]],
    back: [[0, -z], [-halfX * .55, -z], [halfX * .55, -z]],
    ends: [[-x * f, 0], [x * f, 0]],
  };
}

export function createBeautySalonResidents(THREE, { scene, template, placement, stations, furniture, reducedMotion = () => false, audio = null, automatic = false }) {
  const byId = new Map(stations.map(station => [station.id, station]));
  const rand = seededRandom(20263);
  const doorPoint = new THREE.Vector3(-salonLayout.width / 2 + .62, 0, salonLayout.doorZ);
  const clampHome = home => {
    const { maxHalfWidth, minZ, maxZ } = template.arena;
    home.x = THREE.MathUtils.clamp(home.x, -maxHalfWidth + .4, maxHalfWidth - .4);
    home.z = THREE.MathUtils.clamp(home.z, minZ + .4, maxZ - .4);
    return home;
  };

  // Each staff member keeps a virtual post that follows the chair, so a hairdresser and an assistant can share one chair.
  const staff = staffRoles.map(role => {
    const chair = byId.get(role.chair);
    const object = new THREE.Group();
    object.name = `Beauty Salon post ${role.name}`;
    scene.add(object);
    return { role, chair, post: { id: `${role.name}-post`, object, footprint: chair.footprint, available: () => chair.object.visible && chair.available() } };
  });
  const syncPosts = () => {
    for (const { chair, post } of staff) {
      post.object.position.copy(chair.object.position);
      post.object.quaternion.copy(chair.object.quaternion);
      post.object.updateMatrixWorld(true);
    }
  };
  syncPosts();
  const staffActors = staff.map(({ role, chair }) => {
    const person = createSalonPerson(THREE, role, { reducedMotion, role });
    person.bodyHeight = role.profile.body.height;
    const spot = sideSpots(chair.footprint, role.flip)[role.side[0]][0];
    const home = clampHome(new THREE.Vector3(spot[0], 0, spot[1]).applyQuaternion(chair.object.quaternion).add(chair.object.position));
    return Object.assign(person, { home: [home.x, home.z], yaw: chair.object.rotation.y + (role.side[0] === 'back' ? 0 : Math.PI) });
  });
  // The cashier keeps a virtual post that follows the reception desk (the desk itself is reserved by whoever pays),
  // standing behind it on the staff side near the register at its left end.
  const desk = byId.get('reception-desk');
  const cashier = desk && (() => {
    const object = new THREE.Group();
    object.name = 'Beauty Salon post Cashier';
    scene.add(object);
    const z = -(desk.footprint.halfZ + .46);
    const spots = [[-.95, z], [-.4, z], [.1, z]];
    const person = createSalonPerson(THREE, cashierRole, { reducedMotion, role: cashierRole });
    person.bodyHeight = cashierRole.profile.body.height;
    const home = clampHome(new THREE.Vector3(spots[0][0], 0, spots[0][1]).applyQuaternion(desk.object.quaternion).add(desk.object.position));
    Object.assign(person, { home: [home.x, home.z], yaw: desk.object.rotation.y });
    const post = { id: 'cashier-post', object, footprint: desk.footprint, available: () => desk.object.visible };
    const job = { kind: cashierRole.job, names: [cashierRole.name], approaches: spots, preferApproach: true, faceStation: true, seconds: Infinity, manual: true };
    return { person, post, job };
  })();
  const syncCashier = () => {
    if (!cashier) return;
    cashier.post.object.position.copy(desk.object.position);
    cashier.post.object.quaternion.copy(desk.object.quaternion);
    cashier.post.object.updateMatrixWorld(true);
  };
  syncCashier();
  const customerActors = customerProfiles.map(definition => {
    const person = createSalonPerson(THREE, definition, { reducedMotion });
    person.root.visible = false;
    // The visit loop walks customers outside the room by script; their gait follows that distance too.
    const pose = person.pose;
    person.pose = (travel, ...rest) => { const extra = person.extraTravel || 0; person.extraTravel = 0; pose(travel + extra, ...rest); };
    return Object.assign(person, { home: [doorPoint.x, doorPoint.z], yaw: -Math.PI / 2, bodyHeight: definition.profile.body.height, child: !!definition.child });
  });
  const allStaff = cashier ? [...staffActors, cashier.person] : staffActors;
  const actors = [...allStaff, ...customerActors];
  const engine = createResidentEngine(THREE, {
    scene, template, placement, reducedMotion, actors, waypoints: [], stations: [], activities: {}, name: 'Beauty Salon Residents',
  });

  const visits = createBeautySalonVisits(THREE, {
    scene, sceneId: template.config.id, engine, template, placement, stations, furniture, actors: customerActors, staff: allStaff, doorPoint, random: rand, reducedMotion, audio, automatic,
  });

  // The hairdresser and the assistant work while their customer is being combed or styled.
  const workMode = (job, chair) => {
    const state = visits.flow.onChair(chair)?.state;
    if (job === 'stylist') return state === 'combing' ? 'comb' : state === 'mirroring' ? 'style' : '';
    return ['combing', 'mirroring'].includes(state) ? 'help' : '';
  };
  const jobs = staff.map(({ role, chair }) => {
    const spots = sideSpots(chair.footprint, role.flip);
    return {
      kind: role.job, names: [role.name], approaches: role.side.flatMap(side => spots[side]), preferApproach: true,
      faceStation: true, seconds: Infinity, manual: true,
      onUpdate: activity => { activity.mode = workMode(role.job, role.chair); },
    };
  });
  let retry = 0;
  function updateStaff(dt) {
    syncPosts();
    syncCashier();
    retry -= dt;
    if (cashier) cashier.person.root.visible = desk.object.visible;
    staff.forEach(({ chair }, i) => { staffActors[i].root.visible = chair.object.visible; });
    if (retry > 0) return;
    retry = .7;
    if (cashier && !cashier.person.root.userData.activity) engine.requestAction(cashier.post, cashier.job, cashier.person.name);
    staff.forEach(({ post }, i) => {
      if (!staffActors[i].root.userData.activity) engine.requestAction(post, jobs[i], staffActors[i].name);
    });
  }

  return {
    ...engine,
    actors: { staff: allStaff, visitors: customerActors },
    tapTargets: visits.tapTargets,
    visits,
    cancel(station) {
      engine.cancel(station);
      visits.cancel(station);
      for (const { chair, post } of staff) if (chair === station) engine.cancel(post);
      if (cashier && station === desk) engine.cancel(cashier.post);
    },
    update(dt, viewer) {
      updateStaff(dt);
      visits.update(dt, viewer);
      engine.update(dt, viewer);
    },
    captureState() {
      return engine.captureState().map((state, i) => ({ ...state, visible: actors[i].root.visible }));
    },
    restoreState(state) {
      // A reset without a saved state still releases all virtual seat/post reservations.
      for (const actor of actors) engine.cancelActor(actor.name);
      engine.restoreState(state);
      retry = 0;
      visits.reset();
      for (const actor of actors) actor.root.userData.resetReaction?.();
    },
  };
}
