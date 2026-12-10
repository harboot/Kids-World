import { createBurgerShopPerson } from './burger-shop-people.js';

// People of Happy Teeth, all universal humanoids made with the Burger Shop person builder (walk, 'sit'
// and 'pay' poses come from there). Five staff: two doctors, each with one assistant, and a cashier at the desk. Ten patients:
// four children and six adults, so a child can arrive with a parent. Extra poses added here:
//   'doctor' / 'assistant' (use.mode 'exam' leans over the patient or hands tools),
//   'exam' (patient in the exam chair; use.mode 'mirror' raises a hand to hold the mirror).
const outfit = (top, bottom, shoes = '#f4f8f8', topStyle = 't_shirt') => ({
  top: { style: topStyle, color: top }, bottom: { style: 'trousers', color: bottom }, footwear: { style: 'shoes', color: shoes },
});
const profile = (id, body, skin, hair, hairColor, clothing, face = {}) => ({
  version: 1, id, body, skin: { color: skin }, hair: { style: hair, color: hairColor },
  face: { expression: 'smile', ...face }, clothing,
});

export const staffRoles = [
  { name: 'Doctor A', chair: 'exam-chair-a', job: 'doctor', side: ['back', 'ends', 'front'],
    profile: profile('teeth-doctor-a', { preset: 'normal', height: 1.76, headSize: 1.07 }, '#C58A64', 'short', '#2b2429',
      outfit('#f4f8f8', '#4fb3c1', '#f4f8f8', 'jacket'), { preset: 'square', facialHair: 'mustache', facialHairColor: '#2b2429' }) },
  { name: 'Assistant A', chair: 'exam-chair-a', job: 'assistant', side: ['ends', 'back', 'front'],
    profile: profile('teeth-assistant-a', { preset: 'female', height: 1.64, headSize: 1.08 }, '#E0AC83', 'ponytail', '#5a3a2a',
      outfit('#4fb3c1', '#f4f8f8'), { preset: 'oval' }) },
  { name: 'Doctor B', chair: 'exam-chair-b', job: 'doctor', side: ['back', 'ends', 'front'],
    profile: profile('teeth-doctor-b', { preset: 'female', height: 1.68, headSize: 1.08 }, '#8D5A3F', 'bun', '#1f1a1c',
      outfit('#f4f8f8', '#2f8a99', '#f4f8f8', 'jacket'), { preset: 'round' }) },
  { name: 'Assistant B', chair: 'exam-chair-b', job: 'assistant', side: ['ends', 'back', 'front'], flip: true,
    profile: profile('teeth-assistant-b', { preset: 'slim', height: 1.72, headSize: 1.07 }, '#F0C8A0', 'side_parted', '#C9A15A',
      outfit('#9bd5dc', '#4fb3c1'), { preset: 'oval' }) },
];

// The fifth staff member: the cashier behind the reception desk (the shared 'register' job pose and 'serve' reaction).
export const cashierRole = { name: 'Cashier', station: 'reception-desk', job: 'register', side: ['back'],
  profile: profile('teeth-cashier', { preset: 'female', height: 1.66, headSize: 1.08 }, '#C58A64', 'side_parted', '#3b2a22',
    outfit('#4fb3c1', '#f4f8f8', '#f4f8f8', 'jacket'), { preset: 'oval' }) };

const clothes = (top, bottom, shoes, topStyle = 't_shirt', bottomStyle = 'trousers') => ({
  top: { style: topStyle, color: top }, bottom: { style: bottomStyle, color: bottom }, footwear: { style: 'shoes', color: shoes },
});
export const patientProfiles = [
  { name: 'Patient 1', child: false, radius: .26, speed: 1.0, profile: profile('teeth-patient-1', { preset: 'normal', height: 1.78 }, '#A87052', 'side_parted', '#352724',
    clothes('#597D89', '#4C514D', '#B2805A', 'long_sleeve_shirt'), { preset: 'square' }) },
  { name: 'Patient 2', child: true, radius: .22, speed: 1.05, profile: profile('teeth-patient-2', { preset: 'slim', height: 1.25, headSize: 1.25, shoulderWidth: .29, legLength: .87 }, '#C58A64', 'side_parted', '#463129',
    clothes('#f08aa3', '#748E78', '#739ABC', 't_shirt', 'shorts'), { preset: 'round' }) },
  { name: 'Patient 3', child: false, radius: .26, speed: .95, profile: profile('teeth-patient-3', { preset: 'female', height: 1.66, headSize: 1.08 }, '#AD7255', 'long', '#352724',
    clothes('#AB6D71', '#586F79', '#F1D9BB')) },
  { name: 'Patient 4', child: true, radius: .22, speed: 1.08, profile: profile('teeth-patient-4', { preset: 'slim', height: 1.32, headSize: 1.22, shoulderWidth: .3, legLength: .88 }, '#8D5A3F', 'ponytail', '#352724',
    clothes('#E8B84A', '#4C514D', '#E36A56', 't_shirt', 'shorts'), { preset: 'round' }) },
  { name: 'Patient 5', child: false, radius: .28, speed: .88, profile: profile('teeth-patient-5', { preset: 'heavy', height: 1.76 }, '#E0AC83', 'short', '#7a5a3a',
    clothes('#4B6FA5', '#3D3A3F', '#342e34', 'jacket'), { preset: 'round', facialHair: 'beard', facialHairColor: '#7a5a3a' }) },
  { name: 'Patient 6', child: false, radius: .26, speed: 1.0, profile: profile('teeth-patient-6', { preset: 'female', height: 1.7, headSize: 1.06 }, '#7A4B35', 'bun', '#1f1a1c',
    clothes('#76A85A', '#586F79', '#F3EAD6', 'long_sleeve_shirt'), { preset: 'oval' }) },
  { name: 'Patient 7', child: true, radius: .22, speed: 1.1, profile: profile('teeth-patient-7', { preset: 'normal', height: 1.2, headSize: 1.26, shoulderWidth: .28, legLength: .86 }, '#D79B73', 'short', '#2b2429',
    clothes('#F08A3C', '#3F5E8C', '#D1503F', 't_shirt', 'shorts'), { preset: 'round' }) },
  { name: 'Patient 8', child: false, radius: .27, speed: .95, profile: profile('teeth-patient-8', { preset: 'muscular', height: 1.84, headSize: 1.04 }, '#6B4430', 'buzz_cut', '#1f1a1c',
    clothes('#D1503F', '#2f3a4a', '#4a3a30', 'jacket'), { preset: 'square', facialHair: 'mustache', facialHairColor: '#1f1a1c' }) },
  { name: 'Patient 9', child: true, radius: .23, speed: 1.02, profile: profile('teeth-patient-9', { preset: 'normal', height: 1.36, headSize: 1.2, shoulderWidth: .3, legLength: .88 }, '#F0C8A0', 'long', '#C9A15A',
    clothes('#7C5BA6', '#7A8FB5', '#C07A5A', 't_shirt', 'shorts'), { preset: 'oval' }) },
  { name: 'Patient 10', child: false, radius: .28, speed: .85, profile: profile('teeth-patient-10', { preset: 'heavy', height: 1.62, headSize: 1.08 }, '#B9825F', 'bun', '#B8B2AE',
    clothes('#7C5BA6', '#4C514D', '#3f3a40', 'long_sleeve_shirt'), { preset: 'round' }) },
];

export function createTeethPerson(THREE, definition, { reducedMotion = () => false, role, idle = null } = {}) {
  // Staff idle gestures (core/humanoid/idle-variations.js) wait during an exam and while the person walks or reacts.
  const person = createBurgerShopPerson(THREE, definition, {
    child: !!definition.child, reducedMotion, role, idle,
    idleBusy: use => !use || use.mode === 'exam' || !['doctor', 'assistant', 'register'].includes(use.kind),
  });
  const joint = name => person.rig.joints.get(name);
  const rot = (name, x = 0, z = 0) => { const j = joint(name); j.rotation.x -= x; j.rotation.z += z; };
  const wave = (time, rate) => reducedMotion() ? 0 : Math.sin(time * rate);
  const poses = {
    // Doctor: hands up and forward, head down, leaning in while examining; otherwise hands folded in front.
    doctor(use) {
      const b = use.blend, look = use.mode === 'exam' ? 1 : 0;
      rot('rightShoulder', (.5 + .65 * look + .08 * wave(use.time, 5) * look) * b);
      rot('rightElbow', (.9 + .1 * look) * b);
      rot('leftShoulder', (.5 + .5 * look) * b);
      rot('leftElbow', (.9 + .2 * look) * b);
      joint('head').rotation.x += (.08 + .3 * look) * b;
      joint('chest').rotation.x += .22 * look * b;
    },
    // Assistant: hands a tool (arm out) during the exam, otherwise hands clasped.
    assistant(use) {
      const b = use.blend, help = use.mode === 'exam' ? 1 : 0;
      rot('rightShoulder', (.45 + .8 * help + .1 * wave(use.time, 3) * help) * b);
      rot('rightElbow', (.9 - .3 * help) * b);
      rot('leftShoulder', .45 * b);
      rot('leftElbow', .9 * b);
      joint('head').rotation.x += (.05 + .12 * help) * b;
    },
    // Patient in the exam chair: leans back, hands rest forward, head tipped up; with the mirror a hand is raised.
    exam(use) {
      const b = use.blend, mirror = use.mode === 'mirror' ? 1 : 0;
      joint('chest').rotation.x -= .32 * b;
      joint('head').rotation.x -= (.12 - .15 * mirror) * b;
      rot('leftShoulder', .55 * b);
      rot('leftElbow', .6 * b);
      rot('rightShoulder', (.5 + .9 * mirror) * b);
      rot('rightElbow', (.5 + .7 * mirror) * b);
      joint('head').rotation.y += .25 * mirror * wave(use.time, 2.2) * b;
    },
  };
  const pose = person.pose;
  person.pose = (...args) => {
    pose(...args);
    const use = args[4];
    if (use && use.blend > 0 && poses[use.kind]) poses[use.kind](idle ? { ...use, blend: use.blend * idle.jobBlend() } : use);
  };
  return person;
}
