import { laundry } from './laundry-layout.js';

const { blue, blueLight, white, cream, yellow, pink, green, red, purple, orange, woodDark, wood } = laundry;

// Small props of the Laundry visit (built big on purpose, geometry and materials shared by the kit): the laundry basket
// a customer carries, the bundle of clothes that flies between machines, the folded clean stack, the foam puff and the
// heart. Every model is a Group with its origin at its middle.
export function createLaundryProps(THREE, kit) {
  const cylinder = new THREE.CylinderGeometry(0.5, 0.5, 1, 16);
  const named = (name, build) => { const group = new THREE.Group(); group.name = name; build(group); return group; };
  const box = (group, color, size, position) => kit.mesh(kit.box, kit.matte(color), ...position, ...size, group);
  const disc = (group, color, size, position) => kit.mesh(cylinder, kit.matte(color), ...position, ...size, group);
  const ball = (group, color, size, position) => kit.mesh(kit.round, kit.matte(color), ...position, ...size, group);
  const cleanColors = [white, cream, blueLight];
  return {
    // A round wicker basket. `userData.dirty` holds the customer's own coloured clothes, `userData.clean` white and pastel
    // ones (shown after the wash); only one of them is visible.
    basket: color => named('Laundry basket', group => {
      disc(group, wood, [0.5, 0.28, 0.5], [0, 0, 0]);
      disc(group, woodDark, [0.54, 0.05, 0.54], [0, 0.14, 0]);
      const dirty = named('Dirty clothes', pile => {
        ball(pile, color, [0.22, 0.14, 0.22], [-0.06, 0.2, 0]);
        ball(pile, purple, [0.16, 0.12, 0.16], [0.1, 0.22, 0.04]);
        box(pile, yellow, [0.2, 0.08, 0.14], [0, 0.27, -0.04]).rotation.y = 0.5;
      });
      const clean = named('Clean clothes', pile => {
        box(pile, white, [0.34, 0.1, 0.3], [0, 0.2, 0]);
        box(pile, cream, [0.3, 0.08, 0.26], [0, 0.28, 0]);
        ball(pile, blueLight, [0.1, 0.07, 0.1], [0.08, 0.34, 0.02]);
      });
      clean.visible = false;
      group.add(dirty, clean);
      group.userData.dirty = dirty;
      group.userData.clean = clean;
    }),
    // A bundle of clothes: three blobs in the given colour and its neighbours.
    bundle: color => named('Clothes bundle', group => {
      ball(group, color, [0.2, 0.14, 0.2], [0, 0, 0]);
      ball(group, yellow, [0.14, 0.11, 0.14], [0.1, 0.06, 0.03]);
      ball(group, pink, [0.14, 0.11, 0.14], [-0.09, 0.06, -0.02]);
    }),
    // A neat folded stack of clean clothes.
    stack: () => named('Clean stack', group => {
      box(group, white, [0.34, 0.07, 0.28], [0, 0, 0]);
      box(group, yellow, [0.32, 0.07, 0.26], [0, 0.07, 0]);
      box(group, blueLight, [0.3, 0.07, 0.24], [0, 0.14, 0]);
      box(group, pink, [0.28, 0.07, 0.22], [0, 0.21, 0]);
    }),
    puff: () => named('Foam puff', group => { ball(group, white, [0.18, 0.18, 0.18], [0, 0, 0]); ball(group, blueLight, [0.1, 0.1, 0.1], [0.1, 0.05, 0.05]); }),
    heart: () => named('Heart', group => {
      ball(group, red, [0.11, 0.11, 0.05], [-0.05, 0.03, 0]);
      ball(group, red, [0.11, 0.11, 0.05], [0.05, 0.03, 0]);
      box(group, red, [0.1, 0.1, 0.05], [0, -0.03, 0]).rotation.z = Math.PI / 4;
    }),
    cleanColors, orange, green, blue,
  };
}
