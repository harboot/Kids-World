import { teeth } from './happy-teeth-layout.js';

// Static clinic dressing: white tiled lower walls with a teal stripe and a row of small teeth along
// the back wall's top. Decorative only: no colliders or targets, and it never blocks wall mounting.
export function addHappyTeethDecor(THREE, scene, { width, depth, doorZ }) {
  const group = new THREE.Group();
  group.name = 'Happy Teeth decor';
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
  const halfW = width / 2, halfD = depth / 2, tileHeight = 1.0;
  box('Back wall tiles', teeth.white, [width, tileHeight, 0.04], [0, tileHeight / 2, -halfD + 0.02]);
  box('Back wall stripe', teeth.teal, [width, 0.1, 0.06], [0, tileHeight + 0.05, -halfD + 0.03]);
  box('Right wall tiles', teeth.white, [0.04, tileHeight, depth], [halfW - 0.02, tileHeight / 2, 0]);
  box('Right wall stripe', teeth.teal, [0.06, 0.1, depth], [halfW - 0.03, tileHeight + 0.05, 0]);
  const gapStart = doorZ - 0.69, gapEnd = doorZ + 0.69;
  for (const [name, z1, z2] of [['rear', -halfD, gapStart], ['front', gapEnd, halfD]]) {
    box(`Left wall tiles ${name}`, teeth.white, [0.04, tileHeight, z2 - z1], [-halfW + 0.02, tileHeight / 2, (z1 + z2) / 2]);
    box(`Left wall stripe ${name}`, teeth.teal, [0.06, 0.1, z2 - z1], [-halfW + 0.03, tileHeight + 0.05, (z1 + z2) / 2]);
  }
  // A row of little teeth (rounded white blocks with teal gaps) as a border under the ceiling line.
  const count = Math.round(width / 0.6), step = width / count;
  for (let i = 0; i < count; i++) {
    const x = -halfW + (i + 0.5) * step;
    box('Border tooth', teeth.white, [step * 0.72, 0.3, 0.12], [x, 3.0, -halfD + 0.06]);
    box('Border tooth root', teeth.tealLight, [step * 0.28, 0.12, 0.1], [x, 2.84, -halfD + 0.05]);
  }
  box('Border rail', teeth.teal, [width, 0.06, 0.08], [0, 3.18, -halfD + 0.05]);
  return group;
}
