import { salon } from './beauty-salon-layout.js';

// Static salon dressing: cream paneled lower walls with a rose stripe and a row of little bows along the back
// wall's top. Decorative only: no colliders or targets, and it never blocks wall mounting.
export function addBeautySalonDecor(THREE, scene, { width, depth, doorZ }) {
  const group = new THREE.Group();
  group.name = 'Beauty Salon decor';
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
  box('Back wall panels', salon.cream, [width, panelHeight, 0.04], [0, panelHeight / 2, -halfD + 0.02]);
  box('Back wall stripe', salon.rose, [width, 0.1, 0.06], [0, panelHeight + 0.05, -halfD + 0.03]);
  box('Right wall panels', salon.cream, [0.04, panelHeight, depth], [halfW - 0.02, panelHeight / 2, 0]);
  box('Right wall stripe', salon.rose, [0.06, 0.1, depth], [halfW - 0.03, panelHeight + 0.05, 0]);
  const gapStart = doorZ - 0.69, gapEnd = doorZ + 0.69;
  for (const [name, z1, z2] of [['rear', -halfD, gapStart], ['front', gapEnd, halfD]]) {
    box(`Left wall panels ${name}`, salon.cream, [0.04, panelHeight, z2 - z1], [-halfW + 0.02, panelHeight / 2, (z1 + z2) / 2]);
    box(`Left wall stripe ${name}`, salon.rose, [0.06, 0.1, z2 - z1], [-halfW + 0.03, panelHeight + 0.05, (z1 + z2) / 2]);
  }
  // A row of little bows (two wings and a knot) as a border under the ceiling line.
  const count = Math.round(width / 0.6), step = width / count;
  for (let i = 0; i < count; i++) {
    const x = -halfW + (i + 0.5) * step, color = i % 2 ? salon.lilac : salon.rose;
    for (const side of [-1, 1]) box('Border bow wing', color, [step * 0.3, 0.22, 0.1], [x + side * step * 0.2, 3.0, -halfD + 0.05]).rotation.z = side * 0.3;
    box('Border bow knot', salon.gold, [step * 0.14, 0.14, 0.12], [x, 3.0, -halfD + 0.06]);
  }
  box('Border rail', salon.rose, [width, 0.06, 0.08], [0, 3.18, -halfD + 0.05]);
  return group;
}
