import { salon } from './beauty-salon-layout.js';

// The three hairstyles of the salon, each with its own accessory: a ribbon bow, a butterfly clip and a hair band.
// `hair` is the humanoid hair style the customer gets, `place` where the accessory sits on the head joint (the head
// is about 0.25 across, so the big rack models are scaled down), `row` the height of its row on the accessory rack.
export const hairStyleOrder = ['ribbon', 'clip', 'band'];
export const hairStyles = {
  ribbon: { hair: 'long', row: 1.52, place: { pos: [0, .292, .04], rot: [-.5, 0, 0], scale: .36 } },
  clip: { hair: 'bun', row: 1.0, place: { pos: [0, .335, -.075], rot: [-.55, 0, 0], scale: .34 } },
  band: { hair: 'ponytail', row: 0.48, place: { pos: [0, .2, -.005], rot: [Math.PI / 2 - .12, 0, 0], scale: .62 } },
};
export const accessoryColors = [salon.rose, salon.lilac, salon.yellow];
const rackX = [-0.42, 0, 0.42];

// Big tappable accessories on the accessory rack and the models that fly to a customer's hair. Each rack row is one
// tap target (`kind: 'accessory'`, `data.style`) with a large invisible hit box (`pickObject`), switched on only while
// the row is the next thing to tap (see beauty-salon-visits.js). They are children of the rack, so they move with it.
export function createSalonItems(THREE, { kit, models, hosts, template }) {
  const hitMaterial = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
  const hitBox = new THREE.BoxGeometry(1, 1, 1);
  const items = [];
  const rack = hosts.get('accessory-rack');
  for (const style of hairStyleOrder) {
    const group = new THREE.Group();
    group.name = `Rack row ${style}`;
    group.position.set(0, hairStyles[style].row, -0.05);
    const proxy = new THREE.Mesh(hitBox, hitMaterial);
    proxy.name = `Rack row ${style} hit area`;
    proxy.scale.set(1.4, 0.5, 0.5);
    proxy.visible = false;
    group.add(proxy);
    rack.model.add(group);
    const id = `accessory-${style}`;
    const item = { id, kind: 'accessory', style, group, proxy, data: { style }, host: 'accessory-rack' };
    item.target = { id, sceneId: template.config.id, object: group, pickObject: proxy, kind: 'accessory', data: item.data, enabled: () => false, onTap() {} };
    items.push(item);
  }
  // A fresh accessory model of one style in one of the three colors (origin at its middle, facing +Z).
  function makeAccessory(style, color = 0) {
    const holder = new THREE.Group();
    holder.name = `Accessory ${style}`;
    const build = { ribbon: models.ribbon, clip: models.butterflyClip, band: models.hairBand }[style];
    const group = build(holder, accessoryColors[color % accessoryColors.length], [0, 0, 0]);
    group.removeFromParent();
    return group;
  }
  // Where the accessory of a rack row sits in the rack's own frame (color 0..2 = left, middle, right).
  const rackSpot = (style, color, out) => out.set(rackX[color % 3], hairStyles[style].row, -0.05);
  function makeComb() {
    const holder = new THREE.Group();
    holder.name = 'Styling comb';
    const group = models.comb(holder, salon.rose, [0, 0, 0], 0);
    group.removeFromParent();
    return group;
  }
  return { items, tapTargets: items.map(item => item.target), makeAccessory, makeComb, rackSpot };
}
