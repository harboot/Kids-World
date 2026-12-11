import { massage } from './family-massage-layout.js';

// Pictures for the speech bubbles of Family Massage (the bubble frame is core/shop/speech-bubbles.js). Each picture
// shows what comes next and stands upright facing +Z; the bubble fits whatever size it has:
//   shoes (shoe shelf) | massage (a family waits) | towel | steam (foot bath) | shoulder, back, feet (the body part) |
//   stones (hot stones) | tea (tea cups)
const { red, redLight, black, white, cream, gold, stoneDark, wood, water, green, skin } = massage;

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
  steam: { model: (THREE, kit) => upright(THREE, group => {
    const box = (color, size, position) => kit.mesh(kit.box, kit.matte(color), ...position, ...size, group);
    box(wood, [0.8, 0.32, 0.5], [0, -0.22, 0]);
    box(water, [0.7, 0.04, 0.42], [0, -0.04, 0]);
    for (const [x, y, s] of [[-0.2, 0.15, 0.2], [0.05, 0.32, 0.17], [0.22, 0.12, 0.15]]) kit.mesh(kit.round, kit.matte(white), x, y, 0, s, s, s, group);
  }) },
  ...Object.fromEntries(['shoulder', 'back', 'feet'].map(part => [part, { model: (THREE, kit) => upright(THREE, group => {
    const box = (color, size, position) => kit.mesh(kit.box, kit.matte(color), ...position, ...size, group);
    // A simple person seen from behind: the red patch marks the body part that is massaged.
    kit.mesh(kit.round, kit.matte(skin), 0, 0.5, 0, 0.26, 0.26, 0.2, group);
    box(cream, [0.5, 0.5, 0.2], [0, 0.1, 0]);
    box(cream, [0.2, 0.5, 0.2], [-0.13, -0.4, 0]);
    box(cream, [0.2, 0.5, 0.2], [0.13, -0.4, 0]);
    const patch = { shoulder: [[0, 0.3, 0.12], [0.5, 0.14, 0.04]], back: [[0, 0.08, 0.12], [0.36, 0.3, 0.04]], feet: [[-0.13, -0.68, 0.12], [0.2, 0.12, 0.04]] }[part];
    box(red, patch[1], patch[0]);
    if (part === 'feet') box(red, patch[1], [0.13, -0.68, 0.12]);
    for (const x of [-0.3, 0.3]) box(redLight, [0.08, 0.08, 0.08], [x, 0.3, 0.14]);
  }) }])),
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
