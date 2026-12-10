// Static fast-food dressing: tiled lower walls with a red stripe and a striped valance over the
// back wall. Decorative only: no colliders or targets, and it never blocks wall mounting.
export function addBurgerShopDecor(THREE, scene, { width, depth, doorZ }) {
  const group = new THREE.Group();
  group.name = 'Burger Shop decor';
  scene.add(group);
  const unit = new THREE.BoxGeometry();
  const materials = new Map();
  const matte = color => {
    if (!materials.has(color)) materials.set(color, new THREE.MeshStandardMaterial({ color, flatShading: true }));
    return materials.get(color);
  };
  const box = (name, color, size, position) => {
    const mesh = new THREE.Mesh(unit, matte(color));
    mesh.name = name;
    mesh.scale.set(...size);
    mesh.position.set(...position);
    group.add(mesh);
    return mesh;
  };
  const halfW = width / 2, halfD = depth / 2;
  const tileHeight = 1.05, tile = 0xf7f3ea, red = 0xd1503f, dark = 0x3d3a3f;
  // Back wall and right wall tiles.
  box('Back wall tiles', tile, [width, tileHeight, 0.04], [0, tileHeight / 2, -halfD + 0.02]);
  box('Back wall stripe', red, [width, 0.1, 0.06], [0, tileHeight + 0.05, -halfD + 0.03]);
  box('Right wall tiles', tile, [0.04, tileHeight, depth], [halfW - 0.02, tileHeight / 2, 0]);
  box('Right wall stripe', red, [0.06, 0.1, depth], [halfW - 0.03, tileHeight + 0.05, 0]);
  // Left wall: leave the doorway gap.
  const gapStart = doorZ - 0.69, gapEnd = doorZ + 0.69;
  for (const [name, z1, z2] of [['rear', -halfD, gapStart], ['front', gapEnd, halfD]]) {
    box(`Left wall tiles ${name}`, tile, [0.04, tileHeight, z2 - z1], [-halfW + 0.02, tileHeight / 2, (z1 + z2) / 2]);
    box(`Left wall stripe ${name}`, red, [0.06, 0.1, z2 - z1], [-halfW + 0.03, tileHeight + 0.05, (z1 + z2) / 2]);
  }
  // Striped valance along the top of the back wall.
  const stripes = Math.round(width / 0.5);
  const stripeWidth = width / stripes;
  for (let i = 0; i < stripes; i++) {
    const valance = box('Valance stripe', i % 2 ? 0xf7f3ea : red, [stripeWidth, 0.38, 0.34],
      [-halfW + (i + 0.5) * stripeWidth, 3.0, -halfD + 0.17]);
    valance.rotation.x = 0.35;
  }
  box('Valance rail', dark, [width, 0.06, 0.06], [0, 3.22, -halfD + 0.05]);
  return group;
}
