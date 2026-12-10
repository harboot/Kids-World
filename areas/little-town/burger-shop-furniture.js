import { createFurniturePlacement } from '../../core/room/furniture-placement.js';
import { createFurnitureModels } from '../../core/room/furniture-models.js';
import { createSceneKit } from '../../core/scene-kit.js';

const red = 0xd1503f, mustard = 0xe8b84a, cream = 0xf6e6c8, steel = 0xb9c2c8, charcoal = 0x3d3a3f;
const wood = 0xb88455, tomato = 0xd9402f, leaf = 0x76a85a;

// Burger Shop furniture. Models face +Z at turn 0; `turn` starts a piece facing another side.
// Footprints are half extents of the unrotated model.
export function createBurgerShopFurniture(THREE, options) {
  const { item, complete } = createFurniturePlacement(THREE, options);
  const kit = createSceneKit(THREE, options.scene, { flatShading: true });
  const cylinder = new THREE.CylinderGeometry(0.5, 0.5, 1, 16);
  const box = (root, color, size, position) => kit.mesh(kit.box, kit.matte(color), ...position, ...size, root);
  const disc = (root, color, size, position) => kit.mesh(cylinder, kit.matte(color), ...position, ...size, root);
  const { houseplant } = createFurnitureModels(THREE);

  function burger(root, [x, y, z], scale = 1) {
    const group = new THREE.Group();
    group.position.set(x, y, z);
    group.scale.setScalar(scale);
    root.add(group);
    disc(group, 0xd9a15a, [0.3, 0.07, 0.3], [0, 0.035, 0]);
    disc(group, 0x6b3f2a, [0.32, 0.06, 0.32], [0, 0.1, 0]);
    disc(group, leaf, [0.34, 0.03, 0.34], [0, 0.145, 0]);
    disc(group, 0xe0a14d, [0.3, 0.1, 0.3], [0, 0.21, 0]);
  }

  item('cashier', 'Cashier Counter', [-4.7, -0.35], [0.75, 0.35], root => {
    box(root, red, [1.5, 0.82, 0.7], [0, 0.41, 0]);
    box(root, cream, [1.6, 0.08, 0.8], [0, 0.86, 0]);
    box(root, mustard, [1.4, 0.07, 0.04], [0, 0.6, 0.355]);
    box(root, charcoal, [0.42, 0.14, 0.34], [-0.25, 0.97, 0]);
    box(root, 0x7fb6c4, [0.34, 0.16, 0.03], [-0.25, 1.14, -0.04]).rotation.x = -0.35;
    box(root, steel, [0.26, 0.05, 0.22], [0.3, 0.915, 0.05]);
    disc(root, mustard, [0.12, 0.05, 0.12], [0.45, 0.94, -0.2]);
    box(root, 0xf3f0ea, [0.22, 0.08, 0.16], [0.5, 0.94, 0.15]);
  }, { turn: 1 });

  item('grill-prep', 'Grill and Prep Table', [3.4, -2.45], [1.1, 0.4], root => {
    box(root, steel, [2.2, 0.86, 0.8], [0, 0.43, 0]);
    box(root, charcoal, [1.05, 0.12, 0.7], [-0.52, 0.92, 0]);
    for (let i = -3; i <= 3; i++) box(root, 0x1f1d20, [0.04, 0.03, 0.62], [-0.52 + i * 0.14, 0.99, 0]);
    box(root, 0x6b3f2a, [0.26, 0.05, 0.26], [-0.75, 1.03, 0.03]);
    box(root, 0x6b3f2a, [0.26, 0.05, 0.26], [-0.4, 1.03, -0.05]);
    box(root, wood, [0.7, 0.05, 0.5], [0.62, 0.9, 0.04]);
    disc(root, tomato, [0.2, 0.08, 0.2], [0.47, 0.96, 0.08]);
    disc(root, leaf, [0.22, 0.05, 0.22], [0.76, 0.95, 0.05]);
    box(root, mustard, [0.7, 0.04, 0.04], [0, 0.55, 0.405]);
    box(root, charcoal, [1.2, 0.1, 0.45], [-0.52, 1.7, -0.18]);
    box(root, steel, [0.14, 0.7, 0.14], [-0.52, 1.3, -0.3]);
  });

  item('serving-counter', 'Serving Counter', [3.0, -0.85], [1.2, 0.35], root => {
    box(root, red, [2.4, 0.9, 0.7], [0, 0.45, 0]);
    box(root, cream, [2.5, 0.08, 0.8], [0, 0.94, 0]);
    box(root, mustard, [2.3, 0.07, 0.04], [0, 0.62, 0.355]);
    for (const x of [-0.8, 0, 0.8]) box(root, 0xf3f0ea, [0.5, 0.025, 0.5], [x, 1.0, 0.04]);
    burger(root, [0.8, 1.01, 0.04], 0.9);
    disc(root, 0xe9e3d3, [0.2, 0.18, 0.2], [-0.8, 1.1, 0.04]);
  });

  const diningSet = root => {
    disc(root, steel, [0.1, 0.62, 0.1], [0, 0.31, 0]);
    disc(root, steel, [0.55, 0.05, 0.55], [0, 0.03, 0]);
    disc(root, cream, [0.95, 0.07, 0.95], [0, 0.66, 0]);
    disc(root, red, [0.8, 0.02, 0.8], [0, 0.7, 0]);
    for (const side of [-1, 1]) {
      const x = side * 0.78;
      box(root, mustard, [0.44, 0.07, 0.44], [x, 0.4, 0]);
      for (const dx of [-0.17, 0.17]) for (const dz of [-0.17, 0.17]) box(root, charcoal, [0.05, 0.38, 0.05], [x + dx, 0.19, dz]);
      box(root, mustard, [0.06, 0.36, 0.44], [x + side * 0.19, 0.6, 0]);
    }
  };
  item('table-set-a', 'Table and Chairs A', [-1.5, 1.1], [0.99, 0.5], diningSet);
  item('table-set-b', 'Table and Chairs B', [1.3, 1.1], [0.99, 0.5], diningSet);

  item('tray-stand', 'Tray Stand', [1.1, -0.85], [0.25, 0.22], root => {
    box(root, charcoal, [0.5, 0.05, 0.4], [0, 0.03, 0]);
    for (const x of [-0.2, 0.2]) box(root, steel, [0.04, 0.9, 0.04], [x, 0.45, 0]);
    for (const y of [0.35, 0.6, 0.85]) box(root, red, [0.46, 0.03, 0.34], [0, y, 0]);
    box(root, cream, [0.4, 0.025, 0.28], [0, 0.88, 0]);
  });

  item('plant-pot', 'Plant Pot', [-4.5, -2.45], [0.27, 0.27], houseplant);

  return complete();
}
