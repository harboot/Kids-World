import { createResidentEngine } from '../../core/room/resident-engine.js';
import { seededRandom } from '../../core/random.js';
import { createIdleVariations } from '../../core/humanoid/idle-variations.js';
import { createTeethPerson, staffRoles, cashierRole, patientProfiles } from './happy-teeth-people.js';
import { createHappyTeethVisits } from './happy-teeth-visits.js';
import { teethLayout } from './happy-teeth-layout.js';

// People of Happy Teeth: two doctors with one assistant each, who stand at their own exam chair (and follow
// it when it is moved or turned), a cashier behind the reception desk, and a pool of ten patients whose visits are run by happy-teeth-visits.js.

// Local standing spots around a chair, per side (they turn and move with the chair).
function sideSpots({ halfX, halfZ }, flip) {
  const z = halfZ + .46, x = halfX + .5, f = flip ? -1 : 1;
  return {
    front: [[0, z], [-halfX * .55, z], [halfX * .55, z]],
    back: [[0, -z], [-halfX * .55, -z], [halfX * .55, -z]],
    ends: [[-x * f, 0], [x * f, 0]],
  };
}

export function createHappyTeethResidents(THREE, { scene, template, placement, stations, furniture, reducedMotion = () => false, audio = null, automatic = false }) {
  const byId = new Map(stations.map(station => [station.id, station]));
  const rand = seededRandom(20262);
  const doorPoint = new THREE.Vector3(-teethLayout.width / 2 + .62, 0, teethLayout.doorZ);

  // Each staff member keeps a virtual post that follows the chair, so a doctor and an assistant can share one chair.
  const staff = staffRoles.map(role => {
    const chair = byId.get(role.chair);
    const object = new THREE.Group();
    object.name = `Happy Teeth post ${role.name}`;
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
  // Occasional idle gestures: own random stream per staff member, pause 7-14 s.
  let idleCount = 0;
  const staffIdle = name => createIdleVariations({ random: seededRandom(7200 + name.length * 31 + idleCount++ * 17), minGap: 7, maxGap: 14 });
  const staffActors = staff.map(({ role, chair }) => {
    const person = createTeethPerson(THREE, role, { reducedMotion, role, idle: staffIdle(role.name) });
    person.bodyHeight = role.profile.body.height;
    const spot = sideSpots(chair.footprint, role.flip)[role.side[0]][0];
    const home = new THREE.Vector3(spot[0], 0, spot[1]).applyQuaternion(chair.object.quaternion).add(chair.object.position);
    const { maxHalfWidth, minZ, maxZ } = template.arena;
    home.x = THREE.MathUtils.clamp(home.x, -maxHalfWidth + .4, maxHalfWidth - .4);
    home.z = THREE.MathUtils.clamp(home.z, minZ + .4, maxZ - .4);
    return Object.assign(person, { home: [home.x, home.z], yaw: chair.object.rotation.y + (role.side[0] === 'back' ? 0 : Math.PI) });
  });
  // The cashier keeps a virtual post that follows the reception desk (the desk itself is reserved by whoever pays),
  // standing behind it on the staff side near the register at its left end.
  const desk = byId.get('reception-desk');
  const cashier = desk && (() => {
    const object = new THREE.Group();
    object.name = 'Happy Teeth post Cashier';
    scene.add(object);
    const z = -(desk.footprint.halfZ + .46);
    const spots = [[-.5, z], [0, z], [.45, z]];
    const person = createTeethPerson(THREE, cashierRole, { reducedMotion, role: cashierRole, idle: staffIdle(cashierRole.name) });
    person.bodyHeight = cashierRole.profile.body.height;
    const home = new THREE.Vector3(spots[0][0], 0, spots[0][1]).applyQuaternion(desk.object.quaternion).add(desk.object.position);
    const { maxHalfWidth, minZ, maxZ } = template.arena;
    home.x = THREE.MathUtils.clamp(home.x, -maxHalfWidth + .4, maxHalfWidth - .4);
    home.z = THREE.MathUtils.clamp(home.z, minZ + .4, maxZ - .4);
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
  const patientActors = patientProfiles.map(definition => {
    const person = createTeethPerson(THREE, definition, { reducedMotion });
    person.root.visible = false;
    // The visit loop walks patients outside the room by script; their gait follows that distance too.
    const pose = person.pose;
    person.pose = (travel, ...rest) => { const extra = person.extraTravel || 0; person.extraTravel = 0; pose(travel + extra, ...rest); };
    return Object.assign(person, { home: [doorPoint.x, doorPoint.z], yaw: -Math.PI / 2, bodyHeight: definition.profile.body.height, child: !!definition.child });
  });
  const allStaff = cashier ? [...staffActors, cashier.person] : staffActors;
  const actors = [...allStaff, ...patientActors];
  const engine = createResidentEngine(THREE, {
    scene, template, placement, reducedMotion, actors, waypoints: [], stations: [], activities: {}, name: 'Happy Teeth Residents',
  });

  const visits = createHappyTeethVisits(THREE, {
    scene, sceneId: template.config.id, engine, template, placement, stations, furniture, actors: patientActors, staff: allStaff, doorPoint, random: rand, reducedMotion, audio, automatic,
  });

  const jobs = staff.map(({ role, chair }) => {
    const spots = sideSpots(chair.footprint, role.flip);
    return {
      kind: role.job, names: [role.name], approaches: role.side.flatMap(side => spots[side]), preferApproach: true,
      faceStation: true, seconds: Infinity, manual: true,
      // The staff watch the exam: doctor and assistant work while their patient is being examined.
      onUpdate: activity => { activity.mode = visits.flow.onChair(role.chair)?.state === 'exam' || visits.flow.onChair(role.chair)?.state === 'scrubbing' ? 'exam' : ''; },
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
    actors: { staff: allStaff, visitors: patientActors },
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
      engine.restoreState(state);
      visits.reset();
      for (const actor of actors) actor.root.userData.resetReaction?.();
    },
  };
}
