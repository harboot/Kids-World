import { createResidentEngine } from '../../core/room/resident-engine.js';
import { seededRandom } from '../../core/random.js';
import { createIdleVariations } from '../../core/humanoid/idle-variations.js';
import { createMassagePerson, staffRoles, familyMembers, families } from './family-massage-people.js';
import { staffPosts, postSpots } from './family-massage-posts.js';
import { familyMassageConfig } from './family-massage-config.js';

// People of Family Massage: two therapists (each at a mat), a tea server (at the tea counter; nobody pays here), and a pool of ten family members in four families of 2-3. Each staff member keeps a
// virtual post that follows its furniture (family-massage-posts.js), so they keep working when it is moved or turned.
// The visit flow (M3) is plugged in with `createVisits(context)`; it gets the hidden family actors and the staff, and
// drives staff poses through `setMode(name, mode)` (e.g. 'Therapist A' -> 'knead').
export function createFamilyMassageResidents(THREE, { scene, template, placement, stations, reducedMotion = () => false, audio = null, createVisits = null, doorPoint: door = null }) {
  const byId = new Map(stations.map(station => [station.id, station]));
  const rand = seededRandom(20267);
  const config = familyMassageConfig;
  const clampHome = home => {
    const { maxHalfWidth, minZ, maxZ } = template.arena;
    home.x = THREE.MathUtils.clamp(home.x, -maxHalfWidth + .4, maxHalfWidth - .4);
    home.z = THREE.MathUtils.clamp(home.z, minZ + .4, maxZ - .4);
    return home;
  };
  const toWorld = (furniture, [x, z]) => new THREE.Vector3(x, 0, z).applyQuaternion(furniture.object.quaternion).add(furniture.object.position);

  // Occasional idle gestures: own random stream per staff member, pause 7-14 s.
  let idleCount = 0;
  const staffIdle = name => createIdleVariations({ random: seededRandom(8300 + name.length * 29 + idleCount++ * 19), minGap: 7, maxGap: 14 });

  const staff = staffPosts.flatMap(def => {
    const furniture = byId.get(def.furniture), role = staffRoles.find(item => item.name === def.name);
    if (!furniture || !role) return [];
    const object = new THREE.Group();
    object.name = `Family Massage post ${def.name}`;
    scene.add(object);
    const post = { id: `${def.name}-post`, object, footprint: furniture.footprint, available: () => furniture.object.visible && furniture.available() };
    const spots = postSpots(furniture.footprint, def.sides);
    const person = createMassagePerson(THREE, role, { reducedMotion, role, idle: staffIdle(role.name) });
    person.bodyHeight = role.profile.body.height;
    person.speed = role.speed ?? config.staffSpeed;
    const home = clampHome(toWorld(furniture, spots[0]));
    Object.assign(person, { home: [home.x, home.z], yaw: furniture.object.rotation.y + (def.faceOut ? 0 : Math.PI) });
    const state = { mode: '' };
    const job = { kind: def.job, names: [def.name], approaches: spots, preferApproach: true, faceStation: true, seconds: Infinity, manual: true,
      onUpdate: activity => { activity.mode = state.mode; } };
    return [{ def, role, furniture, post, person, job, state }];
  });
  const syncPosts = () => {
    for (const { furniture, post } of staff) {
      post.object.position.copy(furniture.object.position);
      post.object.quaternion.copy(furniture.object.quaternion);
      post.object.updateMatrixWorld(true);
    }
  };
  syncPosts();

  // The family pool starts hidden at the door (the visit flow shows and walks them in).
  const doorPoint = door ? door.clone() : byId.get('door')?.object.position.clone() ?? new THREE.Vector3(-template.arena.maxHalfWidth + .62, 0, 2);
  const visitors = familyMembers.map(definition => {
    const person = createMassagePerson(THREE, definition, { reducedMotion });
    person.root.visible = false;
    // The visit loop walks visitors outside the room by script; their gait follows that distance too.
    const pose = person.pose;
    person.pose = (travel, ...rest) => { const extra = person.extraTravel || 0; person.extraTravel = 0; pose(travel + extra, ...rest); };
    return Object.assign(person, { home: [doorPoint.x, doorPoint.z], yaw: -Math.PI / 2, bodyHeight: definition.profile.body.height, child: !!definition.child, family: definition.family });
  });
  const familyActors = families.map(members => members.map(member => visitors[familyMembers.indexOf(member)]));

  const staffActors = staff.map(item => item.person);
  const actors = [...staffActors, ...visitors];
  const engine = createResidentEngine(THREE, {
    scene, template, placement, reducedMotion, actors, waypoints: [], stations: [], activities: {}, name: 'Family Massage Residents',
  });
  const visits = createVisits?.({ scene, engine, template, placement, stations, actors: visitors, families: familyActors, staff, staffActors, doorPoint, random: rand, reducedMotion, audio, config }) ?? null;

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
    actors: { staff: staffActors, visitors, families: familyActors },
    staff,
    visits,
    tapTargets: visits?.tapTargets ?? [],
    // Sets what a staff member does at its post: therapist 'knead' | 'press', server 'carry' | 'pour', greeter 'bow' | 'wave', or '' for idle.
    setMode(name, mode = '') {
      const item = staff.find(entry => entry.def.name === name);
      if (item) item.state.mode = mode;
    },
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
