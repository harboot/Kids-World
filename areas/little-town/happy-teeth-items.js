import { teeth } from './happy-teeth-layout.js';
import { setDragOnTop } from './burger-shop-food.js';

const { teal, tealDark, white, yellow, pink, glass, charcoal } = teeth;

// Gameplay items of Happy Teeth, drag targets for the visit that comes later: a tooth brush and a hand mirror on
// each tool cart, and three sticker pictures on the sticker dispenser. They are deliberately big
// (a tooth brush is 0.8 long, a sticker 0.5 wide) and each has an invisible, even bigger hit box, so a
// small child can grab them easily. They are children of their furniture, so they move and turn
// with it, and a drop that no zone accepts puts them back (drag-drop does that).
export const stickerPictures = ['star', 'heart', 'tooth'];

export function createToothBrushModel(THREE, kit) {
  const group = new THREE.Group();
  group.name = 'Tooth Brush';
  const box = (color, size, position) => kit.mesh(kit.box, kit.matte(color), ...position, ...size, group);
  box(teal, [0.56, 0.075, 0.12], [-0.08, 0, 0]);
  box(white, [0.5, 0.082, 0.05], [-0.08, 0.003, 0]);
  box(yellow, [0.2, 0.06, 0.1], [0.3, -0.005, 0]);
  box(white, [0.22, 0.1, 0.11], [0.3, 0.07, 0]);
  for (const x of [0.22, 0.3, 0.38]) box(teal, [0.05, 0.12, 0.09], [x, 0.14, 0]);
  return group;
}

export function createHandMirrorModel(THREE, kit) {
  const group = new THREE.Group();
  group.name = 'Hand Mirror';
  const round = new THREE.CylinderGeometry(0.5, 0.5, 1, 18);
  kit.mesh(kit.box, kit.matte(pink), -0.26, 0, 0, 0.4, 0.07, 0.1, group);
  kit.mesh(round, kit.matte(pink), 0.17, 0, 0, 0.46, 0.06, 0.46, group);
  kit.mesh(round, kit.matte(glass), 0.17, 0.035, 0, 0.36, 0.03, 0.36, group);
  kit.mesh(kit.box, kit.matte(white), 0.1, 0.055, -0.07, 0.1, 0.012, 0.03, group).rotation.y = 0.6;
  return group;
}

// A round sticker with a picture; origin at the middle of its back, facing +Y (it is tilted by its host).
export function createStickerModel(THREE, kit, picture) {
  const group = new THREE.Group();
  group.name = 'Sticker ' + picture;
  const round = new THREE.CylinderGeometry(0.5, 0.5, 1, 20);
  const disc = (color, size, y, x = 0, z = 0) => kit.mesh(round, kit.matte(color), x, y, z, ...size, group);
  const box = (color, size, position) => kit.mesh(kit.box, kit.matte(color), ...position, ...size, group);
  disc(white, [0.5, 0.02, 0.5], 0.01);
  if (picture === 'star') {
    disc(yellow, [0.42, 0.02, 0.42], 0.03);
    for (const angle of [0, Math.PI / 4]) box(0xf2a93b, [0.26, 0.03, 0.26], [0, 0.05, 0]).rotation.y = angle;
  } else if (picture === 'heart') {
    disc(0xf9d3dc, [0.42, 0.02, 0.42], 0.03);
    box(pink, [0.2, 0.03, 0.2], [0, 0.05, 0.02]).rotation.y = Math.PI / 4;
    for (const x of [-0.07, 0.07]) disc(pink, [0.17, 0.03, 0.17], 0.05, x, -0.07);
  } else {
    disc(teal, [0.42, 0.02, 0.42], 0.03);
    box(white, [0.24, 0.03, 0.2], [0, 0.05, -0.03]);
    for (const x of [-0.06, 0.06]) box(white, [0.08, 0.03, 0.13], [x, 0.05, 0.1]);
    for (const x of [-0.05, 0.05]) box(charcoal, [0.03, 0.035, 0.03], [x, 0.06, -0.04]);
  }
  return group;
}

// Builds the items on their hosts. `hosts` are the furniture stations by id; `dispenser` is the
// panel placement returned by the sticker dispenser model.
export function createTeethItems(THREE, { kit, hosts, panel, template }) {
  const hitMaterial = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
  const hitBox = new THREE.BoxGeometry(1, 1, 1);
  const items = [];
  const add = ({ id, kind, name, host, position, model, hit, data, rotation = [0, 0, 0] }) => {
    const group = new THREE.Group();
    group.name = name;
    group.position.set(...position);
    group.rotation.set(...rotation);
    group.add(model);
    const proxy = new THREE.Mesh(hitBox, hitMaterial);
    proxy.name = name + ' hit area';
    proxy.scale.set(...hit);
    proxy.position.y = 0.05;
    group.add(proxy);
    hosts.get(host).model.add(group);
    const item = { id, kind, group, data, target: null };
    item.target = {
      id, sceneId: template.config.id, object: group, kind, data,
      enabled: () => true,
      onDragState(dragging) {
        group.scale.setScalar(dragging ? 1.2 : 1);
        setDragOnTop(group, dragging);
      },
    };
    items.push(item);
  };
  ['tool-table-a', 'tool-table-b'].forEach((host, i) => {
    const n = i + 1;
    add({ id: `toothbrush-${n}`, kind: 'toothbrush', name: `Tooth Brush ${n}`, host, position: [-0.14, 0.97, -0.15],
      model: createToothBrushModel(THREE, kit), hit: [0.95, 0.3, 0.34] });
    add({ id: `mirror-${n}`, kind: 'mirror', name: `Hand Mirror ${n}`, host, position: [-0.05, 0.97, 0.17],
      model: createHandMirrorModel(THREE, kit), hit: [0.95, 0.3, 0.38] });
  });
  const [px, py, pz] = panel.center;
  const lift = 0.06;
  stickerPictures.forEach((picture, i) => {
    const x = (i - 1) * 0.56;
    add({ id: `sticker-${picture}`, kind: 'sticker', name: `Sticker ${picture}`, host: 'sticker-dispenser', data: { picture },
      position: [px + x, py + Math.cos(panel.tilt) * lift, pz + Math.sin(panel.tilt) * lift], rotation: [panel.tilt, 0, 0],
      model: createStickerModel(THREE, kit, picture), hit: [0.54, 0.2, 0.54] });
  });
  return { items, dragTargets: items.map(item => item.target) };
}
