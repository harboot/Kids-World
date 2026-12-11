import { massage } from './family-massage-layout.js';

// Static ryokan dressing: black lacquer lower walls with a vermilion stripe, and a dark beam with gold studs along
// the top. Decorative only: no colliders or targets, and it never blocks wall mounting.
export function addFamilyMassageDecor(THREE, scene, { width, depth, doorZ }) {
  const group = new THREE.Group();
  group.name = 'Family Massage decor';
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
  box('Back wall panels', massage.black, [width, panelHeight, 0.04], [0, panelHeight / 2, -halfD + 0.02]);
  box('Back wall stripe', massage.red, [width, 0.1, 0.06], [0, panelHeight + 0.05, -halfD + 0.03]);
  box('Right wall panels', massage.black, [0.04, panelHeight, depth], [halfW - 0.02, panelHeight / 2, 0]);
  box('Right wall stripe', massage.red, [0.06, 0.1, depth], [halfW - 0.03, panelHeight + 0.05, 0]);
  const gapStart = doorZ - 0.69, gapEnd = doorZ + 0.69;
  for (const [name, z1, z2] of [['rear', -halfD, gapStart], ['front', gapEnd, halfD]]) {
    box(`Left wall panels ${name}`, massage.black, [0.04, panelHeight, z2 - z1], [-halfW + 0.02, panelHeight / 2, (z1 + z2) / 2]);
    box(`Left wall stripe ${name}`, massage.red, [0.06, 0.1, z2 - z1], [-halfW + 0.03, panelHeight + 0.05, (z1 + z2) / 2]);
  }
  // A dark beam under the ceiling line with a row of gold studs and short red tassels.
  box('Border beam', massage.black, [width, 0.2, 0.1], [0, 3.08, -halfD + 0.05]);
  box('Border rail', massage.red, [width, 0.05, 0.12], [0, 2.95, -halfD + 0.06]);
  const count = Math.round(width / 0.6), step = width / count;
  for (let i = 0; i < count; i++) {
    const x = -halfW + (i + 0.5) * step;
    box('Border stud', massage.gold, [0.1, 0.1, 0.12], [x, 3.08, -halfD + 0.06]);
  }
  return group;
}
