// Small low-poly food models for the Burger Shop. They are built at the size used on the serving
// table and the drink rack and return a Group whose origin is the middle of its base.
const cylinders = new WeakMap();
function cylinder(THREE, kit, taper = 1) {
  if (!cylinders.has(kit)) cylinders.set(kit, new Map());
  const cache = cylinders.get(kit);
  if (!cache.has(taper)) cache.set(taper, new THREE.CylinderGeometry(0.5, 0.5 * taper, 1, 14));
  return cache.get(taper);
}

export function createBurgerModel(THREE, kit) {
  const group = new THREE.Group();
  group.name = 'Burger';
  const disc = (color, size, y) => kit.mesh(cylinder(THREE, kit), kit.matte(color), 0, y, 0, ...size, group);
  disc(0xd9a15a, [0.3, 0.07, 0.3], 0.035);
  disc(0x6b3f2a, [0.32, 0.06, 0.32], 0.1);
  disc(0xf1c84b, [0.34, 0.02, 0.34], 0.14);
  disc(0x76a85a, [0.34, 0.03, 0.34], 0.165);
  disc(0xe0a14d, [0.3, 0.1, 0.3], 0.23);
  return group;
}

export function createCupModel(THREE, kit) {
  const group = new THREE.Group();
  group.name = 'Cup';
  kit.mesh(cylinder(THREE, kit, 0.74), kit.matte(0xf3f0ea), 0, 0.11, 0, 0.19, 0.22, 0.19, group);
  kit.mesh(cylinder(THREE, kit, 0.8), kit.matte(0xd9402f), 0, 0.12, 0, 0.196, 0.07, 0.196, group);
  kit.mesh(cylinder(THREE, kit), kit.matte(0xe8b84a), 0, 0.23, 0, 0.2, 0.03, 0.2, group);
  kit.mesh(kit.box, kit.matte(0x4fa3a5), 0.03, 0.33, 0, 0.025, 0.2, 0.025, group).rotation.z = -0.18;
  return group;
}
