import { laundry } from './laundry-layout.js';

// Pictures for the speech bubbles of the Laundry (the bubble frame is core/shop/speech-bubbles.js). Each picture shows
// what must be tapped next and stands upright facing +Z; the bubble fits whatever size it has:
//   dirty (a customer with dirty clothes) | wash (a full washer: start it) | dry (a full dryer: start it) | iron (iron the clothes)
const { blue, blueDark, blueLight, white, cream, steel, yellow, orange, pink, purple, red, wood, woodDark, charcoal, glass } = laundry;

const upright = (THREE, build) => { const group = new THREE.Group(); build(group); return group; };
const tools = (THREE, kit, group) => {
  const cylinder = new THREE.CylinderGeometry(0.5, 0.5, 1, 18);
  return {
    box: (color, size, position) => kit.mesh(kit.box, kit.matte(color), ...position, ...size, group),
    ball: (color, size, position) => kit.mesh(kit.round, kit.matte(color), ...position, ...size, group),
    disc: (color, size, position) => { const mesh = kit.mesh(cylinder, kit.matte(color), ...position, ...size, group); mesh.rotation.x = Math.PI / 2; return mesh; },
  };
};
// The front of a machine: body, strip and a round porthole, in the colour of its strip.
function machineFront({ box, disc, ball }, accent, inside) {
  box(white, [0.9, 1.0, 0.2], [0, 0, 0]);
  box(accent, [0.9, 0.2, 0.22], [0, 0.4, 0.01]);
  disc(steel, [0.7, 0.1, 0.7], [0, -0.1, 0.11]);
  disc(glass, [0.56, 0.1, 0.56], [0, -0.1, 0.16]);
  inside(ball);
}

export const laundryBubblePictures = {
  dirty: { model: (THREE, kit) => upright(THREE, group => {
    const { box, ball, disc } = tools(THREE, kit, group);
    disc(wood, [0.8, 0.5, 0.8], [0, -0.2, 0]).rotation.x = 0;
    box(woodDark, [0.84, 0.06, 0.2], [0, 0.02, 0.1]);
    ball(red, [0.3, 0.22, 0.2], [-0.15, 0.12, 0.1]);
    ball(purple, [0.24, 0.2, 0.2], [0.18, 0.14, 0.1]);
    box(yellow, [0.3, 0.14, 0.2], [0, 0.26, 0.1]);
    ball(charcoal, [0.08, 0.08, 0.06], [-0.3, 0.38, 0.1]);
  }) },
  wash: { model: (THREE, kit) => upright(THREE, group => {
    const t = tools(THREE, kit, group);
    machineFront(t, blue, ball => { ball(white, [0.16, 0.14, 0.1], [-0.08, -0.05, 0.22]); ball(pink, [0.14, 0.12, 0.1], [0.1, -0.15, 0.22]); });
    for (const [x, y, s] of [[-0.3, 0.65, 0.14], [0.0, 0.78, 0.18], [0.3, 0.64, 0.12]]) t.ball(blueLight, [s, s, s * 0.5], [x, y, 0.1]);
  }) },
  dry: { model: (THREE, kit) => upright(THREE, group => {
    const t = tools(THREE, kit, group);
    machineFront(t, orange, ball => { ball(yellow, [0.16, 0.14, 0.1], [-0.06, -0.05, 0.22]); ball(cream, [0.14, 0.12, 0.1], [0.1, -0.15, 0.22]); });
    t.ball(yellow, [0.16, 0.16, 0.06], [0, 0.78, 0.1]);
    for (const [x, tilt] of [[-0.3, 0.5], [0.3, -0.5]]) t.box(orange, [0.05, 0.22, 0.04], [x, 0.76, 0.1]).rotation.z = tilt;
  }) },
  iron: { model: (THREE, kit) => upright(THREE, group => {
    const { box, ball } = tools(THREE, kit, group);
    box(blue, [1.0, 0.1, 0.5], [0, -0.3, 0]);
    box(blueDark, [0.1, 0.4, 0.1], [-0.35, -0.55, 0]);
    box(blueDark, [0.1, 0.4, 0.1], [0.35, -0.55, 0]);
    box(steel, [0.7, 0.1, 0.4], [0.05, -0.18, 0.1]);
    box(yellow, [0.6, 0.22, 0.34], [0.05, -0.02, 0.1]);
    box(charcoal, [0.34, 0.1, 0.1], [0.0, 0.14, 0.1]);
    ball(white, [0.14, 0.12, 0.08], [-0.45, 0.1, 0.1]);
    ball(white, [0.1, 0.1, 0.06], [-0.3, 0.28, 0.1]);
  }) },
};
