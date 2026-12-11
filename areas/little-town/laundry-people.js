import { createBurgerShopPerson } from './burger-shop-people.js';

// People of the Laundry, all universal humanoids made with the Burger Shop person builder (walk and 'sit' come from
// there). Two staff in sky-blue aprons-and-shirts: an Attendant who sorts the laundry cart and a Helper who restocks the
// detergent shelf. Eight customers who come one by one (four children, four adults) in ordinary clothes. Poses added
// here (use.kind, use.mode):
//   'attendant' sorting clothes in the cart with both hands, 'restocker' tidying bottles on the shelf (one arm up)
//   'carry'     holding a laundry basket out in front (customers walking in with their dirty clothes)
//   'iron'      customer at the iron table pushing the iron back and forth with the right hand
//   'show'      customer holding the clean clothes up high with both hands (the happy moment at the end)
const outfit = (top, bottom, shoes = '#3f3a40', topStyle = 't_shirt', bottomStyle = 'trousers') => ({
  top: { style: topStyle, color: top }, bottom: { style: bottomStyle, color: bottom }, footwear: { style: 'shoes', color: shoes },
});
const profile = (id, body, skin, hair, hairColor, clothing, face = {}) => ({
  version: 1, id, body, skin: { color: skin }, hair: { style: hair, color: hairColor },
  face: { expression: 'smile', ...face }, clothing,
});

export const staffRoles = [
  { name: 'Attendant', job: 'attendant', speed: .9,
    profile: profile('laundry-attendant', { preset: 'normal', height: 1.72, headSize: 1.07 }, '#C58A64', 'short', '#2b2429', outfit('#5aa7d6', '#3d4650', '#f7fafc', 'long_sleeve_shirt'), { preset: 'square' }) },
  { name: 'Helper', job: 'restocker', speed: .9,
    profile: profile('laundry-helper', { preset: 'female', height: 1.64, headSize: 1.08 }, '#F0C8A0', 'ponytail', '#7a4a2e', outfit('#f4c95d', '#3F5E8C', '#f7fafc', 'long_sleeve_shirt'), { preset: 'round' }) },
];

// The eight customers; each comes alone with one basket of dirty clothes.
export const customers = [
  { name: 'Customer 1', child: false, radius: .26, speed: 1.0, profile: profile('laundry-c1', { preset: 'female', height: 1.66, headSize: 1.08 }, '#AD7255', 'bun', '#352724', outfit('#E36A56', '#586F79', '#F1D9BB', 'long_sleeve_shirt'), { preset: 'oval' }) },
  { name: 'Customer 2', child: true, radius: .22, speed: 1.05, profile: profile('laundry-c2', { preset: 'slim', height: 1.25, headSize: 1.25, shoulderWidth: .29, legLength: .87 }, '#C58A64', 'ponytail', '#463129', outfit('#f08aa3', '#748E78', '#739ABC', 't_shirt', 'shorts'), { preset: 'round' }) },
  { name: 'Customer 3', child: false, radius: .27, speed: .92, profile: profile('laundry-c3', { preset: 'heavy', height: 1.78 }, '#E0AC83', 'buzz_cut', '#7a5a3a', outfit('#4B6FA5', '#3D3A3F', '#342e34', 'jacket'), { preset: 'round', facialHair: 'beard', facialHairColor: '#7a5a3a' }) },
  { name: 'Customer 4', child: true, radius: .22, speed: 1.08, profile: profile('laundry-c4', { preset: 'slim', height: 1.32, headSize: 1.22, shoulderWidth: .3, legLength: .88 }, '#8D5A3F', 'buzz_cut', '#352724', outfit('#E8B84A', '#4C514D', '#E36A56', 't_shirt', 'shorts'), { preset: 'round' }) },
  { name: 'Customer 5', child: false, radius: .25, speed: .88, profile: profile('laundry-c5', { preset: 'normal', height: 1.6, headSize: 1.08 }, '#F0C8A0', 'bun', '#B8B2AE', outfit('#7C5BA6', '#4C514D', '#3f3a40', 'long_sleeve_shirt'), { preset: 'round' }) },
  { name: 'Customer 6', child: true, radius: .22, speed: 1.1, profile: profile('laundry-c6', { preset: 'normal', height: 1.2, headSize: 1.26, shoulderWidth: .28, legLength: .86 }, '#D79B73', 'short', '#2b2429', outfit('#F08A3C', '#3F5E8C', '#D1503F', 't_shirt', 'shorts'), { preset: 'round' }) },
  { name: 'Customer 7', child: false, radius: .26, speed: 1.0, profile: profile('laundry-c7', { preset: 'normal', height: 1.8 }, '#A87052', 'side_parted', '#352724', outfit('#597D89', '#4C514D', '#B2805A', 'long_sleeve_shirt'), { preset: 'square' }) },
  { name: 'Customer 8', child: true, radius: .23, speed: 1.02, profile: profile('laundry-c8', { preset: 'slim', height: 1.3, headSize: 1.24, shoulderWidth: .29, legLength: .87 }, '#B9825F', 'long', '#1f1a1c', outfit('#76A85A', '#748E78', '#F3EAD6', 't_shirt', 'shorts'), { preset: 'round' }) },
];

export function createLaundryPerson(THREE, definition, { reducedMotion = () => false, role, idle = null } = {}) {
  const person = createBurgerShopPerson(THREE, definition, {
    child: !!definition.child, reducedMotion, role, idle,
    idleBusy: use => !use || !['attendant', 'restocker'].includes(use.kind),
  });
  const joint = name => person.rig.joints.get(name);
  const rot = (name, x = 0, z = 0) => { const j = joint(name); j.rotation.x -= x; j.rotation.z += z; };
  const wave = (time, rate) => reducedMotion() ? 0 : Math.sin(time * rate);

  const poses = {
    // Both hands sort clothes in the cart, head bent over it.
    attendant(use) {
      const b = use.blend, swing = wave(use.time, 3.4);
      rot('rightShoulder', (.95 + .16 * swing) * b);
      rot('rightElbow', (.8 - .2 * swing) * b);
      rot('leftShoulder', (.95 - .16 * swing) * b);
      rot('leftElbow', (.8 + .2 * swing) * b);
      joint('head').rotation.x += .3 * b;
      joint('chest').rotation.x += .12 * b;
    },
    // One arm reaches up to the shelf and moves a bottle, the other hangs; the head follows the hand.
    restocker(use) {
      const b = use.blend, move = wave(use.time, 2.6);
      rot('rightShoulder', (1.6 + .18 * move) * b);
      rot('rightElbow', (.5 + .2 * move) * b);
      rot('leftShoulder', .3 * b);
      rot('leftElbow', .4 * b);
      joint('head').rotation.x -= .1 * b;
      joint('head').rotation.y += .12 * move * b;
    },
    // A basket held out in front with both hands.
    carry(use) {
      const b = use.blend;
      for (const side of ['left', 'right']) {
        rot(side + 'Shoulder', .85 * b);
        rot(side + 'Elbow', 1.2 * b);
      }
      joint('head').rotation.x += .1 * b;
    },
    // The right hand pushes the iron forward and back along the board; the left hand holds the cloth.
    iron(use) {
      const b = use.blend, push = wave(use.time, 3.6);
      rot('rightShoulder', (.9 + .25 * push) * b);
      rot('rightElbow', (.75 - .35 * push) * b);
      rot('leftShoulder', .4 * b);
      rot('leftElbow', .7 * b);
      joint('chest').rotation.x += .14 * b;
      joint('head').rotation.x += .26 * b;
    },
    // Both arms up, holding the clean clothes high; a little happy sway.
    show(use) {
      const b = use.blend, sway = wave(use.time, 4.2);
      for (const side of ['left', 'right']) {
        rot(side + 'Shoulder', (2.35 + .12 * sway) * b);
        rot(side + 'Elbow', .25 * b);
      }
      joint('head').rotation.x -= .12 * b;
      joint('chest').rotation.z += .04 * sway * b;
    },
  };
  const pose = person.pose;
  person.pose = (...args) => {
    pose(...args);
    const use = args[4];
    if (use && use.blend > 0 && poses[use.kind]) poses[use.kind](use);
  };
  return person;
}
