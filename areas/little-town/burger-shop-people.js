import { createResidentPerson } from '../../core/room/resident-animations.js';
import { createIdleVariations, createRigRotator } from '../../core/humanoid/idle-variations.js';

// Humanoids for the Burger Shop: four kitchen staff, a waiter and ten visitors. All use the
// universal humanoid rig; the job and eating poses below are added on top of the shared walk and
// seated poses, in the same way the Home Decor residents extend theirs.
const outfit = (top, bottom, shoes = '#3f3a40') => ({
  top: { style: 't_shirt', color: top }, bottom: { style: 'trousers', color: bottom }, footwear: { style: 'shoes', color: shoes },
});
const profile = (id, body, skin, hair, hairColor, clothing, face = {}) => ({
  version: 1, id, body, skin: { color: skin }, hair: { style: hair, color: hairColor },
  face: { expression: 'smile', ...face }, clothing,
});

export const staffRoles = [
  { name: 'Grill Cook', station: 'grill-prep', job: 'grill', side: ['front', 'back', 'ends'],
    profile: profile('burger-grill-cook', { preset: 'muscular', height: 1.8, headSize: 1.06 }, '#A87052', 'buzz_cut', '#2b2429',
      outfit('#D1503F', '#4C514D'), { preset: 'square', facialHair: 'mustache', facialHairColor: '#2b2429' }) },
  { name: 'Cashier', station: 'cashier', job: 'register', side: ['back', 'ends'],
    profile: profile('burger-cashier', { preset: 'female', height: 1.66, headSize: 1.08 }, '#C58A64', 'ponytail', '#5a3a2a',
      outfit('#E8B84A', '#3D3A3F'), { preset: 'oval' }) },
  { name: 'Fries Cook', station: 'fries-station', job: 'fries', side: ['front', 'back', 'ends'],
    profile: profile('burger-fries-cook', { preset: 'slim', height: 1.74, headSize: 1.08 }, '#8D5A3F', 'short', '#1f1a1c',
      outfit('#D1503F', '#5b5f66'), { preset: 'round' }) },
  { name: 'Drinks Server', station: 'drink-machine', job: 'drinks', side: ['front', 'back', 'ends'],
    profile: profile('burger-drinks-server', { preset: 'normal', height: 1.7, headSize: 1.1 }, '#E0AC83', 'bun', '#8a5a3a',
      outfit('#E8B84A', '#3D3A3F'), { preset: 'oval' }) },
];

export const waiterProfile = {
  name: 'Waiter', radius: .26, speed: 1.35,
  profile: profile('burger-waiter', { preset: 'slim', height: 1.73, headSize: 1.1 }, '#D59A70', 'side_parted', '#3c2821',
    outfit('#4fa3a5', '#3D3A3F'), { preset: 'round' }),
};

export const visitorProfiles = [
  { name: 'Visitor 1', radius: .26, speed: 1.0, profile: profile('burger-visitor-1', { preset: 'normal', height: 1.78 }, '#A87052', 'side_parted', '#352724',
    { top: { style: 'long_sleeve_shirt', color: '#597D89' }, bottom: { style: 'trousers', color: '#4C514D' }, footwear: { style: 'shoes', color: '#B2805A' } }, { preset: 'square' }) },
  { name: 'Visitor 2', radius: .26, speed: .95, profile: profile('burger-visitor-2', { preset: 'female', height: 1.64, headSize: 1.08 }, '#AD7255', 'long', '#352724',
    { top: { style: 't_shirt', color: '#AB6D71' }, bottom: { style: 'shorts', color: '#586F79' }, footwear: { style: 'sandals', color: '#F1D9BB' } }) },
  { name: 'Visitor 3', radius: .22, speed: 1.05, profile: profile('burger-visitor-3', { preset: 'slim', height: 1.25, headSize: 1.25, shoulderWidth: .29, legLength: .87 }, '#C58A64', 'side_parted', '#463129',
    { top: { style: 't_shirt', color: '#4fa3a5' }, bottom: { style: 'shorts', color: '#748E78' }, footwear: { style: 'shoes', color: '#739ABC' } }, { preset: 'round' }) },
  { name: 'Visitor 4', radius: .26, speed: .9, profile: profile('burger-visitor-4', { preset: 'heavy', height: 1.76 }, '#E0AC83', 'short', '#7a5a3a',
    { top: { style: 'jacket', color: '#4B6FA5' }, bottom: { style: 'trousers', color: '#3D3A3F' }, footwear: { style: 'boots', color: '#342e34' } }, { preset: 'round', facialHair: 'beard', facialHairColor: '#7a5a3a' }) },
  { name: 'Visitor 5', radius: .26, speed: 1.0, profile: profile('burger-visitor-5', { preset: 'female', height: 1.7, headSize: 1.06 }, '#7A4B35', 'bun', '#1f1a1c',
    { top: { style: 'long_sleeve_shirt', color: '#76A85A' }, bottom: { style: 'trousers', color: '#586F79' }, footwear: { style: 'shoes', color: '#F3EAD6' } }, { preset: 'oval' }) },
  { name: 'Visitor 6', radius: .22, speed: 1.08, profile: profile('burger-visitor-6', { preset: 'slim', height: 1.32, headSize: 1.22, shoulderWidth: .3, legLength: .88 }, '#8D5A3F', 'ponytail', '#352724',
    { top: { style: 't_shirt', color: '#E36A56' }, bottom: { style: 'shorts', color: '#4C514D' }, footwear: { style: 'shoes', color: '#E8B84A' } }, { preset: 'round' }) },
  { name: 'Visitor 7', radius: .27, speed: .95, profile: profile('burger-visitor-7', { preset: 'muscular', height: 1.84, headSize: 1.04 }, '#6B4430', 'buzz_cut', '#1f1a1c',
    { top: { style: 'jacket', color: '#D1503F' }, bottom: { style: 'trousers', color: '#2f3a4a' }, footwear: { style: 'boots', color: '#4a3a30' } }, { preset: 'square', facialHair: 'mustache', facialHairColor: '#1f1a1c' }) },
  { name: 'Visitor 8', radius: .25, speed: 1.02, profile: profile('burger-visitor-8', { preset: 'slim', height: 1.68, headSize: 1.07 }, '#F0C8A0', 'long', '#C9A15A',
    { top: { style: 't_shirt', color: '#E8B84A' }, bottom: { style: 'trousers', color: '#7A8FB5' }, footwear: { style: 'sandals', color: '#C07A5A' } }, { preset: 'oval' }) },
  { name: 'Visitor 9', radius: .22, speed: 1.1, profile: profile('burger-visitor-9', { preset: 'normal', height: 1.22, headSize: 1.26, shoulderWidth: .28, legLength: .86 }, '#D79B73', 'short', '#2b2429',
    { top: { style: 't_shirt', color: '#F08A3C' }, bottom: { style: 'shorts', color: '#3F5E8C' }, footwear: { style: 'shoes', color: '#D1503F' } }, { preset: 'round' }) },
  { name: 'Visitor 10', radius: .28, speed: .85, profile: profile('burger-visitor-10', { preset: 'heavy', height: 1.62, headSize: 1.08 }, '#B9825F', 'bun', '#B8B2AE',
    { top: { style: 'long_sleeve_shirt', color: '#7C5BA6' }, bottom: { style: 'trousers', color: '#4C514D' }, footwear: { style: 'shoes', color: '#3f3a40' } }, { preset: 'round' }) },
];

// Adds a pose on top of the shared one (arms and head only).
function extendPose(actor, animate) {
  const pose = actor.pose;
  actor.pose = (...args) => {
    pose(...args);
    animate(args[4], args[1]);
  };
}

export function createBurgerShopPerson(THREE, definition, { child = false, reducedMotion = () => false, role, idle = null, idleBusy = null } = {}) {
  const person = createResidentPerson(THREE, definition.profile, { child });
  const joint = name => person.rig.joints.get(name);
  const rot = (name, x = 0, z = 0) => {
    const j = joint(name);
    j.rotation.x -= x;
    j.rotation.z += z;
  };
  // `wave(rate)` is 0 when motion is reduced so job poses hold still.
  const wave = (time, rate) => reducedMotion() ? 0 : Math.sin(time * rate);
  const jobs = {
    // Flips patties: right arm pushes forward and down, left hand steadies.
    grill(use) {
      const b = use.blend;
      rot('rightShoulder', (1.0 + .24 * wave(use.time, 3.2)) * b);
      rot('rightElbow', (.55 + .2 * wave(use.time, 3.2 + 1.6)) * b);
      rot('leftShoulder', .45 * b);
      rot('leftElbow', .5 * b);
      joint('head').rotation.x += .28 * b;
      joint('chest').rotation.x += .1 * b;
    },
    // Taps the register and glances toward the customer side.
    register(use) {
      const b = use.blend;
      rot('rightShoulder', (.95 + .06 * wave(use.time, 6)) * b);
      rot('rightElbow', (.95 + .1 * wave(use.time, 6)) * b);
      rot('leftShoulder', .35 * b);
      rot('leftElbow', .5 * b);
      joint('head').rotation.x += .14 * b;
      joint('head').rotation.y += .3 * wave(use.time, .9) * b;
    },
    // Shakes the fry basket with both hands.
    fries(use) {
      const b = use.blend;
      for (const side of ['left', 'right']) {
        rot(side + 'Shoulder', (1.05 + .13 * wave(use.time, 7)) * b);
        rot(side + 'Elbow', (.7 + .1 * wave(use.time, 7)) * b);
      }
      joint('head').rotation.x += .2 * b;
    },
    // Holds a cup under the dispenser and presses the lever.
    drinks(use) {
      const b = use.blend;
      rot('rightShoulder', 1.12 * b);
      rot('rightElbow', .85 * b);
      rot('leftShoulder', (.75 + .1 * wave(use.time, 2)) * b);
      rot('leftElbow', .55 * b);
      joint('head').rotation.x += .16 * b;
    },
    // Holds a bill out to the cashier.
    pay(use) {
      const b = use.blend;
      rot('rightShoulder', (1.25 + .06 * wave(use.time, 5)) * b);
      rot('rightElbow', .3 * b);
      rot('leftShoulder', .2 * b);
      joint('head').rotation.x += .1 * b;
    },
    // Visitors at a table: arms rest forward while they wait; while eating (use.eating) they lift a
    // hand to the mouth again and again.
    sit(use) {
      const b = use.blend;
      rot('leftShoulder', .55 * b);
      rot('leftElbow', .6 * b);
      const cycle = reducedMotion() || !use.eating ? 0 : (use.time % 2.4) / 2.4;
      const lift = cycle > .2 && cycle < .8 ? Math.sin((cycle - .2) / .6 * Math.PI) : 0;
      rot('rightShoulder', (.6 + .55 * lift) * b);
      rot('rightElbow', (.55 + .85 * lift) * b);
      joint('head').rotation.x += .05 * b + .08 * lift * b;
    },
  };
  // One-off reactions on top of the job pose, started with `person.root.userData.react(kind)`:
  // 'serve' reaches out with the right hand (a burger or cup is being put down) and 'no' shakes the
  // head and waves a hand (the shelf is full). Both are short and harmless; nothing else changes.
  const reactions = { serve: 1.1, no: 0.9, wave: 1.25, toss: 1.8, spin: 1.6, tummy: 1.6 };
  const playful = new Set(['wave', 'toss', 'spin', 'tummy']);
  // The patty and spatula are purely visual props, not stock or food orders.
  let patty, spatula;
  if (role?.job === 'grill') {
    const dark = new THREE.MeshLambertMaterial({ color: 0x6b3f2a });
    const steel = new THREE.MeshLambertMaterial({ color: 0xb9c2c8 });
    patty = new THREE.Mesh(new THREE.CylinderGeometry(.13, .13, .055, 14), dark);
    patty.name = 'Tossed patty'; patty.visible = false; person.visual.add(patty);
    spatula = new THREE.Group(); spatula.name = 'Cook spatula'; spatula.visible = false;
    const handle = new THREE.Mesh(new THREE.BoxGeometry(.035, .035, .25), dark);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(.16, .025, .17), steel);
    blade.position.z = .18; spatula.add(handle, blade);
    person.rig.sockets.get('rightHand').add(spatula);
  }
  const handPoint = new THREE.Vector3();
  const neutralYaw = person.visual.rotation.y;
  let reaction = null;
  const resetReact = () => {
    reaction = null; person.visual.rotation.y = neutralYaw;
    if (patty) patty.visible = spatula.visible = false;
  };
  const react = kind => {
    if (!reactions[kind] || (reaction && playful.has(reaction.kind))) return;
    reaction = { kind, time: 0, length: reactions[kind] };
  };
  function reactPose(dt) {
    if (!reaction) return;
    reaction.time += dt;
    const t = Math.min(1, reaction.time / reaction.length), env = Math.sin(Math.PI * t);
    if (!reducedMotion()) {
      if (reaction.kind === 'serve') {
        rot('rightShoulder', .55 * env);
        rot('rightElbow', -.35 * env);
        joint('head').rotation.x += .1 * env;
      } else if (reaction.kind === 'toss') {
        rot('rightShoulder', .6 * env);
        rot('rightElbow', .45 * env);
        joint('head').rotation.x -= .22 * env;
      } else if (reaction.kind === 'spin') {
        person.visual.rotation.y = neutralYaw + Math.PI * 2 * (t * t * (3 - 2 * t));
        joint('head').rotation.z += .12 * env;
      } else if (reaction.kind === 'tummy') {
        rot('leftShoulder', .75 * env, .15 * env);
        rot('leftElbow', (.8 + .25 * Math.sin(t * 22)) * env);
        rot('rightShoulder', .65 * env, -.15 * env);
        rot('rightElbow', .65 * env);
        joint('head').rotation.x += .13 * env;
      } else if (reaction.kind === 'wave') {
        rot('leftShoulder', 1.65 * env, -.6 * env);
        rot('leftElbow', (.95 + .25 * Math.sin(t * 24)) * env);
        joint('head').rotation.z += .14 * env;
      } else {
        joint('head').rotation.y += Math.sin(t * 22) * .38 * env;
        rot('leftShoulder', .9 * env);
        rot('leftElbow', .6 * env);
      }
    }
    if (reaction.kind === 'toss' && patty) {
      spatula.visible = patty.visible = true;
      spatula.children[1].getWorldPosition(handPoint);
      person.visual.worldToLocal(handPoint);
      patty.position.copy(handPoint);
      patty.position.y += .04 + (reducedMotion() ? 0 : .76 * Math.sin(Math.PI * t));
      patty.rotation.x = reducedMotion() ? 0 : Math.PI * 2 * t;
    }
    if (t >= 1) resetReact();
  }
  // Staff only: now and then a short idle gesture (core/humanoid/idle-variations.js) on top of the job.
  // It waits while the staff member walks, reacts to a serve, or motion is reduced.
  const idleRig = idle && createRigRotator(person.rig);
  extendPose(person, (use, dt = 0) => {
    const run = use && jobs[use.kind];
    if (idle) idle.update(dt, { busy: (idleBusy ? idleBusy(use) : !run) || !!reaction || reducedMotion() });
    if (run && use.blend > 0) run(idle ? { ...use, blend: use.blend * idle.jobBlend() } : use);
    if (person.root.userData.carrying) {
      for (const side of ['left', 'right']) {
        rot(side + 'Shoulder', .85);
        rot(side + 'Elbow', .85);
      }
    }
    reactPose(dt);
    if (definition.name === 'Waiter') {
      const tray = person.root.getObjectByName('Waiter tray');
      if (tray) tray.visible = !!person.root.userData.carrying || reaction?.kind === 'spin';
    }
    if (idle && !reducedMotion()) idle.pose(idleRig);
  });
  person.root.userData.react = react;
  person.root.userData.resetReaction = resetReact;
  person.root.userData.playReact = () => react(role?.job === 'grill' ? 'toss' : definition.name === 'Waiter' ? 'spin' : role ? 'wave' : 'tummy');
  person.reacting = () => !!reaction;
  return { ...person, name: definition.name, radius: definition.radius ?? .27, speed: definition.speed ?? .9, delay: 0, role };
}
