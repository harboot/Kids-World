import { massage } from './family-massage-layout.js';

// Pictures for the speech bubbles of Family Massage (the bubble frame is core/shop/speech-bubbles.js). Each picture
// shows what comes next and stands upright facing +Z; the bubble fits whatever size it has:
//   shoes (shoe shelf) | massage (a family waits) | towel (towel shelf) | stones (hot stones) | tea (refill the cups)
const { red, black, white, cream, gold, stoneDark, green, skin } = massage;

const upright = (THREE, build) => { const group = new THREE.Group(); build(group); return group; };

export const massageBubblePictures = {
  shoes: { model: (THREE, kit) => upright(THREE, group => {
    const box = (color, size, position) => kit.mesh(kit.box, kit.matte(color), ...position, ...size, group);
    for (const x of [-0.18, 0.18]) { box(red, [0.3, 0.1, 0.5], [x, -0.1, 0]); box(black, [0.1, 0.12, 0.3], [x, 0.0, 0.0]); box(gold, [0.3, 0.03, 0.04], [x, -0.04, -0.1]); }
  }) },
  massage: { model: (THREE, kit) => upright(THREE, group => {
    const box = (color, size, position) => kit.mesh(kit.box, kit.matte(color), ...position, ...size, group);
    box(black, [1.0, 0.08, 0.5], [0, -0.2, 0]);
    box(cream, [0.9, 0.08, 0.44], [0, -0.14, 0]);
    box(red, [0.55, 0.12, 0.3], [0.05, -0.04, 0]);
    kit.mesh(kit.round, kit.matte(skin), -0.38, 0.0, 0, 0.2, 0.2, 0.2, group);
    for (const x of [-0.16, 0.16, 0.34]) box(gold, [0.05, 0.05, 0.05], [x, 0.14, 0]);
  }) },
  towel: { model: (THREE, kit) => upright(THREE, group => {
    const box = (color, size, position) => kit.mesh(kit.box, kit.matte(color), ...position, ...size, group);
    box(white, [0.7, 0.14, 0.4], [0, -0.15, 0]);
    box(cream, [0.68, 0.14, 0.38], [0, 0, 0]);
    box(white, [0.7, 0.14, 0.4], [0, 0.15, 0]);
    box(red, [0.1, 0.46, 0.42], [0, 0, 0]);
  }) },
  stones: { model: (THREE, kit) => upright(THREE, group => {
    for (const [x, y, w] of [[-0.2, -0.15, 0.4], [0.2, -0.15, 0.36], [0, 0.15, 0.34]]) kit.mesh(kit.round, kit.matte(stoneDark), x, y, 0, w, w * 0.75, w * 0.6, group);
    for (const x of [-0.15, 0.1]) kit.mesh(kit.round, kit.matte(gold), x, 0.42, 0, 0.08, 0.14, 0.05, group);
  }) },
  tea: { model: (THREE, kit) => upright(THREE, group => {
    const box = (color, size, position) => kit.mesh(kit.box, kit.matte(color), ...position, ...size, group);
    box(white, [0.46, 0.34, 0.4], [0, -0.1, 0]);
    box(green, [0.38, 0.04, 0.32], [0, 0.08, 0]);
    box(white, [0.12, 0.2, 0.08], [0.32, -0.08, 0]);
    box(red, [0.6, 0.06, 0.5], [0, -0.3, 0]);
    for (const [x, y, s] of [[-0.08, 0.28, 0.14], [0.1, 0.42, 0.12]]) kit.mesh(kit.round, kit.matte(white), x, y, 0, s, s, s, group);
  }) },
};
