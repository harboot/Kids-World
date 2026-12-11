import { createAnimalNavigator } from '../../core/animal-navigation.js';
import { createAnimalMotion } from '../../core/animal-motion.js';
import { addGroup } from '../../core/geometry.js';
import { seededRandom } from '../../core/random.js';
import { createBrunoModel, createMimiModel, createBeeModel } from './bears-tree-home-characters.js';

const sceneId = 'bears-tree-home';
export const yardFrontZ = 4.0, yardBackZ = -5.9;

// Bruno and Mimi stroll through the yard, go round whatever the child has put down, and visit
// things to look at. The bees buzz around the daisies and the hives and follow them when moved.
export function createYardActors(THREE, { scene, kit, ground, template, yard, reducedMotion = () => false }) {
  const { placement, roots } = yard, rand = seededRandom(9041);
  const bruno = createBrunoModel(THREE, { parent: scene, kit }), mimi = createMimiModel(THREE, { parent: scene, kit });
  const make = (id, model, props) => ({ id, model, root: model.root, radius: .34, path: [], moving: false, blocked: 0, reroute: 0, passGoal: null,
    phase: 0, mode: 'idle', timer: 1, action: null, actionTime: 0, last: '', ...props });
  const actors = [make('bruno', bruno, { speed: 1.25, home: [0, -5.3] }), make('mimi', mimi, { speed: 1.9, radius: .3, home: [-3.4, 1.8] })];
  const { minZ, maxHalfWidth } = template.arena;
  const arenaContains = (x, z, r) => z >= minZ + r && Math.abs(x) <= template.horizontalLimit(z) - r;
  const contains = (x, z, r) => z >= yardBackZ + r && z <= yardFrontZ - r;
  const nav = createAnimalNavigator(THREE, { boundary: [[-maxHalfWidth, yardBackZ], [maxHalfWidth, yardBackZ], [maxHalfWidth, yardFrontZ], [-maxHalfWidth, yardFrontZ]],
    contains, heightAt: ground, collision: placement, actors, arenaContains, step: .5 });
  const motion = createAnimalMotion({ nav, heightAt: ground, turnRate: 6, stuckSeconds: .6 });
  const place = a => { const [x, z] = a.home; a.root.position.set(x, ground(x, z), z); a.root.rotation.y = 0; a.path = []; a.mode = 'idle'; a.timer = 1 + a.id.length * .1; a.action = null; a.moving = false; };
  actors.forEach(place);

  // Things worth walking to: [item id, action, stand-off distance].
  const interests = {
    bruno: [['daisy-bed', 'sniff', 1.55], ['beehive-1', 'look', 1.0], ['beehive-2', 'look', 1.0], ['apple-tree', 'look', 1.0], ['pumpkin-1', 'sniff', .85], ['pumpkin-2', 'sniff', .85],
      ['sundial', 'look', .9], ['lantern', 'look', .8], ['wooden-chair', 'look', .9], ['berry-bush', 'sniff', 1.0], ['bucket', 'look', .8], ['gate', 'look', 1.1]],
    mimi: [['daisy-bed', 'sniff', 1.4], ['pumpkin-1', 'sniff', .8], ['berry-bush', 'sniff', .95], ['bucket', 'look', .7], ['sundial', 'look', .8]],
  };
  const goalAround = (a, center, distance) => {
    const base = Math.atan2(a.root.position.x - center.x, a.root.position.z - center.z);
    for (let i = 0; i < 14; i++) {
      const angle = base + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI / 7, x = center.x + Math.sin(angle) * distance, z = center.z + Math.cos(angle) * distance;
      if (nav.clear(a, x, z, true)) return { x, z };
    }
    return null;
  };
  function choose(a) {
    const near = actors.find(o => o !== a), list = interests[a.id].filter(([id]) => roots.get(id)?.visible && id !== a.last);
    const roll = rand();
    let goal = null, action = 'idle', face = null;
    if (a.id === 'mimi' && roll < .35 && near.root.visible) { goal = goalAround(a, near.root.position, 1.5); action = 'look'; face = near.root.position; }
    else if (roll < .8 && list.length) {
      const [id, kind, distance] = list[Math.floor(rand() * list.length)], object = roots.get(id);
      a.last = id; goal = goalAround(a, object.position, distance); action = kind; face = object.position;
    }
    if (!goal) for (let i = 0; i < 8 && !goal; i++) { // a stroll along the yard
      const x = (rand() * 2 - 1) * 6, z = yardBackZ + .6 + rand() * (yardFrontZ - yardBackZ - 1.2);
      if (nav.clear(a, x, z, true)) goal = { x, z };
    }
    if (!goal) { a.timer = 1.5; return; }
    a.path = nav.route(a, goal, { dynamic: true });
    if (!a.path.length) { a.timer = 1; return; }
    a.pending = { action, face: face ? { x: face.x, z: face.z } : null }; a.mode = 'walk';
  }
  // The door: Bruno walks to the front step and goes in, or comes out again. `doorOpen` tells the door to swing.
  const brunoActor = actors[0], doorSpot = { x: 0, z: -5.6 };
  function enterHouse(done) {
    const a = brunoActor;
    if (a.mode === 'inside' || a.pending?.action === 'enter' && a.mode === 'walk') return false;
    a.path = nav.route(a, doorSpot, { dynamic: true });
    if (!a.path.length) a.path = [{ ...doorSpot }];
    a.pending = { action: 'enter', face: null, done }; a.mode = 'walk'; a.action = null;
    return true;
  }
  function leaveHouse() {
    const a = brunoActor;
    if (a.mode !== 'inside') return false;
    a.root.position.set(doorSpot.x, ground(doorSpot.x, doorSpot.z), doorSpot.z); a.root.rotation.y = Math.PI * 0 + .0; a.root.visible = true;
    a.mode = 'idle'; a.timer = 1.2; a.doorHold = 1.2; a.action = null;
    return true;
  }
  const doorOpen = () => brunoActor.doorHold > 0 || (brunoActor.mode === 'walk' && brunoActor.pending?.action === 'enter' && Math.hypot(brunoActor.root.position.x - doorSpot.x, brunoActor.root.position.z - doorSpot.z) < 1.6);
  function startAction(a, name, seconds = 2.4) { a.mode = 'act'; a.action = name; a.actionTime = 0; a.duration = seconds; a.moving = false; }

  function pose(a, dt) {
    const { model } = a, calm = reducedMotion() ? .4 : 1, t = a.actionTime;
    a.phase += dt * (a.moving ? a.speed * (a.id === 'bruno' ? 3.4 : 5.2) : 0);
    const y = ground(a.root.position.x, a.root.position.z);
    if (a.id === 'bruno') {
      const swing = a.moving ? Math.sin(a.phase) : 0, rest = a.action === 'wave' || a.action === 'hug';
      model.legs[0].rotation.x = swing * .55 * calm; model.legs[1].rotation.x = -swing * .55 * calm;
      model.arms[0].rotation.set(-swing * .4 * calm, 0, rest ? -2.5 : -.06); model.arms[1].rotation.set(swing * .4 * calm, 0, rest ? 2.5 + Math.sin(t * 11) * .3 * calm : .06);
      model.body.position.y = .66 + Math.abs(swing) * .035 * calm; model.body.rotation.x = 0; model.head.rotation.set(0, 0, 0);
      if (a.action === 'sniff') { model.body.rotation.x = .22; model.head.rotation.x = .5 + Math.sin(t * 6) * .1 * calm; }
      else if (a.action === 'look') model.head.rotation.y = Math.sin(t * 1.6) * .6 * calm;
      else if (a.action === 'wave') model.head.rotation.z = Math.sin(t * 5) * .08 * calm;
      a.root.position.y = y;
    } else {
      const hopping = a.moving ? Math.abs(Math.sin(a.phase)) * .16 * calm : 0, spin = a.action === 'spin' ? Math.min(1, t / a.duration) : 0;
      a.root.position.y = y + hopping + (a.action === 'spin' ? Math.abs(Math.sin(spin * Math.PI * 3)) * .4 * calm : 0);
      model.body.rotation.x = a.moving ? -Math.cos(a.phase) * .12 : 0;
      model.head.rotation.x = a.action === 'sniff' ? .35 + Math.sin(t * 9) * .1 * calm : 0;
      model.ears.forEach((ear, i) => { ear.rotation.z = (i ? 1 : -1) * (.16 + Math.sin(t * 3 + i) * .05 * calm); });
      if (a.action === 'spin') a.root.rotation.y += dt * 9;
    }
  }
  function update(dt) {
    for (const a of actors) {
      a.doorHold = Math.max(0, (a.doorHold ?? 0) - dt);
      if (a.mode === 'inside') {
        a.timer -= dt;
        if (a.timer <= 0) leaveHouse();
        continue;
      }
      if (!a.root.visible) continue;
      if (a.mode === 'idle') { a.moving = false; a.timer -= dt; if (a.timer <= 0) choose(a); }
      else if (a.mode === 'walk') {
        if (motion.followRoute(a, dt)) {
          const { action, face } = a.pending ?? {};
          if (face) a.root.rotation.y = Math.atan2(face.x - a.root.position.x, face.z - a.root.position.z);
          a.moving = false;
          if (action === 'enter') { a.root.visible = false; a.mode = 'inside'; a.timer = 3.5; a.doorHold = 1.1; a.pending.done?.(); continue; }
          if (action && action !== 'idle') startAction(a, action, 2 + rand() * 1.4); else { a.mode = 'idle'; a.timer = 1 + rand() * 2; }
        }
      } else if (a.mode === 'act') {
        a.actionTime += dt;
        if (a.actionTime >= a.duration) { a.mode = 'idle'; a.action = null; a.timer = 1.2 + rand() * 2.4; }
      }
      pose(a, dt);
    }
    updateBees(dt);
  }

  // Bees: two circle the daisy bed, the rest the hives; they follow the items when moved.
  const bees = Array.from({ length: 6 }, (_, i) => {
    const bee = createBeeModel(THREE, { parent: scene, kit });
    return { ...bee, center: i < 2 ? 'daisy-bed' : 'beehive-' + (i - 1), angle: i * 1.7, radius: .55 + (i % 3) * .22, speed: 1.4 + (i % 4) * .25, lift: .75 + (i % 3) * .15, phase: i };
  });
  let clock = 0, excited = 0;
  function updateBees(dt) {
    clock += dt; excited = Math.max(0, excited - dt);
    for (const b of bees) {
      const c = roots.get(b.center), at = c?.visible ? c.position : null;
      b.root.visible = !!at;
      if (!at) continue;
      b.angle += dt * b.speed * (reducedMotion() ? .4 : 1) * (excited > 0 ? 2.6 : 1);
      const x = at.x + Math.cos(b.angle) * b.radius, z = at.z + Math.sin(b.angle) * b.radius;
      b.root.position.set(x, ground(x, z) + b.lift + Math.sin(clock * 3 + b.phase) * .08, z);
      b.root.rotation.y = -b.angle;
      b.wings.forEach((w, j) => { w.rotation.z = (j ? 1 : -1) * (.4 + Math.sin(clock * 55 + b.phase) * .45); });
    }
  }

  const tapTargets = actors.map(a => ({ id: 'tap-' + a.id, sceneId, object: a.root, silent: true,
    onTap() {
      if (!a.root.visible || a.action === 'wave' || a.action === 'spin') return false;
      a.path = []; startAction(a, a.id === 'bruno' ? 'wave' : 'spin', a.id === 'bruno' ? 2.2 : 1.4); return true;
    } }));
  return {
    bruno, mimi, bees, actors, tapTargets, update, startAction, enterHouse, leaveHouse, doorOpen,
    get brunoInside() { return brunoActor.mode === 'inside'; }, excite(seconds) { excited = Math.max(excited, seconds); },
    reset() { actors.forEach(a => { a.root.visible = true; a.doorHold = 0; place(a); }); excited = 0; },
    captureState() { return {}; }, restoreState() {},
  };
}
