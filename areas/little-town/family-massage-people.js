import { createResidentPerson } from '../../core/room/resident-animations.js';
import { createNpcCostume } from '../../core/humanoid/costume.js';
import { createBurgerShopPerson } from './burger-shop-people.js';

// People of Family Massage, all universal humanoids made with the Burger Shop person builder (walk, 'sit' and 'tea'
// come from there). Three staff wear a kimono (the robe costume of core/humanoid/costume.js plus an obi sash), in the red
// and black of the ryokan: two therapists and a tea server (no cashier or greeter: nobody pays here). Ten family members
// in four families of 2-3 (customers wear ordinary clothes). Poses added here (use.kind, use.mode):
//   'therapist' mode 'knead' (leans over the mat, hands press and roll) or 'press' (arms straight down, rocking)
//   'server'    mode 'carry' (both hands hold a tray) or 'pour' (a pot is tipped over a cup)
//   'greeter'   mode 'bow' (a deep bow) or 'wave'
//   'prone'     customer lying face down on a mat (the activity engine tips the body; head turned, arms by the sides)
//   'massage'   customer in the massage chair: leaning back, hands on the arms; mode 'relax' lets the head droop
// A customer's footwear can be swapped (`setFootwear('shoes' | 'slippers' | 'bare')`) for the shoe step in the genkan.
const outfit = (top, bottom, shoes = '#3f3a40', topStyle = 't_shirt', bottomStyle = 'trousers') => ({
  top: { style: topStyle, color: top }, bottom: { style: bottomStyle, color: bottom }, footwear: { style: 'shoes', color: shoes },
});
const profile = (id, body, skin, hair, hairColor, clothing, face = {}) => ({
  version: 1, id, body, skin: { color: skin }, hair: { style: hair, color: hairColor },
  face: { expression: 'smile', ...face }, clothing,
});

export const palette = { red: '#a3202b', darkRed: '#6f1620', black: '#1b1517', gold: '#d1ad67' };
const kimonoOutfit = shoes => ({ top: { style: 'long_sleeve_shirt', color: palette.red }, bottom: { style: 'trousers', color: palette.black }, footwear: { style: 'shoes', color: shoes } });

// `kimono`: robe colors; `obi`: sash color. Staff speed is low on purpose (small steps in a long robe).
export const staffRoles = [
  { name: 'Therapist A', job: 'therapist', speed: .78, kimono: { color: palette.red, trimColor: palette.black }, obi: palette.black,
    profile: profile('massage-therapist-a', { preset: 'slim', height: 1.7, headSize: 1.08 }, '#E0AC83', 'bun', '#1f1a1c', kimonoOutfit('#1b1517'), { preset: 'oval' }) },
  { name: 'Therapist B', job: 'therapist', speed: .78, kimono: { color: palette.black, trimColor: palette.red }, obi: palette.red,
    profile: profile('massage-therapist-b', { preset: 'normal', height: 1.76, headSize: 1.06 }, '#C58A64', 'short', '#1f1a1c', kimonoOutfit('#1b1517'), { preset: 'square' }) },
  { name: 'Tea Server', job: 'server', speed: .78, kimono: { color: palette.darkRed, trimColor: palette.gold }, obi: palette.gold,
    profile: profile('massage-tea-server', { preset: 'female', height: 1.64, headSize: 1.08 }, '#F0C8A0', 'ponytail', '#2b2429', kimonoOutfit('#1b1517'), { preset: 'round' }) },
];

// Four families arriving together. `family` groups the members; a visit takes one family (2-3 people).
export const familyMembers = [
  { name: 'Mother 1', family: 1, child: false, radius: .26, speed: 1.0, profile: profile('massage-f1-mother', { preset: 'female', height: 1.66, headSize: 1.08 }, '#AD7255', 'bun', '#352724',
    outfit('#AB6D71', '#586F79', '#F1D9BB', 'long_sleeve_shirt'), { preset: 'oval' }) },
  { name: 'Daughter 1', family: 1, child: true, radius: .22, speed: 1.05, profile: profile('massage-f1-daughter', { preset: 'slim', height: 1.25, headSize: 1.25, shoulderWidth: .29, legLength: .87 }, '#C58A64', 'ponytail', '#463129',
    outfit('#f08aa3', '#748E78', '#739ABC', 't_shirt', 'shorts'), { preset: 'round' }) },
  { name: 'Father 2', family: 2, child: false, radius: .27, speed: .92, profile: profile('massage-f2-father', { preset: 'heavy', height: 1.78 }, '#E0AC83', 'buzz_cut', '#7a5a3a',
    outfit('#4B6FA5', '#3D3A3F', '#342e34', 'jacket'), { preset: 'round', facialHair: 'beard', facialHairColor: '#7a5a3a' }) },
  { name: 'Mother 2', family: 2, child: false, radius: .25, speed: 1.0, profile: profile('massage-f2-mother', { preset: 'female', height: 1.7, headSize: 1.06 }, '#7A4B35', 'long', '#1f1a1c',
    outfit('#76A85A', '#586F79', '#F3EAD6', 'long_sleeve_shirt'), { preset: 'oval' }) },
  { name: 'Son 2', family: 2, child: true, radius: .22, speed: 1.08, profile: profile('massage-f2-son', { preset: 'slim', height: 1.32, headSize: 1.22, shoulderWidth: .3, legLength: .88 }, '#8D5A3F', 'buzz_cut', '#352724',
    outfit('#E8B84A', '#4C514D', '#E36A56', 't_shirt', 'shorts'), { preset: 'round' }) },
  { name: 'Grandma 3', family: 3, child: false, radius: .25, speed: .85, profile: profile('massage-f3-grandma', { preset: 'normal', height: 1.58, headSize: 1.08 }, '#F0C8A0', 'bun', '#B8B2AE',
    outfit('#7C5BA6', '#4C514D', '#3f3a40', 'long_sleeve_shirt'), { preset: 'round' }) },
  { name: 'Grandson 3', family: 3, child: true, radius: .22, speed: 1.1, profile: profile('massage-f3-grandson', { preset: 'normal', height: 1.2, headSize: 1.26, shoulderWidth: .28, legLength: .86 }, '#D79B73', 'short', '#2b2429',
    outfit('#F08A3C', '#3F5E8C', '#D1503F', 't_shirt', 'shorts'), { preset: 'round' }) },
  { name: 'Father 4', family: 4, child: false, radius: .26, speed: 1.0, profile: profile('massage-f4-father', { preset: 'normal', height: 1.8 }, '#A87052', 'side_parted', '#352724',
    outfit('#597D89', '#4C514D', '#B2805A', 'long_sleeve_shirt'), { preset: 'square' }) },
  { name: 'Son 4', family: 4, child: true, radius: .23, speed: 1.02, profile: profile('massage-f4-son', { preset: 'normal', height: 1.36, headSize: 1.2, shoulderWidth: .3, legLength: .88 }, '#F0C8A0', 'side_parted', '#C9A15A',
    outfit('#7C5BA6', '#7A8FB5', '#C07A5A', 't_shirt', 'shorts'), { preset: 'oval' }) },
  { name: 'Daughter 4', family: 4, child: true, radius: .22, speed: 1.05, profile: profile('massage-f4-daughter', { preset: 'slim', height: 1.28, headSize: 1.24, shoulderWidth: .29, legLength: .87 }, '#B9825F', 'long', '#1f1a1c',
    outfit('#E36A56', '#748E78', '#F3EAD6', 't_shirt', 'shorts'), { preset: 'round' }) },
];

// The members of each family, in arrival order (2 or 3 people).
export const families = [1, 2, 3, 4].map(id => familyMembers.filter(member => member.family === id));

// Footwear that replaces the street shoes: red-and-black slippers (a sandal-style foot with a colored top) and bare feet.
const slipper = { style: 'sandals', color: palette.red, trimColor: palette.black };
const soleDrop = { slippers: .04, bare: .05 };

export function createMassagePerson(THREE, definition, { reducedMotion = () => false, role, idle = null } = {}) {
  const person = createBurgerShopPerson(THREE, definition, {
    child: !!definition.child, reducedMotion, role, idle,
    idleBusy: use => !use || !['therapist', 'server', 'greeter'].includes(use.kind) || !!use.mode,
  });
  const joint = name => person.rig.joints.get(name);
  const rot = (name, x = 0, z = 0) => { const j = joint(name); j.rotation.x -= x; j.rotation.z += z; };
  const wave = (time, rate) => reducedMotion() ? 0 : Math.sin(time * rate);
  const height = definition.profile.body.height / 1.68;
  const hipsRest = joint('hips').rotation.x;

  // Kimono: the robe costume follows the pose (updated after it every frame); an obi sash sits at the waist.
  let costume = null;
  if (definition.kimono) {
    costume = createNpcCostume(person.rig, { robe: { ...definition.kimono, length: .9, flare: 1.35 } });
    const obi = new THREE.Group();
    obi.name = 'Obi';
    const band = new THREE.Mesh(new THREE.BoxGeometry(.34, .1, .25), new THREE.MeshStandardMaterial({ color: definition.obi, flatShading: true, roughness: .8 }));
    const knot = new THREE.Mesh(new THREE.BoxGeometry(.13, .12, .06), new THREE.MeshStandardMaterial({ color: palette.gold, flatShading: true, roughness: .7 }));
    knot.position.set(0, .0, -.14);
    band.castShadow = knot.castShadow = true;
    obi.add(band, knot);
    obi.position.y = -.01;
    obi.scale.setScalar(height);
    joint('spine').add(obi);
  }

  const poses = {
    // Therapist: hands folded; 'knead' bends over the mat and presses with alternating hands, 'press' pushes straight down.
    therapist(use) {
      const b = use.blend, knead = use.mode === 'knead' ? 1 : 0, press = use.mode === 'press' ? 1 : 0, work = knead || press;
      const swing = wave(use.time, 4.2);
      rot('rightShoulder', (.5 + (.8 + .22 * swing) * knead + (.9 + .18 * wave(use.time, 3)) * press) * b);
      rot('rightElbow', (.9 - .6 * knead - .55 * press) * b);
      rot('leftShoulder', (.5 + (.8 - .22 * swing) * knead + (.9 + .18 * wave(use.time, 3)) * press) * b);
      rot('leftElbow', (.9 - .6 * knead - .55 * press) * b);
      joint('chest').rotation.x += (.45 * knead + .38 * press + .04 * swing * work) * b;
      joint('head').rotation.x += (.08 + .2 * work) * b;
    },
    // Tea server: hands low and folded; 'carry' holds a tray out in front, 'pour' tips a pot with the right hand.
    server(use) {
      const b = use.blend, carry = use.mode === 'carry' ? 1 : 0, pour = use.mode === 'pour' ? 1 : 0;
      rot('rightShoulder', (.5 + .65 * carry + .75 * pour) * b);
      rot('rightElbow', (.9 - .15 * carry + .15 * pour) * b);
      rot('leftShoulder', (.5 + .65 * carry + .35 * pour) * b);
      rot('leftElbow', (.9 - .15 * carry) * b);
      joint('chest').rotation.x += .06 * pour * b;
      joint('head').rotation.x += (.1 + .12 * pour) * b;
    },
    // Greeter: hands folded in front; 'bow' bends forward from the waist and rises; 'wave' lifts one hand.
    greeter(use) {
      const b = use.blend, bow = use.mode === 'bow' ? 1 : 0, hello = use.mode === 'wave' ? 1 : 0;
      const dip = bow * (.5 + .5 * Math.sin(Math.min(use.time, 1.6) / 1.6 * Math.PI - Math.PI / 2));
      rot('rightShoulder', (.5 + .95 * hello + .1 * wave(use.time, 7) * hello) * b);
      rot('rightElbow', (.9 - .35 * hello) * b);
      rot('leftShoulder', .5 * b);
      rot('leftElbow', .9 * b);
      joint('chest').rotation.x += (.12 + .6 * dip) * b;
      joint('head').rotation.x += (.06 + .25 * dip) * b;
    },
    // Customer lying face down (the body is already tipped by the activity engine): the head is turned to one side
    // and tilted up a little, hands by the sides; while the massage runs the body sways slightly.
    prone(use) {
      const b = use.blend;
      joint('head').rotation.y += 1.15 * b;
      joint('head').rotation.x -= .55 * b;
      joint('chest').rotation.x -= .08 * b;
      for (const side of ['left', 'right']) {
        rot(side + 'Shoulder', -.12 * b);
        rot(side + 'Elbow', -.15 * b);
      }
      joint('hips').rotation.x = hipsRest + .015 * wave(use.time, 2.2) * (use.mode === 'relax' ? 1 : 0) * b;
    },
    // Customer standing at the tea table with a cup: the right hand brings the cup to the mouth, the head tips back
    // a little and the cup is lowered again (the cup itself is a prop the visit puts into the hand).
    drink(use) {
      const b = use.blend, sip = reducedMotion() ? .6 : .5 + .5 * Math.sin(use.time * 2.2 - 1.2);
      rot('rightShoulder', (1.0 + .25 * sip) * b);
      rot('rightElbow', (1.25 + .15 * sip) * b);
      joint('head').rotation.x -= (.04 + .22 * sip) * b;
      joint('chest').rotation.x -= .03 * sip * b;
    },
    // Customer in the massage chair: leans back with hands on the arms; 'relax' lets the head droop and sway.
    massage(use) {
      const b = use.blend, relax = use.mode === 'relax' ? 1 : 0;
      joint('chest').rotation.x -= .3 * b;
      joint('head').rotation.x -= (.12 - .22 * relax) * b;
      joint('head').rotation.y += .12 * relax * wave(use.time, 1.4) * b;
      rot('leftShoulder', .45 * b);
      rot('leftElbow', .6 * b);
      rot('rightShoulder', .45 * b);
      rot('rightElbow', .6 * b);
    },
  };
  const pose = person.pose;
  person.pose = (...args) => {
    pose(...args);
    const use = args[4];
    if (use?.kind !== 'prone') joint('hips').rotation.x = hipsRest;   // the walk never resets the hips pitch
    if (use && use.blend > 0 && poses[use.kind]) poses[use.kind](use);
    costume?.update(0);
  };

  // Footwear: the street shoes are hidden and replaced by feet built once from another humanoid (a sandal-style foot
  // with colored slippers, or bare feet). Those foot pieces move over to this ankle and drop by the sole difference,
  // so the soles stay on the floor.
  const ankles = ['leftAnkle', 'rightAnkle'].map(joint);
  const shoes = person.rig.meshes.filter(mesh => ankles.includes(mesh.parent));
  const feet = new Map();
  function footOf(mode) {
    if (!feet.has(mode)) {
      const style = mode === 'bare' ? { style: 'barefoot' } : slipper;
      const other = createResidentPerson(THREE, { ...definition.profile, clothing: { ...definition.profile.clothing, footwear: style } }, { child: !!definition.child });
      const pieces = other.rig.meshes.filter(mesh => ['leftAnkle', 'rightAnkle'].includes(mesh.parent?.name));
      const result = pieces.map(mesh => {
        const side = mesh.parent === other.rig.joints.get('leftAnkle') ? 0 : 1;
        mesh.removeFromParent();
        mesh.position.y -= soleDrop[mode] * height;
        mesh.visible = false;
        ankles[side].add(mesh);
        return mesh;
      });
      feet.set(mode, result);
    }
    return feet.get(mode);
  }
  let footwear = 'shoes';
  Object.assign(person, {
    footwear: () => footwear,
    // 'shoes' (street shoes), 'slippers' or 'bare'.
    setFootwear(mode) {
      if (mode === footwear) return;
      for (const mesh of shoes) mesh.visible = mode === 'shoes';
      for (const [name, pieces] of feet) for (const mesh of pieces) mesh.visible = name === mode;
      if (mode !== 'shoes') for (const mesh of footOf(mode)) mesh.visible = true;
      footwear = mode;
    },
    dispose() { costume?.dispose(); },
  });
  return person;
}
