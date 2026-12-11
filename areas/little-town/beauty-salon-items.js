import { salon } from './beauty-salon-layout.js';

// The three hairstyles of the salon, each with its own accessory: a ribbon bow, a butterfly clip and a hair band.
// `hair` is the humanoid hair style the customer gets, `place` where the accessory sits on the head joint (the head
// is about 0.25 across, so the big models are scaled down). The accessory flies from the styling table to the hair
// when the mirror is tapped (see beauty-salon-visits.js).
export const hairStyleOrder = ['ribbon', 'clip', 'band'];
export const hairStyles = {
  ribbon: { hair: 'long', place: { pos: [0, .292, .04], rot: [-.5, 0, 0], scale: .36 } },
  clip: { hair: 'bun', place: { pos: [0, .335, -.075], rot: [-.55, 0, 0], scale: .34 } },
  band: { hair: 'ponytail', place: { pos: [0, .2, -.005], rot: [Math.PI / 2 - .12, 0, 0], scale: .62 } },
};
export const accessoryColors = [salon.rose, salon.lilac, salon.yellow];

// Fresh accessory and comb models that fly around (they are not furniture and not tappable).
export function createSalonItems(THREE, { models }) {
  // A fresh accessory model of one style in one of the three colors (origin at its middle, facing +Z).
  function makeAccessory(style, color = 0) {
    const holder = new THREE.Group();
    holder.name = `Accessory ${style}`;
    const build = { ribbon: models.ribbon, clip: models.butterflyClip, band: models.hairBand }[style];
    const group = build(holder, accessoryColors[color % accessoryColors.length], [0, 0, 0]);
    group.removeFromParent();
    return group;
  }
  function makeComb() {
    const holder = new THREE.Group();
    holder.name = 'Styling comb';
    const group = models.comb(holder, salon.rose, [0, 0, 0], 0);
    group.removeFromParent();
    return group;
  }
  return { makeAccessory, makeComb };
}
