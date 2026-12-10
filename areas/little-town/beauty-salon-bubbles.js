import { salon } from './beauty-salon-layout.js';
import { createSalonModels } from './beauty-salon-models.js';
import { accessoryColors } from './beauty-salon-items.js';

// Pictures for the speech bubbles over whatever must be tapped next (the bubble itself is the Burger Shop's, see
// createServiceProps): the three hairstyle accessories (`ribbon`, `clip`, `band`: over a waiting customer they say
// which style is wished, over the rack they say what to tap), a water drop with foam (tap the hairdresser: wash),
// a comb (comb trolley) and a hand mirror (swivel chair). They stand upright facing +Z; the bubble fits whatever size.
const cache = new WeakMap();
const modelsOf = (THREE, kit) => { if (!cache.has(kit)) cache.set(kit, createSalonModels(THREE, kit)); return cache.get(kit); };
const upright = (THREE, build) => { const group = new THREE.Group(); build(group); return group; };

const accessory = (style, color) => ({ model: (THREE, kit) => upright(THREE, group => {
  const models = modelsOf(THREE, kit);
  ({ ribbon: models.ribbon, clip: models.butterflyClip, band: models.hairBand })[style](group, accessoryColors[color], [0, 0, 0]);
}) });

export const salonBubblePictures = {
  ribbon: accessory('ribbon', 0),
  clip: accessory('clip', 1),
  band: accessory('band', 2),
  wash: { model: (THREE, kit) => upright(THREE, group => {
    const { ball, box } = modelsOf(THREE, kit);
    ball(group, 0x8fd3f4, [0.34, 0.4, 0.16], [0, -0.06, 0]);
    box(group, 0x8fd3f4, [0.17, 0.17, 0.14], [0, 0.17, 0]).rotation.z = Math.PI / 4;
    ball(group, 0xffffff, [0.1, 0.1, 0.06], [-0.04, -0.02, 0.08]);
    for (const [x, y, r] of [[-0.22, -0.24, 0.1], [0.2, -0.26, 0.12], [0.02, -0.34, 0.09]]) ball(group, 0xffffff, [r, r, r * 0.7], [x, y, 0.04]);
  }) },
  comb: { model: (THREE, kit) => upright(THREE, group => {
    const holder = new THREE.Group();
    const comb = modelsOf(THREE, kit).comb(holder, salon.rose, [0, 0, 0], 0);
    comb.rotation.x = Math.PI / 2;
    group.add(comb);
  }) },
  mirror: { model: (THREE, kit) => upright(THREE, group => {
    const { disc, box } = modelsOf(THREE, kit);
    const face = new THREE.Group();
    disc(face, salon.gold, [0.5, 0.06, 0.5], [0, 0, 0]);
    disc(face, salon.glass, [0.4, 0.08, 0.4], [0, 0.01, 0]);
    box(face, salon.gold, [0.1, 0.06, 0.3], [0, 0, 0.36]);
    face.rotation.x = Math.PI / 2;
    group.add(face);
  }) },
};
