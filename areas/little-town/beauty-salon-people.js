import { createResidentPerson } from '../../core/room/resident-animations.js';
import { createBurgerShopPerson } from './burger-shop-people.js';
import { hairStyles } from './beauty-salon-items.js';

// People of the Beauty Salon, all universal humanoids made with the Burger Shop person builder (walk, 'sit' and
// 'pay' poses come from there). Five staff: two hairdressers, each with one assistant, and a cashier at the
// reception desk. Ten customers with clearly different looks: five adults and five children, so a child can arrive
// with a parent. Poses added here:
//   'stylist' / 'assistant'  use.mode 'wash' (lathers the hair), 'comb', 'style' (hands up at the hair) or 'help'
//   'salon'  customer in a swivel chair; use.mode 'smile' looks in the mirror with a hand at the cheek
//   'wash'   customer leaning back in the hair-wash chair
// A customer can also change hair (`setHairStyle`), wear an accessory, and have foam or puffed-up hair.
const outfit = (top, bottom, shoes = '#f4f0f2', topStyle = 't_shirt', bottomStyle = 'trousers') => ({
  top: { style: topStyle, color: top }, bottom: { style: bottomStyle, color: bottom }, footwear: { style: 'shoes', color: shoes },
});
const profile = (id, body, skin, hair, hairColor, clothing, face = {}) => ({
  version: 1, id, body, skin: { color: skin }, hair: { style: hair, color: hairColor },
  face: { expression: 'smile', ...face }, clothing,
});

export const staffRoles = [
  { name: 'Hairdresser A', chair: 'swivel-chair-a', job: 'stylist', side: ['ends', 'back', 'front'],
    profile: profile('salon-hairdresser-a', { preset: 'female', height: 1.68, headSize: 1.08 }, '#C58A64', 'long', '#2b2429',
      outfit('#e8789a', '#3d3a3f', '#f8cfdc', 'jacket'), { preset: 'oval' }) },
  { name: 'Assistant A', chair: 'swivel-chair-a', job: 'assistant', side: ['ends', 'back', 'front'], flip: true,
    profile: profile('salon-assistant-a', { preset: 'slim', height: 1.72, headSize: 1.07 }, '#F0C8A0', 'short', '#7a5a3a',
      outfit('#b7a0dc', '#fbf7f5'), { preset: 'round' }) },
  { name: 'Hairdresser B', chair: 'swivel-chair-b', job: 'stylist', side: ['ends', 'back', 'front'],
    profile: profile('salon-hairdresser-b', { preset: 'normal', height: 1.78, headSize: 1.06 }, '#8D5A3F', 'side_parted', '#1f1a1c',
      outfit('#e8789a', '#3d3a3f', '#f8cfdc', 'jacket'), { preset: 'square', facialHair: 'mustache', facialHairColor: '#1f1a1c' }) },
  { name: 'Assistant B', chair: 'swivel-chair-b', job: 'assistant', side: ['ends', 'back', 'front'], flip: true,
    profile: profile('salon-assistant-b', { preset: 'female', height: 1.64, headSize: 1.08 }, '#E0AC83', 'ponytail', '#C9A15A',
      outfit('#a9dfc9', '#fbf7f5'), { preset: 'oval' }) },
];

// The fifth staff member: the cashier behind the reception desk (the shared 'register' job pose and 'serve' reaction).
export const cashierRole = { name: 'Cashier', station: 'reception-desk', job: 'register', side: ['back'],
  profile: profile('salon-cashier', { preset: 'female', height: 1.66, headSize: 1.08 }, '#AD7255', 'bun', '#3b2a22',
    outfit('#f4c95d', '#3d3a3f', '#f4f0f2', 'jacket'), { preset: 'oval' }) };

export const customerProfiles = [
  { name: 'Customer 1', child: false, radius: .26, speed: 1.0, profile: profile('salon-customer-1', { preset: 'normal', height: 1.78 }, '#A87052', 'short', '#352724',
    outfit('#597D89', '#4C514D', '#B2805A', 'long_sleeve_shirt'), { preset: 'square' }) },
  { name: 'Customer 2', child: true, radius: .22, speed: 1.05, profile: profile('salon-customer-2', { preset: 'slim', height: 1.25, headSize: 1.25, shoulderWidth: .29, legLength: .87 }, '#C58A64', 'side_parted', '#463129',
    outfit('#f08aa3', '#748E78', '#739ABC', 't_shirt', 'shorts'), { preset: 'round' }) },
  { name: 'Customer 3', child: false, radius: .26, speed: .95, profile: profile('salon-customer-3', { preset: 'female', height: 1.66, headSize: 1.08 }, '#AD7255', 'bun', '#352724',
    outfit('#AB6D71', '#586F79', '#F1D9BB')) },
  { name: 'Customer 4', child: true, radius: .22, speed: 1.08, profile: profile('salon-customer-4', { preset: 'slim', height: 1.32, headSize: 1.22, shoulderWidth: .3, legLength: .88 }, '#8D5A3F', 'buzz_cut', '#352724',
    outfit('#E8B84A', '#4C514D', '#E36A56', 't_shirt', 'shorts'), { preset: 'round' }) },
  { name: 'Customer 5', child: false, radius: .28, speed: .88, profile: profile('salon-customer-5', { preset: 'heavy', height: 1.76 }, '#E0AC83', 'buzz_cut', '#7a5a3a',
    outfit('#4B6FA5', '#3D3A3F', '#342e34', 'jacket'), { preset: 'round', facialHair: 'beard', facialHairColor: '#7a5a3a' }) },
  { name: 'Customer 6', child: false, radius: .26, speed: 1.0, profile: profile('salon-customer-6', { preset: 'female', height: 1.7, headSize: 1.06 }, '#7A4B35', 'ponytail', '#1f1a1c',
    outfit('#76A85A', '#586F79', '#F3EAD6', 'long_sleeve_shirt'), { preset: 'oval' }) },
  { name: 'Customer 7', child: true, radius: .22, speed: 1.1, profile: profile('salon-customer-7', { preset: 'normal', height: 1.2, headSize: 1.26, shoulderWidth: .28, legLength: .86 }, '#D79B73', 'short', '#2b2429',
    outfit('#F08A3C', '#3F5E8C', '#D1503F', 't_shirt', 'shorts'), { preset: 'round' }) },
  { name: 'Customer 8', child: false, radius: .25, speed: 1.02, profile: profile('salon-customer-8', { preset: 'slim', height: 1.68, headSize: 1.07 }, '#F0C8A0', 'side_parted', '#C9A15A',
    outfit('#E8B84A', '#7A8FB5', '#C07A5A'), { preset: 'oval' }) },
  { name: 'Customer 9', child: true, radius: .23, speed: 1.02, profile: profile('salon-customer-9', { preset: 'normal', height: 1.36, headSize: 1.2, shoulderWidth: .3, legLength: .88 }, '#F0C8A0', 'long', '#C9A15A',
    outfit('#7C5BA6', '#7A8FB5', '#C07A5A', 't_shirt', 'shorts'), { preset: 'oval' }) },
  { name: 'Customer 10', child: false, radius: .28, speed: .85, profile: profile('salon-customer-10', { preset: 'heavy', height: 1.62, headSize: 1.08 }, '#B9825F', 'short', '#B8B2AE',
    outfit('#7C5BA6', '#4C514D', '#3f3a40', 'long_sleeve_shirt'), { preset: 'round' }) },
];

export function createSalonPerson(THREE, definition, { reducedMotion = () => false, role } = {}) {
  const person = createBurgerShopPerson(THREE, definition, { child: !!definition.child, reducedMotion, role });
  const joint = name => person.rig.joints.get(name);
  const rot = (name, x = 0, z = 0) => { const j = joint(name); j.rotation.x -= x; j.rotation.z += z; };
  const wave = (time, rate) => reducedMotion() ? 0 : Math.sin(time * rate);
  const poses = {
    // Hairdresser: hands folded; 'wash' lathers with both hands, 'comb' holds one hand up at the hair, 'style' lifts both.
    stylist(use) {
      const b = use.blend, mode = use.mode;
      const wash = mode === 'wash' ? 1 : 0, comb = mode === 'comb' ? 1 : 0, style = mode === 'style' ? 1 : 0, work = wash || comb || style ? 1 : 0;
      rot('rightShoulder', (.5 + .35 * wash + 1.05 * comb + .95 * style + .12 * wave(use.time, 6) * (wash + style) + .16 * wave(use.time, 4.5) * comb) * b);
      rot('rightElbow', (.9 - .3 * wash - .1 * comb) * b);
      rot('leftShoulder', (.5 + .3 * wash + .15 * comb + .9 * style + .1 * wave(use.time, 5.5) * (wash + style)) * b);
      rot('leftElbow', (.9 - .25 * wash) * b);
      joint('head').rotation.x += (.08 + .22 * work) * b;
      joint('chest').rotation.x += .12 * wash * b;
    },
    // Assistant: hands a tool (arm out) while the hairdresser works, otherwise hands clasped.
    assistant(use) {
      const b = use.blend, help = use.mode === 'help' ? 1 : 0;
      rot('rightShoulder', (.45 + .8 * help + .1 * wave(use.time, 3) * help) * b);
      rot('rightElbow', (.9 - .3 * help) * b);
      rot('leftShoulder', .45 * b);
      rot('leftElbow', .9 * b);
      joint('head').rotation.x += (.05 + .12 * help) * b;
    },
    // Customer in a swivel chair: hands rest on the arms; looking in the mirror a hand touches the cheek and the head sways.
    salon(use) {
      const b = use.blend, mirror = use.mode === 'smile' ? 1 : 0;
      rot('leftShoulder', .45 * b);
      rot('leftElbow', .6 * b);
      rot('rightShoulder', (.45 + .75 * mirror) * b);
      rot('rightElbow', (.6 + 1.0 * mirror) * b);
      joint('head').rotation.y += .22 * mirror * wave(use.time, 2) * b;
      joint('head').rotation.x -= .05 * mirror * b;
    },
    // Customer leaning back in the hair-wash chair, hands resting on the lap.
    wash(use) {
      const b = use.blend;
      joint('chest').rotation.x -= .34 * b;
      joint('head').rotation.x -= .42 * b;
      rot('leftShoulder', .5 * b);
      rot('leftElbow', .7 * b);
      rot('rightShoulder', .5 * b);
      rot('rightElbow', .7 * b);
    },
  };
  const pose = person.pose;
  person.pose = (...args) => {
    pose(...args);
    const use = args[4];
    if (use && use.blend > 0 && poses[use.kind]) poses[use.kind](use);
  };

  // Hair: the first style is built in; another style is built once (a second, hidden humanoid) and its hair
  // pieces move over to this head. Hair is made of pieces of the `head` joint, so they line up exactly.
  const head = joint('head');
  const isHair = mesh => mesh.userData.humanoidPart === 'hair';
  const base = { style: definition.profile.hair.style, meshes: person.rig.meshes.filter(isHair) };
  const variants = new Map([[base.style, base.meshes]]);
  const restScale = new Map(base.meshes.map(mesh => [mesh, mesh.scale.clone()]));
  let hair = base.meshes, style = base.style, puff = 0;
  function meshesOf(name) {
    if (!variants.has(name)) {
      const other = createResidentPerson(THREE, { ...definition.profile, hair: { ...definition.profile.hair, style: name } }, { child: !!definition.child });
      const meshes = other.rig.meshes.filter(isHair);
      for (const mesh of meshes) { mesh.removeFromParent(); restScale.set(mesh, mesh.scale.clone()); }
      variants.set(name, meshes);
    }
    return variants.get(name);
  }
  function applyPuff() {
    for (const mesh of hair) mesh.scale.copy(restScale.get(mesh)).multiplyScalar(1 + puff);
  }
  let accessory = null, foam = null;
  Object.assign(person, {
    hairStyleName: () => style,
    // Changes the hair to a humanoid hair style ('long', 'bun', 'ponytail', ...).
    setHairStyle(name) {
      if (name === style) return;
      for (const mesh of hair) mesh.removeFromParent();
      hair = meshesOf(name);
      for (const mesh of hair) head.add(mesh);
      style = name;
      applyPuff();
    },
    // Hair puffs up by `amount` (0..1 of the configured puff): wet hair after the wash.
    setPuff(amount, max = .16) { puff = amount * max; applyPuff(); },
    // Puts an accessory model on the head with the placement of its hairstyle.
    wear(model, name) {
      accessory?.removeFromParent();
      const { pos, rot: turn, scale } = hairStyles[name].place;
      model.position.set(...pos);
      model.rotation.set(...turn);
      model.scale.setScalar(scale);
      head.add(model);
      accessory = model;
    },
    hasAccessory: () => !!accessory,
    // Foam on the head (0 hides it, 1 is full).
    setFoam(amount) {
      if (!foam && amount > 0) {
        foam = new THREE.Group();
        foam.name = 'Hair foam';
        const material = new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true, roughness: .9 });
        const ball = new THREE.SphereGeometry(1, 8, 6);
        for (const [x, y, z, r] of [[0, .27, .0, .085], [-.08, .24, .03, .07], [.08, .24, .02, .07], [-.04, .25, -.07, .07], [.05, .26, -.06, .065],
          [-.1, .2, -.03, .055], [.1, .2, -.02, .055], [0, .31, .05, .06], [0, .22, .09, .05], [0, .21, -.1, .055]]) {
          const mesh = new THREE.Mesh(ball, material);
          mesh.position.set(x, y, z);
          mesh.scale.setScalar(r);
          foam.add(mesh);
        }
        head.add(foam);
      }
      if (!foam) return;
      foam.visible = amount > .01;
      foam.scale.setScalar(Math.max(.01, amount));
    },
    // Back to the look the customer arrived with.
    resetLook() {
      person.setHairStyle(base.style);
      accessory?.removeFromParent();
      accessory = null;
      puff = 0;
      applyPuff();
      if (foam) foam.visible = false;
    },
  });
  return person;
}
