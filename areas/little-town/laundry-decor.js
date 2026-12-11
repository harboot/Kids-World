import { laundry } from './laundry-layout.js';

// Static laundromat dressing: white tiled lower walls with a sky-blue stripe and a row of little soap bubbles under the
// ceiling line. Decorative only: no colliders or targets, and it never blocks wall mounting.
export function addLaundryDecor(THREE, scene, { width, depth, doorZ }) {
  const group = new THREE.Group();
  group.name = 'Laundry decor';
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
  const halfW = width / 2, halfD = depth / 2, panelHeight = 1.0;
  box('Back wall panels', laundry.white, [width, panelHeight, 0.04], [0, panelHeight / 2, -halfD + 0.02]);
  box('Back wall stripe', laundry.blue, [width, 0.1, 0.06], [0, panelHeight + 0.05, -halfD + 0.03]);
  box('Right wall panels', laundry.white, [0.04, panelHeight, depth], [halfW - 0.02, panelHeight / 2, 0]);
  box('Right wall stripe', laundry.blue, [0.06, 0.1, depth], [halfW - 0.03, panelHeight + 0.05, 0]);
  const gapStart = doorZ - 0.69, gapEnd = doorZ + 0.69;
  for (const [name, z1, z2] of [['rear', -halfD, gapStart], ['front', gapEnd, halfD]]) {
    box(`Left wall panels ${name}`, laundry.white, [0.04, panelHeight, z2 - z1], [-halfW + 0.02, panelHeight / 2, (z1 + z2) / 2]);
    box(`Left wall stripe ${name}`, laundry.blue, [0.06, 0.1, z2 - z1], [-halfW + 0.03, panelHeight + 0.05, (z1 + z2) / 2]);
  }
  // A row of soap bubbles (little squares in two sizes and blues) as a border under the ceiling line.
  const count = Math.round(width / 0.6), step = width / count;
  for (let i = 0; i < count; i++) {
    const x = -halfW + (i + 0.5) * step, big = i % 2 === 0;
    box('Border bubble', big ? laundry.blueLight : laundry.white, [big ? 0.26 : 0.16, big ? 0.26 : 0.16, 0.1], [x, 3.02 + (big ? 0 : 0.06), -halfD + 0.05]);
  }
  box('Border rail', laundry.blue, [width, 0.06, 0.08], [0, 3.18, -halfD + 0.05]);
  return group;
}
