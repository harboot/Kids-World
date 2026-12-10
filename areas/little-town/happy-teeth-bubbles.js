import { teeth } from './happy-teeth-layout.js';
import { createHandMirrorModel, createStickerModel, stickerPictures } from './happy-teeth-items.js';

// Pictures for the speech bubbles over whatever must be tapped next (the bubble itself is the Burger Shop's,
// see createServiceProps): a tooth (patient, doctor, big tooth), a hand mirror, a row of stickers (dispenser)
// and each single sticker (`sticker-star` ...).
// They stand upright facing +Z; the bubble fits whatever size they have.
const { white, teal, charcoal, pink, yellow } = teeth;

const upright = (THREE, build) => { const group = new THREE.Group(); build(group); return group; };
const flat = (THREE, model) => upright(THREE, group => { model.rotation.x = Math.PI / 2; group.add(model); });

export const teethBubblePictures = {
  tooth: { model: (THREE, kit) => upright(THREE, group => {
    const box = (color, size, position) => kit.mesh(kit.box, kit.matte(color), ...position, ...size, group);
    box(white, [0.6, 0.5, 0.22], [0, 0.15, 0]);
    for (const x of [-0.14, 0.14]) box(white, [0.22, 0.34, 0.2], [x, -0.2, 0]);
    box(teal, [0.62, 0.05, 0.1], [0, 0.4, 0]);
    for (const x of [-0.12, 0.12]) box(charcoal, [0.07, 0.07, 0.05], [x, 0.22, 0.12]);
    box(pink, [0.2, 0.04, 0.05], [0, 0.06, 0.12]);
  }) },
  mirror: { model: (THREE, kit) => upright(THREE, group => { group.add(flat(THREE, createHandMirrorModel(THREE, kit))); }) },
  stickers: { model: (THREE, kit) => upright(THREE, group => {
    stickerPictures.forEach((picture, i) => {
      const sticker = flat(THREE, createStickerModel(THREE, kit, picture));
      sticker.position.x = (i - 1) * 0.55;
      group.add(sticker);
    });
  }) },
  ...Object.fromEntries(stickerPictures.map(picture => [`sticker-${picture}`, {
    model: (THREE, kit) => upright(THREE, group => { group.add(flat(THREE, createStickerModel(THREE, kit, picture))); }),
  }])),
};
